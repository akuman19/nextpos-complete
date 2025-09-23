import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp,
  writeBatch
} from 'firebase/firestore';
import { db } from '../config/firebase';

export interface InventoryMovement {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  type: 'entry' | 'exit' | 'adjustment' | 'transfer' | 'return';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  reference?: string; // Order ID, Sale ID, etc.
  cost?: number;
  unitCost?: number;
  employeeId?: string;
  employeeName?: string;
  supplierId?: string;
  supplierName?: string;
  location?: string;
  notes?: string;
  date: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface StockAlert {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  currentStock: number;
  minStock: number;
  alertType: 'low_stock' | 'out_of_stock' | 'overstock';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'acknowledged' | 'resolved';
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolvedBy?: string;
  resolvedAt?: Date;
  notes?: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryAdjustment {
  id: string;
  productId: string;
  productName: string;
  expectedStock: number;
  actualStock: number;
  difference: number;
  reason: string;
  adjustmentType: 'physical_count' | 'damaged' | 'expired' | 'lost' | 'found' | 'correction';
  cost?: number;
  employeeId?: string;
  employeeName?: string;
  notes?: string;
  date: Date;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventoryFilters {
  dateFrom?: Date;
  dateTo?: Date;
  productId?: string;
  type?: 'entry' | 'exit' | 'adjustment' | 'transfer' | 'return';
  employeeId?: string;
  supplierId?: string;
}

interface FirebaseInventoryMovement {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  type: 'entry' | 'exit' | 'adjustment' | 'transfer' | 'return';
  quantity: number;
  previousStock: number;
  newStock: number;
  reason: string;
  reference?: string;
  cost?: number;
  unitCost?: number;
  employeeId?: string;
  employeeName?: string;
  supplierId?: string;
  supplierName?: string;
  location?: string;
  notes?: string;
  date: Timestamp;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

interface FirebaseStockAlert {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  currentStock: number;
  minStock: number;
  alertType: 'low_stock' | 'out_of_stock' | 'overstock';
  priority: 'low' | 'medium' | 'high' | 'critical';
  status: 'active' | 'acknowledged' | 'resolved';
  acknowledgedBy?: string;
  acknowledgedAt?: Timestamp;
  resolvedBy?: string;
  resolvedAt?: Timestamp;
  notes?: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

class InventoryService {
  private movementsRef = collection(db, 'inventory_movements');
  private alertsRef = collection(db, 'stock_alerts');
  private adjustmentsRef = collection(db, 'inventory_adjustments');
  private listeners: { [key: string]: () => void } = {};

  // Create inventory movement
  async createMovement(movementData: Omit<InventoryMovement, 'id' | 'createdAt' | 'updatedAt'>): Promise<InventoryMovement> {
    try {
      const movementRef = doc(this.movementsRef);
      const timestamp = serverTimestamp() as Timestamp;

      const firebaseMovement: FirebaseInventoryMovement = {
        ...movementData,
        id: movementRef.id,
        date: Timestamp.fromDate(movementData.date),
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      await setDoc(movementRef, firebaseMovement);

      // Check and create stock alerts
      await this.checkStockLevels(movementData.productId);

      return {
        ...movementData,
        id: movementRef.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } catch (error) {
      console.error('Error creating inventory movement:', error);
      throw new Error('No se pudo crear el movimiento de inventario');
    }
  }

  // Get inventory movements
  async getMovements(filters?: InventoryFilters): Promise<InventoryMovement[]> {
    try {
      let movementsQuery = query(this.movementsRef, orderBy('date', 'desc'));

      if (filters?.productId) {
        movementsQuery = query(movementsQuery, where('productId', '==', filters.productId));
      }

      if (filters?.type) {
        movementsQuery = query(movementsQuery, where('type', '==', filters.type));
      }

      if (filters?.employeeId) {
        movementsQuery = query(movementsQuery, where('employeeId', '==', filters.employeeId));
      }

      if (filters?.supplierId) {
        movementsQuery = query(movementsQuery, where('supplierId', '==', filters.supplierId));
      }

      const snapshot = await getDocs(movementsQuery);
      let movements = snapshot.docs.map(doc => this.mapFirebaseMovementToMovement(doc.data() as FirebaseInventoryMovement));

      // Apply client-side date filters
      if (filters?.dateFrom) {
        movements = movements.filter(movement => movement.date >= filters.dateFrom!);
      }

      if (filters?.dateTo) {
        movements = movements.filter(movement => movement.date <= filters.dateTo!);
      }

      return movements;
    } catch (error) {
      console.error('Error getting inventory movements:', error);
      throw new Error('No se pudieron obtener los movimientos de inventario');
    }
  }

  // Get movements by product
  async getMovementsByProduct(productId: string): Promise<InventoryMovement[]> {
    return this.getMovements({ productId });
  }

  // Create stock alert
  async createStockAlert(alertData: Omit<StockAlert, 'id' | 'createdAt' | 'updatedAt'>): Promise<StockAlert> {
    try {
      // Check if alert already exists
      const existingAlert = await this.getActiveStockAlert(alertData.productId, alertData.alertType);
      if (existingAlert) {
        return existingAlert;
      }

      const alertRef = doc(this.alertsRef);
      const timestamp = serverTimestamp() as Timestamp;

      const firebaseAlert: FirebaseStockAlert = {
        ...alertData,
        acknowledgedAt: alertData.acknowledgedAt ? Timestamp.fromDate(alertData.acknowledgedAt) : undefined,
        resolvedAt: alertData.resolvedAt ? Timestamp.fromDate(alertData.resolvedAt) : undefined,
        id: alertRef.id,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      await setDoc(alertRef, firebaseAlert);

      return {
        ...alertData,
        id: alertRef.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } catch (error) {
      console.error('Error creating stock alert:', error);
      throw new Error('No se pudo crear la alerta de stock');
    }
  }

  // Get stock alerts
  async getStockAlerts(status?: 'active' | 'acknowledged' | 'resolved'): Promise<StockAlert[]> {
    try {
      let alertsQuery = query(this.alertsRef, orderBy('createdAt', 'desc'));

      if (status) {
        alertsQuery = query(alertsQuery, where('status', '==', status));
      }

      const snapshot = await getDocs(alertsQuery);
      return snapshot.docs.map(doc => this.mapFirebaseAlertToAlert(doc.data() as FirebaseStockAlert));
    } catch (error) {
      console.error('Error getting stock alerts:', error);
      throw new Error('No se pudieron obtener las alertas de stock');
    }
  }

  // Get active stock alert for product
  async getActiveStockAlert(productId: string, alertType: 'low_stock' | 'out_of_stock' | 'overstock'): Promise<StockAlert | null> {
    try {
      const alertsQuery = query(
        this.alertsRef,
        where('productId', '==', productId),
        where('alertType', '==', alertType),
        where('status', '==', 'active'),
        limit(1)
      );

      const snapshot = await getDocs(alertsQuery);
      
      if (snapshot.empty) {
        return null;
      }

      return this.mapFirebaseAlertToAlert(snapshot.docs[0].data() as FirebaseStockAlert);
    } catch (error) {
      console.error('Error getting active stock alert:', error);
      return null;
    }
  }

  // Acknowledge stock alert
  async acknowledgeAlert(alertId: string, acknowledgedBy: string, notes?: string): Promise<void> {
    try {
      const alertRef = doc(this.alertsRef, alertId);
      const timestamp = serverTimestamp() as Timestamp;

      await updateDoc(alertRef, {
        status: 'acknowledged',
        acknowledgedBy,
        acknowledgedAt: timestamp,
        notes: notes || '',
        updatedAt: timestamp,
      });
    } catch (error) {
      console.error('Error acknowledging alert:', error);
      throw new Error('No se pudo reconocer la alerta');
    }
  }

  // Resolve stock alert
  async resolveAlert(alertId: string, resolvedBy: string, notes?: string): Promise<void> {
    try {
      const alertRef = doc(this.alertsRef, alertId);
      const timestamp = serverTimestamp() as Timestamp;

      await updateDoc(alertRef, {
        status: 'resolved',
        resolvedBy,
        resolvedAt: timestamp,
        notes: notes || '',
        updatedAt: timestamp,
      });
    } catch (error) {
      console.error('Error resolving alert:', error);
      throw new Error('No se pudo resolver la alerta');
    }
  }

  // Check stock levels and create alerts
  async checkStockLevels(productId: string): Promise<void> {
    try {
      // Import products service dynamically to avoid circular dependency
      const { productsService } = await import('./productsService');
      const product = await productsService.getProductById(productId);
      
      if (!product) return;

      const currentStock = product.stock;
      const minStock = product.minStock || 0;

      // Resolve existing alerts if stock is now adequate
      if (currentStock > minStock) {
        const existingAlerts = await this.getStockAlerts('active');
        const productAlerts = existingAlerts.filter(alert => alert.productId === productId);
        
        for (const alert of productAlerts) {
          if (alert.alertType === 'low_stock' || alert.alertType === 'out_of_stock') {
            await this.resolveAlert(alert.id, 'system', 'Stock replenished');
          }
        }
        return;
      }

      // Create new alerts based on stock levels
      let alertType: 'low_stock' | 'out_of_stock' = 'low_stock';
      let priority: 'low' | 'medium' | 'high' | 'critical' = 'medium';

      if (currentStock === 0) {
        alertType = 'out_of_stock';
        priority = 'critical';
      } else if (currentStock <= minStock * 0.5) {
        priority = 'high';
      } else if (currentStock <= minStock) {
        priority = 'medium';
      }

      // Only create alert if current stock is at or below minimum
      if (currentStock <= minStock) {
        await this.createStockAlert({
          productId: product.id,
          productName: product.name,
          productSku: product.sku,
          currentStock,
          minStock,
          alertType,
          priority,
          status: 'active',
        });
      }
    } catch (error) {
      console.error('Error checking stock levels:', error);
    }
  }

  // Create inventory adjustment
  async createAdjustment(adjustmentData: Omit<InventoryAdjustment, 'id' | 'createdAt' | 'updatedAt'>): Promise<InventoryAdjustment> {
    try {
      const batch = writeBatch(db);
      const adjustmentRef = doc(this.adjustmentsRef);
      const timestamp = serverTimestamp() as Timestamp;

      const firebaseAdjustment = {
        ...adjustmentData,
        id: adjustmentRef.id,
        date: Timestamp.fromDate(adjustmentData.date),
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      batch.set(adjustmentRef, firebaseAdjustment);

      // Create corresponding inventory movement
      const movementRef = doc(this.movementsRef);
      const movementData: FirebaseInventoryMovement = {
        id: movementRef.id,
        productId: adjustmentData.productId,
        productName: adjustmentData.productName,
        productSku: '',
        type: 'adjustment',
        quantity: Math.abs(adjustmentData.difference),
        previousStock: adjustmentData.expectedStock,
        newStock: adjustmentData.actualStock,
        reason: `Adjustment: ${adjustmentData.reason}`,
        reference: adjustmentRef.id,
        employeeId: adjustmentData.employeeId,
        employeeName: adjustmentData.employeeName,
        notes: adjustmentData.notes,
        date: Timestamp.fromDate(adjustmentData.date),
        isActive: true,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      batch.set(movementRef, movementData);

      // Update product stock
      const { productsService } = await import('./productsService');
      await productsService.updateStock(adjustmentData.productId, adjustmentData.actualStock);

      await batch.commit();

      // Check stock levels after adjustment
      await this.checkStockLevels(adjustmentData.productId);

      return {
        ...adjustmentData,
        id: adjustmentRef.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } catch (error) {
      console.error('Error creating inventory adjustment:', error);
      throw new Error('No se pudo crear el ajuste de inventario');
    }
  }

  // Get inventory analytics
  async getInventoryAnalytics(dateFrom: Date, dateTo: Date): Promise<{
    totalMovements: number;
    movementsByType: { type: string; count: number }[];
    stockValue: number;
    lowStockProducts: number;
    outOfStockProducts: number;
    topMovedProducts: { productName: string; totalMovements: number }[];
  }> {
    try {
      const movements = await this.getMovements({ dateFrom, dateTo });
      const alerts = await this.getStockAlerts('active');

      const totalMovements = movements.length;

      // Movements by type
      const movementTypeStats = new Map<string, number>();
      movements.forEach(movement => {
        movementTypeStats.set(movement.type, (movementTypeStats.get(movement.type) || 0) + 1);
      });

      const movementsByType = Array.from(movementTypeStats.entries()).map(([type, count]) => ({
        type,
        count
      }));

      // Product movement stats
      const productStats = new Map<string, { name: string; count: number }>();
      movements.forEach(movement => {
        const existing = productStats.get(movement.productId) || { name: movement.productName, count: 0 };
        existing.count += 1;
        productStats.set(movement.productId, existing);
      });

      const topMovedProducts = Array.from(productStats.values())
        .sort((a, b) => b.count - a.count)
        .slice(0, 10)
        .map(product => ({
          productName: product.name,
          totalMovements: product.count
        }));

      // Stock alerts analysis
      const lowStockProducts = alerts.filter(alert => alert.alertType === 'low_stock').length;
      const outOfStockProducts = alerts.filter(alert => alert.alertType === 'out_of_stock').length;

      // Calculate stock value (would need products service integration)
      const stockValue = 0; // Placeholder - would calculate from products

      return {
        totalMovements,
        movementsByType,
        stockValue,
        lowStockProducts,
        outOfStockProducts,
        topMovedProducts
      };
    } catch (error) {
      console.error('Error getting inventory analytics:', error);
      throw new Error('No se pudieron obtener las analíticas de inventario');
    }
  }

  // Real-time listener for stock alerts
  subscribeToStockAlerts(callback: (alerts: StockAlert[]) => void, status?: 'active' | 'acknowledged' | 'resolved'): () => void {
    const listenerId = `alerts_${Date.now()}`;
    
    let alertsQuery = query(this.alertsRef, orderBy('createdAt', 'desc'));

    if (status) {
      alertsQuery = query(alertsQuery, where('status', '==', status));
    }

    const unsubscribe = onSnapshot(alertsQuery, (snapshot) => {
      const alerts = snapshot.docs.map(doc => 
        this.mapFirebaseAlertToAlert(doc.data() as FirebaseStockAlert)
      );
      callback(alerts);
    }, (error) => {
      console.error('Error in stock alerts subscription:', error);
    });

    this.listeners[listenerId] = unsubscribe;
    
    return () => {
      unsubscribe();
      delete this.listeners[listenerId];
    };
  }

  // Real-time listener for inventory movements
  subscribeToMovements(callback: (movements: InventoryMovement[]) => void, filters?: InventoryFilters): () => void {
    const listenerId = `movements_${Date.now()}`;
    
    let movementsQuery = query(this.movementsRef, orderBy('date', 'desc'), limit(100));

    if (filters?.productId) {
      movementsQuery = query(this.movementsRef, where('productId', '==', filters.productId), orderBy('date', 'desc'));
    }

    const unsubscribe = onSnapshot(movementsQuery, (snapshot) => {
      const movements = snapshot.docs.map(doc => 
        this.mapFirebaseMovementToMovement(doc.data() as FirebaseInventoryMovement)
      );
      callback(movements);
    }, (error) => {
      console.error('Error in inventory movements subscription:', error);
    });

    this.listeners[listenerId] = unsubscribe;
    
    return () => {
      unsubscribe();
      delete this.listeners[listenerId];
    };
  }

  // Cleanup all listeners
  cleanup(): void {
    Object.values(this.listeners).forEach(unsubscribe => unsubscribe());
    this.listeners = {};
  }

  // Helper methods
  private mapFirebaseMovementToMovement(doc: FirebaseInventoryMovement): InventoryMovement {
    return {
      id: doc.id,
      productId: doc.productId,
      productName: doc.productName,
      productSku: doc.productSku,
      type: doc.type,
      quantity: doc.quantity,
      previousStock: doc.previousStock,
      newStock: doc.newStock,
      reason: doc.reason,
      reference: doc.reference,
      cost: doc.cost,
      unitCost: doc.unitCost,
      employeeId: doc.employeeId,
      employeeName: doc.employeeName,
      supplierId: doc.supplierId,
      supplierName: doc.supplierName,
      location: doc.location,
      notes: doc.notes,
      date: doc.date.toDate(),
      isActive: doc.isActive,
      createdAt: doc.createdAt.toDate(),
      updatedAt: doc.updatedAt.toDate(),
    };
  }

  private mapFirebaseAlertToAlert(doc: FirebaseStockAlert): StockAlert {
    return {
      id: doc.id,
      productId: doc.productId,
      productName: doc.productName,
      productSku: doc.productSku,
      currentStock: doc.currentStock,
      minStock: doc.minStock,
      alertType: doc.alertType,
      priority: doc.priority,
      status: doc.status,
      acknowledgedBy: doc.acknowledgedBy,
      acknowledgedAt: doc.acknowledgedAt?.toDate(),
      resolvedBy: doc.resolvedBy,
      resolvedAt: doc.resolvedAt?.toDate(),
      notes: doc.notes,
      createdAt: doc.createdAt.toDate(),
      updatedAt: doc.updatedAt.toDate(),
    };
  }
}

export const inventoryService = new InventoryService();
export default inventoryService;
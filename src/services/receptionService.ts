/**
 * Servicio de Gestión de Recepciones de Mercancía
 * Manejo completo de recepciones con integración de escáner y control de inventario
 */

export interface ReceivedItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  expectedQuantity: number;
  receivedQuantity: number;
  batchNumber?: string;
  expirationDate?: Date;
  manufacturingDate?: Date;
  condition: 'good' | 'damaged' | 'expired' | 'returned';
  notes?: string;
  scannedAt?: Date;
  cost?: number;
  supplierSku?: string;
  location?: string;
}

export interface Reception {
  id: string;
  orderNumber: string;
  supplier: string;
  supplierReference?: string;
  expectedDate: Date;
  receivedDate?: Date;
  completedDate?: Date;
  status: 'pending' | 'receiving' | 'completed' | 'discrepancy' | 'cancelled';
  items: ReceivedItem[];
  receivedBy: string;
  reviewedBy?: string;
  notes?: string;
  totalExpected: number;
  totalReceived: number;
  totalValue: number;
  discrepancies: ReceptionDiscrepancy[];
  attachments?: string[];
  priority: 'low' | 'medium' | 'high' | 'urgent';
}

export interface ReceptionDiscrepancy {
  id: string;
  type: 'quantity' | 'condition' | 'missing' | 'extra' | 'quality';
  description: string;
  productId: string;
  expectedValue: any;
  actualValue: any;
  severity: 'low' | 'medium' | 'high' | 'critical';
  resolved: boolean;
  resolvedBy?: string;
  resolvedAt?: Date;
  resolution?: string;
}

export interface ReceptionStats {
  totalReceptions: number;
  pendingReceptions: number;
  completedReceptions: number;
  discrepancyRate: number;
  averageProcessingTime: number;
  totalValue: number;
  monthlyReceptions: number;
  topSuppliers: Array<{
    supplier: string;
    count: number;
    value: number;
  }>;
  recentActivity: Array<{
    type: 'created' | 'started' | 'completed' | 'discrepancy';
    receptionId: string;
    timestamp: Date;
    description: string;
  }>;
}

export interface ReceptionFilter {
  status?: Reception['status'][];
  supplier?: string[];
  dateRange?: {
    start: Date;
    end: Date;
  };
  priority?: Reception['priority'][];
  hasDiscrepancies?: boolean;
  receivedBy?: string[];
}

class ReceptionService {
  private readonly STORAGE_KEY = 'merchandise_receptions';
  private readonly STATS_KEY = 'reception_stats';
  private readonly DISCREPANCIES_KEY = 'reception_discrepancies';

  /**
   * Obtener todas las recepciones
   */
  getAllReceptions(): Reception[] {
    try {
      const data = localStorage.getItem(this.STORAGE_KEY);
      if (!data) return this.createSampleData();
      
      const receptions = JSON.parse(data);
      return receptions.map(this.deserializeReception);
    } catch (error) {
      console.error('Error loading receptions:', error);
      return this.createSampleData();
    }
  }

  /**
   * Obtener recepción por ID
   */
  getReceptionById(id: string): Reception | null {
    const receptions = this.getAllReceptions();
    return receptions.find(r => r.id === id) || null;
  }

  /**
   * Filtrar recepciones
   */
  filterReceptions(filter: ReceptionFilter): Reception[] {
    let receptions = this.getAllReceptions();

    if (filter.status && filter.status.length > 0) {
      receptions = receptions.filter(r => filter.status!.includes(r.status));
    }

    if (filter.supplier && filter.supplier.length > 0) {
      receptions = receptions.filter(r => 
        filter.supplier!.some(s => r.supplier.toLowerCase().includes(s.toLowerCase()))
      );
    }

    if (filter.dateRange) {
      receptions = receptions.filter(r => 
        r.expectedDate >= filter.dateRange!.start && 
        r.expectedDate <= filter.dateRange!.end
      );
    }

    if (filter.priority && filter.priority.length > 0) {
      receptions = receptions.filter(r => filter.priority!.includes(r.priority));
    }

    if (filter.hasDiscrepancies !== undefined) {
      receptions = receptions.filter(r => 
        filter.hasDiscrepancies ? r.discrepancies.length > 0 : r.discrepancies.length === 0
      );
    }

    if (filter.receivedBy && filter.receivedBy.length > 0) {
      receptions = receptions.filter(r => 
        filter.receivedBy!.includes(r.receivedBy)
      );
    }

    return receptions;
  }

  /**
   * Crear nueva recepción
   */
  createReception(receptionData: Omit<Reception, 'id' | 'status' | 'totalReceived' | 'discrepancies'>): Reception {
    const reception: Reception = {
      ...receptionData,
      id: `rec_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      status: 'pending',
      totalReceived: 0,
      discrepancies: []
    };

    const receptions = this.getAllReceptions();
    receptions.push(reception);
    this.saveReceptions(receptions);
    
    this.logActivity('created', reception.id, `Recepción ${reception.orderNumber} creada`);
    
    return reception;
  }

  /**
   * Actualizar recepción
   */
  updateReception(id: string, updates: Partial<Reception>): Reception | null {
    const receptions = this.getAllReceptions();
    const index = receptions.findIndex(r => r.id === id);
    
    if (index === -1) return null;

    const updatedReception = {
      ...receptions[index],
      ...updates,
      totalReceived: updates.items ? 
        updates.items.reduce((sum, item) => sum + item.receivedQuantity, 0) :
        receptions[index].totalReceived
    };

    receptions[index] = updatedReception;
    this.saveReceptions(receptions);
    
    return updatedReception;
  }

  /**
   * Iniciar proceso de recepción
   */
  startReception(id: string, receivedBy: string): Reception | null {
    const reception = this.updateReception(id, {
      status: 'receiving',
      receivedBy,
      receivedDate: new Date()
    });

    if (reception) {
      this.logActivity('started', id, `Recepción ${reception.orderNumber} iniciada por ${receivedBy}`);
    }

    return reception;
  }

  /**
   * Procesar producto escaneado
   */
  processScannedProduct(receptionId: string, scannedCode: string, quantity: number = 1): {
    success: boolean;
    message: string;
    item?: ReceivedItem;
    discrepancy?: ReceptionDiscrepancy;
  } {
    const reception = this.getReceptionById(receptionId);
    if (!reception) {
      return { success: false, message: 'Recepción no encontrada' };
    }

    if (reception.status !== 'receiving') {
      return { success: false, message: 'La recepción no está activa' };
    }

    // Buscar el producto en los items esperados
    const expectedItem = reception.items.find(item => 
      item.sku === scannedCode || 
      item.productId === scannedCode ||
      item.supplierSku === scannedCode ||
      item.productName.toLowerCase().includes(scannedCode.toLowerCase())
    );

    if (!expectedItem) {
      // Producto no esperado - crear discrepancia
      const discrepancy: ReceptionDiscrepancy = {
        id: `disc_${Date.now()}`,
        type: 'extra',
        description: `Producto no esperado escaneado: ${scannedCode}`,
        productId: scannedCode,
        expectedValue: null,
        actualValue: scannedCode,
        severity: 'medium',
        resolved: false
      };

      reception.discrepancies.push(discrepancy);
      this.updateReception(receptionId, reception);

      return { 
        success: false, 
        message: `Producto no esperado: ${scannedCode}`,
        discrepancy 
      };
    }

    // Actualizar cantidad recibida
    expectedItem.receivedQuantity += quantity;
    expectedItem.scannedAt = new Date();

    // Verificar si excede la cantidad esperada
    if (expectedItem.receivedQuantity > expectedItem.expectedQuantity) {
      const discrepancy: ReceptionDiscrepancy = {
        id: `disc_${Date.now()}`,
        type: 'quantity',
        description: `Cantidad excedida para ${expectedItem.productName}`,
        productId: expectedItem.productId,
        expectedValue: expectedItem.expectedQuantity,
        actualValue: expectedItem.receivedQuantity,
        severity: 'medium',
        resolved: false
      };

      reception.discrepancies.push(discrepancy);
    }

    this.updateReception(receptionId, reception);

    return {
      success: true,
      message: `${expectedItem.productName} registrado (+${quantity})`,
      item: expectedItem
    };
  }

  /**
   * Actualizar condición de producto
   */
  updateItemCondition(receptionId: string, itemId: string, condition: ReceivedItem['condition'], notes?: string): boolean {
    const reception = this.getReceptionById(receptionId);
    if (!reception) return false;

    const item = reception.items.find(i => i.id === itemId);
    if (!item) return false;

    const oldCondition = item.condition;
    item.condition = condition;
    if (notes) item.notes = notes;

    // Crear discrepancia si la condición no es buena
    if (condition !== 'good' && oldCondition === 'good') {
      const discrepancy: ReceptionDiscrepancy = {
        id: `disc_${Date.now()}`,
        type: 'condition',
        description: `Condición cambiada a ${condition} para ${item.productName}`,
        productId: item.productId,
        expectedValue: 'good',
        actualValue: condition,
        severity: condition === 'expired' || condition === 'damaged' ? 'high' : 'medium',
        resolved: false
      };

      reception.discrepancies.push(discrepancy);
    }

    this.updateReception(receptionId, reception);
    return true;
  }

  /**
   * Completar recepción
   */
  completeReception(id: string, reviewedBy?: string): Reception | null {
    const reception = this.getReceptionById(id);
    if (!reception) return null;

    // Verificar discrepancias no resueltas
    const unresolvedDiscrepancies = reception.discrepancies.filter(d => !d.resolved);
    const hasDiscrepancies = unresolvedDiscrepancies.length > 0;

    const updatedReception = this.updateReception(id, {
      status: hasDiscrepancies ? 'discrepancy' : 'completed',
      completedDate: new Date(),
      reviewedBy: reviewedBy || reception.receivedBy
    });

    if (updatedReception) {
      const status = hasDiscrepancies ? 'discrepancy' : 'completed';
      this.logActivity(status, id, 
        `Recepción ${reception.orderNumber} ${hasDiscrepancies ? 'completada con discrepancias' : 'completada'}`
      );

      // Actualizar inventario para items en buena condición
      this.updateInventoryFromReception(updatedReception);
    }

    return updatedReception;
  }

  /**
   * Resolver discrepancia
   */
  resolveDiscrepancy(receptionId: string, discrepancyId: string, resolution: string, resolvedBy: string): boolean {
    const reception = this.getReceptionById(receptionId);
    if (!reception) return false;

    const discrepancy = reception.discrepancies.find(d => d.id === discrepancyId);
    if (!discrepancy) return false;

    discrepancy.resolved = true;
    discrepancy.resolvedBy = resolvedBy;
    discrepancy.resolvedAt = new Date();
    discrepancy.resolution = resolution;

    this.updateReception(receptionId, reception);
    return true;
  }

  /**
   * Obtener estadísticas
   */
  getStats(): ReceptionStats {
    const receptions = this.getAllReceptions();
    const now = new Date();
    const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);

    const totalReceptions = receptions.length;
    const pendingReceptions = receptions.filter(r => r.status === 'pending').length;
    const completedReceptions = receptions.filter(r => r.status === 'completed').length;
    const withDiscrepancies = receptions.filter(r => r.discrepancies.length > 0).length;
    const discrepancyRate = totalReceptions > 0 ? (withDiscrepancies / totalReceptions) * 100 : 0;

    const completedRecptions = receptions.filter(r => r.status === 'completed' && r.receivedDate && r.completedDate);
    const averageProcessingTime = completedRecptions.length > 0 
      ? completedRecptions.reduce((sum, r) => {
          const processingTime = r.completedDate!.getTime() - r.receivedDate!.getTime();
          return sum + processingTime;
        }, 0) / completedRecptions.length / (1000 * 60 * 60) // en horas
      : 0;

    const totalValue = receptions.reduce((sum, r) => sum + r.totalValue, 0);
    const monthlyReceptions = receptions.filter(r => r.expectedDate >= monthStart).length;

    // Top proveedores
    const supplierStats = new Map<string, { count: number; value: number }>();
    receptions.forEach(r => {
      const current = supplierStats.get(r.supplier) || { count: 0, value: 0 };
      current.count++;
      current.value += r.totalValue;
      supplierStats.set(r.supplier, current);
    });

    const topSuppliers = Array.from(supplierStats.entries())
      .map(([supplier, stats]) => ({ supplier, ...stats }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 5);

    // Actividad reciente
    const recentActivity = this.getRecentActivity().slice(0, 10);

    return {
      totalReceptions,
      pendingReceptions,
      completedReceptions,
      discrepancyRate,
      averageProcessingTime,
      totalValue,
      monthlyReceptions,
      topSuppliers,
      recentActivity
    };
  }

  /**
   * Exportar recepciones
   */
  exportReceptions(filter?: ReceptionFilter): string {
    const receptions = filter ? this.filterReceptions(filter) : this.getAllReceptions();
    
    const exportData = receptions.map(r => ({
      orderNumber: r.orderNumber,
      supplier: r.supplier,
      status: r.status,
      expectedDate: r.expectedDate.toISOString(),
      receivedDate: r.receivedDate?.toISOString(),
      completedDate: r.completedDate?.toISOString(),
      totalExpected: r.totalExpected,
      totalReceived: r.totalReceived,
      totalValue: r.totalValue,
      discrepancies: r.discrepancies.length,
      receivedBy: r.receivedBy,
      reviewedBy: r.reviewedBy,
      items: r.items.map(item => ({
        productName: item.productName,
        sku: item.sku,
        expectedQuantity: item.expectedQuantity,
        receivedQuantity: item.receivedQuantity,
        condition: item.condition,
        batchNumber: item.batchNumber,
        expirationDate: item.expirationDate?.toISOString()
      }))
    }));

    return JSON.stringify(exportData, null, 2);
  }

  // Métodos privados

  private deserializeReception(data: any): Reception {
    return {
      ...data,
      expectedDate: new Date(data.expectedDate),
      receivedDate: data.receivedDate ? new Date(data.receivedDate) : undefined,
      completedDate: data.completedDate ? new Date(data.completedDate) : undefined,
      items: data.items.map((item: any) => ({
        ...item,
        expirationDate: item.expirationDate ? new Date(item.expirationDate) : undefined,
        manufacturingDate: item.manufacturingDate ? new Date(item.manufacturingDate) : undefined,
        scannedAt: item.scannedAt ? new Date(item.scannedAt) : undefined
      })),
      discrepancies: data.discrepancies.map((disc: any) => ({
        ...disc,
        resolvedAt: disc.resolvedAt ? new Date(disc.resolvedAt) : undefined
      }))
    };
  }

  private saveReceptions(receptions: Reception[]): void {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(receptions));
    } catch (error) {
      console.error('Error saving receptions:', error);
    }
  }

  private logActivity(type: 'created' | 'started' | 'completed' | 'discrepancy', receptionId: string, description: string): void {
    try {
      const activities = this.getRecentActivity();
      activities.unshift({
        type,
        receptionId,
        timestamp: new Date(),
        description
      });

      // Mantener solo los últimos 100 registros
      const trimmedActivities = activities.slice(0, 100);
      localStorage.setItem('reception_activity', JSON.stringify(trimmedActivities));
    } catch (error) {
      console.error('Error logging activity:', error);
    }
  }

  private getRecentActivity(): Array<{
    type: 'created' | 'started' | 'completed' | 'discrepancy';
    receptionId: string;
    timestamp: Date;
    description: string;
  }> {
    try {
      const data = localStorage.getItem('reception_activity');
      if (!data) return [];
      
      const activities = JSON.parse(data);
      return activities.map((a: any) => ({
        ...a,
        timestamp: new Date(a.timestamp)
      }));
    } catch (error) {
      console.error('Error loading activity:', error);
      return [];
    }
  }

  private updateInventoryFromReception(reception: Reception): void {
    // Integración con el servicio de inventario avanzado
    try {
      const { advancedInventoryService } = require('./advancedInventoryService');
      
      reception.items
        .filter(item => item.condition === 'good' && item.receivedQuantity > 0)
        .forEach(item => {
          // Crear entrada de inventario
          advancedInventoryService.createStockMovement({
            type: 'in',
            productId: item.productId,
            quantity: item.receivedQuantity,
            cost: item.cost || 0,
            supplier: reception.supplier,
            notes: `Recepción ${reception.orderNumber}`,
            batchNumber: item.batchNumber,
            expirationDate: item.expirationDate,
            location: item.location || 'Almacén Principal'
          });

          // Crear lote si tiene información de lote
          if (item.batchNumber || item.expirationDate) {
            advancedInventoryService.createBatch({
              productId: item.productId,
              batchNumber: item.batchNumber || `REC-${reception.id}-${item.id}`,
              quantity: item.receivedQuantity,
              manufacturingDate: item.manufacturingDate || new Date(),
              expirationDate: item.expirationDate,
              cost: item.cost || 0,
              supplier: reception.supplier,
              location: item.location || 'Almacén Principal'
            });
          }
        });
    } catch (error) {
      console.warn('Error updating inventory from reception:', error);
    }
  }

  private createSampleData(): Reception[] {
    const sampleReceptions: Reception[] = [
      {
        id: 'rec_001',
        orderNumber: 'ORD-2025-001',
        supplier: 'Proveedor ABC S.A.',
        expectedDate: new Date('2025-09-20'),
        status: 'pending',
        priority: 'medium',
        totalExpected: 75,
        totalReceived: 0,
        totalValue: 1250.00,
        receivedBy: 'Usuario Actual',
        discrepancies: [],
        items: [
          {
            id: 'item_001',
            productId: 'prod_001',
            productName: 'Leche Entera 1L',
            sku: 'LECHE001',
            expectedQuantity: 50,
            receivedQuantity: 0,
            condition: 'good',
            cost: 15.00
          },
          {
            id: 'item_002',
            productId: 'prod_002',
            productName: 'Pan Integral',
            sku: 'PAN002',
            expectedQuantity: 25,
            receivedQuantity: 0,
            condition: 'good',
            cost: 8.50
          }
        ]
      },
      {
        id: 'rec_002',
        orderNumber: 'ORD-2025-002',
        supplier: 'Distribuidora XYZ',
        expectedDate: new Date('2025-09-18'),
        receivedDate: new Date('2025-09-18'),
        completedDate: new Date('2025-09-18'),
        status: 'completed',
        priority: 'high',
        totalExpected: 100,
        totalReceived: 100,
        totalValue: 2800.00,
        receivedBy: 'Usuario Actual',
        reviewedBy: 'Supervisor',
        discrepancies: [],
        items: [
          {
            id: 'item_003',
            productId: 'prod_003',
            productName: 'Arroz Blanco 1kg',
            sku: 'ARROZ003',
            expectedQuantity: 100,
            receivedQuantity: 100,
            batchNumber: 'LOTE-202509-001',
            condition: 'good',
            cost: 28.00,
            expirationDate: new Date('2026-09-18')
          }
        ]
      }
    ];

    this.saveReceptions(sampleReceptions);
    return sampleReceptions;
  }
}

export const receptionService = new ReceptionService();
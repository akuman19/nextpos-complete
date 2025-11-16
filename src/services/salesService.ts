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
import { productsService } from './productsService';
import { customersService } from './customersService';
import { eventBus, SystemEvents } from './eventBus';
import { ErrorHandler } from '../utils/errorHandler';

export interface Sale {
  id: string;
  customer?: {
    id: string;
    name: string;
    email?: string;
  };
  items: SaleItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  appliedPromotions?: {
    id: string;
    name: string;
    type: string;
    discountAmount: number;
  }[];
  paymentMethod: string;
  paymentDetails?: any;
  status: 'pending' | 'completed' | 'cancelled' | 'refunded';
  date: Date;
  notes?: string;
  employeeId?: string;
  employeeName?: string;
  receiptNumber?: string;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  productSku: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  tax?: number;
  discount?: number;
}

export interface SaleFilters {
  dateFrom?: Date;
  dateTo?: Date;
  customerId?: string;
  employeeId?: string;
  paymentMethod?: string;
  status?: 'pending' | 'completed' | 'cancelled' | 'refunded';
  minAmount?: number;
  maxAmount?: number;
}

interface FirebaseSaleDocument {
  id: string;
  customer?: {
    id: string;
    name: string;
    email?: string;
  };
  items: SaleItem[];
  subtotal: number;
  tax: number;
  discount: number;
  total: number;
  paymentMethod: string;
  paymentDetails?: any;
  status: 'pending' | 'completed' | 'cancelled' | 'refunded';
  date: Timestamp;
  notes?: string;
  employeeId?: string;
  employeeName?: string;
  receiptNumber?: string;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

class SalesService {
  private collectionRef = collection(db, 'sales');
  private listeners: { [key: string]: () => void } = {};

  // Create a new sale
  async createSale(saleData: Omit<Sale, 'id' | 'createdAt' | 'updatedAt'>): Promise<Sale> {
    try {
      const batch = writeBatch(db);
      const saleRef = doc(this.collectionRef);
      const timestamp = serverTimestamp() as Timestamp;

      // Generate receipt number
      const receiptNumber = await this.generateReceiptNumber();

      const firebaseSale: FirebaseSaleDocument = {
        ...saleData,
        id: saleRef.id,
        receiptNumber,
        date: Timestamp.fromDate(saleData.date),
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      batch.set(saleRef, firebaseSale);

      // Update product stocks
      for (const item of saleData.items) {
        await productsService.reduceStock(item.productId, item.quantity);
      }

      // Update customer purchase history
      if (saleData.customer) {
        await customersService.recordPurchase(saleData.customer.id, saleData.total);
      }

      await batch.commit();

      const createdSale = {
        ...saleData,
        id: saleRef.id,
        receiptNumber,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 🔔 Emitir evento de venta completada
      eventBus.emit(SystemEvents.SALE_COMPLETED, { 
        sale: createdSale,
        receiptNumber,
        timestamp: new Date()
      });

      return createdSale;
    } catch (error) {
      // Usar ErrorHandler para manejo consistente
      const appError = ErrorHandler.handle(error, { 
        service: 'SalesService', 
        operation: 'createSale',
        saleData 
      }, false);
      throw appError;
    }
  }

  // Get all sales
  async getSales(filters?: SaleFilters): Promise<Sale[]> {
    try {
      let salesQuery = query(this.collectionRef, orderBy('date', 'desc'));

      if (filters?.status) {
        salesQuery = query(salesQuery, where('status', '==', filters.status));
      }

      if (filters?.customerId) {
        salesQuery = query(salesQuery, where('customer.id', '==', filters.customerId));
      }

      if (filters?.employeeId) {
        salesQuery = query(salesQuery, where('employeeId', '==', filters.employeeId));
      }

      if (filters?.paymentMethod) {
        salesQuery = query(salesQuery, where('paymentMethod', '==', filters.paymentMethod));
      }

      const snapshot = await getDocs(salesQuery);
      let sales = snapshot.docs.map(doc => this.mapFirebaseSaleToSale(doc.data() as FirebaseSaleDocument));

      // Apply client-side filters
      if (filters?.dateFrom) {
        sales = sales.filter(sale => sale.date >= filters.dateFrom!);
      }

      if (filters?.dateTo) {
        sales = sales.filter(sale => sale.date <= filters.dateTo!);
      }

      if (filters?.minAmount !== undefined) {
        sales = sales.filter(sale => sale.total >= filters.minAmount!);
      }

      if (filters?.maxAmount !== undefined) {
        sales = sales.filter(sale => sale.total <= filters.maxAmount!);
      }

      return sales;
    } catch (error) {
      // Usar ErrorHandler para manejo consistente
      const appError = ErrorHandler.handle(error, { 
        service: 'SalesService', 
        operation: 'getSales',
        filters 
      }, false);
      throw appError;
    }
  }

  // Get sale by ID
  async getSaleById(id: string): Promise<Sale | null> {
    try {
      const saleDoc = await getDoc(doc(this.collectionRef, id));
      
      if (!saleDoc.exists()) {
        return null;
      }

      return this.mapFirebaseSaleToSale(saleDoc.data() as FirebaseSaleDocument);
    } catch (error) {
      console.error('Error getting sale by ID:', error);
      throw new Error('No se pudo obtener la venta');
    }
  }

  // Get sale by receipt number
  async getSaleByReceiptNumber(receiptNumber: string): Promise<Sale | null> {
    try {
      const salesQuery = query(this.collectionRef, where('receiptNumber', '==', receiptNumber), limit(1));
      const snapshot = await getDocs(salesQuery);

      if (snapshot.empty) {
        return null;
      }

      return this.mapFirebaseSaleToSale(snapshot.docs[0].data() as FirebaseSaleDocument);
    } catch (error) {
      console.error('Error getting sale by receipt number:', error);
      throw new Error('No se pudo obtener la venta por número de recibo');
    }
  }

  // Update sale
  async updateSale(id: string, updates: Partial<Sale>): Promise<Sale> {
    try {
      const saleRef = doc(this.collectionRef, id);
      const timestamp = serverTimestamp() as Timestamp;

      const updateData = {
        ...updates,
        date: updates.date ? Timestamp.fromDate(updates.date) : undefined,
        updatedAt: timestamp,
      };

      await updateDoc(saleRef, updateData);

      const updatedDoc = await getDoc(saleRef);
      if (!updatedDoc.exists()) {
        throw new Error('Venta no encontrada después de actualizar');
      }

      const updatedSale = this.mapFirebaseSaleToSale(updatedDoc.data() as FirebaseSaleDocument);

      // 🔔 Emitir evento si la venta fue cancelada
      if (updates.status === 'cancelled') {
        eventBus.emit(SystemEvents.SALE_CANCELLED, { sale: updatedSale });
      }

      return updatedSale;
    } catch (error) {
      console.error('Error updating sale:', error);
      throw new Error('No se pudo actualizar la venta');
    }
  }

  // Cancel sale
  async cancelSale(id: string, reason?: string): Promise<void> {
    try {
      const sale = await this.getSaleById(id);
      if (!sale) {
        throw new Error('Venta no encontrada');
      }

      if (sale.status === 'completed') {
        // Restore product stocks
        for (const item of sale.items) {
          const product = await productsService.getProductById(item.productId);
          if (product) {
            await productsService.updateStock(item.productId, product.stock + item.quantity);
          }
        }
      }

      await this.updateSale(id, { 
        status: 'cancelled',
        notes: reason ? `${sale.notes || ''}\nCancelado: ${reason}` : sale.notes
      });
    } catch (error) {
      console.error('Error cancelling sale:', error);
      throw new Error('No se pudo cancelar la venta');
    }
  }

  // Get sales analytics
  async getSalesAnalytics(dateFrom: Date, dateTo: Date): Promise<{
    totalSales: number;
    totalAmount: number;
    averageTicket: number;
    topProducts: { productName: string; quantity: number; revenue: number }[];
    salesByPaymentMethod: { paymentMethod: string; count: number; amount: number }[];
  }> {
    try {
      const sales = await this.getSales({
        dateFrom,
        dateTo,
        status: 'completed'
      });

      const totalSales = sales.length;
      const totalAmount = sales.reduce((sum, sale) => sum + sale.total, 0);
      const averageTicket = totalSales > 0 ? totalAmount / totalSales : 0;

      // Top products
      const productStats = new Map<string, { name: string; quantity: number; revenue: number }>();
      sales.forEach(sale => {
        sale.items.forEach(item => {
          const existing = productStats.get(item.productId) || { name: item.productName, quantity: 0, revenue: 0 };
          existing.quantity += item.quantity;
          existing.revenue += item.totalPrice;
          productStats.set(item.productId, existing);
        });
      });

      const topProducts = Array.from(productStats.values())
        .sort((a, b) => b.revenue - a.revenue)
        .slice(0, 10)
        .map(product => ({
          productName: product.name,
          quantity: product.quantity,
          revenue: product.revenue
        }));

      // Sales by payment method
      const paymentStats = new Map<string, { count: number; amount: number }>();
      sales.forEach(sale => {
        const existing = paymentStats.get(sale.paymentMethod) || { count: 0, amount: 0 };
        existing.count += 1;
        existing.amount += sale.total;
        paymentStats.set(sale.paymentMethod, existing);
      });

      const salesByPaymentMethod = Array.from(paymentStats.entries()).map(([method, stats]) => ({
        paymentMethod: method,
        count: stats.count,
        amount: stats.amount
      }));

      return {
        totalSales,
        totalAmount,
        averageTicket,
        topProducts,
        salesByPaymentMethod
      };
    } catch (error) {
      console.error('Error getting sales analytics:', error);
      throw new Error('No se pudieron obtener las analíticas de ventas');
    }
  }

  // Get today's sales
  async getTodaysSales(): Promise<Sale[]> {
    const today = new Date();
    const startOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const endOfDay = new Date(today.getFullYear(), today.getMonth(), today.getDate(), 23, 59, 59);

    return this.getSales({
      dateFrom: startOfDay,
      dateTo: endOfDay,
      status: 'completed'
    });
  }

  // Real-time listener for sales
  subscribeToSales(callback: (sales: Sale[]) => void, filters?: SaleFilters): () => void {
    const listenerId = `sales_${Date.now()}`;
    
    let salesQuery = query(this.collectionRef, orderBy('date', 'desc'));

    if (filters?.status) {
      salesQuery = query(salesQuery, where('status', '==', filters.status));
    }

    const unsubscribe = onSnapshot(salesQuery, (snapshot) => {
      let sales = snapshot.docs.map(doc => 
        this.mapFirebaseSaleToSale(doc.data() as FirebaseSaleDocument)
      );

      // Apply client-side filters
      if (filters?.dateFrom) {
        sales = sales.filter(sale => sale.date >= filters.dateFrom!);
      }

      if (filters?.dateTo) {
        sales = sales.filter(sale => sale.date <= filters.dateTo!);
      }

      callback(sales);
    }, (error) => {
      console.error('Error in sales subscription:', error);
    });

    this.listeners[listenerId] = unsubscribe;
    
    return () => {
      unsubscribe();
      delete this.listeners[listenerId];
    };
  }

  // Generate receipt number
  private async generateReceiptNumber(): Promise<string> {
    const today = new Date();
    const datePrefix = today.toISOString().slice(0, 10).replace(/-/g, '');
    
    // Get today's sales count for sequential numbering
    const todaysSales = await this.getTodaysSales();
    const sequentialNumber = (todaysSales.length + 1).toString().padStart(4, '0');
    
    return `${datePrefix}-${sequentialNumber}`;
  }

  // Cleanup all listeners
  cleanup(): void {
    Object.values(this.listeners).forEach(unsubscribe => unsubscribe());
    this.listeners = {};
  }

  // Helper method to map Firebase document to Sale
  private mapFirebaseSaleToSale(doc: FirebaseSaleDocument): Sale {
    return {
      id: doc.id,
      customer: doc.customer,
      items: doc.items,
      subtotal: doc.subtotal,
      tax: doc.tax,
      discount: doc.discount,
      total: doc.total,
      paymentMethod: doc.paymentMethod,
      paymentDetails: doc.paymentDetails,
      status: doc.status,
      date: doc.date.toDate(),
      notes: doc.notes,
      employeeId: doc.employeeId,
      employeeName: doc.employeeName,
      receiptNumber: doc.receiptNumber,
      isActive: doc.isActive,
      createdAt: doc.createdAt.toDate(),
      updatedAt: doc.updatedAt.toDate(),
    };
  }
}

export const salesService = new SalesService();
export default salesService;
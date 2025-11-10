/**
 * Servicio de Almacenamiento Offline - Quantum POS
 * Utiliza IndexedDB para almacenar datos localmente durante modo offline
 */

import { openDB, DBSchema, IDBPDatabase } from 'idb';

// Schema de la base de datos
interface OfflineDB extends DBSchema {
  sales: {
    key: string;
    value: {
      id: string;
      data: any;
      timestamp: number;
      synced: boolean;
      attempts: number;
      error?: string;
    };
    indexes: { 'by-synced': boolean; 'by-timestamp': number };
  };
  products: {
    key: string;
    value: {
      id: string;
      data: any;
      lastUpdate: number;
    };
  };
  customers: {
    key: string;
    value: {
      id: string;
      data: any;
      lastUpdate: number;
    };
  };
  operations: {
    key: string;
    value: {
      id: string;
      type: 'create' | 'update' | 'delete';
      collection: string;
      data: any;
      timestamp: number;
      synced: boolean;
      attempts: number;
      error?: string;
    };
    indexes: { 'by-synced': boolean; 'by-timestamp': number };
  };
  metadata: {
    key: string;
    value: {
      key: string;
      value: any;
      lastUpdate: number;
    };
  };
}

export class OfflineStorageService {
  private static instance: OfflineStorageService;
  private db: IDBPDatabase<OfflineDB> | null = null;
  private readonly DB_NAME = 'quantum-pos-offline';
  private readonly DB_VERSION = 1;

  private constructor() {}

  static getInstance(): OfflineStorageService {
    if (!OfflineStorageService.instance) {
      OfflineStorageService.instance = new OfflineStorageService();
    }
    return OfflineStorageService.instance;
  }

  /**
   * Inicializar base de datos IndexedDB
   */
  async initialize(): Promise<void> {
    try {
      this.db = await openDB<OfflineDB>(this.DB_NAME, this.DB_VERSION, {
        upgrade(db) {
          // Store de ventas
          if (!db.objectStoreNames.contains('sales')) {
            const salesStore = db.createObjectStore('sales', { keyPath: 'id' });
            salesStore.createIndex('by-synced', 'synced');
            salesStore.createIndex('by-timestamp', 'timestamp');
          }

          // Store de productos
          if (!db.objectStoreNames.contains('products')) {
            db.createObjectStore('products', { keyPath: 'id' });
          }

          // Store de clientes
          if (!db.objectStoreNames.contains('customers')) {
            db.createObjectStore('customers', { keyPath: 'id' });
          }

          // Store de operaciones pendientes
          if (!db.objectStoreNames.contains('operations')) {
            const opsStore = db.createObjectStore('operations', { keyPath: 'id' });
            opsStore.createIndex('by-synced', 'synced');
            opsStore.createIndex('by-timestamp', 'timestamp');
          }

          // Store de metadata
          if (!db.objectStoreNames.contains('metadata')) {
            db.createObjectStore('metadata', { keyPath: 'key' });
          }
        },
      });

      console.log('✅ Base de datos offline inicializada');
    } catch (error) {
      console.error('❌ Error inicializando base de datos offline:', error);
      throw error;
    }
  }

  /**
   * Verificar si la DB está inicializada
   */
  private ensureInitialized(): void {
    if (!this.db) {
      throw new Error('Base de datos offline no inicializada. Llama a initialize() primero.');
    }
  }

  // ==================== VENTAS ====================

  /**
   * Guardar venta offline
   */
  async saveSale(sale: any): Promise<void> {
    this.ensureInitialized();
    
    const saleRecord = {
      id: sale.id,
      data: sale,
      timestamp: Date.now(),
      synced: false,
      attempts: 0
    };

    await this.db!.put('sales', saleRecord);
    console.log(`💾 Venta ${sale.id} guardada localmente`);
  }

  /**
   * Obtener ventas no sincronizadas
   */
  async getUnsyncedSales(): Promise<any[]> {
    this.ensureInitialized();
    
    const sales = await this.db!.getAllFromIndex('sales', 'by-synced', false);
    return sales.map(s => s.data);
  }

  /**
   * Marcar venta como sincronizada
   */
  async markSaleSynced(saleId: string): Promise<void> {
    this.ensureInitialized();
    
    const sale = await this.db!.get('sales', saleId);
    if (sale) {
      sale.synced = true;
      await this.db!.put('sales', sale);
      console.log(`✅ Venta ${saleId} sincronizada`);
    }
  }

  /**
   * Incrementar intentos de sincronización
   */
  async incrementSaleAttempts(saleId: string, error?: string): Promise<void> {
    this.ensureInitialized();
    
    const sale = await this.db!.get('sales', saleId);
    if (sale) {
      sale.attempts += 1;
      sale.error = error;
      await this.db!.put('sales', sale);
    }
  }

  /**
   * Obtener todas las ventas locales
   */
  async getAllSales(): Promise<any[]> {
    this.ensureInitialized();
    
    const sales = await this.db!.getAll('sales');
    return sales.map(s => s.data);
  }

  /**
   * Limpiar ventas sincronizadas antiguas
   */
  async cleanupSyncedSales(olderThanDays: number = 7): Promise<number> {
    this.ensureInitialized();
    
    const cutoffTime = Date.now() - (olderThanDays * 24 * 60 * 60 * 1000);
    const allSales = await this.db!.getAll('sales');
    
    let deletedCount = 0;
    const tx = this.db!.transaction('sales', 'readwrite');
    
    for (const sale of allSales) {
      if (sale.synced && sale.timestamp < cutoffTime) {
        await tx.store.delete(sale.id);
        deletedCount++;
      }
    }
    
    await tx.done;
    console.log(`🗑️ ${deletedCount} ventas antiguas eliminadas`);
    return deletedCount;
  }

  // ==================== PRODUCTOS ====================

  /**
   * Cachear productos para uso offline
   */
  async cacheProducts(products: any[]): Promise<void> {
    this.ensureInitialized();
    
    const tx = this.db!.transaction('products', 'readwrite');
    
    for (const product of products) {
      await tx.store.put({
        id: product.id,
        data: product,
        lastUpdate: Date.now()
      });
    }
    
    await tx.done;
    console.log(`💾 ${products.length} productos cacheados`);
  }

  /**
   * Obtener producto del cache
   */
  async getProduct(productId: string): Promise<any | null> {
    this.ensureInitialized();
    
    const record = await this.db!.get('products', productId);
    return record ? record.data : null;
  }

  /**
   * Obtener todos los productos cacheados
   */
  async getAllProducts(): Promise<any[]> {
    this.ensureInitialized();
    
    const records = await this.db!.getAll('products');
    return records.map(r => r.data);
  }

  /**
   * Buscar productos en cache
   */
  async searchProducts(query: string): Promise<any[]> {
    this.ensureInitialized();
    
    const allProducts = await this.getAllProducts();
    const lowerQuery = query.toLowerCase();
    
    return allProducts.filter(p => 
      p.name?.toLowerCase().includes(lowerQuery) ||
      p.barcode?.toLowerCase().includes(lowerQuery) ||
      p.sku?.toLowerCase().includes(lowerQuery)
    );
  }

  // ==================== CLIENTES ====================

  /**
   * Cachear clientes
   */
  async cacheCustomers(customers: any[]): Promise<void> {
    this.ensureInitialized();
    
    const tx = this.db!.transaction('customers', 'readwrite');
    
    for (const customer of customers) {
      await tx.store.put({
        id: customer.id,
        data: customer,
        lastUpdate: Date.now()
      });
    }
    
    await tx.done;
    console.log(`💾 ${customers.length} clientes cacheados`);
  }

  /**
   * Obtener cliente del cache
   */
  async getCustomer(customerId: string): Promise<any | null> {
    this.ensureInitialized();
    
    const record = await this.db!.get('customers', customerId);
    return record ? record.data : null;
  }

  /**
   * Obtener todos los clientes cacheados
   */
  async getAllCustomers(): Promise<any[]> {
    this.ensureInitialized();
    
    const records = await this.db!.getAll('customers');
    return records.map(r => r.data);
  }

  // ==================== OPERACIONES PENDIENTES ====================

  /**
   * Agregar operación pendiente
   */
  async addPendingOperation(
    type: 'create' | 'update' | 'delete',
    collection: string,
    data: any
  ): Promise<void> {
    this.ensureInitialized();
    
    const operation = {
      id: `op_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      type,
      collection,
      data,
      timestamp: Date.now(),
      synced: false,
      attempts: 0
    };

    await this.db!.put('operations', operation);
    console.log(`📝 Operación ${type} pendiente agregada para ${collection}`);
  }

  /**
   * Obtener operaciones no sincronizadas
   */
  async getUnsyncedOperations(): Promise<any[]> {
    this.ensureInitialized();
    
    return await this.db!.getAllFromIndex('operations', 'by-synced', false);
  }

  /**
   * Marcar operación como sincronizada
   */
  async markOperationSynced(operationId: string): Promise<void> {
    this.ensureInitialized();
    
    const operation = await this.db!.get('operations', operationId);
    if (operation) {
      operation.synced = true;
      await this.db!.put('operations', operation);
    }
  }

  /**
   * Eliminar operación
   */
  async deleteOperation(operationId: string): Promise<void> {
    this.ensureInitialized();
    
    await this.db!.delete('operations', operationId);
  }

  // ==================== METADATA ====================

  /**
   * Guardar metadata
   */
  async setMetadata(key: string, value: any): Promise<void> {
    this.ensureInitialized();
    
    await this.db!.put('metadata', {
      key,
      value,
      lastUpdate: Date.now()
    });
  }

  /**
   * Obtener metadata
   */
  async getMetadata(key: string): Promise<any | null> {
    this.ensureInitialized();
    
    const record = await this.db!.get('metadata', key);
    return record ? record.value : null;
  }

  /**
   * Obtener estadísticas del almacenamiento
   */
  async getStorageStats(): Promise<{
    totalSales: number;
    unsyncedSales: number;
    cachedProducts: number;
    cachedCustomers: number;
    pendingOperations: number;
  }> {
    this.ensureInitialized();
    
    const allSales = await this.db!.getAll('sales');
    const unsyncedSales = allSales.filter(s => !s.synced);
    const allProducts = await this.db!.getAll('products');
    const allCustomers = await this.db!.getAll('customers');
    const pendingOps = await this.getUnsyncedOperations();

    return {
      totalSales: allSales.length,
      unsyncedSales: unsyncedSales.length,
      cachedProducts: allProducts.length,
      cachedCustomers: allCustomers.length,
      pendingOperations: pendingOps.length
    };
  }

  /**
   * Limpiar toda la base de datos
   */
  async clearAll(): Promise<void> {
    this.ensureInitialized();
    
    const tx = this.db!.transaction(['sales', 'products', 'customers', 'operations', 'metadata'], 'readwrite');
    
    await Promise.all([
      tx.objectStore('sales').clear(),
      tx.objectStore('products').clear(),
      tx.objectStore('customers').clear(),
      tx.objectStore('operations').clear(),
      tx.objectStore('metadata').clear()
    ]);
    
    await tx.done;
    console.log('🗑️ Base de datos offline limpiada');
  }
}

// Exportar instancia singleton
export const offlineStorage = OfflineStorageService.getInstance();

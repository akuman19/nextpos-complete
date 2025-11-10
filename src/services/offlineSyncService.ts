/**
 * Servicio de Sincronización Offline - Quantum POS
 * Maneja la sincronización de datos entre almacenamiento local y Firebase
 */

import { offlineStorage } from './offlineStorageService';
import { salesService } from './salesService';
import { productsService } from './productsService';
import { customersService } from './customersService';

export type ConnectionStatus = 'online' | 'offline' | 'syncing';
export type SyncStatus = 'idle' | 'syncing' | 'success' | 'error';

export interface SyncResult {
  success: boolean;
  syncedSales: number;
  syncedOperations: number;
  errors: string[];
  timestamp: number;
}

export class OfflineSyncService {
  private static instance: OfflineSyncService;
  private connectionStatus: ConnectionStatus = 'online';
  private syncStatus: SyncStatus = 'idle';
  private listeners: Set<(status: ConnectionStatus) => void> = new Set();
  private syncListeners: Set<(status: SyncStatus) => void> = new Set();
  private autoSyncInterval: NodeJS.Timeout | null = null;
  private readonly AUTO_SYNC_INTERVAL = 30000; // 30 segundos
  private readonly MAX_SYNC_ATTEMPTS = 3;

  private constructor() {
    this.initializeConnectionMonitoring();
  }

  static getInstance(): OfflineSyncService {
    if (!OfflineSyncService.instance) {
      OfflineSyncService.instance = new OfflineSyncService();
    }
    return OfflineSyncService.instance;
  }

  /**
   * Inicializar monitoreo de conexión
   */
  private initializeConnectionMonitoring(): void {
    // Detectar estado inicial
    this.connectionStatus = navigator.onLine ? 'online' : 'offline';

    // Escuchar cambios de conexión
    window.addEventListener('online', () => {
      console.log('🌐 Conexión restaurada');
      this.setConnectionStatus('online');
      this.syncWhenOnline();
    });

    window.addEventListener('offline', () => {
      console.log('📡 Sin conexión - modo offline activado');
      this.setConnectionStatus('offline');
    });

    // Auto-sincronización periódica
    this.startAutoSync();

    console.log(`📡 Monitoreo de conexión inicializado (${this.connectionStatus})`);
  }

  /**
   * Cambiar estado de conexión
   */
  private setConnectionStatus(status: ConnectionStatus): void {
    if (this.connectionStatus !== status) {
      this.connectionStatus = status;
      this.notifyListeners();
    }
  }

  /**
   * Cambiar estado de sincronización
   */
  private setSyncStatus(status: SyncStatus): void {
    if (this.syncStatus !== status) {
      this.syncStatus = status;
      this.notifySyncListeners();
    }
  }

  /**
   * Obtener estado de conexión actual
   */
  getConnectionStatus(): ConnectionStatus {
    return this.connectionStatus;
  }

  /**
   * Verificar si está online
   */
  isOnline(): boolean {
    return this.connectionStatus === 'online';
  }

  /**
   * Verificar si está offline
   */
  isOffline(): boolean {
    return this.connectionStatus === 'offline';
  }

  /**
   * Suscribirse a cambios de conexión
   */
  onConnectionChange(callback: (status: ConnectionStatus) => void): () => void {
    this.listeners.add(callback);
    callback(this.connectionStatus); // Notificar estado actual
    
    // Retornar función para cancelar suscripción
    return () => {
      this.listeners.delete(callback);
    };
  }

  /**
   * Suscribirse a cambios de sincronización
   */
  onSyncStatusChange(callback: (status: SyncStatus) => void): () => void {
    this.syncListeners.add(callback);
    callback(this.syncStatus); // Notificar estado actual
    
    return () => {
      this.syncListeners.delete(callback);
    };
  }

  /**
   * Notificar a listeners de conexión
   */
  private notifyListeners(): void {
    this.listeners.forEach(callback => callback(this.connectionStatus));
  }

  /**
   * Notificar a listeners de sincronización
   */
  private notifySyncListeners(): void {
    this.syncListeners.forEach(callback => callback(this.syncStatus));
  }

  /**
   * Iniciar sincronización automática periódica
   */
  private startAutoSync(): void {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
    }

    this.autoSyncInterval = setInterval(() => {
      if (this.isOnline() && this.syncStatus !== 'syncing') {
        this.syncWhenOnline();
      }
    }, this.AUTO_SYNC_INTERVAL);
  }

  /**
   * Detener sincronización automática
   */
  stopAutoSync(): void {
    if (this.autoSyncInterval) {
      clearInterval(this.autoSyncInterval);
      this.autoSyncInterval = null;
    }
  }

  /**
   * Sincronizar cuando esté online
   */
  async syncWhenOnline(): Promise<SyncResult> {
    if (!this.isOnline()) {
      console.log('⏸️ Sin conexión - sincronización pospuesta');
      return {
        success: false,
        syncedSales: 0,
        syncedOperations: 0,
        errors: ['Sin conexión a internet'],
        timestamp: Date.now()
      };
    }

    if (this.syncStatus === 'syncing') {
      console.log('⏸️ Ya hay una sincronización en curso');
      return {
        success: false,
        syncedSales: 0,
        syncedOperations: 0,
        errors: ['Sincronización en curso'],
        timestamp: Date.now()
      };
    }

    return await this.performSync();
  }

  /**
   * Realizar sincronización
   */
  private async performSync(): Promise<SyncResult> {
    console.log('🔄 Iniciando sincronización...');
    this.setSyncStatus('syncing');
    this.setConnectionStatus('syncing');

    const result: SyncResult = {
      success: true,
      syncedSales: 0,
      syncedOperations: 0,
      errors: [],
      timestamp: Date.now()
    };

    try {
      // 1. Sincronizar ventas pendientes
      const salesResult = await this.syncSales();
      result.syncedSales = salesResult.synced;
      result.errors.push(...salesResult.errors);

      // 2. Sincronizar operaciones pendientes
      const opsResult = await this.syncOperations();
      result.syncedOperations = opsResult.synced;
      result.errors.push(...opsResult.errors);

      // 3. Actualizar cache de productos
      await this.updateProductCache();

      // 4. Actualizar cache de clientes
      await this.updateCustomerCache();

      // 5. Limpiar datos antiguos
      await offlineStorage.cleanupSyncedSales(7);

      result.success = result.errors.length === 0;
      
      if (result.success) {
        console.log(`✅ Sincronización completada: ${result.syncedSales} ventas, ${result.syncedOperations} operaciones`);
        this.setSyncStatus('success');
      } else {
        console.warn(`⚠️ Sincronización completada con errores:`, result.errors);
        this.setSyncStatus('error');
      }

    } catch (error: any) {
      console.error('❌ Error en sincronización:', error);
      result.success = false;
      result.errors.push(error.message);
      this.setSyncStatus('error');
    } finally {
      this.setConnectionStatus('online');
      setTimeout(() => this.setSyncStatus('idle'), 2000);
    }

    return result;
  }

  /**
   * Sincronizar ventas pendientes
   */
  private async syncSales(): Promise<{ synced: number; errors: string[] }> {
    const unsyncedSales = await offlineStorage.getUnsyncedSales();
    const result = { synced: 0, errors: [] as string[] };

    for (const sale of unsyncedSales) {
      try {
        // Verificar si la venta ya existe en Firestore
        const existingSale = await salesService.getSaleById(sale.id);
        
        if (existingSale) {
          // La venta ya existe, marcarla como sincronizada
          await offlineStorage.markSaleSynced(sale.id);
          result.synced++;
        } else {
          // Crear venta en Firestore
          await salesService.createSaleDirectly(sale);
          await offlineStorage.markSaleSynced(sale.id);
          result.synced++;
          console.log(`✅ Venta ${sale.id} sincronizada`);
        }
      } catch (error: any) {
        console.error(`❌ Error sincronizando venta ${sale.id}:`, error);
        result.errors.push(`Venta ${sale.id}: ${error.message}`);
        await offlineStorage.incrementSaleAttempts(sale.id, error.message);
      }
    }

    return result;
  }

  /**
   * Sincronizar operaciones pendientes
   */
  private async syncOperations(): Promise<{ synced: number; errors: string[] }> {
    const unsyncedOps = await offlineStorage.getUnsyncedOperations();
    const result = { synced: 0, errors: [] as string[] };

    for (const operation of unsyncedOps) {
      try {
        // Ejecutar operación según el tipo
        switch (operation.collection) {
          case 'products':
            await this.syncProductOperation(operation);
            break;
          case 'customers':
            await this.syncCustomerOperation(operation);
            break;
          default:
            console.warn(`Colección desconocida: ${operation.collection}`);
        }

        await offlineStorage.markOperationSynced(operation.id);
        result.synced++;
        console.log(`✅ Operación ${operation.id} sincronizada`);
      } catch (error: any) {
        console.error(`❌ Error sincronizando operación ${operation.id}:`, error);
        result.errors.push(`Operación ${operation.id}: ${error.message}`);
      }
    }

    return result;
  }

  /**
   * Sincronizar operación de producto
   */
  private async syncProductOperation(operation: any): Promise<void> {
    switch (operation.type) {
      case 'create':
        await productsService.addProduct(operation.data);
        break;
      case 'update':
        await productsService.updateProduct(operation.data.id, operation.data);
        break;
      case 'delete':
        await productsService.deleteProduct(operation.data.id);
        break;
    }
  }

  /**
   * Sincronizar operación de cliente
   */
  private async syncCustomerOperation(operation: any): Promise<void> {
    switch (operation.type) {
      case 'create':
        await customersService.addCustomer(operation.data);
        break;
      case 'update':
        await customersService.updateCustomer(operation.data.id, operation.data);
        break;
      case 'delete':
        await customersService.deleteCustomer(operation.data.id);
        break;
    }
  }

  /**
   * Actualizar cache de productos
   */
  private async updateProductCache(): Promise<void> {
    try {
      const products = await productsService.getAllProducts();
      await offlineStorage.cacheProducts(products);
      console.log(`💾 Cache de productos actualizado (${products.length} productos)`);
    } catch (error) {
      console.error('Error actualizando cache de productos:', error);
    }
  }

  /**
   * Actualizar cache de clientes
   */
  private async updateCustomerCache(): Promise<void> {
    try {
      const customers = await customersService.getAllCustomers();
      await offlineStorage.cacheCustomers(customers);
      console.log(`💾 Cache de clientes actualizado (${customers.length} clientes)`);
    } catch (error) {
      console.error('Error actualizando cache de clientes:', error);
    }
  }

  /**
   * Forzar sincronización manual
   */
  async forceSyncAsync(): Promise<SyncResult> {
    return await this.syncWhenOnline();
  }

  /**
   * Obtener estadísticas de sincronización
   */
  async getSyncStats(): Promise<{
    pendingSales: number;
    pendingOperations: number;
    lastSyncTime: number | null;
    connectionStatus: ConnectionStatus;
    syncStatus: SyncStatus;
  }> {
    const stats = await offlineStorage.getStorageStats();
    const lastSync = await offlineStorage.getMetadata('lastSyncTime');

    return {
      pendingSales: stats.unsyncedSales,
      pendingOperations: stats.pendingOperations,
      lastSyncTime: lastSync,
      connectionStatus: this.connectionStatus,
      syncStatus: this.syncStatus
    };
  }

  /**
   * Guardar timestamp de última sincronización
   */
  private async saveLastSyncTime(): Promise<void> {
    await offlineStorage.setMetadata('lastSyncTime', Date.now());
  }
}

// Exportar instancia singleton
export const offlineSyncService = OfflineSyncService.getInstance();

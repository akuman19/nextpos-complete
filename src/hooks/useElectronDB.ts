/**
 * Hook para usar la base de datos SQLite de Electron
 * Proporciona acceso a la base de datos local desde React
 */

import { useState, useEffect, useCallback } from 'react';

// Verificar si estamos en Electron
const isElectron = typeof window !== 'undefined' && window.electronAPI;

// Tipos
interface Sale {
  id: string;
  customerId?: string;
  employeeId?: string;
  items: any[];
  subtotal: number;
  tax?: number;
  discount?: number;
  tip?: {
    amount: number;
    type: string;
    percentage?: number;
  };
  total: number;
  paymentMethod: string;
  paymentStatus?: string;
  notes?: string;
}

interface Product {
  id: string;
  name: string;
  description?: string;
  sku?: string;
  barcode?: string;
  price: number;
  cost?: number;
  stock?: number;
  category?: string;
  imageUrl?: string;
  active?: boolean;
}

interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  notes?: string;
  totalPurchases?: number;
  lastPurchaseDate?: string;
}

interface Tip {
  id: string;
  saleId: string;
  amount: number;
  tipType: string;
  percentage?: number;
  employeeId?: string;
  paymentMethod?: string;
}

interface SyncQueueItem {
  id: number;
  operation: string;
  tableName: string;
  recordId: string;
  data: any;
  synced: boolean;
  attempts: number;
  error?: string;
  createdAt: string;
}

interface DatabaseStats {
  sales: { count: number };
  unsyncedSales: { count: number };
  products: { count: number };
  customers: { count: number };
  syncQueue: { count: number };
  dbSize: { bytes: number; mb: string };
}

/**
 * Hook principal para la base de datos Electron
 */
export const useElectronDB = () => {
  const [isAvailable, setIsAvailable] = useState(false);
  const [stats, setStats] = useState<DatabaseStats | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setIsAvailable(!!isElectron);
  }, []);

  // Ventas
  const createSale = useCallback(async (sale: Sale) => {
    if (!isElectron) {
      throw new Error('La base de datos SQLite solo está disponible en Electron');
    }

    try {
      setLoading(true);
      setError(null);
      const result = await window.electronAPI.db.sales.create(sale);
      return result;
    } catch (err: any) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const getUnsyncedSales = useCallback(async () => {
    if (!isElectron) return [];

    try {
      setLoading(true);
      setError(null);
      const sales = await window.electronAPI.db.sales.getUnsynced();
      return sales;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const markSaleSynced = useCallback(async (saleId: string) => {
    if (!isElectron) return false;

    try {
      const result = await window.electronAPI.db.sales.markSynced(saleId);
      return result;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, []);

  const getSalesByDateRange = useCallback(async (startDate: string, endDate: string) => {
    if (!isElectron) return [];

    try {
      setLoading(true);
      setError(null);
      const sales = await window.electronAPI.db.sales.getByDateRange(startDate, endDate);
      return sales;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const getDailySalesStats = useCallback(async (date?: string) => {
    if (!isElectron) return null;

    try {
      const stats = await window.electronAPI.db.sales.getDailyStats(date);
      return stats;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, []);

  // Productos
  const cacheProducts = useCallback(async (products: Product[]) => {
    if (!isElectron) return 0;

    try {
      const count = await window.electronAPI.db.products.cache(products);
      return count;
    } catch (err: any) {
      setError(err.message);
      return 0;
    }
  }, []);

  const findProductByBarcode = useCallback(async (barcode: string) => {
    if (!isElectron) return null;

    try {
      const product = await window.electronAPI.db.products.findByBarcode(barcode);
      return product;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, []);

  const searchProducts = useCallback(async (query: string) => {
    if (!isElectron) return [];

    try {
      setLoading(true);
      const products = await window.electronAPI.db.products.search(query);
      return products;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  const getAllActiveProducts = useCallback(async () => {
    if (!isElectron) return [];

    try {
      setLoading(true);
      const products = await window.electronAPI.db.products.getAllActive();
      return products;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Clientes
  const cacheCustomers = useCallback(async (customers: Customer[]) => {
    if (!isElectron) return 0;

    try {
      const count = await window.electronAPI.db.customers.cache(customers);
      return count;
    } catch (err: any) {
      setError(err.message);
      return 0;
    }
  }, []);

  const searchCustomers = useCallback(async (query: string) => {
    if (!isElectron) return [];

    try {
      setLoading(true);
      const customers = await window.electronAPI.db.customers.search(query);
      return customers;
    } catch (err: any) {
      setError(err.message);
      return [];
    } finally {
      setLoading(false);
    }
  }, []);

  // Cola de sincronización
  const addToSyncQueue = useCallback(async (
    operation: string,
    tableName: string,
    recordId: string,
    data: any
  ) => {
    if (!isElectron) return null;

    try {
      const id = await window.electronAPI.db.syncQueue.add(operation, tableName, recordId, data);
      return id;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, []);

  const getSyncQueue = useCallback(async () => {
    if (!isElectron) return [];

    try {
      const queue = await window.electronAPI.db.syncQueue.get();
      return queue as SyncQueueItem[];
    } catch (err: any) {
      setError(err.message);
      return [];
    }
  }, []);

  const markSyncQueueItemSynced = useCallback(async (id: number) => {
    if (!isElectron) return false;

    try {
      const result = await window.electronAPI.db.syncQueue.markSynced(id);
      return result;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, []);

  // Propinas
  const recordTip = useCallback(async (tip: Tip) => {
    if (!isElectron) return false;

    try {
      const result = await window.electronAPI.db.tips.record(tip);
      return result;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, []);

  const getEmployeeTips = useCallback(async (
    employeeId: string,
    startDate: string,
    endDate: string
  ) => {
    if (!isElectron) return [];

    try {
      const tips = await window.electronAPI.db.tips.getByEmployee(employeeId, startDate, endDate);
      return tips;
    } catch (err: any) {
      setError(err.message);
      return [];
    }
  }, []);

  // Configuración
  const setSetting = useCallback(async (key: string, value: any) => {
    if (!isElectron) return false;

    try {
      const result = await window.electronAPI.db.settings.set(key, value);
      return result;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, []);

  const getSetting = useCallback(async (key: string) => {
    if (!isElectron) return null;

    try {
      const value = await window.electronAPI.db.settings.get(key);
      return value;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, []);

  // Utilidades
  const getStats = useCallback(async () => {
    if (!isElectron) return null;

    try {
      const dbStats = await window.electronAPI.db.utils.getStats();
      setStats(dbStats);
      return dbStats;
    } catch (err: any) {
      setError(err.message);
      return null;
    }
  }, []);

  const backup = useCallback(async (backupPath: string) => {
    if (!isElectron) return false;

    try {
      const result = await window.electronAPI.db.utils.backup(backupPath);
      return result;
    } catch (err: any) {
      setError(err.message);
      return false;
    }
  }, []);

  // Actualizar estadísticas periódicamente
  useEffect(() => {
    if (!isAvailable) return;

    getStats();
    const interval = setInterval(getStats, 60000); // Cada minuto

    return () => clearInterval(interval);
  }, [isAvailable, getStats]);

  return {
    isAvailable,
    loading,
    error,
    stats,

    // Ventas
    createSale,
    getUnsyncedSales,
    markSaleSynced,
    getSalesByDateRange,
    getDailySalesStats,

    // Productos
    cacheProducts,
    findProductByBarcode,
    searchProducts,
    getAllActiveProducts,

    // Clientes
    cacheCustomers,
    searchCustomers,

    // Cola de sincronización
    addToSyncQueue,
    getSyncQueue,
    markSyncQueueItemSynced,

    // Propinas
    recordTip,
    getEmployeeTips,

    // Configuración
    setSetting,
    getSetting,

    // Utilidades
    getStats,
    backup
  };
};

// Exportar tipos
export type {
  Sale,
  Product,
  Customer,
  Tip,
  SyncQueueItem,
  DatabaseStats
};

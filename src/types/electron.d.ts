/**
 * Definiciones de tipos para la API de Electron
 */

interface ElectronAPI {
  // Información de la aplicación
  getAppPath: () => Promise<string>;
  getAppVersion: () => Promise<string>;
  platform: string;

  // Selección de carpetas
  selectFolder?: () => Promise<string | null>;

  // Impresoras
  printer?: {
    list: () => Promise<Array<{ name: string; displayName: string; isDefault: boolean }>>;
    printTicket: (ticketData: any) => Promise<{ success: boolean; error?: string }>;
  };

  // Base de datos
  db: {
    sales: {
      create: (sale: any) => Promise<boolean>;
      getUnsynced: () => Promise<any[]>;
      markSynced: (saleId: string) => Promise<boolean>;
      getByDateRange: (startDate: string, endDate: string) => Promise<any[]>;
      getDailyStats: (date?: string) => Promise<any>;
    };

    products: {
      cache: (products: any[]) => Promise<number>;
      findByBarcode: (barcode: string) => Promise<any>;
      search: (query: string) => Promise<any[]>;
      getAllActive: () => Promise<any[]>;
    };

    customers: {
      cache: (customers: any[]) => Promise<number>;
      search: (query: string) => Promise<any[]>;
    };

    syncQueue: {
      add: (operation: string, tableName: string, recordId: string, data: any) => Promise<number>;
      get: () => Promise<any[]>;
      markSynced: (id: number) => Promise<boolean>;
    };

    tips: {
      record: (tip: any) => Promise<boolean>;
      getByEmployee: (employeeId: string, startDate: string, endDate: string) => Promise<any[]>;
    };

    settings: {
      set: (key: string, value: any) => Promise<boolean>;
      get: (key: string) => Promise<any>;
    };

    securityQuestions: {
      save: (userId: string, questions: any[]) => Promise<boolean>;
      getByUserId: (userId: string) => Promise<any[]>;
      has: (userId: string) => Promise<boolean>;
      delete: (userId: string) => Promise<boolean>;
      count: (userId: string) => Promise<number>;
    };

    users: {
      getAll: () => Promise<any[]>;
      getById: (userId: string) => Promise<any>;
      getByUid: (uid: string) => Promise<any>;
      getByEmail: (email: string) => Promise<any>;
      save: (userData: any) => Promise<any>;
      update: (userId: string, updates: any) => Promise<boolean>;
      delete: (userId: string) => Promise<boolean>;
      search: (searchTerm: string) => Promise<any[]>;
      getByRole: (role: string) => Promise<any[]>;
      getActive: () => Promise<any[]>;
      authenticate: (email: string, password: string) => Promise<any>;
      changePassword: (userId: string, newPassword: string) => Promise<boolean>;
    };

    utils: {
      getStats: () => Promise<any>;
      getDetailedStats: () => Promise<any>;
      backup: (backupPath: string) => Promise<boolean>;
      clearAllData: (options?: { keepUsers?: boolean; keepSettings?: boolean }) => Promise<{ success: boolean; message: string }>;
      optimizeDatabase: () => Promise<{ success: boolean; message: string; duration?: number }>;
      verifyIntegrity: () => Promise<{ status: string; issues: number; details: string[]; integrityCheck: string; foreignKeyViolations: number }>;
      cleanupOldData: (daysToKeep?: number) => Promise<{ success: boolean; message: string; deletedCount?: number }>;
      clearCache: () => Promise<{ success: boolean; message: string }>;
    };
  };
}

// Extender el objeto Window
declare global {
  interface Window {
    electronAPI: ElectronAPI;
  }
}

export {};

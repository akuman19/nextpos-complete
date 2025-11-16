const { contextBridge, ipcRenderer } = require('electron');

// Manejar errores de IPC de forma más robusta
const safeInvoke = (channel, ...args) => {
  return ipcRenderer.invoke(channel, ...args).catch((error) => {
    console.error(`Error en IPC ${channel}:`, error);
    // Emitir evento de error para que el frontend lo maneje
    window.dispatchEvent(new CustomEvent('electron:error', {
      detail: {
        channel,
        error: error.message || 'Error desconocido',
        code: error.code
      }
    }));
    throw error;
  });
};

// Exponer APIs seguras al contexto del renderizador
contextBridge.exposeInMainWorld('electronAPI', {
  // Información de la aplicación
  getAppPath: () => safeInvoke('get-app-path'),
  getAppVersion: () => safeInvoke('get-app-version'),
  platform: process.platform,

  // Logs de errores
  errorLogs: {
    getRecent: (limit) => safeInvoke('error-logs:get-recent', limit),
    getLogDir: () => safeInvoke('error-logs:get-log-dir')
  },

  // Selección de carpetas
  selectFolder: () => safeInvoke('select-folder'),

  // Impresoras
  printer: {
    list: () => safeInvoke('printer:list'),
    printTicket: (ticketData) => safeInvoke('printer:print-ticket', ticketData)
  },

  // Base de datos - Ventas
  db: {
    sales: {
      create: (sale) => safeInvoke('db:create-sale', sale),
      getUnsynced: () => safeInvoke('db:get-unsynced-sales'),
      markSynced: (saleId) => safeInvoke('db:mark-sale-synced', saleId),
      getByDateRange: (startDate, endDate) => safeInvoke('db:get-sales-by-date-range', startDate, endDate),
      getDailyStats: (date) => safeInvoke('db:get-daily-sales-stats', date)
    },

    // Productos
    products: {
      cache: (products) => safeInvoke('db:cache-products', products),
      findByBarcode: (barcode) => safeInvoke('db:find-product-by-barcode', barcode),
      search: (query) => safeInvoke('db:search-products', query),
      getAllActive: () => safeInvoke('db:get-all-active-products')
    },

    // Clientes
    customers: {
      cache: (customers) => safeInvoke('db:cache-customers', customers),
      search: (query) => safeInvoke('db:search-customers', query)
    },

    // Cola de sincronización
    syncQueue: {
      add: (operation, tableName, recordId, data) => safeInvoke('db:add-to-sync-queue', operation, tableName, recordId, data),
      get: () => safeInvoke('db:get-sync-queue'),
      markSynced: (id) => safeInvoke('db:mark-sync-queue-item-synced', id)
    },

    // Propinas
    tips: {
      record: (tip) => safeInvoke('db:record-tip', tip),
      getByEmployee: (employeeId, startDate, endDate) => safeInvoke('db:get-employee-tips', employeeId, startDate, endDate)
    },

    // Configuración
    settings: {
      set: (key, value) => safeInvoke('db:set-setting', key, value),
      get: (key) => safeInvoke('db:get-setting', key)
    },

    // Preguntas de seguridad
    securityQuestions: {
      save: (userId, questions) => safeInvoke('db:security-questions:save', userId, questions),
      getByUserId: (userId) => safeInvoke('db:security-questions:get', userId),
      has: (userId) => safeInvoke('db:security-questions:has', userId),
      delete: (userId) => safeInvoke('db:security-questions:delete', userId),
      count: (userId) => safeInvoke('db:security-questions:count', userId)
    },

    // Usuarios
    users: {
      getAll: () => safeInvoke('db:users:getAll'),
      getById: (userId) => safeInvoke('db:users:getById', userId),
      getByUid: (uid) => safeInvoke('db:users:getByUid', uid),
      getByEmail: (email) => safeInvoke('db:users:getByEmail', email),
      save: (userData) => safeInvoke('db:users:save', userData),
      update: (userId, updates) => safeInvoke('db:users:update', userId, updates),
      delete: (userId) => safeInvoke('db:users:delete', userId),
      search: (searchTerm) => safeInvoke('db:users:search', searchTerm),
      getByRole: (role) => safeInvoke('db:users:getByRole', role),
      getActive: () => safeInvoke('db:users:getActive'),
      authenticate: (email, password) => safeInvoke('db:users:authenticate', email, password),
      changePassword: (userId, newPassword) => safeInvoke('db:users:changePassword', userId, newPassword)
    },

    // Utilidades
    utils: {
      getStats: () => safeInvoke('db:get-stats'),
      getDetailedStats: () => safeInvoke('db:get-detailed-stats'),
      backup: (backupPath) => safeInvoke('db:backup', backupPath),
      clearAllData: (options) => safeInvoke('db:clear-all-data', options),
      optimizeDatabase: () => safeInvoke('db:optimize-database'),
      verifyIntegrity: () => safeInvoke('db:verify-integrity'),
      cleanupOldData: (daysToKeep) => safeInvoke('db:cleanup-old-data', daysToKeep),
      clearCache: () => safeInvoke('db:clear-cache')
    }
  }
});

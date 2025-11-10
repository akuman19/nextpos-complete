const { contextBridge, ipcRenderer } = require('electron');

// Exponer APIs seguras al contexto del renderizador
contextBridge.exposeInMainWorld('electronAPI', {
  // Información de la aplicación
  getAppPath: () => ipcRenderer.invoke('get-app-path'),
  getAppVersion: () => ipcRenderer.invoke('get-app-version'),
  platform: process.platform,

  // Selección de carpetas
  selectFolder: () => ipcRenderer.invoke('select-folder'),

  // Impresoras
  printer: {
    list: () => ipcRenderer.invoke('printer:list'),
    printTicket: (ticketData) => ipcRenderer.invoke('printer:print-ticket', ticketData)
  },

  // Base de datos - Ventas
  db: {
    sales: {
      create: (sale) => ipcRenderer.invoke('db:create-sale', sale),
      getUnsynced: () => ipcRenderer.invoke('db:get-unsynced-sales'),
      markSynced: (saleId) => ipcRenderer.invoke('db:mark-sale-synced', saleId),
      getByDateRange: (startDate, endDate) => ipcRenderer.invoke('db:get-sales-by-date-range', startDate, endDate),
      getDailyStats: (date) => ipcRenderer.invoke('db:get-daily-sales-stats', date)
    },

    // Productos
    products: {
      cache: (products) => ipcRenderer.invoke('db:cache-products', products),
      findByBarcode: (barcode) => ipcRenderer.invoke('db:find-product-by-barcode', barcode),
      search: (query) => ipcRenderer.invoke('db:search-products', query),
      getAllActive: () => ipcRenderer.invoke('db:get-all-active-products')
    },

    // Clientes
    customers: {
      cache: (customers) => ipcRenderer.invoke('db:cache-customers', customers),
      search: (query) => ipcRenderer.invoke('db:search-customers', query)
    },

    // Cola de sincronización
    syncQueue: {
      add: (operation, tableName, recordId, data) => ipcRenderer.invoke('db:add-to-sync-queue', operation, tableName, recordId, data),
      get: () => ipcRenderer.invoke('db:get-sync-queue'),
      markSynced: (id) => ipcRenderer.invoke('db:mark-sync-queue-item-synced', id)
    },

    // Propinas
    tips: {
      record: (tip) => ipcRenderer.invoke('db:record-tip', tip),
      getByEmployee: (employeeId, startDate, endDate) => ipcRenderer.invoke('db:get-employee-tips', employeeId, startDate, endDate)
    },

    // Configuración
    settings: {
      set: (key, value) => ipcRenderer.invoke('db:set-setting', key, value),
      get: (key) => ipcRenderer.invoke('db:get-setting', key)
    },

    // Preguntas de seguridad
    securityQuestions: {
      save: (userId, questions) => ipcRenderer.invoke('db:security-questions:save', userId, questions),
      getByUserId: (userId) => ipcRenderer.invoke('db:security-questions:get', userId),
      has: (userId) => ipcRenderer.invoke('db:security-questions:has', userId),
      delete: (userId) => ipcRenderer.invoke('db:security-questions:delete', userId),
      count: (userId) => ipcRenderer.invoke('db:security-questions:count', userId)
    },

    // Usuarios
    users: {
      getAll: () => ipcRenderer.invoke('db:users:getAll'),
      getById: (userId) => ipcRenderer.invoke('db:users:getById', userId),
      getByUid: (uid) => ipcRenderer.invoke('db:users:getByUid', uid),
      getByEmail: (email) => ipcRenderer.invoke('db:users:getByEmail', email),
      save: (userData) => ipcRenderer.invoke('db:users:save', userData),
      update: (userId, updates) => ipcRenderer.invoke('db:users:update', userId, updates),
      delete: (userId) => ipcRenderer.invoke('db:users:delete', userId),
      search: (searchTerm) => ipcRenderer.invoke('db:users:search', searchTerm),
      getByRole: (role) => ipcRenderer.invoke('db:users:getByRole', role),
      getActive: () => ipcRenderer.invoke('db:users:getActive'),
      authenticate: (email, password) => ipcRenderer.invoke('db:users:authenticate', email, password),
      changePassword: (userId, newPassword) => ipcRenderer.invoke('db:users:changePassword', userId, newPassword)
    },

    // Utilidades
    utils: {
      getStats: () => ipcRenderer.invoke('db:get-stats'),
      backup: (backupPath) => ipcRenderer.invoke('db:backup', backupPath)
    }
  }
});

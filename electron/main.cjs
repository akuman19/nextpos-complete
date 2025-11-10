const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('path');
const electronDB = require('./database.cjs');
const { cleanupDevelopmentData } = require('./cleanup.cjs');
const isDev = process.env.NODE_ENV === 'development';

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1024,
    minHeight: 768,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, 'preload.cjs'),
      // Desactivar cache en producción
      cache: isDev,
      // Desactivar devTools en producción
      devTools: isDev
    },
    icon: path.join(__dirname, '../public/nextpos-icon.ico'),
    title: 'NextPOS',
    backgroundColor: '#ffffff',
    show: false
  });

  // Mostrar ventana cuando esté lista
  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
  });

  // Desactivar menú contextual (clic derecho)
  mainWindow.webContents.on('context-menu', (e) => {
    e.preventDefault();
  });

  // Bloquear atajos de teclado de desarrollador en producción
  if (!isDev) {
    mainWindow.webContents.on('before-input-event', (event, input) => {
      // Bloquear DevTools (F12, Ctrl+Shift+I, Ctrl+Shift+J, Ctrl+Shift+C)
      if (input.key === 'F12' ||
          (input.control && input.shift && input.key === 'I') ||
          (input.control && input.shift && input.key === 'J') ||
          (input.control && input.shift && input.key === 'C')) {
        event.preventDefault();
      }
      
      // Bloquear Ctrl+R (recargar) y F5 en producción
      if ((input.control && input.key === 'r') || input.key === 'F5') {
        event.preventDefault();
      }
    });
  }

  // Cargar la aplicación
  if (isDev) {
    mainWindow.loadURL('http://localhost:5173');
    // DevTools desactivado
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'));
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  // Remover menú de la aplicación
  const { Menu } = require('electron');
  Menu.setApplicationMenu(null);
}

// Manejar protocolo de archivo único en Windows
const gotTheLock = app.requestSingleInstanceLock();

if (!gotTheLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(() => {
    // Limpiar datos de desarrollo en producción
    if (!isDev) {
      cleanupDevelopmentData();
    }
    
    // Configurar session para modo producción
    const ses = session.defaultSession;
    
    if (!isDev) {
      // Limpiar cache y storage en producción
      ses.clearCache();
      ses.clearStorageData({
        storages: ['localstorage', 'sessionstorage', 'indexdb', 'websql']
      });
      
      // Desactivar localStorage en favor de SQLite
      ses.webRequest.onBeforeRequest((details, callback) => {
        if (details.url.includes('localstorage')) {
          callback({ cancel: false });
        } else {
          callback({});
        }
      });
    }
    
    // Inicializar base de datos SQLite
    try {
      electronDB.initialize();
      console.log('✅ Base de datos SQLite inicializada');
    } catch (error) {
      console.error('❌ Error inicializando base de datos:', error);
    }
    
    createWindow();
  });
}

app.on('window-all-closed', () => {
  // Cerrar base de datos
  electronDB.close();
  
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.on('before-quit', () => {
  // Cerrar base de datos antes de salir
  electronDB.close();
});

// ==================== IPC HANDLERS - APLICACIÓN ====================

ipcMain.handle('get-app-path', () => {
  return app.getPath('userData');
});

ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

// ==================== IPC HANDLERS - BASE DE DATOS ====================

// Ventas
ipcMain.handle('db:create-sale', async (event, sale) => {
  try {
    return electronDB.createSale(sale);
  } catch (error) {
    console.error('Error creando venta:', error);
    throw error;
  }
});

ipcMain.handle('db:get-unsynced-sales', async () => {
  try {
    return electronDB.getUnsyncedSales();
  } catch (error) {
    console.error('Error obteniendo ventas sin sincronizar:', error);
    throw error;
  }
});

ipcMain.handle('db:mark-sale-synced', async (event, saleId) => {
  try {
    return electronDB.markSaleSynced(saleId);
  } catch (error) {
    console.error('Error marcando venta como sincronizada:', error);
    throw error;
  }
});

ipcMain.handle('db:get-sales-by-date-range', async (event, startDate, endDate) => {
  try {
    return electronDB.getSalesByDateRange(startDate, endDate);
  } catch (error) {
    console.error('Error obteniendo ventas por rango de fecha:', error);
    throw error;
  }
});

ipcMain.handle('db:get-daily-sales-stats', async (event, date) => {
  try {
    return electronDB.getDailySalesStats(date);
  } catch (error) {
    console.error('Error obteniendo estadísticas de ventas:', error);
    throw error;
  }
});

// Productos
ipcMain.handle('db:cache-products', async (event, products) => {
  try {
    return electronDB.cacheProducts(products);
  } catch (error) {
    console.error('Error cacheando productos:', error);
    throw error;
  }
});

ipcMain.handle('db:find-product-by-barcode', async (event, barcode) => {
  try {
    return electronDB.findProductByBarcode(barcode);
  } catch (error) {
    console.error('Error buscando producto por código de barras:', error);
    throw error;
  }
});

ipcMain.handle('db:search-products', async (event, query) => {
  try {
    return electronDB.searchProducts(query);
  } catch (error) {
    console.error('Error buscando productos:', error);
    throw error;
  }
});

ipcMain.handle('db:get-all-active-products', async () => {
  try {
    return electronDB.getAllActiveProducts();
  } catch (error) {
    console.error('Error obteniendo productos activos:', error);
    throw error;
  }
});

// Clientes
ipcMain.handle('db:cache-customers', async (event, customers) => {
  try {
    return electronDB.cacheCustomers(customers);
  } catch (error) {
    console.error('Error cacheando clientes:', error);
    throw error;
  }
});

ipcMain.handle('db:search-customers', async (event, query) => {
  try {
    return electronDB.searchCustomers(query);
  } catch (error) {
    console.error('Error buscando clientes:', error);
    throw error;
  }
});

// Cola de sincronización
ipcMain.handle('db:add-to-sync-queue', async (event, operation, tableName, recordId, data) => {
  try {
    return electronDB.addToSyncQueue(operation, tableName, recordId, data);
  } catch (error) {
    console.error('Error agregando a cola de sincronización:', error);
    throw error;
  }
});

ipcMain.handle('db:get-sync-queue', async () => {
  try {
    return electronDB.getSyncQueue();
  } catch (error) {
    console.error('Error obteniendo cola de sincronización:', error);
    throw error;
  }
});

ipcMain.handle('db:mark-sync-queue-item-synced', async (event, id) => {
  try {
    return electronDB.markSyncQueueItemSynced(id);
  } catch (error) {
    console.error('Error marcando item de cola como sincronizado:', error);
    throw error;
  }
});

// Propinas
ipcMain.handle('db:record-tip', async (event, tip) => {
  try {
    return electronDB.recordTip(tip);
  } catch (error) {
    console.error('Error registrando propina:', error);
    throw error;
  }
});

ipcMain.handle('db:get-employee-tips', async (event, employeeId, startDate, endDate) => {
  try {
    return electronDB.getEmployeeTips(employeeId, startDate, endDate);
  } catch (error) {
    console.error('Error obteniendo propinas del empleado:', error);
    throw error;
  }
});

// Configuración
ipcMain.handle('db:set-setting', async (event, key, value) => {
  try {
    return electronDB.setSetting(key, value);
  } catch (error) {
    console.error('Error guardando configuración:', error);
    throw error;
  }
});

ipcMain.handle('db:get-setting', async (event, key) => {
  try {
    return electronDB.getSetting(key);
  } catch (error) {
    console.error('Error obteniendo configuración:', error);
    throw error;
  }
});

// Utilidades
ipcMain.handle('db:get-stats', async () => {
  try {
    return electronDB.getStats();
  } catch (error) {
    console.error('Error obteniendo estadísticas:', error);
    throw error;
  }
});

ipcMain.handle('db:backup', async (event, backupPath) => {
  try {
    return electronDB.backup(backupPath);
  } catch (error) {
    console.error('Error creando backup:', error);
    throw error;
  }
});

// Preguntas de seguridad
ipcMain.handle('db:security-questions:save', async (event, userId, questions) => {
  try {
    return electronDB.saveSecurityQuestions(userId, questions);
  } catch (error) {
    console.error('Error guardando preguntas de seguridad:', error);
    throw error;
  }
});

ipcMain.handle('db:security-questions:get', async (event, userId) => {
  try {
    return electronDB.getSecurityQuestions(userId);
  } catch (error) {
    console.error('Error obteniendo preguntas de seguridad:', error);
    throw error;
  }
});

ipcMain.handle('db:security-questions:has', async (event, userId) => {
  try {
    return electronDB.hasSecurityQuestions(userId);
  } catch (error) {
    console.error('Error verificando preguntas de seguridad:', error);
    throw error;
  }
});

ipcMain.handle('db:security-questions:delete', async (event, userId) => {
  try {
    return electronDB.deleteSecurityQuestions(userId);
  } catch (error) {
    console.error('Error eliminando preguntas de seguridad:', error);
    throw error;
  }
});

ipcMain.handle('db:security-questions:count', async (event, userId) => {
  try {
    return electronDB.countSecurityQuestions(userId);
  } catch (error) {
    console.error('Error contando preguntas de seguridad:', error);
    throw error;
  }
});

// ==================== IPC HANDLERS - USUARIOS ====================

// Obtener todos los usuarios
ipcMain.handle('db:users:getAll', async () => {
  try {
    return electronDB.getAllUsers();
  } catch (error) {
    console.error('Error obteniendo usuarios:', error);
    throw error;
  }
});

// Obtener usuario por ID
ipcMain.handle('db:users:getById', async (event, userId) => {
  try {
    return electronDB.getUserById(userId);
  } catch (error) {
    console.error('Error obteniendo usuario por ID:', error);
    throw error;
  }
});

// Obtener usuario por UID
ipcMain.handle('db:users:getByUid', async (event, uid) => {
  try {
    return electronDB.getUserByUid(uid);
  } catch (error) {
    console.error('Error obteniendo usuario por UID:', error);
    throw error;
  }
});

// Obtener usuario por email
ipcMain.handle('db:users:getByEmail', async (event, email) => {
  try {
    return electronDB.getUserByEmail(email);
  } catch (error) {
    console.error('Error obteniendo usuario por email:', error);
    throw error;
  }
});

// Guardar usuario (crear o actualizar)
ipcMain.handle('db:users:save', async (event, userData) => {
  try {
    return electronDB.saveUser(userData);
  } catch (error) {
    console.error('Error guardando usuario:', error);
    throw error;
  }
});

// Actualizar usuario
ipcMain.handle('db:users:update', async (event, userId, updates) => {
  try {
    return electronDB.updateUser(userId, updates);
  } catch (error) {
    console.error('Error actualizando usuario:', error);
    throw error;
  }
});

// Eliminar usuario
ipcMain.handle('db:users:delete', async (event, userId) => {
  try {
    return electronDB.deleteUser(userId);
  } catch (error) {
    console.error('Error eliminando usuario:', error);
    throw error;
  }
});

// Buscar usuarios
ipcMain.handle('db:users:search', async (event, searchTerm) => {
  try {
    return electronDB.searchUsers(searchTerm);
  } catch (error) {
    console.error('Error buscando usuarios:', error);
    throw error;
  }
});

// Obtener usuarios por rol
ipcMain.handle('db:users:getByRole', async (event, role) => {
  try {
    return electronDB.getUsersByRole(role);
  } catch (error) {
    console.error('Error obteniendo usuarios por rol:', error);
    throw error;
  }
});

// Obtener usuarios activos
ipcMain.handle('db:users:getActive', async () => {
  try {
    return electronDB.getActiveUsers();
  } catch (error) {
    console.error('Error obteniendo usuarios activos:', error);
    throw error;
  }
});

// Autenticar usuario
ipcMain.handle('db:users:authenticate', async (event, email, password) => {
  try {
    return electronDB.authenticateUser(email, password);
  } catch (error) {
    console.error('Error autenticando usuario:', error);
    throw error;
  }
});

// Cambiar contraseña de usuario
ipcMain.handle('db:users:changePassword', async (event, userId, newPassword) => {
  try {
    return electronDB.changeUserPassword(userId, newPassword);
  } catch (error) {
    console.error('Error cambiando contraseña:', error);
    throw error;
  }
});

// ==================== IPC HANDLERS - CONFIGURACIÓN INICIAL ====================

// Seleccionar carpeta para backups
ipcMain.handle('select-folder', async () => {
  const { dialog } = require('electron');
  try {
    const result = await dialog.showOpenDialog(mainWindow, {
      properties: ['openDirectory', 'createDirectory'],
      title: 'Seleccionar Carpeta de Backups'
    });

    if (result.canceled || result.filePaths.length === 0) {
      return null;
    }

    return result.filePaths[0];
  } catch (error) {
    console.error('Error seleccionando carpeta:', error);
    throw error;
  }
});

// Listar impresoras disponibles
ipcMain.handle('printer:list', async () => {
  try {
    const printers = await mainWindow.webContents.getPrinters();
    return printers.map(p => ({
      name: p.name,
      displayName: p.displayName,
      isDefault: p.isDefault,
      status: p.status
    }));
  } catch (error) {
    console.error('Error listando impresoras:', error);
    return [];
  }
});

// Imprimir ticket de prueba
ipcMain.handle('printer:print-ticket', async (event, ticketData) => {
  try {
    // Por ahora, solo imprimimos con el diálogo del sistema
    // En producción, aquí iría la lógica de escpos para impresión directa
    const options = {
      silent: false,
      printBackground: true,
      deviceName: ticketData.printer || ''
    };

    await mainWindow.webContents.print(options);
    return { success: true };
  } catch (error) {
    console.error('Error imprimiendo:', error);
    return { success: false, error: error.message };
  }
});

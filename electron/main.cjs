const { app, BrowserWindow, ipcMain, session } = require('electron');
const path = require('path');
const fs = require('fs');
const electronDB = require('./database.cjs');
const { cleanupDevelopmentData } = require('./cleanup.cjs');
const errorHandler = require('./errorHandler.cjs');
const isDev = process.env.NODE_ENV === 'development';

let mainWindow;

// Función para obtener la ruta del icono
function getIconPath() {
  // Determinar el formato del icono según la plataforma
  const isWindows = process.platform === 'win32';
  const isMac = process.platform === 'darwin';
  const isLinux = process.platform === 'linux';
  
  // Rutas posibles según el entorno y plataforma
  const possiblePaths = [];
  
  if (isWindows) {
    // Windows: usar .ico
    possiblePaths.push(
      // En producción empaquetada (Windows)
      process.resourcesPath ? path.join(process.resourcesPath, 'app.ico') : null,
      process.resourcesPath ? path.join(process.resourcesPath, 'public', 'nextpos-icon.ico') : null,
      process.resourcesPath ? path.join(process.resourcesPath, 'app', 'public', 'nextpos-icon.ico') : null,
      // En desarrollo
      path.join(__dirname, '..', 'public', 'nextpos-icon.ico'),
      path.join(__dirname, '..', 'build', 'icon.ico'),
      // Ruta absoluta desde el directorio actual
      path.resolve(__dirname, '..', 'public', 'nextpos-icon.ico'),
      path.resolve(__dirname, '..', 'build', 'icon.ico')
    );
  } else if (isMac) {
    // macOS: usar .icns o .png
    possiblePaths.push(
      process.resourcesPath ? path.join(process.resourcesPath, 'app.icns') : null,
      process.resourcesPath ? path.join(process.resourcesPath, 'public', 'nextpos-icon.ico') : null,
      path.join(__dirname, '..', 'public', 'nextpos-icon.ico'),
      path.join(__dirname, '..', 'public', 'nextpos-logo.png'),
      path.resolve(__dirname, '..', 'public', 'nextpos-icon.ico')
    );
  } else {
    // Linux: usar .png
    possiblePaths.push(
      process.resourcesPath ? path.join(process.resourcesPath, 'app.png') : null,
      process.resourcesPath ? path.join(process.resourcesPath, 'public', 'nextpos-logo.png') : null,
      path.join(__dirname, '..', 'public', 'nextpos-logo.png'),
      path.join(__dirname, '..', 'public', 'nextpos-icon.ico'),
      path.resolve(__dirname, '..', 'public', 'nextpos-logo.png')
    );
  }

  // Filtrar valores null y buscar el primer archivo que exista
  const validPaths = possiblePaths.filter(p => p !== null);
  
  for (const iconPath of validPaths) {
    try {
      if (fs.existsSync(iconPath)) {
        const stats = fs.statSync(iconPath);
        if (stats.isFile()) {
          console.log(`✅ Icono encontrado en: ${iconPath}`);
          return iconPath;
        }
      }
    } catch (error) {
      // Continuar con la siguiente ruta si hay un error
      continue;
    }
  }

  console.warn('⚠️ No se encontró el archivo de icono en ninguna de las ubicaciones esperadas');
  console.warn('⚠️ Rutas intentadas:', validPaths);
  return null; // Electron usará el icono predeterminado
}

function createWindow() {
  const iconPath = getIconPath();
  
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
      devTools: isDev,
      // Optimizaciones de performance
      enableRemoteModule: false,
      sandbox: false, // Necesario para preload
      // Mejorar seguridad y performance
      webSecurity: true,
      allowRunningInsecureContent: false
    },
    ...(iconPath && { icon: iconPath }),
    title: 'Quantum POS',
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

  // Manejar errores no capturados en la ventana
  mainWindow.webContents.on('did-fail-load', (event, errorCode, errorDescription, validatedURL) => {
    errorHandler.logError(new Error(`Failed to load: ${errorDescription}`), {
      errorCode,
      url: validatedURL,
      operation: 'window_load'
    });
  });

  // Manejar errores de renderizado
  mainWindow.webContents.on('render-process-gone', (event, details) => {
    errorHandler.logError(new Error(`Render process gone: ${details.reason}`), {
      reason: details.reason,
      exitCode: details.exitCode,
      operation: 'render_process'
    });
  });

  // Manejar errores de consola
  mainWindow.webContents.on('console-message', (event, level, message, line, sourceId) => {
    if (level >= 3) { // Error o peor
      errorHandler.logError(new Error(message), {
        level,
        line,
        sourceId,
        operation: 'console_error'
      });
    }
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
    // Configurar el icono de la aplicación en Windows
    if (process.platform === 'win32') {
      const iconPath = getIconPath();
      if (iconPath) {
        // Configurar el ID del modelo de usuario de la aplicación (necesario para Windows)
        app.setAppUserModelId('com.quantum.pos');
        console.log(`✅ Icono de aplicación configurado: ${iconPath}`);
      }
    }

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
      errorHandler.logError(error, { operation: 'database_initialization' });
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
  try {
    electronDB.close();
  } catch (error) {
    errorHandler.logError(error, { operation: 'app_quit' });
  }
});

// Manejar errores no capturados
process.on('uncaughtException', (error) => {
  errorHandler.logError(error, { operation: 'uncaught_exception' });
  // En producción, podríamos querer cerrar la app
  if (!isDev) {
    console.error('Error crítico no capturado, cerrando aplicación...');
    app.quit();
  }
});

process.on('unhandledRejection', (reason, promise) => {
  const error = reason instanceof Error ? reason : new Error(String(reason));
  errorHandler.logError(error, { 
    operation: 'unhandled_rejection',
    promise: promise.toString()
  });
});

// ==================== IPC HANDLERS - APLICACIÓN ====================

ipcMain.handle('get-app-path', () => {
  return app.getPath('userData');
});

ipcMain.handle('get-app-version', () => {
  return app.getVersion();
});

// Obtener logs de errores recientes
ipcMain.handle('error-logs:get-recent', errorHandler.wrapIPC('error-logs:get-recent', async (event, limit = 50) => {
  return errorHandler.getRecentLogs(limit);
}));

// Obtener ruta del directorio de logs
ipcMain.handle('error-logs:get-log-dir', errorHandler.wrapIPC('error-logs:get-log-dir', async () => {
  return errorHandler.logDir;
}));

// ==================== IPC HANDLERS - BASE DE DATOS ====================

// Ventas
ipcMain.handle('db:create-sale', errorHandler.wrapIPC('db:create-sale', async (event, sale) => {
  return electronDB.createSale(sale);
}));

ipcMain.handle('db:get-unsynced-sales', errorHandler.wrapIPC('db:get-unsynced-sales', async () => {
  return electronDB.getUnsyncedSales();
}));

ipcMain.handle('db:mark-sale-synced', errorHandler.wrapIPC('db:mark-sale-synced', async (event, saleId) => {
  return electronDB.markSaleSynced(saleId);
}));

ipcMain.handle('db:get-sales-by-date-range', errorHandler.wrapIPC('db:get-sales-by-date-range', async (event, startDate, endDate) => {
  return electronDB.getSalesByDateRange(startDate, endDate);
}));

ipcMain.handle('db:get-daily-sales-stats', errorHandler.wrapIPC('db:get-daily-sales-stats', async (event, date) => {
  return electronDB.getDailySalesStats(date);
}));

// Productos
ipcMain.handle('db:cache-products', errorHandler.wrapIPC('db:cache-products', async (event, products) => {
  return electronDB.cacheProducts(products);
}));

ipcMain.handle('db:find-product-by-barcode', errorHandler.wrapIPC('db:find-product-by-barcode', async (event, barcode) => {
  return electronDB.findProductByBarcode(barcode);
}));

ipcMain.handle('db:search-products', errorHandler.wrapIPC('db:search-products', async (event, query) => {
  return electronDB.searchProducts(query);
}));

ipcMain.handle('db:get-all-active-products', errorHandler.wrapIPC('db:get-all-active-products', async () => {
  return electronDB.getAllActiveProducts();
}));

// Clientes
ipcMain.handle('db:cache-customers', errorHandler.wrapIPC('db:cache-customers', async (event, customers) => {
  return electronDB.cacheCustomers(customers);
}));

ipcMain.handle('db:search-customers', errorHandler.wrapIPC('db:search-customers', async (event, query) => {
  return electronDB.searchCustomers(query);
}));

// Cola de sincronización
ipcMain.handle('db:add-to-sync-queue', errorHandler.wrapIPC('db:add-to-sync-queue', async (event, operation, tableName, recordId, data) => {
  return electronDB.addToSyncQueue(operation, tableName, recordId, data);
}));

ipcMain.handle('db:get-sync-queue', errorHandler.wrapIPC('db:get-sync-queue', async () => {
  return electronDB.getSyncQueue();
}));

ipcMain.handle('db:mark-sync-queue-item-synced', errorHandler.wrapIPC('db:mark-sync-queue-item-synced', async (event, id) => {
  return electronDB.markSyncQueueItemSynced(id);
}));

// Propinas
ipcMain.handle('db:record-tip', errorHandler.wrapIPC('db:record-tip', async (event, tip) => {
  return electronDB.recordTip(tip);
}));

ipcMain.handle('db:get-employee-tips', errorHandler.wrapIPC('db:get-employee-tips', async (event, employeeId, startDate, endDate) => {
  return electronDB.getEmployeeTips(employeeId, startDate, endDate);
}));

// Configuración
ipcMain.handle('db:set-setting', errorHandler.wrapIPC('db:set-setting', async (event, key, value) => {
  return electronDB.setSetting(key, value);
}));

ipcMain.handle('db:get-setting', errorHandler.wrapIPC('db:get-setting', async (event, key) => {
  return electronDB.getSetting(key);
}));

// Utilidades
ipcMain.handle('db:get-stats', errorHandler.wrapIPC('db:get-stats', async () => {
  return electronDB.getStats();
}));

ipcMain.handle('db:get-detailed-stats', errorHandler.wrapIPC('db:get-detailed-stats', async () => {
  return electronDB.getDetailedStats();
}));

ipcMain.handle('db:backup', errorHandler.wrapIPC('db:backup', async (event, backupPath) => {
  return electronDB.backup(backupPath);
}));

ipcMain.handle('db:clear-all-data', errorHandler.wrapIPC('db:clear-all-data', async (event, options) => {
  return electronDB.clearAllData(options || {});
}));

ipcMain.handle('db:optimize-database', errorHandler.wrapIPC('db:optimize-database', async () => {
  return electronDB.optimizeDatabase();
}));

ipcMain.handle('db:verify-integrity', errorHandler.wrapIPC('db:verify-integrity', async () => {
  return electronDB.verifyIntegrity();
}));

ipcMain.handle('db:cleanup-old-data', errorHandler.wrapIPC('db:cleanup-old-data', async (event, daysToKeep) => {
  return electronDB.cleanupOldData(daysToKeep || 365);
}));

ipcMain.handle('db:clear-cache', errorHandler.wrapIPC('db:clear-cache', async () => {
  return electronDB.clearCache();
}));

// Preguntas de seguridad
ipcMain.handle('db:security-questions:save', errorHandler.wrapIPC('db:security-questions:save', async (event, userId, questions) => {
  return electronDB.saveSecurityQuestions(userId, questions);
}));

ipcMain.handle('db:security-questions:get', errorHandler.wrapIPC('db:security-questions:get', async (event, userId) => {
  return electronDB.getSecurityQuestions(userId);
}));

ipcMain.handle('db:security-questions:has', errorHandler.wrapIPC('db:security-questions:has', async (event, userId) => {
  return electronDB.hasSecurityQuestions(userId);
}));

ipcMain.handle('db:security-questions:delete', errorHandler.wrapIPC('db:security-questions:delete', async (event, userId) => {
  return electronDB.deleteSecurityQuestions(userId);
}));

ipcMain.handle('db:security-questions:count', errorHandler.wrapIPC('db:security-questions:count', async (event, userId) => {
  return electronDB.countSecurityQuestions(userId);
}));

// ==================== IPC HANDLERS - USUARIOS ====================

// Obtener todos los usuarios
ipcMain.handle('db:users:getAll', errorHandler.wrapIPC('db:users:getAll', async () => {
  return electronDB.getAllUsers();
}));

// Obtener usuario por ID
ipcMain.handle('db:users:getById', errorHandler.wrapIPC('db:users:getById', async (event, userId) => {
  return electronDB.getUserById(userId);
}));

// Obtener usuario por UID
ipcMain.handle('db:users:getByUid', errorHandler.wrapIPC('db:users:getByUid', async (event, uid) => {
  return electronDB.getUserByUid(uid);
}));

// Obtener usuario por email
ipcMain.handle('db:users:getByEmail', errorHandler.wrapIPC('db:users:getByEmail', async (event, email) => {
  return electronDB.getUserByEmail(email);
}));

// Guardar usuario (crear o actualizar)
ipcMain.handle('db:users:save', errorHandler.wrapIPC('db:users:save', async (event, userData) => {
  return electronDB.saveUser(userData);
}));

// Actualizar usuario
ipcMain.handle('db:users:update', errorHandler.wrapIPC('db:users:update', async (event, userId, updates) => {
  return electronDB.updateUser(userId, updates);
}));

// Eliminar usuario
ipcMain.handle('db:users:delete', errorHandler.wrapIPC('db:users:delete', async (event, userId) => {
  return electronDB.deleteUser(userId);
}));

// Buscar usuarios
ipcMain.handle('db:users:search', errorHandler.wrapIPC('db:users:search', async (event, searchTerm) => {
  return electronDB.searchUsers(searchTerm);
}));

// Obtener usuarios por rol
ipcMain.handle('db:users:getByRole', errorHandler.wrapIPC('db:users:getByRole', async (event, role) => {
  return electronDB.getUsersByRole(role);
}));

// Obtener usuarios activos
ipcMain.handle('db:users:getActive', errorHandler.wrapIPC('db:users:getActive', async () => {
  return electronDB.getActiveUsers();
}));

// Autenticar usuario
ipcMain.handle('db:users:authenticate', errorHandler.wrapIPC('db:users:authenticate', async (event, email, password) => {
  return electronDB.authenticateUser(email, password);
}));

// Cambiar contraseña de usuario
ipcMain.handle('db:users:changePassword', errorHandler.wrapIPC('db:users:changePassword', async (event, userId, newPassword) => {
  return electronDB.changeUserPassword(userId, newPassword);
}));

// ==================== IPC HANDLERS - CONFIGURACIÓN INICIAL ====================

// Seleccionar carpeta para backups
ipcMain.handle('select-folder', errorHandler.wrapIPC('select-folder', async () => {
  const { dialog } = require('electron');
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ['openDirectory', 'createDirectory'],
    title: 'Seleccionar Carpeta de Backups'
  });

  if (result.canceled || result.filePaths.length === 0) {
    return null;
  }

  return result.filePaths[0];
}));

// Listar impresoras disponibles
ipcMain.handle('printer:list', errorHandler.wrapIPC('printer:list', async () => {
  const printers = await mainWindow.webContents.getPrinters();
  return printers.map(p => ({
    name: p.name,
    displayName: p.displayName,
    isDefault: p.isDefault,
    status: p.status
  }));
}));

// Imprimir ticket de prueba
ipcMain.handle('printer:print-ticket', errorHandler.wrapIPC('printer:print-ticket', async (event, ticketData) => {
  // Por ahora, solo imprimimos con el diálogo del sistema
  // En producción, aquí iría la lógica de escpos para impresión directa
  const options = {
    silent: false,
    printBackground: true,
    deviceName: ticketData.printer || ''
  };

  await mainWindow.webContents.print(options);
  return { success: true };
}));

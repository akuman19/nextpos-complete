/**
 * Sistema de Manejo de Errores para Electron
 * Proporciona logging estructurado y manejo consistente de errores
 */

const fs = require('fs');
const path = require('path');
const { app } = require('electron');

class ElectronErrorHandler {
  constructor() {
    this.logDir = path.join(app.getPath('userData'), 'logs');
    this.logFile = path.join(this.logDir, `error-${new Date().toISOString().split('T')[0]}.log`);
    this.ensureLogDirectory();
  }

  ensureLogDirectory() {
    try {
      if (!fs.existsSync(this.logDir)) {
        fs.mkdirSync(this.logDir, { recursive: true });
      }
    } catch (error) {
      console.error('Error creando directorio de logs:', error);
    }
  }

  /**
   * Log de error estructurado
   */
  logError(error, context = {}) {
    const timestamp = new Date().toISOString();
    const errorInfo = {
      timestamp,
      message: error.message || 'Error desconocido',
      stack: error.stack,
      code: error.code,
      context,
      platform: process.platform,
      electronVersion: process.versions.electron,
      nodeVersion: process.versions.node
    };

    // Log a consola
    console.error(`[${timestamp}] ERROR:`, errorInfo);

    // Log a archivo
    try {
      const logLine = JSON.stringify(errorInfo) + '\n';
      fs.appendFileSync(this.logFile, logLine, 'utf8');
    } catch (fileError) {
      console.error('Error escribiendo a archivo de log:', fileError);
    }

    return errorInfo;
  }

  /**
   * Manejar error de IPC
   */
  handleIPCError(error, handlerName, event) {
    const context = {
      handler: handlerName,
      event: event ? {
        sender: event.sender?.id,
        frameId: event.frameId
      } : null
    };

    const errorInfo = this.logError(error, context);

    // Emitir evento de error al renderer si es posible
    if (event?.sender && !event.sender.isDestroyed()) {
      try {
        event.sender.send('electron:error', {
          message: this.getUserFriendlyMessage(error),
          code: error.code,
          timestamp: errorInfo.timestamp
        });
      } catch (sendError) {
        // Ignorar errores al enviar
      }
    }

    return errorInfo;
  }

  /**
   * Obtener mensaje amigable para el usuario
   */
  getUserFriendlyMessage(error) {
    if (error.code === 'ENOENT') {
      return 'Archivo o directorio no encontrado';
    }
    if (error.code === 'EACCES') {
      return 'Permiso denegado';
    }
    if (error.code === 'EEXIST') {
      return 'El archivo o directorio ya existe';
    }
    if (error.message?.includes('SQLite')) {
      return 'Error en la base de datos. Por favor, verifica la integridad de los datos.';
    }
    if (error.message?.includes('database')) {
      return 'Error de base de datos. Intenta reiniciar la aplicación.';
    }
    
    return error.message || 'Ocurrió un error inesperado';
  }

  /**
   * Wrapper para handlers IPC con manejo de errores
   */
  wrapIPC(handlerName, handler) {
    return async (event, ...args) => {
      try {
        return await handler(event, ...args);
      } catch (error) {
        this.handleIPCError(error, handlerName, event);
        throw error;
      }
    };
  }

  /**
   * Obtener logs recientes
   */
  getRecentLogs(limit = 50) {
    try {
      if (!fs.existsSync(this.logFile)) {
        return [];
      }

      const content = fs.readFileSync(this.logFile, 'utf8');
      const lines = content.trim().split('\n').filter(line => line.trim());
      const logs = lines
        .slice(-limit)
        .map(line => {
          try {
            return JSON.parse(line);
          } catch {
            return { raw: line };
          }
        });

      return logs;
    } catch (error) {
      console.error('Error leyendo logs:', error);
      return [];
    }
  }

  /**
   * Limpiar logs antiguos
   */
  cleanupOldLogs(daysToKeep = 7) {
    try {
      const files = fs.readdirSync(this.logDir);
      const now = Date.now();
      const maxAge = daysToKeep * 24 * 60 * 60 * 1000;

      files.forEach(file => {
        if (file.startsWith('error-') && file.endsWith('.log')) {
          const filePath = path.join(this.logDir, file);
          const stats = fs.statSync(filePath);
          
          if (now - stats.mtime.getTime() > maxAge) {
            fs.unlinkSync(filePath);
            console.log(`🗑️ Log antiguo eliminado: ${file}`);
          }
        }
      });
    } catch (error) {
      console.error('Error limpiando logs antiguos:', error);
    }
  }
}

// Exportar instancia singleton
const electronErrorHandler = new ElectronErrorHandler();

// Limpiar logs antiguos al iniciar
electronErrorHandler.cleanupOldLogs();

module.exports = electronErrorHandler;


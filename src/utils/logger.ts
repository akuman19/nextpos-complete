/**
 * Sistema de Logging Centralizado
 * Proporciona logging estructurado con niveles y contexto
 */

export enum LogLevel {
  DEBUG = 0,
  INFO = 1,
  WARN = 2,
  ERROR = 3,
  FATAL = 4
}

export interface LogEntry {
  level: LogLevel;
  message: string;
  timestamp: Date;
  context?: string;
  data?: any;
  error?: Error;
  userId?: string;
  sessionId?: string;
}

class Logger {
  private logLevel: LogLevel = LogLevel.INFO;
  private logs: LogEntry[] = [];
  private maxLogs = 1000;
  private listeners: ((entry: LogEntry) => void)[] = [];

  /**
   * Configurar nivel de logging
   */
  setLevel(level: LogLevel): void {
    this.logLevel = level;
  }

  /**
   * Obtener nivel actual
   */
  getLevel(): LogLevel {
    return this.logLevel;
  }

  /**
   * Agregar listener para logs
   */
  onLog(callback: (entry: LogEntry) => void): () => void {
    this.listeners.push(callback);
    return () => {
      const index = this.listeners.indexOf(callback);
      if (index > -1) {
        this.listeners.splice(index, 1);
      }
    };
  }

  /**
   * Log genérico
   */
  private log(
    level: LogLevel,
    message: string,
    context?: string,
    data?: any,
    error?: Error
  ): void {
    if (level < this.logLevel) {
      return;
    }

    const entry: LogEntry = {
      level,
      message,
      timestamp: new Date(),
      context,
      data,
      error,
      userId: this.getUserId(),
      sessionId: this.getSessionId()
    };

    // Agregar al historial
    this.logs.push(entry);
    if (this.logs.length > this.maxLogs) {
      this.logs.shift();
    }

    // Notificar listeners
    this.listeners.forEach(listener => {
      try {
        listener(entry);
      } catch (err) {
        console.error('Error en listener de log:', err);
      }
    });

    // Log a consola según nivel
    const logMethod = this.getConsoleMethod(level);
    const prefix = `[${LogLevel[level]}]${context ? ` [${context}]` : ''}`;
    
    if (error) {
      logMethod(`${prefix} ${message}`, error, data || '');
    } else if (data) {
      logMethod(`${prefix} ${message}`, data);
    } else {
      logMethod(`${prefix} ${message}`);
    }

    // En producción, enviar errores críticos a servicio de logging
    if (level >= LogLevel.ERROR && typeof window !== 'undefined') {
      this.sendToRemoteLogging(entry);
    }
  }

  /**
   * Obtener método de consola según nivel
   */
  private getConsoleMethod(level: LogLevel): typeof console.log {
    switch (level) {
      case LogLevel.DEBUG:
        return console.debug;
      case LogLevel.INFO:
        return console.info;
      case LogLevel.WARN:
        return console.warn;
      case LogLevel.ERROR:
      case LogLevel.FATAL:
        return console.error;
      default:
        return console.log;
    }
  }

  /**
   * Obtener ID de usuario actual
   */
  private getUserId(): string | undefined {
    try {
      const authData = localStorage.getItem('auth');
      if (authData) {
        const auth = JSON.parse(authData);
        return auth.user?.id || auth.user?.uid;
      }
    } catch {
      // Ignorar errores de parsing
    }
    return undefined;
  }

  /**
   * Obtener ID de sesión
   */
  private getSessionId(): string | undefined {
    try {
      let sessionId = sessionStorage.getItem('sessionId');
      if (!sessionId) {
        sessionId = `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        sessionStorage.setItem('sessionId', sessionId);
      }
      return sessionId;
    } catch {
      return undefined;
    }
  }

  /**
   * Enviar logs críticos a servicio remoto (si está configurado)
   */
  private sendToRemoteLogging(entry: LogEntry): void {
    // Aquí se puede integrar con servicios como Sentry, LogRocket, etc.
    // Por ahora solo se guarda en localStorage para análisis posterior
    try {
      const criticalLogs = JSON.parse(
        localStorage.getItem('critical_logs') || '[]'
      );
      criticalLogs.push({
        ...entry,
        timestamp: entry.timestamp.toISOString()
      });
      
      // Mantener solo los últimos 50 logs críticos
      if (criticalLogs.length > 50) {
        criticalLogs.shift();
      }
      
      localStorage.setItem('critical_logs', JSON.stringify(criticalLogs));
    } catch {
      // Ignorar errores de almacenamiento
    }
  }

  /**
   * Debug log
   */
  debug(message: string, context?: string, data?: any): void {
    this.log(LogLevel.DEBUG, message, context, data);
  }

  /**
   * Info log
   */
  info(message: string, context?: string, data?: any): void {
    this.log(LogLevel.INFO, message, context, data);
  }

  /**
   * Warning log
   */
  warn(message: string, context?: string, data?: any): void {
    this.log(LogLevel.WARN, message, context, data);
  }

  /**
   * Error log
   */
  error(message: string, error?: Error, context?: string, data?: any): void {
    this.log(LogLevel.ERROR, message, context, data, error);
  }

  /**
   * Fatal log
   */
  fatal(message: string, error?: Error, context?: string, data?: any): void {
    this.log(LogLevel.FATAL, message, context, data, error);
  }

  /**
   * Obtener historial de logs
   */
  getHistory(level?: LogLevel, limit?: number): LogEntry[] {
    let filtered = this.logs;
    
    if (level !== undefined) {
      filtered = filtered.filter(log => log.level >= level);
    }
    
    if (limit !== undefined) {
      filtered = filtered.slice(-limit);
    }
    
    return filtered;
  }

  /**
   * Limpiar historial
   */
  clear(): void {
    this.logs = [];
  }

  /**
   * Exportar logs
   */
  export(format: 'json' | 'text' = 'json'): string {
    if (format === 'json') {
      return JSON.stringify(this.logs, null, 2);
    }
    
    return this.logs.map(log => {
      const level = LogLevel[log.level];
      const time = log.timestamp.toISOString();
      const ctx = log.context ? ` [${log.context}]` : '';
      const data = log.data ? ` ${JSON.stringify(log.data)}` : '';
      const error = log.error ? `\nError: ${log.error.message}\n${log.error.stack}` : '';
      return `[${time}] [${level}]${ctx} ${log.message}${data}${error}`;
    }).join('\n');
  }
}

// Exportar instancia singleton
export const logger = new Logger();

// En desarrollo, mostrar todos los logs
if (import.meta.env.DEV) {
  logger.setLevel(LogLevel.DEBUG);
} else {
  logger.setLevel(LogLevel.INFO);
}

export default logger;


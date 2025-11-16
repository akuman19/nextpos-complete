/**
 * Sistema de Manejo de Errores Centralizado
 * Proporciona manejo consistente de errores en toda la aplicación
 */

import { logger } from './logger';
import { eventBus, SystemEvents } from '../services/eventBus';

export enum ErrorType {
  NETWORK = 'NETWORK',
  AUTHENTICATION = 'AUTHENTICATION',
  AUTHORIZATION = 'AUTHORIZATION',
  VALIDATION = 'VALIDATION',
  NOT_FOUND = 'NOT_FOUND',
  CONFLICT = 'CONFLICT',
  SERVER = 'SERVER',
  CLIENT = 'CLIENT',
  UNKNOWN = 'UNKNOWN'
}

export interface AppError {
  type: ErrorType;
  message: string;
  code?: string;
  statusCode?: number;
  originalError?: Error;
  context?: Record<string, any>;
  timestamp: Date;
  recoverable: boolean;
}

export class ErrorHandler {
  /**
   * Crear error de aplicación desde error genérico
   */
  static createAppError(
    error: unknown,
    context?: Record<string, any>
  ): AppError {
    const timestamp = new Date();
    
    // Si ya es un AppError, retornarlo
    if (error && typeof error === 'object' && 'type' in error) {
      return error as AppError;
    }

    // Manejar diferentes tipos de errores
    if (error instanceof Error) {
      return this.handleError(error, context, timestamp);
    }

    if (typeof error === 'string') {
      return {
        type: ErrorType.UNKNOWN,
        message: error,
        timestamp,
        recoverable: true,
        context
      };
    }

    return {
      type: ErrorType.UNKNOWN,
      message: 'Error desconocido',
      timestamp,
      recoverable: true,
      context
    };
  }

  /**
   * Manejar error específico
   */
  private static handleError(
    error: Error,
    context?: Record<string, any>,
    timestamp?: Date
  ): AppError {
    const ts = timestamp || new Date();
    const message = error.message || 'Error desconocido';
    const errorString = error.toString().toLowerCase();

    // Errores de Firebase
    if (errorString.includes('firebase') || errorString.includes('permission-denied')) {
      return {
        type: ErrorType.AUTHORIZATION,
        message: 'No tienes permisos para realizar esta acción',
        code: 'permission-denied',
        statusCode: 403,
        originalError: error,
        timestamp: ts,
        recoverable: true,
        context
      };
    }

    if (errorString.includes('unavailable') || errorString.includes('network')) {
      return {
        type: ErrorType.NETWORK,
        message: 'Error de conexión. Verifica tu conexión a internet.',
        code: 'network-error',
        statusCode: 0,
        originalError: error,
        timestamp: ts,
        recoverable: true,
        context
      };
    }

    if (errorString.includes('not-found') || errorString.includes('not found')) {
      return {
        type: ErrorType.NOT_FOUND,
        message: 'Recurso no encontrado',
        code: 'not-found',
        statusCode: 404,
        originalError: error,
        timestamp: ts,
        recoverable: true,
        context
      };
    }

    if (errorString.includes('auth') || errorString.includes('authentication')) {
      return {
        type: ErrorType.AUTHENTICATION,
        message: 'Error de autenticación. Por favor, inicia sesión nuevamente.',
        code: 'auth-error',
        statusCode: 401,
        originalError: error,
        timestamp: ts,
        recoverable: true,
        context
      };
    }

    // Error genérico
    return {
      type: ErrorType.UNKNOWN,
      message,
      originalError: error,
      timestamp: ts,
      recoverable: true,
      context
    };
  }

  /**
   * Manejar y reportar error
   */
  static handle(
    error: unknown,
    context?: Record<string, any>,
    showToUser = true
  ): AppError {
    const appError = this.createAppError(error, context);

    // Log del error
    logger.error(
      appError.message,
      appError.originalError,
      context?.service || 'ErrorHandler',
      {
        type: appError.type,
        code: appError.code,
        context: appError.context
      }
    );

    // Emitir evento de error del sistema
    eventBus.emit(SystemEvents.SYSTEM_ERROR, {
      error: appError,
      timestamp: appError.timestamp
    });

    // Mostrar notificación al usuario si es necesario
    if (showToUser && typeof window !== 'undefined') {
      this.showUserNotification(appError);
    }

    return appError;
  }

  /**
   * Mostrar notificación al usuario
   */
  private static showUserNotification(error: AppError): void {
    // Emitir evento para que el componente de notificaciones lo maneje
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('app-error', {
        detail: {
          message: this.getUserFriendlyMessage(error),
          type: error.type,
          recoverable: error.recoverable
        }
      }));
    }
  }

  /**
   * Obtener mensaje amigable para el usuario
   */
  static getUserFriendlyMessage(error: AppError): string {
    switch (error.type) {
      case ErrorType.NETWORK:
        return 'Error de conexión. Por favor, verifica tu conexión a internet e intenta nuevamente.';
      
      case ErrorType.AUTHENTICATION:
        return 'Tu sesión ha expirado. Por favor, inicia sesión nuevamente.';
      
      case ErrorType.AUTHORIZATION:
        return 'No tienes permisos para realizar esta acción.';
      
      case ErrorType.NOT_FOUND:
        return 'El recurso solicitado no fue encontrado.';
      
      case ErrorType.VALIDATION:
        return error.message || 'Los datos proporcionados no son válidos.';
      
      case ErrorType.CONFLICT:
        return 'Ya existe un recurso con estos datos.';
      
      case ErrorType.SERVER:
        return 'Error del servidor. Por favor, intenta más tarde.';
      
      default:
        return error.message || 'Ocurrió un error inesperado. Por favor, intenta nuevamente.';
    }
  }

  /**
   * Wrapper para funciones async con manejo de errores
   */
  static async wrapAsync<T>(
    fn: () => Promise<T>,
    context?: Record<string, any>
  ): Promise<T> {
    try {
      return await fn();
    } catch (error) {
      throw this.handle(error, context, false);
    }
  }

  /**
   * Wrapper para funciones sync con manejo de errores
   */
  static wrapSync<T>(
    fn: () => T,
    context?: Record<string, any>
  ): T {
    try {
      return fn();
    } catch (error) {
      throw this.handle(error, context, false);
    }
  }
}

export default ErrorHandler;


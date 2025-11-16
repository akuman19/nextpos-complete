/**
 * Event Bus - Sistema de comunicación entre módulos
 * Permite que los cambios en un módulo se reflejen automáticamente en otros
 */

type EventCallback = (data?: any) => void;

interface EventSubscription {
  event: string;
  callback: EventCallback;
}

export class EventBus {
  private static instance: EventBus;
  private subscriptions: Map<string, EventCallback[]> = new Map();

  private constructor() {
    // Singleton
  }

  static getInstance(): EventBus {
    if (!EventBus.instance) {
      EventBus.instance = new EventBus();
    }
    return EventBus.instance;
  }

  /**
   * Suscribirse a un evento
   */
  on(event: string, callback: EventCallback): () => void {
    if (!this.subscriptions.has(event)) {
      this.subscriptions.set(event, []);
    }

    const callbacks = this.subscriptions.get(event)!;
    callbacks.push(callback);

    // Retornar función para desuscribirse
    return () => {
      const index = callbacks.indexOf(callback);
      if (index > -1) {
        callbacks.splice(index, 1);
      }
    };
  }

  /**
   * Emitir un evento
   */
  emit(event: string, data?: any): void {
    const callbacks = this.subscriptions.get(event);
    if (callbacks) {
      callbacks.forEach((callback, index) => {
        try {
          callback(data);
        } catch (error) {
          // Mejor manejo de errores con logging estructurado
          const errorMessage = `Error en callback del evento ${event} (callback #${index})`;
          
          // Intentar usar logger si está disponible
          if (typeof window !== 'undefined' && (window as any).__logger) {
            (window as any).__logger.error(errorMessage, error);
          } else {
            console.error(errorMessage, error);
          }

          // Emitir evento de error para que otros módulos puedan manejarlo
          if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('eventbus:error', {
              detail: { event, error, callbackIndex: index }
            }));
          }
        }
      });
    }

    // También emitir como CustomEvent para compatibilidad
    if (typeof window !== 'undefined') {
      try {
        window.dispatchEvent(new CustomEvent(event, { detail: data }));
      } catch (error) {
        console.error(`Error al emitir CustomEvent ${event}:`, error);
      }
    }
  }

  /**
   * Suscribirse a un evento una sola vez
   */
  once(event: string, callback: EventCallback): () => void {
    const wrappedCallback = (data?: any) => {
      callback(data);
      unsubscribe();
    };

    const unsubscribe = this.on(event, wrappedCallback);
    return unsubscribe;
  }

  /**
   * Eliminar todas las suscripciones de un evento
   */
  off(event: string): void {
    this.subscriptions.delete(event);
  }

  /**
   * Obtener número de suscriptores de un evento
   */
  listenerCount(event: string): number {
    return this.subscriptions.get(event)?.length || 0;
  }

  /**
   * Limpiar todas las suscripciones
   */
  clear(): void {
    this.subscriptions.clear();
  }
}

// Exportar instancia singleton
export const eventBus = EventBus.getInstance();

// Eventos del sistema (tipados para autocompletado)
export const SystemEvents = {
  // Configuración
  CONFIG_UPDATED: 'config:updated',
  CONFIG_RESET: 'config:reset',
  
  // Monedas
  CURRENCY_CHANGED: 'currency:changed',
  CURRENCY_ADDED: 'currency:added',
  CURRENCY_UPDATED: 'currency:updated',
  CURRENCY_DELETED: 'currency:deleted',
  CURRENCY_RATES_UPDATED: 'currency:rates-updated',
  
  // País/Región
  COUNTRY_CHANGED: 'country:changed',
  REGION_SETTINGS_UPDATED: 'region:settings-updated',
  
  // Impuestos
  TAX_SETTINGS_UPDATED: 'tax:settings-updated',
  
  // Productos
  PRODUCT_ADDED: 'product:added',
  PRODUCT_UPDATED: 'product:updated',
  PRODUCT_DELETED: 'product:deleted',
  
  // Ventas
  SALE_COMPLETED: 'sale:completed',
  SALE_CANCELLED: 'sale:cancelled',
  
  // Metas de Ventas
  SALES_GOAL_UPDATED: 'sales:goal-updated',
  SALES_GOAL_ACHIEVED: 'sales:goal-achieved',
  SALES_GOAL_MILESTONE: 'sales:goal-milestone',
  DAILY_GOAL_ACHIEVED: 'sales:daily-goal-achieved',
  MONTHLY_GOAL_ACHIEVED: 'sales:monthly-goal-achieved',
  
  // Inventario
  STOCK_UPDATED: 'stock:updated',
  STOCK_LOW: 'stock:low',
  
  // Lotes (Inventario Avanzado)
  BATCH_CREATED: 'batch:created',
  BATCH_UPDATED: 'batch:updated',
  BATCH_CONSUMED: 'batch:consumed',
  BATCH_EXPIRED: 'batch:expired',
  
  // Códigos de Barras
  BARCODE_GENERATED: 'barcode:generated',
  BARCODE_ASSIGNED: 'barcode:assigned',
  BARCODE_SCANNED: 'barcode:scanned',
  
  // Alertas de Inventario
  EXPIRATION_ALERT: 'expiration:alert',
  REORDER_ALERT: 'reorder:alert',
  ALERT_DISMISSED: 'alert:dismissed',
  
  // Usuario
  USER_LOGGED_IN: 'user:logged-in',
  USER_LOGGED_OUT: 'user:logged-out',
  USER_UPDATED: 'user:updated',
  
  // Impresión
  PRINTER_SETTINGS_UPDATED: 'printer:settings-updated',
  PRINT_JOB_COMPLETED: 'print:job-completed',
  
  // Promociones
  PROMOTION_APPLIED: 'promotion:applied',
  PROMOTION_CREATED: 'promotion:created',
  PROMOTION_UPDATED: 'promotion:updated',
  PROMOTION_DELETED: 'promotion:deleted',
  PROMOTION_EXPIRED: 'promotion:expired',
  
  // Sistema
  SYSTEM_READY: 'system:ready',
  SYSTEM_ERROR: 'system:error',
  BACKUP_CREATED: 'backup:created',
  BACKUP_RESTORED: 'backup:restored',
} as const;

export default eventBus;

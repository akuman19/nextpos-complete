/**
 * Hook para suscribirse a eventos del sistema
 * Facilita la comunicación entre módulos
 */

import { useEffect, useCallback } from 'react';
import { eventBus, SystemEvents } from '../services/eventBus';

/**
 * Hook para escuchar un evento específico
 */
export function useEventListener(
  event: string,
  callback: (data?: any) => void
) {
  useEffect(() => {
    const unsubscribe = eventBus.on(event, callback);
    return unsubscribe;
  }, [event, callback]);
}

/**
 * Hook para emitir eventos
 */
export function useEventEmitter() {
  const emit = useCallback((event: string, data?: any) => {
    eventBus.emit(event, data);
  }, []);

  return { emit };
}

/**
 * Hook para escuchar múltiples eventos
 */
export function useEventListeners(
  events: Record<string, (data?: any) => void>
) {
  useEffect(() => {
    const unsubscribers = Object.entries(events).map(([event, callback]) => {
      return eventBus.on(event, callback);
    });

    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [events]);
}

/**
 * Hook especializado para eventos de configuración
 */
export function useConfigEvents(callbacks: {
  onCurrencyChanged?: (data?: any) => void;
  onCountryChanged?: (data?: any) => void;
  onTaxSettingsUpdated?: (data?: any) => void;
  onConfigUpdated?: (data?: any) => void;
}) {
  useEffect(() => {
    const unsubscribers: Array<() => void> = [];

    if (callbacks.onCurrencyChanged) {
      unsubscribers.push(
        eventBus.on(SystemEvents.CURRENCY_CHANGED, callbacks.onCurrencyChanged)
      );
    }

    if (callbacks.onCountryChanged) {
      unsubscribers.push(
        eventBus.on(SystemEvents.COUNTRY_CHANGED, callbacks.onCountryChanged)
      );
    }

    if (callbacks.onTaxSettingsUpdated) {
      unsubscribers.push(
        eventBus.on(SystemEvents.TAX_SETTINGS_UPDATED, callbacks.onTaxSettingsUpdated)
      );
    }

    if (callbacks.onConfigUpdated) {
      unsubscribers.push(
        eventBus.on(SystemEvents.CONFIG_UPDATED, callbacks.onConfigUpdated)
      );
    }

    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [callbacks]);
}

/**
 * Hook para eventos de inventario
 */
export function useInventoryEvents(callbacks: {
  onProductAdded?: (data?: any) => void;
  onProductUpdated?: (data?: any) => void;
  onProductDeleted?: (data?: any) => void;
  onStockUpdated?: (data?: any) => void;
  onStockLow?: (data?: any) => void;
}) {
  useEffect(() => {
    const unsubscribers: Array<() => void> = [];

    if (callbacks.onProductAdded) {
      unsubscribers.push(
        eventBus.on(SystemEvents.PRODUCT_ADDED, callbacks.onProductAdded)
      );
    }

    if (callbacks.onProductUpdated) {
      unsubscribers.push(
        eventBus.on(SystemEvents.PRODUCT_UPDATED, callbacks.onProductUpdated)
      );
    }

    if (callbacks.onProductDeleted) {
      unsubscribers.push(
        eventBus.on(SystemEvents.PRODUCT_DELETED, callbacks.onProductDeleted)
      );
    }

    if (callbacks.onStockUpdated) {
      unsubscribers.push(
        eventBus.on(SystemEvents.STOCK_UPDATED, callbacks.onStockUpdated)
      );
    }

    if (callbacks.onStockLow) {
      unsubscribers.push(
        eventBus.on(SystemEvents.STOCK_LOW, callbacks.onStockLow)
      );
    }

    return () => {
      unsubscribers.forEach(unsubscribe => unsubscribe());
    };
  }, [callbacks]);
}

export default useEventListener;

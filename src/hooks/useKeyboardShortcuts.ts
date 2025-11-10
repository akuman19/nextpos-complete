/**
 * Hook para manejo de atajos de teclado
 * Permite navegación rápida y acciones mediante teclado
 */

import { useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { useToast } from './use-toast';

export interface KeyboardShortcut {
  key: string;
  ctrl?: boolean;
  alt?: boolean;
  shift?: boolean;
  description: string;
  action: () => void;
  global?: boolean; // Si es true, funciona en toda la app
}

interface UseKeyboardShortcutsOptions {
  enabled?: boolean;
  shortcuts?: KeyboardShortcut[];
}

export function useKeyboardShortcuts(options: UseKeyboardShortcutsOptions = {}) {
  const { enabled = true, shortcuts = [] } = options;
  const navigate = useNavigate();
  const { toast } = useToast();

  // Atajos globales predefinidos
  const globalShortcuts: KeyboardShortcut[] = [
    // Navegación
    {
      key: 'F1',
      description: 'Ir a Dashboard',
      action: () => navigate('/dashboard'),
      global: true
    },
    {
      key: 'F2',
      description: 'Ir a Ventas',
      action: () => navigate('/ventas'),
      global: true
    },
    {
      key: 'F3',
      description: 'Ir a Productos',
      action: () => navigate('/productos'),
      global: true
    },
    {
      key: 'F4',
      description: 'Ir a Clientes',
      action: () => navigate('/clientes'),
      global: true
    },
    {
      key: 'F6',
      description: 'Ir a Reportes',
      action: () => navigate('/reportes'),
      global: true
    },
    {
      key: 'F7',
      description: 'Ir a Caja',
      action: () => navigate('/caja'),
      global: true
    },
    {
      key: 'F8',
      description: 'Ir a Configuración',
      action: () => navigate('/configuracion'),
      global: true
    },

    // Acciones rápidas con Ctrl
    {
      key: 'n',
      ctrl: true,
      description: 'Nueva venta',
      action: () => navigate('/ventas'),
      global: true
    },
    {
      key: 'p',
      ctrl: true,
      description: 'Nuevo producto',
      action: () => {
        navigate('/productos');
        // Aquí se puede disparar un evento para abrir el diálogo
        setTimeout(() => {
          const addButton = document.querySelector('[data-action="add-product"]') as HTMLButtonElement;
          addButton?.click();
        }, 100);
      },
      global: true
    },
    {
      key: 'c',
      ctrl: true,
      description: 'Nuevo cliente',
      action: () => {
        navigate('/clientes');
        setTimeout(() => {
          const addButton = document.querySelector('[data-action="add-customer"]') as HTMLButtonElement;
          addButton?.click();
        }, 100);
      },
      global: true
    },
    {
      key: 'b',
      ctrl: true,
      description: 'Buscar (Buscador global)',
      action: () => {
        const searchInput = document.querySelector('[data-search="global"]') as HTMLInputElement;
        searchInput?.focus();
      },
      global: true
    },
    {
      key: 'h',
      ctrl: true,
      description: 'Mostrar ayuda de atajos',
      action: () => {
        toast({
          title: '⌨️ Atajos de Teclado',
          description: 'F1-F8: Navegación | Ctrl+N: Nueva venta | Ctrl+B: Buscar',
          duration: 5000
        });
      },
      global: true
    },

    // Navegación con Alt
    {
      key: 'u',
      alt: true,
      description: 'Ir a Usuarios',
      action: () => navigate('/usuarios'),
      global: true
    },
    {
      key: 's',
      alt: true,
      description: 'Ir a Proveedores',
      action: () => navigate('/proveedores'),
      global: true
    },
    {
      key: 'r',
      alt: true,
      description: 'Ir a Créditos',
      action: () => navigate('/creditos'),
      global: true
    },
    {
      key: 'a',
      alt: true,
      description: 'Ir a Auditoría',
      action: () => navigate('/auditoria'),
      global: true
    },
    {
      key: 'i',
      alt: true,
      description: 'Ir a Recepción',
      action: () => navigate('/recepcion'),
      global: true
    }
  ];

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (!enabled) return;

      // Ignorar si está escribiendo en un input/textarea (excepto atajos globales específicos)
      const target = event.target as HTMLElement;
      const isInput = ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName);
      const isContentEditable = target.isContentEditable;

      // Combinar atajos globales con los personalizados
      const allShortcuts = [...globalShortcuts, ...shortcuts];

      for (const shortcut of allShortcuts) {
        const keyMatches = event.key.toLowerCase() === shortcut.key.toLowerCase();
        const ctrlMatches = shortcut.ctrl ? event.ctrlKey : !event.ctrlKey;
        const altMatches = shortcut.alt ? event.altKey : !event.altKey;
        const shiftMatches = shortcut.shift ? event.shiftKey : !event.shiftKey;

        if (keyMatches && ctrlMatches && altMatches && shiftMatches) {
          // Si es un atajo global o no está en un input
          if (shortcut.global || (!isInput && !isContentEditable)) {
            event.preventDefault();
            shortcut.action();
            break;
          }
        }
      }
    },
    [enabled, shortcuts, globalShortcuts, navigate, toast]
  );

  useEffect(() => {
    if (enabled) {
      window.addEventListener('keydown', handleKeyDown);
      return () => window.removeEventListener('keydown', handleKeyDown);
    }
  }, [enabled, handleKeyDown]);

  return {
    shortcuts: [...globalShortcuts, ...shortcuts]
  };
}

// Hook específico para módulo de ventas
export function useSalesKeyboardShortcuts(callbacks: {
  onAddProduct?: () => void;
  onRemoveProduct?: () => void;
  onClearCart?: () => void;
  onCheckout?: () => void;
  onFocusSearch?: () => void;
  onFocusBarcode?: () => void;
  onFocusQuantity?: () => void;
}) {
  const shortcuts: KeyboardShortcut[] = [
    {
      key: '+',
      ctrl: true,
      description: 'Agregar producto',
      action: () => callbacks.onAddProduct?.()
    },
    {
      key: '-',
      ctrl: true,
      description: 'Eliminar producto seleccionado',
      action: () => callbacks.onRemoveProduct?.()
    },
    {
      key: 'Delete',
      ctrl: true,
      description: 'Limpiar carrito',
      action: () => callbacks.onClearCart?.()
    },
    {
      key: 'Enter',
      ctrl: true,
      description: 'Procesar pago',
      action: () => callbacks.onCheckout?.()
    },
    {
      key: 'f',
      ctrl: true,
      description: 'Buscar producto',
      action: () => callbacks.onFocusSearch?.()
    },
    {
      key: 'b',
      ctrl: true,
      shift: true,
      description: 'Escanear código de barras',
      action: () => callbacks.onFocusBarcode?.()
    },
    {
      key: 'q',
      ctrl: true,
      description: 'Cambiar cantidad',
      action: () => callbacks.onFocusQuantity?.()
    },
    {
      key: 'Escape',
      description: 'Cancelar operación',
      action: () => {
        // Cerrar modales o cancelar
        const closeButtons = document.querySelectorAll('[data-action="close"], [data-action="cancel"]');
        (closeButtons[0] as HTMLButtonElement)?.click();
      }
    }
  ];

  return useKeyboardShortcuts({ shortcuts });
}

// Hook para módulo de productos
export function useProductsKeyboardShortcuts(callbacks: {
  onAdd?: () => void;
  onEdit?: () => void;
  onDelete?: () => void;
  onSearch?: () => void;
  onFilter?: () => void;
}) {
  const shortcuts: KeyboardShortcut[] = [
    {
      key: 'Insert',
      description: 'Nuevo producto',
      action: () => callbacks.onAdd?.()
    },
    {
      key: 'e',
      ctrl: true,
      description: 'Editar producto seleccionado',
      action: () => callbacks.onEdit?.()
    },
    {
      key: 'Delete',
      description: 'Eliminar producto seleccionado',
      action: () => callbacks.onDelete?.()
    },
    {
      key: 'f',
      ctrl: true,
      description: 'Buscar productos',
      action: () => callbacks.onSearch?.()
    },
    {
      key: 'l',
      ctrl: true,
      description: 'Filtrar productos',
      action: () => callbacks.onFilter?.()
    }
  ];

  return useKeyboardShortcuts({ shortcuts });
}

// Hook para navegación numérica rápida (1-9 para acciones)
export function useNumericShortcuts(actions: { [key: string]: () => void }) {
  const shortcuts: KeyboardShortcut[] = Object.entries(actions).map(([key, action]) => ({
    key: key,
    alt: true,
    description: `Acción ${key}`,
    action
  }));

  return useKeyboardShortcuts({ shortcuts });
}

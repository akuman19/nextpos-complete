/**
 * Hook para manejar notificaciones de errores
 */

import { useEffect } from 'react';
import { toast } from 'sonner';
import { ErrorHandler, ErrorType } from '../utils/errorHandler';

export function useErrorNotification() {
  useEffect(() => {
    const handleAppError = (event: CustomEvent) => {
      const { message, type, recoverable } = event.detail;

      // Mostrar toast según tipo de error
      if (type === ErrorType.NETWORK) {
        toast.error('Error de conexión', {
          description: message,
          duration: 5000,
          action: recoverable ? {
            label: 'Reintentar',
            onClick: () => window.location.reload()
          } : undefined
        });
      } else if (type === ErrorType.AUTHENTICATION) {
        toast.error('Error de autenticación', {
          description: message,
          duration: 5000,
          action: {
            label: 'Iniciar sesión',
            onClick: () => {
              window.location.href = '/';
            }
          }
        });
      } else if (type === ErrorType.AUTHORIZATION) {
        toast.warning('Sin permisos', {
          description: message,
          duration: 4000
        });
      } else {
        toast.error('Error', {
          description: message,
          duration: 5000
        });
      }
    };

    // Escuchar eventos de error
    window.addEventListener('app-error', handleAppError as EventListener);

    return () => {
      window.removeEventListener('app-error', handleAppError as EventListener);
    };
  }, []);
}

export default useErrorNotification;


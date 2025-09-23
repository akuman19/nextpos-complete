import { useState, useEffect, useCallback } from 'react';
import { 
  notificationService, 
  NotificationConfig, 
  SystemNotification, 
  NotificationStats 
} from '../services/notificationService';

export interface UseNotificationsReturn {
  // Configuraciones
  configs: NotificationConfig[];
  updateConfig: (configId: string, updates: Partial<NotificationConfig>) => void;
  addConfig: (config: NotificationConfig) => void;
  removeConfig: (configId: string) => void;
  
  // Notificaciones
  notifications: SystemNotification[];
  unreadCount: number;
  stats: NotificationStats;
  
  // Acciones
  markAsRead: (notificationId: string) => void;
  markAllAsRead: () => void;
  dismissNotification: (notificationId: string) => void;
  clearAll: () => void;
  sendTestNotification: (type?: string) => void;
  
  // Estados
  isLoading: boolean;
  permissionStatus: 'granted' | 'denied' | 'default';
  
  // Métodos de utilidad
  requestPermission: () => Promise<NotificationPermission>;
  triggerEvent: (type: string, event: string, data: Record<string, any>) => void;
}

export function useNotifications(): UseNotificationsReturn {
  const [configs, setConfigs] = useState<NotificationConfig[]>([]);
  const [notifications, setNotifications] = useState<SystemNotification[]>([]);
  const [stats, setStats] = useState<NotificationStats>({
    total: 0,
    unread: 0,
    byType: {},
    byPriority: {},
    todayCount: 0,
    weekCount: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [permissionStatus, setPermissionStatus] = useState<NotificationPermission>('default');

  // Cargar datos iniciales
  useEffect(() => {
    const loadData = async () => {
      try {
        // Cargar configuraciones
        const initialConfigs = notificationService.getConfigs();
        setConfigs(initialConfigs);

        // Cargar notificaciones
        const initialNotifications = notificationService.getNotifications();
        setNotifications(initialNotifications);

        // Cargar estadísticas
        const initialStats = notificationService.getStats();
        setStats(initialStats);

        // Verificar permisos
        if ('Notification' in window) {
          setPermissionStatus(Notification.permission);
        }

        setIsLoading(false);
      } catch (error) {
        console.error('Error loading notifications data:', error);
        setIsLoading(false);
      }
    };

    loadData();
  }, []);

  // Configurar listeners
  useEffect(() => {
    // Listener para nuevas notificaciones
    const notificationListener = (notification: SystemNotification) => {
      setNotifications(prev => [notification, ...prev]);
    };

    // Listener para estadísticas
    const statsListener = (newStats: NotificationStats) => {
      setStats(newStats);
    };

    notificationService.addListener(notificationListener);
    notificationService.addStatsListener(statsListener);

    return () => {
      notificationService.removeListener(notificationListener);
      notificationService.removeStatsListener(statsListener);
    };
  }, []);

  // Configurar event listeners globales para toast y popup
  useEffect(() => {
    const handleToastEvent = (event: CustomEvent) => {
      const { notification, config } = event.detail;
      
      // Aquí se integraría con el sistema de toast de la aplicación
      // Por ahora, disparar un evento que el componente de toast puede escuchar
      const toastEvent = new CustomEvent('app-toast', {
        detail: {
          title: notification.title,
          description: notification.message,
          type: notification.type,
          duration: config.duration || 5000,
          actions: config.actions
        }
      });
      window.dispatchEvent(toastEvent);
    };

    const handlePopupEvent = (event: CustomEvent) => {
      const { notification, config } = event.detail;
      
      // Aquí se integraría con el sistema de modales de la aplicación
      const modalEvent = new CustomEvent('app-modal', {
        detail: {
          title: notification.title,
          content: notification.message,
          type: notification.type,
          blocking: config.blocking || false,
          modal: config.modal || true
        }
      });
      window.dispatchEvent(modalEvent);
    };

    window.addEventListener('showNotificationToast', handleToastEvent as EventListener);
    window.addEventListener('showNotificationPopup', handlePopupEvent as EventListener);

    return () => {
      window.removeEventListener('showNotificationToast', handleToastEvent as EventListener);
      window.removeEventListener('showNotificationPopup', handlePopupEvent as EventListener);
    };
  }, []);

  // Métodos para configuraciones
  const updateConfig = useCallback((configId: string, updates: Partial<NotificationConfig>) => {
    const success = notificationService.updateConfig(configId, updates);
    if (success) {
      setConfigs(notificationService.getConfigs());
    }
  }, []);

  const addConfig = useCallback((config: NotificationConfig) => {
    notificationService.addConfig(config);
    setConfigs(notificationService.getConfigs());
  }, []);

  const removeConfig = useCallback((configId: string) => {
    const success = notificationService.removeConfig(configId);
    if (success) {
      setConfigs(notificationService.getConfigs());
    }
  }, []);

  // Métodos para notificaciones
  const markAsRead = useCallback((notificationId: string) => {
    const success = notificationService.markAsRead(notificationId);
    if (success) {
      setNotifications(notificationService.getNotifications());
    }
  }, []);

  const markAllAsRead = useCallback(() => {
    notificationService.markAllAsRead();
    setNotifications(notificationService.getNotifications());
  }, []);

  const dismissNotification = useCallback((notificationId: string) => {
    const success = notificationService.dismissNotification(notificationId);
    if (success) {
      setNotifications(notificationService.getNotifications());
    }
  }, []);

  const clearAll = useCallback(() => {
    notificationService.clearAll();
    setNotifications([]);
  }, []);

  const sendTestNotification = useCallback((type: string = 'info') => {
    notificationService.sendTestNotification(type);
  }, []);

  // Solicitar permisos
  const requestPermission = useCallback(async (): Promise<NotificationPermission> => {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      setPermissionStatus(permission);
      return permission;
    }
    return 'denied';
  }, []);

  // Disparar eventos del sistema
  const triggerEvent = useCallback((type: string, event: string, data: Record<string, any>) => {
    notificationService.triggerEvent(type, event, data);
  }, []);

  return {
    // Configuraciones
    configs,
    updateConfig,
    addConfig,
    removeConfig,
    
    // Notificaciones
    notifications,
    unreadCount: stats.unread,
    stats,
    
    // Acciones
    markAsRead,
    markAllAsRead,
    dismissNotification,
    clearAll,
    sendTestNotification,
    
    // Estados
    isLoading,
    permissionStatus,
    
    // Métodos de utilidad
    requestPermission,
    triggerEvent
  };
}
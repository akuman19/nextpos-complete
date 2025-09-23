// Servicio completo de notificaciones para sistema POS
export interface NotificationConfig {
  id: string;
  type: 'sales' | 'inventory' | 'payments' | 'users' | 'system' | 'security';
  title: string;
  enabled: boolean;
  conditions: NotificationCondition[];
  actions: NotificationAction[];
  scheduling: NotificationScheduling;
  priority: 'low' | 'medium' | 'high' | 'critical';
  channels: NotificationChannel[];
}

export interface NotificationCondition {
  id: string;
  field: string;
  operator: 'equals' | 'greater' | 'less' | 'contains' | 'not_equals';
  value: string | number;
  description: string;
}

export interface NotificationAction {
  id: string;
  type: 'browser_notification' | 'sound' | 'email' | 'popup' | 'toast';
  config: Record<string, any>;
}

export interface NotificationScheduling {
  immediate: boolean;
  delay: number; // en minutos
  recurring: boolean;
  interval: number; // en minutos
  workingHours: boolean;
  startTime?: string;
  endTime?: string;
}

export interface NotificationChannel {
  type: 'browser' | 'sound' | 'visual' | 'email';
  enabled: boolean;
  config: Record<string, any>;
}

export interface SystemNotification {
  id: string;
  configId: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error';
  priority: 'low' | 'medium' | 'high' | 'critical';
  timestamp: Date;
  read: boolean;
  dismissed: boolean;
  data?: Record<string, any>;
  source: string;
}

export interface NotificationStats {
  total: number;
  unread: number;
  byType: Record<string, number>;
  byPriority: Record<string, number>;
  todayCount: number;
  weekCount: number;
}

export class NotificationService {
  private static instance: NotificationService;
  private configs: NotificationConfig[] = [];
  private notifications: SystemNotification[] = [];
  private listeners: Array<(notification: SystemNotification) => void> = [];
  private statsListeners: Array<(stats: NotificationStats) => void> = [];
  private permissionGranted = false;

  private constructor() {
    this.loadConfigs();
    this.loadNotifications();
    this.initializeBrowserNotifications();
    this.startSystemMonitoring();
  }

  static getInstance(): NotificationService {
    if (!NotificationService.instance) {
      NotificationService.instance = new NotificationService();
    }
    return NotificationService.instance;
  }

  // Inicializar notificaciones del navegador
  async initializeBrowserNotifications(): Promise<void> {
    if ('Notification' in window) {
      const permission = await Notification.requestPermission();
      this.permissionGranted = permission === 'granted';
      console.log(`Permisos de notificación: ${permission}`);
    }
  }

  // Configuraciones predeterminadas
  private getDefaultConfigs(): NotificationConfig[] {
    return [
      {
        id: 'sales-high-amount',
        type: 'sales',
        title: 'Venta de Alto Valor',
        enabled: true,
        conditions: [
          {
            id: 'amount-condition',
            field: 'total',
            operator: 'greater',
            value: 1000,
            description: 'Total de venta mayor a $1,000'
          }
        ],
        actions: [
          {
            id: 'browser-notification',
            type: 'browser_notification',
            config: { sound: true, icon: '/favicon.ico' }
          },
          {
            id: 'toast-notification',
            type: 'toast',
            config: { duration: 5000, type: 'success' }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'high',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'sound', enabled: true, config: { volume: 0.7 } },
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'inventory-low-stock',
        type: 'inventory',
        title: 'Stock Bajo',
        enabled: true,
        conditions: [
          {
            id: 'stock-condition',
            field: 'stock',
            operator: 'less',
            value: 10,
            description: 'Stock menor a 10 unidades'
          }
        ],
        actions: [
          {
            id: 'browser-notification',
            type: 'browser_notification',
            config: { requireInteraction: true }
          }
        ],
        scheduling: {
          immediate: false,
          delay: 30,
          recurring: true,
          interval: 180, // cada 3 horas
          workingHours: true,
          startTime: '08:00',
          endTime: '18:00'
        },
        priority: 'medium',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'payment-failed',
        type: 'payments',
        title: 'Pago Fallido',
        enabled: true,
        conditions: [
          {
            id: 'payment-status',
            field: 'status',
            operator: 'equals',
            value: 'failed',
            description: 'Estado de pago = fallido'
          }
        ],
        actions: [
          {
            id: 'popup-notification',
            type: 'popup',
            config: { modal: true, blocking: true }
          },
          {
            id: 'sound-alert',
            type: 'sound',
            config: { sound: 'error', repeat: 2 }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'critical',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'sound', enabled: true, config: { volume: 1.0 } },
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'user-login-failed',
        type: 'security',
        title: 'Intento de Login Fallido',
        enabled: true,
        conditions: [
          {
            id: 'login-attempts',
            field: 'failed_attempts',
            operator: 'greater',
            value: 3,
            description: 'Más de 3 intentos fallidos'
          }
        ],
        actions: [
          {
            id: 'security-alert',
            type: 'browser_notification',
            config: { 
              requireInteraction: true, 
              badge: '/security-icon.png',
              tag: 'security'
            }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'critical',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'sound', enabled: true, config: { volume: 0.9 } }
        ]
      },
      {
        id: 'daily-sales-summary',
        type: 'sales',
        title: 'Resumen Diario de Ventas',
        enabled: false,
        conditions: [
          {
            id: 'time-condition',
            field: 'time',
            operator: 'equals',
            value: '18:00',
            description: 'A las 6:00 PM'
          }
        ],
        actions: [
          {
            id: 'summary-notification',
            type: 'browser_notification',
            config: { 
              persistant: true,
              data: { type: 'daily_summary' }
            }
          }
        ],
        scheduling: {
          immediate: false,
          delay: 0,
          recurring: true,
          interval: 1440, // cada 24 horas
          workingHours: true,
          startTime: '18:00',
          endTime: '18:01'
        },
        priority: 'low',
        channels: [
          { type: 'browser', enabled: true, config: {} }
        ]
      },
      {
        id: 'system-backup-reminder',
        type: 'system',
        title: 'Recordatorio de Respaldo',
        enabled: false,
        conditions: [
          {
            id: 'backup-days',
            field: 'days_since_backup',
            operator: 'greater',
            value: 7,
            description: 'Más de 7 días sin respaldo'
          }
        ],
        actions: [
          {
            id: 'backup-reminder',
            type: 'toast',
            config: { 
              duration: 8000,
              type: 'warning',
              actions: [
                { label: 'Hacer Respaldo', action: 'backup' },
                { label: 'Recordar Más Tarde', action: 'snooze' }
              ]
            }
          }
        ],
        scheduling: {
          immediate: false,
          delay: 60,
          recurring: true,
          interval: 1440,
          workingHours: true,
          startTime: '09:00',
          endTime: '17:00'
        },
        priority: 'medium',
        channels: [
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'backup-completed',
        type: 'system',
        title: 'Respaldo Completado',
        enabled: true,
        conditions: [
          {
            id: 'backup-status',
            field: 'status',
            operator: 'equals',
            value: 'completed',
            description: 'Respaldo completado exitosamente'
          }
        ],
        actions: [
          {
            id: 'backup-success-notification',
            type: 'browser_notification',
            config: { icon: '/favicon.ico', requireInteraction: false }
          },
          {
            id: 'backup-success-toast',
            type: 'toast',
            config: { duration: 5000, type: 'success' }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'medium',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'backup-failed',
        type: 'system',
        title: 'Error en Respaldo',
        enabled: true,
        conditions: [
          {
            id: 'backup-error',
            field: 'status',
            operator: 'equals',
            value: 'failed',
            description: 'Error en proceso de respaldo'
          }
        ],
        actions: [
          {
            id: 'backup-error-notification',
            type: 'browser_notification',
            config: { 
              requireInteraction: true,
              badge: '/error-icon.png',
              tag: 'backup-error'
            }
          },
          {
            id: 'backup-error-popup',
            type: 'popup',
            config: { modal: true, blocking: false }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'critical',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'sound', enabled: true, config: { volume: 0.8 } },
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'restore-completed',
        type: 'system',
        title: 'Restauración Completada',
        enabled: true,
        conditions: [
          {
            id: 'restore-status',
            field: 'status',
            operator: 'equals',
            value: 'completed',
            description: 'Restauración completada exitosamente'
          }
        ],
        actions: [
          {
            id: 'restore-success-notification',
            type: 'browser_notification',
            config: { icon: '/favicon.ico', requireInteraction: true }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'high',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'user-login-success',
        type: 'security',
        title: 'Login Exitoso',
        enabled: true,
        conditions: [
          {
            id: 'login-success',
            field: 'status',
            operator: 'equals',
            value: 'success',
            description: 'Usuario logueado exitosamente'
          }
        ],
        actions: [
          {
            id: 'login-success-log',
            type: 'toast',
            config: { duration: 3000, type: 'success' }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'low',
        channels: [
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'user-login-failed',
        type: 'security',
        title: 'Intento de Login Fallido',
        enabled: true,
        conditions: [
          {
            id: 'login-failed',
            field: 'status',
            operator: 'equals',
            value: 'failed',
            description: 'Intento de login fallido'
          }
        ],
        actions: [
          {
            id: 'login-failed-notification',
            type: 'browser_notification',
            config: { 
              requireInteraction: true,
              badge: '/security-icon.png',
              tag: 'security-alert'
            }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'high',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'sound', enabled: true, config: { volume: 0.7 } }
        ]
      },
      {
        id: 'account-locked',
        type: 'security',
        title: 'Cuenta Bloqueada',
        enabled: true,
        conditions: [
          {
            id: 'account-status',
            field: 'status',
            operator: 'equals',
            value: 'locked',
            description: 'Cuenta de usuario bloqueada'
          }
        ],
        actions: [
          {
            id: 'account-locked-notification',
            type: 'browser_notification',
            config: { 
              requireInteraction: true,
              badge: '/warning-icon.png',
              tag: 'account-security'
            }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'critical',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'sound', enabled: true, config: { volume: 0.9 } },
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'account-unlocked',
        type: 'security',
        title: 'Cuenta Desbloqueada',
        enabled: true,
        conditions: [
          {
            id: 'account-unlock',
            field: 'status',
            operator: 'equals',
            value: 'unlocked',
            description: 'Cuenta de usuario desbloqueada'
          }
        ],
        actions: [
          {
            id: 'account-unlocked-notification',
            type: 'toast',
            config: { duration: 5000, type: 'success' }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'medium',
        channels: [
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'account-deleted',
        type: 'security',
        title: 'Cuenta Eliminada',
        enabled: true,
        conditions: [
          {
            id: 'account-deletion',
            field: 'status',
            operator: 'equals',
            value: 'deleted',
            description: 'Cuenta de usuario eliminada'
          }
        ],
        actions: [
          {
            id: 'account-deleted-notification',
            type: 'browser_notification',
            config: { 
              requireInteraction: true,
              badge: '/error-icon.png',
              tag: 'account-management'
            }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'high',
        channels: [
          { type: 'browser', enabled: true, config: {} },
          { type: 'visual', enabled: true, config: {} }
        ]
      },
      {
        id: 'email-verification-sent',
        type: 'system',
        title: 'Verificación de Email Enviada',
        enabled: true,
        conditions: [
          {
            id: 'email-verification',
            field: 'status',
            operator: 'equals',
            value: 'sent',
            description: 'Email de verificación enviado'
          }
        ],
        actions: [
          {
            id: 'verification-sent-notification',
            type: 'toast',
            config: { duration: 7000, type: 'info' }
          }
        ],
        scheduling: {
          immediate: true,
          delay: 0,
          recurring: false,
          interval: 0,
          workingHours: false
        },
        priority: 'low',
        channels: [
          { type: 'visual', enabled: true, config: {} }
        ]
      }
    ];
  }

  // Cargar configuraciones
  private loadConfigs(): void {
    try {
      const saved = localStorage.getItem('notificationConfigs');
      if (saved) {
        this.configs = JSON.parse(saved);
      } else {
        this.configs = this.getDefaultConfigs();
        this.saveConfigs();
      }
    } catch (error) {
      console.error('Error loading notification configs:', error);
      this.configs = this.getDefaultConfigs();
    }
  }

  // Guardar configuraciones
  private saveConfigs(): void {
    try {
      localStorage.setItem('notificationConfigs', JSON.stringify(this.configs));
    } catch (error) {
      console.error('Error saving notification configs:', error);
    }
  }

  // Cargar notificaciones
  private loadNotifications(): void {
    try {
      const saved = localStorage.getItem('systemNotifications');
      if (saved) {
        this.notifications = JSON.parse(saved).map((n: any) => ({
          ...n,
          timestamp: new Date(n.timestamp)
        }));
      }
    } catch (error) {
      console.error('Error loading notifications:', error);
      this.notifications = [];
    }
  }

  // Guardar notificaciones
  private saveNotifications(): void {
    try {
      localStorage.setItem('systemNotifications', JSON.stringify(this.notifications));
    } catch (error) {
      console.error('Error saving notifications:', error);
    }
  }

  // Iniciar monitoreo del sistema
  private startSystemMonitoring(): void {
    // Monitorear eventos de localStorage para ventas
    window.addEventListener('storage', (e) => {
      if (e.key === 'sales' || e.key === 'products' || e.key === 'customers') {
        this.checkSystemEvents(e.key, e.newValue);
      }
    });

    // Monitoreo periódico cada 5 minutos
    setInterval(() => {
      this.performScheduledChecks();
    }, 5 * 60 * 1000);

    // Monitoreo de stock bajo cada hora
    setInterval(() => {
      this.checkLowStock();
    }, 60 * 60 * 1000);

    console.log('Sistema de monitoreo de notificaciones iniciado');
  }

  // Verificar eventos del sistema
  private checkSystemEvents(key: string, value: string | null): void {
    if (!value) return;

    try {
      const data = JSON.parse(value);
      
      if (key === 'sales' && Array.isArray(data)) {
        // Verificar ventas de alto valor
        const latestSale = data[data.length - 1];
        if (latestSale && latestSale.total) {
          this.triggerEvent('sales', 'sale_completed', {
            total: latestSale.total,
            items: latestSale.items?.length || 0,
            customer: latestSale.customer || 'Cliente general',
            timestamp: new Date()
          });
        }
      }
    } catch (error) {
      console.error('Error checking system events:', error);
    }
  }

  // Verificar stock bajo
  private checkLowStock(): void {
    try {
      const products = JSON.parse(localStorage.getItem('products') || '[]');
      const lowStockProducts = products.filter((p: any) => p.stock < 10);
      
      if (lowStockProducts.length > 0) {
        lowStockProducts.forEach((product: any) => {
          this.triggerEvent('inventory', 'low_stock', {
            product: product.name,
            stock: product.stock,
            minimum: 10,
            productId: product.id
          });
        });
      }
    } catch (error) {
      console.error('Error checking low stock:', error);
    }
  }

  // Realizar verificaciones programadas
  private performScheduledChecks(): void {
    const now = new Date();
    const timeString = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    this.configs.forEach(config => {
      if (!config.enabled) return;
      
      const { scheduling } = config;
      
      // Verificar si es hora de enviar notificación recurrente
      if (scheduling.recurring && scheduling.startTime === timeString) {
        this.processNotificationConfig(config, {
          type: 'scheduled',
          time: timeString,
          date: now.toDateString()
        });
      }
    });
  }

  // Disparar evento del sistema
  triggerEvent(type: string, event: string, data: Record<string, any>): void {
    const relevantConfigs = this.configs.filter(config => 
      config.enabled && config.type === type
    );

    relevantConfigs.forEach(config => {
      const matches = this.evaluateConditions(config.conditions, data);
      if (matches) {
        this.processNotificationConfig(config, data);
      }
    });
  }

  // Evaluar condiciones
  private evaluateConditions(conditions: NotificationCondition[], data: Record<string, any>): boolean {
    return conditions.every(condition => {
      const fieldValue = data[condition.field];
      if (fieldValue === undefined) return false;

      switch (condition.operator) {
        case 'equals':
          return fieldValue === condition.value;
        case 'not_equals':
          return fieldValue !== condition.value;
        case 'greater':
          return Number(fieldValue) > Number(condition.value);
        case 'less':
          return Number(fieldValue) < Number(condition.value);
        case 'contains':
          return String(fieldValue).toLowerCase().includes(String(condition.value).toLowerCase());
        default:
          return false;
      }
    });
  }

  // Procesar configuración de notificación
  private processNotificationConfig(config: NotificationConfig, data: Record<string, any>): void {
    const notification: SystemNotification = {
      id: `${config.id}-${Date.now()}`,
      configId: config.id,
      title: config.title,
      message: this.generateMessage(config, data),
      type: this.getNotificationType(config.priority),
      priority: config.priority,
      timestamp: new Date(),
      read: false,
      dismissed: false,
      data,
      source: config.type
    };

    // Verificar horario de trabajo si está configurado
    if (config.scheduling.workingHours && !this.isWorkingHours(config.scheduling)) {
      // Programar para más tarde
      this.scheduleNotification(notification, config.scheduling);
      return;
    }

    // Aplicar delay si está configurado
    if (config.scheduling.delay > 0) {
      setTimeout(() => {
        this.deliverNotification(notification, config);
      }, config.scheduling.delay * 60 * 1000);
    } else {
      this.deliverNotification(notification, config);
    }
  }

  // Generar mensaje de notificación
  private generateMessage(config: NotificationConfig, data: Record<string, any>): string {
    switch (config.id) {
      case 'sales-high-amount':
        return `Nueva venta de $${data.total?.toFixed(2)} realizada${data.customer ? ` para ${data.customer}` : ''}`;
      case 'inventory-low-stock':
        return `Stock bajo: ${data.product} (${data.stock} unidades restantes)`;
      case 'payment-failed':
        return `Error en el pago: ${data.error || 'Error desconocido'}`;
      case 'user-login-failed':
        return `${data.failed_attempts} intentos de login fallidos detectados`;
      case 'daily-sales-summary':
        return `Resumen del día: ${data.sales_count || 0} ventas por $${data.total_amount?.toFixed(2) || '0.00'}`;
      case 'system-backup-reminder':
        return `Han pasado ${data.days_since_backup} días desde el último respaldo`;
      default:
        return `Notificación: ${config.title}`;
    }
  }

  // Obtener tipo de notificación
  private getNotificationType(priority: string): 'info' | 'success' | 'warning' | 'error' {
    switch (priority) {
      case 'critical':
        return 'error';
      case 'high':
        return 'warning';
      case 'medium':
        return 'info';
      case 'low':
        return 'info';
      default:
        return 'info';
    }
  }

  // Verificar horario de trabajo
  private isWorkingHours(scheduling: NotificationScheduling): boolean {
    if (!scheduling.workingHours || !scheduling.startTime || !scheduling.endTime) {
      return true;
    }

    const now = new Date();
    const currentTime = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
    
    return currentTime >= scheduling.startTime && currentTime <= scheduling.endTime;
  }

  // Programar notificación
  private scheduleNotification(notification: SystemNotification, scheduling: NotificationScheduling): void {
    // En una implementación real, esto se manejaría con un scheduler más sofisticado
    console.log('Notificación programada para horario de trabajo:', notification.title);
  }

  // Entregar notificación
  private deliverNotification(notification: SystemNotification, config: NotificationConfig): void {
    // Agregar a la lista de notificaciones
    this.notifications.unshift(notification);
    
    // Mantener solo las últimas 100 notificaciones
    if (this.notifications.length > 100) {
      this.notifications = this.notifications.slice(0, 100);
    }

    this.saveNotifications();

    // Ejecutar acciones configuradas
    config.actions.forEach(action => {
      this.executeAction(action, notification);
    });

    // Notificar a los listeners
    this.listeners.forEach(listener => listener(notification));
    this.notifyStatsListeners();

    console.log(`Notificación entregada: ${notification.title}`);
  }

  // Ejecutar acción
  private executeAction(action: NotificationAction, notification: SystemNotification): void {
    switch (action.type) {
      case 'browser_notification':
        this.showBrowserNotification(notification, action.config);
        break;
      case 'sound':
        this.playNotificationSound(action.config);
        break;
      case 'popup':
        this.showPopupNotification(notification, action.config);
        break;
      case 'toast':
        this.showToastNotification(notification, action.config);
        break;
    }
  }

  // Mostrar notificación del navegador
  private showBrowserNotification(notification: SystemNotification, config: Record<string, any>): void {
    if (!this.permissionGranted || !('Notification' in window)) return;

    try {
      const options: NotificationOptions = {
        body: notification.message,
        icon: config.icon || '/favicon.ico',
        badge: config.badge,
        tag: config.tag || notification.configId,
        requireInteraction: config.requireInteraction || false,
        data: notification.data
      };

      const browserNotification = new Notification(notification.title, options);
      
      browserNotification.onclick = () => {
        window.focus();
        this.markAsRead(notification.id);
        browserNotification.close();
      };

      // Auto-cerrar después de 5 segundos si no requiere interacción
      if (!config.requireInteraction) {
        setTimeout(() => {
          browserNotification.close();
        }, 5000);
      }
    } catch (error) {
      console.error('Error showing browser notification:', error);
    }
  }

  // Reproducir sonido de notificación
  private playNotificationSound(config: Record<string, any>): void {
    try {
      // Crear contexto de audio
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      
      // Generar tono de notificación
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
      gainNode.gain.setValueAtTime(config.volume || 0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.5);
      
      // Repetir si está configurado
      if (config.repeat && config.repeat > 1) {
        for (let i = 1; i < config.repeat; i++) {
          setTimeout(() => {
            this.playNotificationSound({ ...config, repeat: 1 });
          }, i * 700);
        }
      }
    } catch (error) {
      console.error('Error playing notification sound:', error);
    }
  }

  // Mostrar popup de notificación
  private showPopupNotification(notification: SystemNotification, config: Record<string, any>): void {
    // Esto se implementaría con el sistema de modales de la aplicación
    const event = new CustomEvent('showNotificationPopup', {
      detail: { notification, config }
    });
    window.dispatchEvent(event);
  }

  // Mostrar toast de notificación
  private showToastNotification(notification: SystemNotification, config: Record<string, any>): void {
    // Esto se implementaría con el sistema de toast de la aplicación
    const event = new CustomEvent('showNotificationToast', {
      detail: { notification, config }
    });
    window.dispatchEvent(event);
  }

  // API Pública
  getConfigs(): NotificationConfig[] {
    return [...this.configs];
  }

  updateConfig(configId: string, updates: Partial<NotificationConfig>): boolean {
    const index = this.configs.findIndex(c => c.id === configId);
    if (index >= 0) {
      this.configs[index] = { ...this.configs[index], ...updates };
      this.saveConfigs();
      return true;
    }
    return false;
  }

  addConfig(config: NotificationConfig): void {
    this.configs.push(config);
    this.saveConfigs();
  }

  removeConfig(configId: string): boolean {
    const index = this.configs.findIndex(c => c.id === configId);
    if (index >= 0) {
      this.configs.splice(index, 1);
      this.saveConfigs();
      return true;
    }
    return false;
  }

  getNotifications(): SystemNotification[] {
    return [...this.notifications];
  }

  markAsRead(notificationId: string): boolean {
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.read = true;
      this.saveNotifications();
      this.notifyStatsListeners();
      return true;
    }
    return false;
  }

  markAllAsRead(): void {
    this.notifications.forEach(n => n.read = true);
    this.saveNotifications();
    this.notifyStatsListeners();
  }

  dismissNotification(notificationId: string): boolean {
    const notification = this.notifications.find(n => n.id === notificationId);
    if (notification) {
      notification.dismissed = true;
      this.saveNotifications();
      this.notifyStatsListeners();
      return true;
    }
    return false;
  }

  clearAll(): void {
    this.notifications = [];
    this.saveNotifications();
    this.notifyStatsListeners();
  }

  getStats(): NotificationStats {
    const total = this.notifications.length;
    const unread = this.notifications.filter(n => !n.read).length;
    
    const byType: Record<string, number> = {};
    const byPriority: Record<string, number> = {};
    
    this.notifications.forEach(n => {
      byType[n.source] = (byType[n.source] || 0) + 1;
      byPriority[n.priority] = (byPriority[n.priority] || 0) + 1;
    });

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const todayCount = this.notifications.filter(n => n.timestamp >= today).length;

    const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
    const weekCount = this.notifications.filter(n => n.timestamp >= weekAgo).length;

    return {
      total,
      unread,
      byType,
      byPriority,
      todayCount,
      weekCount
    };
  }

  // Listeners
  addListener(listener: (notification: SystemNotification) => void): void {
    this.listeners.push(listener);
  }

  removeListener(listener: (notification: SystemNotification) => void): void {
    const index = this.listeners.indexOf(listener);
    if (index >= 0) {
      this.listeners.splice(index, 1);
    }
  }

  addStatsListener(listener: (stats: NotificationStats) => void): void {
    this.statsListeners.push(listener);
  }

  removeStatsListener(listener: (stats: NotificationStats) => void): void {
    const index = this.statsListeners.indexOf(listener);
    if (index >= 0) {
      this.statsListeners.splice(index, 1);
    }
  }

  private notifyStatsListeners(): void {
    const stats = this.getStats();
    this.statsListeners.forEach(listener => listener(stats));
  }

  // Métodos de prueba
  sendTestNotification(type: string = 'info'): void {
    const testNotification: SystemNotification = {
      id: `test-${Date.now()}`,
      configId: 'test',
      title: 'Notificación de Prueba',
      message: 'Esta es una notificación de prueba del sistema',
      type: type as any,
      priority: 'medium',
      timestamp: new Date(),
      read: false,
      dismissed: false,
      source: 'system'
    };

    this.deliverNotification(testNotification, {
      id: 'test',
      type: 'system',
      title: 'Test',
      enabled: true,
      conditions: [],
      actions: [
        {
          id: 'test-action',
          type: 'browser_notification',
          config: {}
        }
      ],
      scheduling: {
        immediate: true,
        delay: 0,
        recurring: false,
        interval: 0,
        workingHours: false
      },
      priority: 'medium',
      channels: []
    });
  }
}

// Instancia singleton
export const notificationService = NotificationService.getInstance();
// Servicio completo de auditoría y trazabilidad para NextPOS
import { 
  collection, 
  addDoc, 
  query, 
  orderBy, 
  limit, 
  where, 
  getDocs, 
  onSnapshot,
  serverTimestamp,
  Timestamp,
  startAfter,
  endBefore
} from 'firebase/firestore';
import { db } from '@/config/firebase';

export interface AuditEvent {
  id?: string;
  timestamp: Date | Timestamp;
  userId: string;
  userName: string;
  userRole: string;
  userEmail?: string;
  module: string;
  action: 'create' | 'read' | 'update' | 'delete' | 'login' | 'logout' | 'export' | 'import' | 'backup' | 'restore' | 'config' | 'error';
  entityType: string;
  entityId?: string;
  entityName?: string;
  description: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  changes?: string[];
  ipAddress?: string;
  deviceInfo?: string;
  sessionId?: string;
  location?: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'success' | 'error' | 'warning' | 'info';
  duration?: number; // Duración de la operación en ms
  details?: string;
  metadata?: Record<string, any>;
  tags?: string[];
  affectedUsers?: string[];
  riskLevel?: 'none' | 'low' | 'medium' | 'high' | 'critical';
  complianceFlags?: string[];
  parentEventId?: string; // Para eventos relacionados
}

export interface AuditFilters {
  module?: string;
  action?: string;
  severity?: string;
  status?: string;
  userId?: string;
  entityType?: string;
  dateFrom?: Date;
  dateTo?: Date;
  searchText?: string;
  limit?: number;
  riskLevel?: string;
  tags?: string[];
}

export interface AuditStats {
  totalEvents: number;
  todayEvents: number;
  criticalEvents: number;
  errorEvents: number;
  activeUsers: number;
  mostActiveModule: string;
  averageEventsPerHour: number;
  complianceScore: number;
  riskScore: number;
  topUsers: Array<{
    userId: string;
    userName: string;
    eventCount: number;
  }>;
  moduleStats: Array<{
    module: string;
    eventCount: number;
    errorRate: number;
  }>;
  recentTrends: {
    dailyEvents: number[];
    weeklyComparison: number;
    monthlyComparison: number;
  };
}

export interface ComplianceReport {
  id: string;
  generatedAt: Date;
  period: {
    from: Date;
    to: Date;
  };
  totalEvents: number;
  complianceViolations: Array<{
    type: string;
    severity: string;
    count: number;
    description: string;
  }>;
  userActivities: Array<{
    userId: string;
    userName: string;
    actions: number;
    riskScore: number;
    violations: string[];
  }>;
  systemHealth: {
    uptime: number;
    errorRate: number;
    averageResponseTime: number;
  };
  recommendations: string[];
}

class AuditService {
  private static instance: AuditService;
  private eventsCollection = collection(db, 'audit_events');

  static getInstance(): AuditService {
    if (!AuditService.instance) {
      AuditService.instance = new AuditService();
    }
    return AuditService.instance;
  }

  // Registrar evento de auditoría
  async logEvent(event: Omit<AuditEvent, 'id' | 'timestamp'>): Promise<string> {
    try {
      const auditEvent: any = {
        ...event,
        timestamp: serverTimestamp(),
        ipAddress: event.ipAddress || this.getClientIP(),
        deviceInfo: event.deviceInfo || this.getDeviceInfo(),
        sessionId: event.sessionId || this.getSessionId(),
        location: event.location || this.getLocation(),
      };

      const docRef = await addDoc(this.eventsCollection, auditEvent);
      
      // Emitir evento para actualizaciones en tiempo real
      window.dispatchEvent(new CustomEvent('auditEventLogged', {
        detail: { ...auditEvent, id: docRef.id }
      }));

      return docRef.id;
    } catch (error) {
      console.error('Error logging audit event:', error);
      throw error;
    }
  }

  // Obtener eventos con filtros
  async getEvents(filters: AuditFilters = {}): Promise<AuditEvent[]> {
    try {
      let q = query(
        this.eventsCollection,
        orderBy('timestamp', 'desc')
      );

      // Aplicar filtros
      if (filters.module) {
        q = query(q, where('module', '==', filters.module));
      }
      if (filters.action) {
        q = query(q, where('action', '==', filters.action));
      }
      if (filters.severity) {
        q = query(q, where('severity', '==', filters.severity));
      }
      if (filters.status) {
        q = query(q, where('status', '==', filters.status));
      }
      if (filters.userId) {
        q = query(q, where('userId', '==', filters.userId));
      }
      if (filters.dateFrom) {
        q = query(q, where('timestamp', '>=', filters.dateFrom));
      }
      if (filters.dateTo) {
        q = query(q, where('timestamp', '<=', filters.dateTo));
      }

      // Aplicar límite
      if (filters.limit) {
        q = query(q, limit(filters.limit));
      }

      const querySnapshot = await getDocs(q);
      const events: AuditEvent[] = [];

      querySnapshot.forEach((doc) => {
        const data = doc.data();
        events.push({
          id: doc.id,
          ...data,
          timestamp: data.timestamp?.toDate() || new Date(),
        } as AuditEvent);
      });

      // Filtro de texto (lado cliente)
      if (filters.searchText) {
        const searchLower = filters.searchText.toLowerCase();
        return events.filter(event => 
          event.description.toLowerCase().includes(searchLower) ||
          event.entityName?.toLowerCase().includes(searchLower) ||
          event.userName.toLowerCase().includes(searchLower) ||
          event.module.toLowerCase().includes(searchLower)
        );
      }

      return events;
    } catch (error) {
      console.error('Error getting audit events:', error);
      throw error;
    }
  }

  // Escuchar eventos en tiempo real
  subscribeToEvents(
    callback: (events: AuditEvent[]) => void,
    filters: AuditFilters = {}
  ): () => void {
    let q = query(
      this.eventsCollection,
      orderBy('timestamp', 'desc'),
      limit(filters.limit || 100)
    );

    // Aplicar filtros básicos
    if (filters.module) {
      q = query(q, where('module', '==', filters.module));
    }
    if (filters.severity) {
      q = query(q, where('severity', '==', filters.severity));
    }

    const unsubscribe = onSnapshot(q, (querySnapshot) => {
      const events: AuditEvent[] = [];
      querySnapshot.forEach((doc) => {
        const data = doc.data();
        events.push({
          id: doc.id,
          ...data,
          timestamp: data.timestamp?.toDate() || new Date(),
        } as AuditEvent);
      });
      callback(events);
    });

    return unsubscribe;
  }

  // Obtener estadísticas de auditoría
  async getStats(period: 'today' | 'week' | 'month' | 'year' = 'today'): Promise<AuditStats> {
    try {
      const now = new Date();
      let startDate: Date;

      switch (period) {
        case 'today':
          startDate = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          break;
        case 'week':
          startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          break;
        case 'year':
          startDate = new Date(now.getFullYear(), 0, 1);
          break;
      }

      const events = await this.getEvents({ 
        dateFrom: startDate,
        limit: 1000 
      });

      // Calcular estadísticas
      const totalEvents = events.length;
      const todayEvents = events.filter(e => 
        e.timestamp instanceof Date && 
        e.timestamp.toDateString() === now.toDateString()
      ).length;
      
      const criticalEvents = events.filter(e => e.severity === 'critical').length;
      const errorEvents = events.filter(e => e.status === 'error').length;
      
      const uniqueUsers = new Set(events.map(e => e.userId)).size;
      
      // Módulo más activo
      const moduleCount = events.reduce((acc, event) => {
        acc[event.module] = (acc[event.module] || 0) + 1;
        return acc;
      }, {} as Record<string, number>);
      
      const mostActiveModule = Object.entries(moduleCount)
        .sort(([,a], [,b]) => b - a)[0]?.[0] || 'ninguno';

      // Top usuarios
      const userCount = events.reduce((acc, event) => {
        const key = event.userId;
        if (!acc[key]) {
          acc[key] = {
            userId: event.userId,
            userName: event.userName,
            eventCount: 0
          };
        }
        acc[key].eventCount++;
        return acc;
      }, {} as Record<string, any>);

      const topUsers = Object.values(userCount)
        .sort((a: any, b: any) => b.eventCount - a.eventCount)
        .slice(0, 5);

      // Estadísticas por módulo
      const moduleStats = Object.entries(moduleCount).map(([module, count]) => ({
        module,
        eventCount: count,
        errorRate: events.filter(e => e.module === module && e.status === 'error').length / count
      }));

      // Tendencias diarias (últimos 7 días)
      const dailyEvents: number[] = [];
      for (let i = 6; i >= 0; i--) {
        const date = new Date(now.getTime() - i * 24 * 60 * 60 * 1000);
        const dayEvents = events.filter(e => 
          e.timestamp instanceof Date &&
          e.timestamp.toDateString() === date.toDateString()
        ).length;
        dailyEvents.push(dayEvents);
      }

      return {
        totalEvents,
        todayEvents,
        criticalEvents,
        errorEvents,
        activeUsers: uniqueUsers,
        mostActiveModule,
        averageEventsPerHour: totalEvents / (period === 'today' ? 24 : 24 * 7),
        complianceScore: Math.max(0, 100 - (criticalEvents * 10) - (errorEvents * 5)),
        riskScore: Math.min(100, (criticalEvents * 20) + (errorEvents * 10)),
        topUsers,
        moduleStats,
        recentTrends: {
          dailyEvents,
          weeklyComparison: 0, // Se calcularía comparando con semana anterior
          monthlyComparison: 0  // Se calcularía comparando con mes anterior
        }
      };
    } catch (error) {
      console.error('Error getting audit stats:', error);
      throw error;
    }
  }

  // Generar reporte de cumplimiento
  async generateComplianceReport(
    startDate: Date, 
    endDate: Date
  ): Promise<ComplianceReport> {
    try {
      const events = await this.getEvents({
        dateFrom: startDate,
        dateTo: endDate,
        limit: 10000
      });

      const violations = [
        {
          type: 'unauthorized_access',
          severity: 'high',
          count: events.filter(e => e.tags?.includes('unauthorized')).length,
          description: 'Intentos de acceso no autorizado'
        },
        {
          type: 'data_modification',
          severity: 'medium',
          count: events.filter(e => e.action === 'update' && e.severity === 'high').length,
          description: 'Modificaciones críticas de datos'
        },
        {
          type: 'security_errors',
          severity: 'critical',
          count: events.filter(e => e.module === 'security' && e.status === 'error').length,
          description: 'Errores de seguridad del sistema'
        }
      ];

      const userActivities = Object.values(
        events.reduce((acc, event) => {
          if (!acc[event.userId]) {
            acc[event.userId] = {
              userId: event.userId,
              userName: event.userName,
              actions: 0,
              riskScore: 0,
              violations: []
            };
          }
          acc[event.userId].actions++;
          if (event.severity === 'critical') {
            acc[event.userId].riskScore += 20;
            acc[event.userId].violations.push(event.description);
          }
          return acc;
        }, {} as Record<string, any>)
      );

      return {
        id: `COMP-${Date.now()}`,
        generatedAt: new Date(),
        period: { from: startDate, to: endDate },
        totalEvents: events.length,
        complianceViolations: violations,
        userActivities,
        systemHealth: {
          uptime: 99.5, // Se obtendría de métricas reales
          errorRate: (events.filter(e => e.status === 'error').length / events.length) * 100,
          averageResponseTime: 150 // ms
        },
        recommendations: [
          'Implementar autenticación de dos factores',
          'Revisar permisos de usuarios con alta actividad',
          'Configurar alertas para eventos críticos',
          'Realizar auditoría de seguridad mensual'
        ]
      };
    } catch (error) {
      console.error('Error generating compliance report:', error);
      throw error;
    }
  }

  // Métodos de utilidad privados
  private getClientIP(): string {
    // En un entorno real, esto se obtendría del backend
    return 'unknown';
  }

  private getDeviceInfo(): string {
    const ua = navigator.userAgent;
    const browser = this.getBrowserInfo(ua);
    const os = this.getOSInfo(ua);
    return `${browser} / ${os}`;
  }

  private getBrowserInfo(userAgent: string): string {
    if (userAgent.includes('Chrome')) return 'Chrome';
    if (userAgent.includes('Firefox')) return 'Firefox';
    if (userAgent.includes('Safari')) return 'Safari';
    if (userAgent.includes('Edge')) return 'Edge';
    return 'Unknown Browser';
  }

  private getOSInfo(userAgent: string): string {
    if (userAgent.includes('Windows NT 10.0')) return 'Windows 10/11';
    if (userAgent.includes('Windows NT 6.3')) return 'Windows 8.1';
    if (userAgent.includes('Windows NT 6.1')) return 'Windows 7';
    if (userAgent.includes('Mac OS X')) return 'macOS';
    if (userAgent.includes('Linux')) return 'Linux';
    if (userAgent.includes('Android')) return 'Android';
    if (userAgent.includes('iOS')) return 'iOS';
    return 'Unknown OS';
  }

  private getSessionId(): string {
    let sessionId = sessionStorage.getItem('auditSessionId');
    if (!sessionId) {
      sessionId = `SES-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      sessionStorage.setItem('auditSessionId', sessionId);
    }
    return sessionId;
  }

  private getLocation(): string {
    // En un entorno real, esto se obtendría de geolocalización
    return 'unknown';
  }

  // Métodos especializados para diferentes tipos de eventos
  async logUserAction(
    userId: string,
    userName: string,
    userRole: string,
    action: string,
    details: string,
    severity: 'low' | 'medium' | 'high' | 'critical' = 'low'
  ) {
    return this.logEvent({
      userId,
      userName,
      userRole,
      module: 'users',
      action: action as any,
      entityType: 'User',
      description: details,
      severity,
      status: 'success'
    });
  }

  async logSystemEvent(
    type: 'startup' | 'shutdown' | 'error' | 'warning' | 'maintenance',
    description: string,
    details?: Record<string, any>
  ) {
    return this.logEvent({
      userId: 'SYSTEM',
      userName: 'Sistema',
      userRole: 'system',
      module: 'system',
      action: type as any,
      entityType: 'System',
      description,
      severity: type === 'error' ? 'high' : type === 'warning' ? 'medium' : 'low',
      status: type === 'error' ? 'error' : 'info',
      metadata: details
    });
  }

  async logSecurityEvent(
    userId: string,
    userName: string,
    eventType: 'login' | 'logout' | 'failed_login' | 'password_change' | 'permission_change',
    details: string,
    riskLevel: 'none' | 'low' | 'medium' | 'high' | 'critical' = 'low'
  ) {
    return this.logEvent({
      userId,
      userName,
      userRole: 'unknown',
      module: 'security',
      action: eventType as any,
      entityType: 'Security',
      description: details,
      severity: riskLevel === 'critical' ? 'critical' : riskLevel === 'high' ? 'high' : 'medium',
      status: eventType === 'failed_login' ? 'error' : 'success',
      riskLevel,
      tags: ['security', eventType]
    });
  }

  async logBusinessEvent(
    userId: string,
    userName: string,
    userRole: string,
    module: string,
    action: 'create' | 'update' | 'delete',
    entityType: string,
    entityId: string,
    entityName: string,
    oldValues?: Record<string, any>,
    newValues?: Record<string, any>
  ) {
    const changes: string[] = [];
    if (oldValues && newValues) {
      for (const key in newValues) {
        if (oldValues[key] !== newValues[key]) {
          changes.push(`${key}: ${oldValues[key]} → ${newValues[key]}`);
        }
      }
    }

    return this.logEvent({
      userId,
      userName,
      userRole,
      module,
      action,
      entityType,
      entityId,
      entityName,
      description: `${action === 'create' ? 'Creación' : action === 'update' ? 'Actualización' : 'Eliminación'} de ${entityType}: ${entityName}`,
      oldValues,
      newValues,
      changes,
      severity: action === 'delete' ? 'medium' : 'low',
      status: 'success'
    });
  }

  // Limpiar eventos antiguos (para mantenimiento)
  async cleanupOldEvents(daysToKeep: number = 90): Promise<number> {
    try {
      const cutoffDate = new Date(Date.now() - daysToKeep * 24 * 60 * 60 * 1000);
      const oldEvents = await this.getEvents({
        dateTo: cutoffDate,
        limit: 1000
      });

      // En un entorno real, se haría una eliminación por lotes
      // Por ahora solo retornamos el conteo
      return oldEvents.length;
    } catch (error) {
      console.error('Error cleaning up old events:', error);
      throw error;
    }
  }
}

// Exportar instancia singleton
export const auditService = AuditService.getInstance();
export default auditService;
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  Bell,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Info,
  TrendingUp,
  TrendingDown,
  Target,
  Zap,
  Clock,
  Mail,
  MessageSquare,
  Settings,
  Plus,
  Edit,
  Trash2,
  Eye,
  EyeOff,
  Volume2,
  VolumeX,
  Calendar,
  Users,
  Package,
  DollarSign,
  ShoppingCart,
  Activity,
  BarChart3
} from 'lucide-react';
import { analyticsService, SalesMetrics, ProductMetrics, CustomerMetrics } from '@/services/analyticsService';

// Estilos CSS integrados para evitar archivos externos
const progressBarStyles = {
  progressBar: {
    transition: 'width 0.3s ease-in-out'
  }
};

// Tipos para el sistema de alertas
interface KPIAlert {
  id: string;
  name: string;
  description: string;
  metric: string;
  condition: 'greater_than' | 'less_than' | 'equals' | 'percentage_change' | 'trend_change';
  threshold: number;
  comparisonPeriod?: 'previous_day' | 'previous_week' | 'previous_month' | 'previous_year';
  severity: 'low' | 'medium' | 'high' | 'critical';
  isActive: boolean;
  frequency: 'real_time' | 'hourly' | 'daily' | 'weekly';
  channels: NotificationChannel[];
  lastTriggered?: Date;
  triggeredCount: number;
  createdAt: Date;
  updatedAt: Date;
}

interface NotificationChannel {
  type: 'in_app' | 'email' | 'sms' | 'webhook';
  enabled: boolean;
  config: {
    email?: string;
    phone?: string;
    webhookUrl?: string;
    slackChannel?: string;
  };
}

interface TriggeredAlert {
  id: string;
  alertId: string;
  alertName: string;
  message: string;
  currentValue: number;
  threshold: number;
  severity: 'low' | 'medium' | 'high' | 'critical';
  triggeredAt: Date;
  acknowledged: boolean;
  acknowledgedBy?: string;
  acknowledgedAt?: Date;
  resolved: boolean;
  resolvedAt?: Date;
  metadata: {
    metric: string;
    previousValue?: number;
    percentageChange?: number;
    trend?: 'up' | 'down' | 'stable';
  };
}

interface KPIThreshold {
  metric: string;
  name: string;
  category: string;
  currentValue: number;
  target: number;
  warning: number;
  critical: number;
  unit: string;
  format: 'currency' | 'percentage' | 'number';
  trend: 'up' | 'down' | 'stable';
  status: 'good' | 'warning' | 'critical';
}

export default function KPIAlertSystem() {
  const [alerts, setAlerts] = useState<KPIAlert[]>([]);
  const [triggeredAlerts, setTriggeredAlerts] = useState<TriggeredAlert[]>([]);
  const [kpiThresholds, setKPIThresholds] = useState<KPIThreshold[]>([]);
  const [selectedAlert, setSelectedAlert] = useState<KPIAlert | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isMonitoring, setIsMonitoring] = useState(false);
  const [notificationsEnabled, setNotificationsEnabled] = useState(true);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Estados para filtros
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterMetric, setFilterMetric] = useState<string>('all');

  // Formulario de nueva alerta
  const [alertForm, setAlertForm] = useState<Partial<KPIAlert>>({
    name: '',
    description: '',
    metric: 'total_sales',
    condition: 'less_than',
    threshold: 0,
    severity: 'medium',
    isActive: true,
    frequency: 'hourly',
    channels: [
      { type: 'in_app', enabled: true, config: {} },
      { type: 'email', enabled: false, config: {} }
    ]
  });

  // Métricas disponibles para alertas
  const availableMetrics = [
    { id: 'total_sales', name: 'Ventas Totales', category: 'Ventas', unit: 'USD', format: 'currency' as const },
    { id: 'transaction_count', name: 'Número de Transacciones', category: 'Ventas', unit: 'unidades', format: 'number' as const },
    { id: 'average_ticket', name: 'Ticket Promedio', category: 'Ventas', unit: 'USD', format: 'currency' as const },
    { id: 'customer_count', name: 'Clientes Únicos', category: 'Clientes', unit: 'personas', format: 'number' as const },
    { id: 'conversion_rate', name: 'Tasa de Conversión', category: 'Ventas', unit: '%', format: 'percentage' as const },
    { id: 'profit_margin', name: 'Margen de Ganancia', category: 'Financiero', unit: '%', format: 'percentage' as const },
    { id: 'inventory_turnover', name: 'Rotación de Inventario', category: 'Inventario', unit: 'veces', format: 'number' as const },
    { id: 'stock_level', name: 'Nivel de Stock', category: 'Inventario', unit: 'unidades', format: 'number' as const },
    { id: 'payment_failures', name: 'Fallos de Pago', category: 'Pagos', unit: 'errores', format: 'number' as const }
  ];

  useEffect(() => {
    loadAlerts();
    loadKPIThresholds();
    startMonitoring();
    
    return () => {
      setIsMonitoring(false);
    };
  }, []);

  useEffect(() => {
    if (isMonitoring) {
      const interval = setInterval(() => {
        checkAlerts();
      }, 60000); // Verificar cada minuto
      
      return () => clearInterval(interval);
    }
  }, [isMonitoring, alerts]);

  const loadAlerts = () => {
    const saved = localStorage.getItem('kpiAlerts');
    if (saved) {
      const parsedAlerts = JSON.parse(saved).map((alert: any) => ({
        ...alert,
        createdAt: new Date(alert.createdAt),
        updatedAt: new Date(alert.updatedAt),
        lastTriggered: alert.lastTriggered ? new Date(alert.lastTriggered) : undefined
      }));
      setAlerts(parsedAlerts);
    } else {
      // Crear alertas por defecto
      const defaultAlerts = createDefaultAlerts();
      setAlerts(defaultAlerts);
      localStorage.setItem('kpiAlerts', JSON.stringify(defaultAlerts));
    }

    const savedTriggered = localStorage.getItem('triggeredAlerts');
    if (savedTriggered) {
      const parsedTriggered = JSON.parse(savedTriggered).map((alert: any) => ({
        ...alert,
        triggeredAt: new Date(alert.triggeredAt),
        acknowledgedAt: alert.acknowledgedAt ? new Date(alert.acknowledgedAt) : undefined,
        resolvedAt: alert.resolvedAt ? new Date(alert.resolvedAt) : undefined
      }));
      setTriggeredAlerts(parsedTriggered);
    }
  };

  const loadKPIThresholds = async () => {
    try {
      const filter = { 
        dateRange: { 
          start: new Date(Date.now() - 24 * 60 * 60 * 1000), 
          end: new Date() 
        } 
      };
      
      const salesMetrics = analyticsService.getSalesMetrics(filter);
      const productMetrics = analyticsService.getProductMetrics(filter);
      
      const thresholds: KPIThreshold[] = [
        {
          metric: 'total_sales',
          name: 'Ventas Totales',
          category: 'Ventas',
          currentValue: salesMetrics.totalSales,
          target: 10000,
          warning: 7500,
          critical: 5000,
          unit: 'USD',
          format: 'currency',
          trend: salesMetrics.growthRate > 0 ? 'up' : salesMetrics.growthRate < 0 ? 'down' : 'stable',
          status: salesMetrics.totalSales >= 10000 ? 'good' : 
                  salesMetrics.totalSales >= 7500 ? 'warning' : 'critical'
        },
        {
          metric: 'transaction_count',
          name: 'Transacciones',
          category: 'Ventas',
          currentValue: salesMetrics.transactionCount,
          target: 100,
          warning: 75,
          critical: 50,
          unit: 'unidades',
          format: 'number',
          trend: 'stable',
          status: salesMetrics.transactionCount >= 100 ? 'good' : 
                  salesMetrics.transactionCount >= 75 ? 'warning' : 'critical'
        },
        {
          metric: 'average_ticket',
          name: 'Ticket Promedio',
          category: 'Ventas',
          currentValue: salesMetrics.averageTicket,
          target: 100,
          warning: 80,
          critical: 60,
          unit: 'USD',
          format: 'currency',
          trend: 'stable',
          status: salesMetrics.averageTicket >= 100 ? 'good' : 
                  salesMetrics.averageTicket >= 80 ? 'warning' : 'critical'
        },
        {
          metric: 'profit_margin',
          name: 'Margen de Ganancia',
          category: 'Financiero',
          currentValue: (salesMetrics.grossProfit / salesMetrics.totalSales) * 100,
          target: 25,
          warning: 20,
          critical: 15,
          unit: '%',
          format: 'percentage',
          trend: 'stable',
          status: ((salesMetrics.grossProfit / salesMetrics.totalSales) * 100) >= 25 ? 'good' : 
                  ((salesMetrics.grossProfit / salesMetrics.totalSales) * 100) >= 20 ? 'warning' : 'critical'
        }
      ];
      
      setKPIThresholds(thresholds);
    } catch (error) {
      console.error('Error loading KPI thresholds:', error);
    }
  };

  const createDefaultAlerts = (): KPIAlert[] => {
    return [
      {
        id: 'alert_1',
        name: 'Ventas Bajas Diarias',
        description: 'Alert cuando las ventas diarias sean menores a $5,000',
        metric: 'total_sales',
        condition: 'less_than',
        threshold: 5000,
        severity: 'high',
        isActive: true,
        frequency: 'daily',
        channels: [
          { type: 'in_app', enabled: true, config: {} },
          { type: 'email', enabled: true, config: { email: 'admin@empresa.com' } }
        ],
        triggeredCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'alert_2',
        name: 'Stock Bajo',
        description: 'Alert cuando el stock de productos sea menor a 10 unidades',
        metric: 'stock_level',
        condition: 'less_than',
        threshold: 10,
        severity: 'medium',
        isActive: true,
        frequency: 'hourly',
        channels: [
          { type: 'in_app', enabled: true, config: {} }
        ],
        triggeredCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      },
      {
        id: 'alert_3',
        name: 'Margen de Ganancia Crítico',
        description: 'Alert cuando el margen de ganancia sea menor al 15%',
        metric: 'profit_margin',
        condition: 'less_than',
        threshold: 15,
        severity: 'critical',
        isActive: true,
        frequency: 'daily',
        channels: [
          { type: 'in_app', enabled: true, config: {} },
          { type: 'email', enabled: true, config: { email: 'admin@empresa.com' } }
        ],
        triggeredCount: 0,
        createdAt: new Date(),
        updatedAt: new Date()
      }
    ];
  };

  const startMonitoring = () => {
    setIsMonitoring(true);
  };

  const checkAlerts = async () => {
    if (!isMonitoring || alerts.length === 0) return;

    try {
      const filter = { 
        dateRange: { 
          start: new Date(Date.now() - 24 * 60 * 60 * 1000), 
          end: new Date() 
        } 
      };
      
      const salesMetrics = analyticsService.getSalesMetrics(filter);
      const productMetrics = analyticsService.getProductMetrics(filter);
      
      const currentValues: Record<string, number> = {
        total_sales: salesMetrics.totalSales,
        transaction_count: salesMetrics.transactionCount,
        average_ticket: salesMetrics.averageTicket,
        customer_count: salesMetrics.uniqueCustomers,
        profit_margin: (salesMetrics.grossProfit / salesMetrics.totalSales) * 100,
        stock_level: productMetrics.reduce((total, p) => total + p.stock, 0),
        conversion_rate: (salesMetrics.transactionCount / salesMetrics.uniqueCustomers) * 100,
        inventory_turnover: 4.5, // Simulado
        payment_failures: 2 // Simulado
      };

      alerts.forEach(alert => {
        if (!alert.isActive) return;

        const currentValue = currentValues[alert.metric];
        if (currentValue === undefined) return;

        let shouldTrigger = false;

        switch (alert.condition) {
          case 'greater_than':
            shouldTrigger = currentValue > alert.threshold;
            break;
          case 'less_than':
            shouldTrigger = currentValue < alert.threshold;
            break;
          case 'equals':
            shouldTrigger = Math.abs(currentValue - alert.threshold) < 0.01;
            break;
          default:
            break;
        }

        if (shouldTrigger) {
          triggerAlert(alert, currentValue);
        }
      });
    } catch (error) {
      console.error('Error checking alerts:', error);
    }
  };

  const triggerAlert = (alert: KPIAlert, currentValue: number) => {
    const metricInfo = availableMetrics.find(m => m.id === alert.metric);
    
    const triggeredAlert: TriggeredAlert = {
      id: `triggered_${Date.now()}`,
      alertId: alert.id,
      alertName: alert.name,
      message: generateAlertMessage(alert, currentValue),
      currentValue,
      threshold: alert.threshold,
      severity: alert.severity,
      triggeredAt: new Date(),
      acknowledged: false,
      resolved: false,
      metadata: {
        metric: alert.metric,
        trend: 'stable'
      }
    };

    // Actualizar estado
    setTriggeredAlerts(prev => [triggeredAlert, ...prev]);
    
    // Actualizar contador de alert
    const updatedAlerts = alerts.map(a => 
      a.id === alert.id 
        ? { ...a, triggeredCount: a.triggeredCount + 1, lastTriggered: new Date() }
        : a
    );
    setAlerts(updatedAlerts);

    // Guardar en localStorage
    const allTriggered = [triggeredAlert, ...triggeredAlerts];
    localStorage.setItem('triggeredAlerts', JSON.stringify(allTriggered));
    localStorage.setItem('kpiAlerts', JSON.stringify(updatedAlerts));

    // Enviar notificaciones
    sendNotifications(alert, triggeredAlert);
  };

  const generateAlertMessage = (alert: KPIAlert, currentValue: number): string => {
    const metricInfo = availableMetrics.find(m => m.id === alert.metric);
    const formattedValue = formatValue(currentValue, metricInfo?.format);
    const formattedThreshold = formatValue(alert.threshold, metricInfo?.format);

    switch (alert.condition) {
      case 'less_than':
        return `${metricInfo?.name || alert.metric} ha bajado a ${formattedValue}, por debajo del umbral de ${formattedThreshold}`;
      case 'greater_than':
        return `${metricInfo?.name || alert.metric} ha subido a ${formattedValue}, por encima del umbral de ${formattedThreshold}`;
      case 'equals':
        return `${metricInfo?.name || alert.metric} ha alcanzado exactamente ${formattedValue}`;
      default:
        return `Alert activada para ${metricInfo?.name || alert.metric}: ${formattedValue}`;
    }
  };

  const sendNotifications = (alert: KPIAlert, triggeredAlert: TriggeredAlert) => {
    alert.channels.forEach(channel => {
      if (!channel.enabled) return;

      switch (channel.type) {
        case 'in_app':
          // Mostrar notificación en la aplicación
          if (notificationsEnabled) {
            showInAppNotification(triggeredAlert);
          }
          break;
        case 'email':
          // Simular envío de email
          console.log('Sending email notification:', {
            to: channel.config.email,
            subject: `Alert: ${alert.name}`,
            body: triggeredAlert.message
          });
          break;
        case 'sms':
          // Simular envío de SMS
          console.log('Sending SMS notification:', {
            to: channel.config.phone,
            message: triggeredAlert.message
          });
          break;
        case 'webhook':
          // Simular webhook
          console.log('Sending webhook notification:', {
            url: channel.config.webhookUrl,
            payload: triggeredAlert
          });
          break;
      }
    });
  };

  const showInAppNotification = (alert: TriggeredAlert) => {
    // Crear notificación del navegador si están permitidas
    if ('Notification' in window && Notification.permission === 'granted') {
      new Notification(`Alert: ${alert.alertName}`, {
        body: alert.message,
        icon: '/favicon.ico'
      });
    }

    // Reproducir sonido si está habilitado
    if (soundEnabled) {
      const audio = new Audio('/notification-sound.mp3');
      audio.play().catch(() => {
        // Falló la reproducción, silencioso
      });
    }
  };

  const acknowledgeAlert = (alertId: string) => {
    const updatedAlerts = triggeredAlerts.map(alert =>
      alert.id === alertId
        ? { 
            ...alert, 
            acknowledged: true, 
            acknowledgedBy: 'Usuario Actual',
            acknowledgedAt: new Date() 
          }
        : alert
    );
    setTriggeredAlerts(updatedAlerts);
    localStorage.setItem('triggeredAlerts', JSON.stringify(updatedAlerts));
  };

  const resolveAlert = (alertId: string) => {
    const updatedAlerts = triggeredAlerts.map(alert =>
      alert.id === alertId
        ? { 
            ...alert, 
            resolved: true, 
            resolvedAt: new Date() 
          }
        : alert
    );
    setTriggeredAlerts(updatedAlerts);
    localStorage.setItem('triggeredAlerts', JSON.stringify(updatedAlerts));
  };

  const saveAlert = () => {
    if (!alertForm.name || !alertForm.metric) return;

    const alert: KPIAlert = {
      id: selectedAlert?.id || `alert_${Date.now()}`,
      name: alertForm.name!,
      description: alertForm.description || '',
      metric: alertForm.metric!,
      condition: alertForm.condition!,
      threshold: alertForm.threshold!,
      comparisonPeriod: alertForm.comparisonPeriod,
      severity: alertForm.severity!,
      isActive: alertForm.isActive!,
      frequency: alertForm.frequency!,
      channels: alertForm.channels!,
      lastTriggered: selectedAlert?.lastTriggered,
      triggeredCount: selectedAlert?.triggeredCount || 0,
      createdAt: selectedAlert?.createdAt || new Date(),
      updatedAt: new Date()
    };

    const updatedAlerts = selectedAlert
      ? alerts.map(a => a.id === selectedAlert.id ? alert : a)
      : [...alerts, alert];

    setAlerts(updatedAlerts);
    localStorage.setItem('kpiAlerts', JSON.stringify(updatedAlerts));
    
    setSelectedAlert(alert);
    setIsEditing(false);
  };

  const deleteAlert = (alertId: string) => {
    const updatedAlerts = alerts.filter(a => a.id !== alertId);
    setAlerts(updatedAlerts);
    localStorage.setItem('kpiAlerts', JSON.stringify(updatedAlerts));
    
    if (selectedAlert?.id === alertId) {
      setSelectedAlert(null);
    }
  };

  const formatValue = (value: number, format?: 'currency' | 'percentage' | 'number'): string => {
    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'USD' }).format(value);
      case 'percentage':
        return `${value.toFixed(1)}%`;
      default:
        return value.toLocaleString();
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'destructive';
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return XCircle;
      case 'high': return AlertTriangle;
      case 'medium': return Info;
      case 'low': return CheckCircle;
      default: return Info;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good': return 'text-green-600';
      case 'warning': return 'text-yellow-600';
      case 'critical': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const newAlert = () => {
    setAlertForm({
      name: '',
      description: '',
      metric: 'total_sales',
      condition: 'less_than',
      threshold: 0,
      severity: 'medium',
      isActive: true,
      frequency: 'hourly',
      channels: [
        { type: 'in_app', enabled: true, config: {} },
        { type: 'email', enabled: false, config: {} }
      ]
    });
    setSelectedAlert(null);
    setIsEditing(true);
  };

  const editAlert = (alert: KPIAlert) => {
    setAlertForm({ ...alert });
    setSelectedAlert(alert);
    setIsEditing(true);
  };

  // Filtrar alertas disparadas
  const filteredTriggeredAlerts = triggeredAlerts.filter(alert => {
    if (filterSeverity !== 'all' && alert.severity !== filterSeverity) return false;
    if (filterStatus === 'acknowledged' && !alert.acknowledged) return false;
    if (filterStatus === 'unacknowledged' && alert.acknowledged) return false;
    if (filterStatus === 'resolved' && !alert.resolved) return false;
    if (filterStatus === 'unresolved' && alert.resolved) return false;
    return true;
  });

  // Estadísticas de alertas
  const alertStats = {
    total: triggeredAlerts.length,
    unacknowledged: triggeredAlerts.filter(a => !a.acknowledged).length,
    critical: triggeredAlerts.filter(a => a.severity === 'critical').length,
    resolved: triggeredAlerts.filter(a => a.resolved).length
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Sistema de Alertas KPI</h1>
          <p className="text-muted-foreground">
            Monitoreo en tiempo real y notificaciones inteligentes
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <div className="flex items-center space-x-2">
            <Label htmlFor="monitoring">Monitoreo</Label>
            <Switch
              id="monitoring"
              checked={isMonitoring}
              onCheckedChange={setIsMonitoring}
            />
          </div>
          <div className="flex items-center space-x-2">
            <Label htmlFor="notifications">Notificaciones</Label>
            <Switch
              id="notifications"
              checked={notificationsEnabled}
              onCheckedChange={setNotificationsEnabled}
            />
          </div>
          <div className="flex items-center space-x-2">
            <Label htmlFor="sound">Sonido</Label>
            <Switch
              id="sound"
              checked={soundEnabled}
              onCheckedChange={setSoundEnabled}
            />
          </div>
          <Button onClick={newAlert}>
            <Plus className="h-4 w-4 mr-2" />
            Nueva Alerta
          </Button>
        </div>
      </div>

      {/* Estadísticas de Alertas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Alertas</CardTitle>
            <Bell className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{alertStats.total}</div>
            <p className="text-xs text-muted-foreground">
              Últimas 24 horas
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sin Reconocer</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{alertStats.unacknowledged}</div>
            <p className="text-xs text-muted-foreground">
              Requieren atención
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Críticas</CardTitle>
            <XCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{alertStats.critical}</div>
            <p className="text-xs text-muted-foreground">
              Severidad alta
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Resueltas</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{alertStats.resolved}</div>
            <p className="text-xs text-muted-foreground">
              Completadas
            </p>
          </CardContent>
        </Card>
      </div>

      {/* KPI Dashboard */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Dashboard de KPIs
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
            {kpiThresholds.map(kpi => {
              const StatusIcon = kpi.status === 'good' ? CheckCircle : 
                               kpi.status === 'warning' ? AlertTriangle : XCircle;
              
              return (
                <div key={kpi.metric} className="p-4 border rounded-lg">
                  <div className="flex items-center justify-between mb-2">
                    <h3 className="font-medium text-sm">{kpi.name}</h3>
                    <StatusIcon className={`h-4 w-4 ${getStatusColor(kpi.status)}`} />
                  </div>
                  <div className="space-y-2">
                    <div className="text-2xl font-bold">
                      {formatValue(kpi.currentValue, kpi.format)}
                    </div>
                    <div className="text-xs text-muted-foreground">
                      Meta: {formatValue(kpi.target, kpi.format)}
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                      <div
                        className={`h-2 rounded-full transition-all duration-300 ${
                          kpi.status === 'good' ? 'bg-green-500' :
                          kpi.status === 'warning' ? 'bg-yellow-500' : 'bg-red-500'
                        } ${
                          kpi.currentValue / kpi.target > 0.9 ? 'w-full' :
                          kpi.currentValue / kpi.target > 0.75 ? 'w-3/4' :
                          kpi.currentValue / kpi.target > 0.5 ? 'w-1/2' :
                          kpi.currentValue / kpi.target > 0.25 ? 'w-1/4' : 'w-1/12'
                        }`}
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      <Tabs defaultValue="alerts" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="alerts">Alertas Disparadas</TabsTrigger>
          <TabsTrigger value="rules">Reglas de Alertas</TabsTrigger>
          <TabsTrigger value="settings">Configuración</TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="space-y-4">
          {/* Filtros */}
          <div className="flex items-center space-x-4">
            <Select value={filterSeverity} onValueChange={setFilterSeverity}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las severidades</SelectItem>
                <SelectItem value="critical">Crítica</SelectItem>
                <SelectItem value="high">Alta</SelectItem>
                <SelectItem value="medium">Media</SelectItem>
                <SelectItem value="low">Baja</SelectItem>
              </SelectContent>
            </Select>

            <Select value={filterStatus} onValueChange={setFilterStatus}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="unacknowledged">Sin reconocer</SelectItem>
                <SelectItem value="acknowledged">Reconocidas</SelectItem>
                <SelectItem value="resolved">Resueltas</SelectItem>
                <SelectItem value="unresolved">Sin resolver</SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Lista de Alertas Disparadas */}
          <div className="space-y-2">
            {filteredTriggeredAlerts.length > 0 ? (
              filteredTriggeredAlerts.map(alert => {
                const SeverityIcon = getSeverityIcon(alert.severity);
                
                return (
                  <Card key={alert.id} className={`border-l-4 ${
                    alert.severity === 'critical' ? 'border-l-red-500' :
                    alert.severity === 'high' ? 'border-l-orange-500' :
                    alert.severity === 'medium' ? 'border-l-yellow-500' : 'border-l-blue-500'
                  }`}>
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1">
                          <div className="flex items-center gap-2 mb-2">
                            <SeverityIcon className="h-4 w-4" />
                            <h3 className="font-medium">{alert.alertName}</h3>
                            <Badge variant={getSeverityColor(alert.severity)}>
                              {alert.severity}
                            </Badge>
                            {alert.acknowledged && (
                              <Badge variant="outline">Reconocida</Badge>
                            )}
                            {alert.resolved && (
                              <Badge variant="outline">Resuelta</Badge>
                            )}
                          </div>
                          <p className="text-sm text-muted-foreground mb-2">
                            {alert.message}
                          </p>
                          <div className="flex items-center gap-4 text-xs text-muted-foreground">
                            <span>
                              <Clock className="h-3 w-3 inline mr-1" />
                              {alert.triggeredAt.toLocaleString()}
                            </span>
                            <span>
                              Valor: {formatValue(alert.currentValue, availableMetrics.find(m => m.id === alert.metadata.metric)?.format)}
                            </span>
                            <span>
                              Umbral: {formatValue(alert.threshold, availableMetrics.find(m => m.id === alert.metadata.metric)?.format)}
                            </span>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2 ml-4">
                          {!alert.acknowledged && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => acknowledgeAlert(alert.id)}
                            >
                              <CheckCircle className="h-3 w-3 mr-1" />
                              Reconocer
                            </Button>
                          )}
                          {!alert.resolved && (
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => resolveAlert(alert.id)}
                            >
                              <XCircle className="h-3 w-3 mr-1" />
                              Resolver
                            </Button>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                );
              })
            ) : (
              <Card>
                <CardContent className="flex flex-col items-center justify-center py-12">
                  <CheckCircle className="h-12 w-12 text-green-500 mb-4" />
                  <h3 className="text-lg font-medium mb-2">No hay alertas activas</h3>
                  <p className="text-muted-foreground text-center">
                    Todos los KPIs están dentro de los rangos normales
                  </p>
                </CardContent>
              </Card>
            )}
          </div>
        </TabsContent>

        <TabsContent value="rules" className="space-y-4">
          <div className="grid gap-6 md:grid-cols-12">
            {/* Lista de Reglas */}
            <div className="md:col-span-5">
              <Card>
                <CardHeader>
                  <CardTitle>Reglas de Alertas</CardTitle>
                </CardHeader>
                <CardContent className="p-0">
                  <div className="space-y-1">
                    {alerts.map(alert => (
                      <div
                        key={alert.id}
                        className={`p-3 cursor-pointer hover:bg-gray-50 border-l-4 ${
                          selectedAlert?.id === alert.id ? 'border-blue-500 bg-blue-50' : 'border-transparent'
                        }`}
                        onClick={() => setSelectedAlert(alert)}
                      >
                        <div className="flex items-center justify-between">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <h3 className="font-medium truncate">{alert.name}</h3>
                              <Switch
                                checked={alert.isActive}
                                onCheckedChange={(checked) => {
                                  const updatedAlerts = alerts.map(a =>
                                    a.id === alert.id ? { ...a, isActive: checked } : a
                                  );
                                  setAlerts(updatedAlerts);
                                  localStorage.setItem('kpiAlerts', JSON.stringify(updatedAlerts));
                                }}
                                size="sm"
                              />
                            </div>
                            <p className="text-sm text-muted-foreground truncate">
                              {alert.description}
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant="outline" className="text-xs">
                                {availableMetrics.find(m => m.id === alert.metric)?.name}
                              </Badge>
                              <Badge variant={getSeverityColor(alert.severity)} className="text-xs">
                                {alert.severity}
                              </Badge>
                            </div>
                          </div>
                          <div className="flex items-center space-x-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                editAlert(alert);
                              }}
                            >
                              <Edit className="h-3 w-3" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation();
                                deleteAlert(alert.id);
                              }}
                            >
                              <Trash2 className="h-3 w-3" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Editor de Reglas */}
            <div className="md:col-span-7">
              {isEditing ? (
                <Card>
                  <CardHeader>
                    <CardTitle>
                      {selectedAlert ? 'Editar Alerta' : 'Nueva Alerta'}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <Label htmlFor="name">Nombre</Label>
                        <Input
                          id="name"
                          value={alertForm.name || ''}
                          onChange={(e) => setAlertForm({ ...alertForm, name: e.target.value })}
                          placeholder="Nombre de la alerta"
                        />
                      </div>
                      <div>
                        <Label htmlFor="severity">Severidad</Label>
                        <Select value={alertForm.severity} onValueChange={(value: any) => setAlertForm({ ...alertForm, severity: value })}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="low">Baja</SelectItem>
                            <SelectItem value="medium">Media</SelectItem>
                            <SelectItem value="high">Alta</SelectItem>
                            <SelectItem value="critical">Crítica</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>

                    <div>
                      <Label htmlFor="description">Descripción</Label>
                      <Textarea
                        id="description"
                        value={alertForm.description || ''}
                        onChange={(e) => setAlertForm({ ...alertForm, description: e.target.value })}
                        placeholder="Describe cuándo debe activarse esta alerta"
                      />
                    </div>

                    <div className="grid gap-4 md:grid-cols-3">
                      <div>
                        <Label htmlFor="metric">Métrica</Label>
                        <Select value={alertForm.metric} onValueChange={(value) => setAlertForm({ ...alertForm, metric: value })}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {availableMetrics.map(metric => (
                              <SelectItem key={metric.id} value={metric.id}>
                                {metric.name}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="condition">Condición</Label>
                        <Select value={alertForm.condition} onValueChange={(value: any) => setAlertForm({ ...alertForm, condition: value })}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="less_than">Menor que</SelectItem>
                            <SelectItem value="greater_than">Mayor que</SelectItem>
                            <SelectItem value="equals">Igual a</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div>
                        <Label htmlFor="threshold">Valor Umbral</Label>
                        <Input
                          id="threshold"
                          type="number"
                          value={alertForm.threshold || ''}
                          onChange={(e) => setAlertForm({ ...alertForm, threshold: Number(e.target.value) })}
                          placeholder="0"
                        />
                      </div>
                    </div>

                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <Label htmlFor="frequency">Frecuencia</Label>
                        <Select value={alertForm.frequency} onValueChange={(value: any) => setAlertForm({ ...alertForm, frequency: value })}>
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="real_time">Tiempo Real</SelectItem>
                            <SelectItem value="hourly">Cada Hora</SelectItem>
                            <SelectItem value="daily">Diariamente</SelectItem>
                            <SelectItem value="weekly">Semanalmente</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Switch
                          id="active"
                          checked={alertForm.isActive || false}
                          onCheckedChange={(checked) => setAlertForm({ ...alertForm, isActive: checked })}
                        />
                        <Label htmlFor="active">Activa</Label>
                      </div>
                    </div>

                    <div className="flex justify-between">
                      <Button variant="outline" onClick={() => setIsEditing(false)}>
                        Cancelar
                      </Button>
                      <Button onClick={saveAlert} disabled={!alertForm.name}>
                        Guardar Alerta
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ) : selectedAlert ? (
                <Card>
                  <CardHeader>
                    <CardTitle>{selectedAlert.name}</CardTitle>
                    <CardDescription>{selectedAlert.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="grid gap-4 md:grid-cols-2">
                      <div>
                        <h3 className="font-medium mb-2">Configuración</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Métrica:</span>
                            <span>{availableMetrics.find(m => m.id === selectedAlert.metric)?.name}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Condición:</span>
                            <span>
                              {selectedAlert.condition === 'less_than' ? 'Menor que' :
                               selectedAlert.condition === 'greater_than' ? 'Mayor que' : 'Igual a'}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Umbral:</span>
                            <span>
                              {formatValue(selectedAlert.threshold, availableMetrics.find(m => m.id === selectedAlert.metric)?.format)}
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Severidad:</span>
                            <Badge variant={getSeverityColor(selectedAlert.severity)}>
                              {selectedAlert.severity}
                            </Badge>
                          </div>
                        </div>
                      </div>

                      <div>
                        <h3 className="font-medium mb-2">Estadísticas</h3>
                        <div className="space-y-2 text-sm">
                          <div className="flex justify-between">
                            <span>Veces activada:</span>
                            <span>{selectedAlert.triggeredCount}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>Última activación:</span>
                            <span>
                              {selectedAlert.lastTriggered ? 
                                selectedAlert.lastTriggered.toLocaleString() : 
                                'Nunca'
                              }
                            </span>
                          </div>
                          <div className="flex justify-between">
                            <span>Estado:</span>
                            <Badge variant={selectedAlert.isActive ? "default" : "secondary"}>
                              {selectedAlert.isActive ? 'Activa' : 'Inactiva'}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ) : (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center py-12">
                    <Settings className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-medium mb-2">Selecciona una alerta</h3>
                    <p className="text-muted-foreground text-center">
                      Elige una alerta de la lista para ver sus detalles
                    </p>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuración Global</CardTitle>
              <CardDescription>
                Ajustes generales del sistema de alertas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <h3 className="font-medium">Notificaciones</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="enable-notifications">Habilitar notificaciones</Label>
                      <Switch
                        id="enable-notifications"
                        checked={notificationsEnabled}
                        onCheckedChange={setNotificationsEnabled}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="enable-sound">Sonido de notificaciones</Label>
                      <Switch
                        id="enable-sound"
                        checked={soundEnabled}
                        onCheckedChange={setSoundEnabled}
                      />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <h3 className="font-medium">Monitoreo</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="enable-monitoring">Monitoreo activo</Label>
                      <Switch
                        id="enable-monitoring"
                        checked={isMonitoring}
                        onCheckedChange={setIsMonitoring}
                      />
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {isMonitoring ? 
                        'El sistema está monitoreando activamente los KPIs' : 
                        'El monitoreo está deshabilitado'
                      }
                    </div>
                  </div>
                </div>
              </div>

              <Separator />

              <div>
                <h3 className="font-medium mb-4">Canales de Notificación</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Bell className="h-4 w-4" />
                        Notificaciones en App
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-3">
                        Recibe alertas directamente en la aplicación
                      </p>
                      <Switch checked={true} disabled />
                    </CardContent>
                  </Card>

                  <Card>
                    <CardHeader className="pb-2">
                      <CardTitle className="text-base flex items-center gap-2">
                        <Mail className="h-4 w-4" />
                        Email
                      </CardTitle>
                    </CardHeader>
                    <CardContent>
                      <p className="text-sm text-muted-foreground mb-3">
                        Configurar alertas por correo electrónico
                      </p>
                      <Input placeholder="admin@empresa.com" />
                    </CardContent>
                  </Card>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
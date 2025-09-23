import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ScrollArea } from '../ui/scroll-area';
import { Alert, AlertDescription } from '../ui/alert';
import { useToast } from '@/hooks/use-toast';
import {
  Search,
  Shield,
  Eye,
  User,
  Clock,
  AlertTriangle,
  CheckCircle,
  Info,
  Edit,
  DollarSign,
  Package,
  Receipt,
  Users,
  Settings,
  Activity,
  Filter,
  Download,
  Calendar,
  FileText,
  Database,
  Lock,
  Unlock,
  RefreshCw,
  TrendingUp,
  TrendingDown,
  Plus,
  Minus,
  RotateCcw,
  Trash2,
  Save,
  Archive,
  History,
  Target,
  AlertCircle,
  BookOpen,
  UserCheck,
  Building,
  CreditCard,
  ShoppingCart
} from 'lucide-react';

interface AuditLog {
  id: string;
  timestamp: Date;
  userId: string;
  userName: string;
  userRole: string;
  module: 'products' | 'sales' | 'customers' | 'invoices' | 'payments' | 'inventory' | 'users' | 'settings' | 'reports' | 'cash';
  action: 'create' | 'update' | 'delete' | 'view' | 'export' | 'login' | 'logout' | 'approve' | 'cancel';
  entityType: string;
  entityId: string;
  entityName: string;
  description: string;
  oldValues?: Record<string, any>;
  newValues?: Record<string, any>;
  changes?: string[];
  ipAddress: string;
  deviceInfo: string;
  sessionId: string;
  severity: 'low' | 'medium' | 'high' | 'critical';
  status: 'success' | 'failed' | 'pending';
  notes?: string;
}

interface UserSession {
  id: string;
  userId: string;
  userName: string;
  startTime: Date;
  endTime?: Date;
  ipAddress: string;
  deviceInfo: string;
  status: 'active' | 'expired' | 'closed';
  actionsCount: number;
  lastActivity: Date;
  location?: string;
}

interface SystemEvent {
  id: string;
  timestamp: Date;
  type: 'system_start' | 'system_stop' | 'backup' | 'maintenance' | 'error' | 'warning' | 'update';
  severity: 'info' | 'warning' | 'error' | 'critical';
  message: string;
  details?: string;
  affectedModules: string[];
  resolved: boolean;
  resolvedBy?: string;
  resolvedAt?: Date;
}

const mockAuditLogs: AuditLog[] = [
  {
    id: "AUD-001",
    timestamp: new Date("2025-09-16T10:30:00"),
    userId: "USR-001",
    userName: "María González",
    userRole: "Administrador",
    module: "products",
    action: "update",
    entityType: "Producto",
    entityId: "PROD-001",
    entityName: "Café Premium 500g",
    description: "Actualización de precio de producto",
    oldValues: { price: 250, stock: 100 },
    newValues: { price: 280, stock: 100 },
    changes: ["Precio: $250 → $280"],
    ipAddress: "192.168.1.100",
    deviceInfo: "Chrome 118.0.0.0 / Windows 11",
    sessionId: "SES-001",
    severity: "medium",
    status: "success"
  },
  {
    id: "AUD-002",
    timestamp: new Date("2025-09-16T10:15:00"),
    userId: "USR-002",
    userName: "Carlos Ruiz",
    userRole: "Cajero",
    module: "sales",
    action: "create",
    entityType: "Venta",
    entityId: "VNT-001",
    entityName: "Venta #VNT-001",
    description: "Nueva venta registrada",
    newValues: { total: 1250, items: 3, customer: "Cliente General" },
    ipAddress: "192.168.1.101",
    deviceInfo: "Chrome 118.0.0.0 / Windows 10",
    sessionId: "SES-002",
    severity: "low",
    status: "success"
  },
  {
    id: "AUD-003",
    timestamp: new Date("2025-09-16T09:45:00"),
    userId: "USR-001",
    userName: "María González",
    userRole: "Administrador",
    module: "inventory",
    action: "update",
    entityType: "Inventario",
    entityId: "INV-001",
    entityName: "Ajuste de inventario",
    description: "Ajuste manual de stock por merma",
    oldValues: { stock: 50 },
    newValues: { stock: 45 },
    changes: ["Stock: 50 → 45 (Merma reportada)"],
    ipAddress: "192.168.1.100",
    deviceInfo: "Chrome 118.0.0.0 / Windows 11",
    sessionId: "SES-001",
    severity: "high",
    status: "success",
    notes: "Productos dañados por humedad"
  },
  {
    id: "AUD-004",
    timestamp: new Date("2025-09-16T09:30:00"),
    userId: "USR-003",
    userName: "Ana Martínez",
    userRole: "Supervisor",
    module: "invoices",
    action: "cancel",
    entityType: "Factura",
    entityId: "INV-001",
    entityName: "Factura #INV-001",
    description: "Cancelación de factura por error",
    oldValues: { status: "emitida", total: 2500 },
    newValues: { status: "cancelada", total: 0 },
    changes: ["Estado: emitida → cancelada"],
    ipAddress: "192.168.1.102",
    deviceInfo: "Firefox 119.0 / Windows 11",
    sessionId: "SES-003",
    severity: "critical",
    status: "success",
    notes: "Cliente solicitó cancelación por error en productos"
  },
  {
    id: "AUD-005",
    timestamp: new Date("2025-09-16T08:00:00"),
    userId: "USR-002",
    userName: "Carlos Ruiz",
    userRole: "Cajero",
    module: "cash",
    action: "create",
    entityType: "Apertura de Caja",
    entityId: "CASH-001",
    entityName: "Apertura Caja Principal",
    description: "Apertura de caja con monto inicial",
    newValues: { initialAmount: 5000, cashier: "Carlos Ruiz" },
    ipAddress: "192.168.1.101",
    deviceInfo: "Chrome 118.0.0.0 / Windows 10",
    sessionId: "SES-002",
    severity: "medium",
    status: "success"
  }
];

const mockUserSessions: UserSession[] = [
  {
    id: "SES-001",
    userId: "USR-001",
    userName: "María González",
    startTime: new Date("2025-09-16T08:00:00"),
    ipAddress: "192.168.1.100",
    deviceInfo: "Chrome 118.0.0.0 / Windows 11",
    status: "active",
    actionsCount: 15,
    lastActivity: new Date("2025-09-16T10:30:00"),
    location: "Oficina Principal"
  },
  {
    id: "SES-002",
    userId: "USR-002",
    userName: "Carlos Ruiz",
    startTime: new Date("2025-09-16T08:30:00"),
    ipAddress: "192.168.1.101",
    deviceInfo: "Chrome 118.0.0.0 / Windows 10",
    status: "active",
    actionsCount: 28,
    lastActivity: new Date("2025-09-16T10:15:00"),
    location: "Caja Principal"
  },
  {
    id: "SES-003",
    userId: "USR-003",
    userName: "Ana Martínez",
    startTime: new Date("2025-09-15T14:00:00"),
    endTime: new Date("2025-09-15T18:00:00"),
    ipAddress: "192.168.1.102",
    deviceInfo: "Firefox 119.0 / Windows 11",
    status: "closed",
    actionsCount: 42,
    lastActivity: new Date("2025-09-15T18:00:00"),
    location: "Supervisión"
  }
];

const mockSystemEvents: SystemEvent[] = [
  {
    id: "SYS-001",
    timestamp: new Date("2025-09-16T07:00:00"),
    type: "system_start",
    severity: "info",
    message: "Sistema iniciado correctamente",
    details: "Inicialización completa de todos los módulos",
    affectedModules: ["all"],
    resolved: true
  },
  {
    id: "SYS-002",
    timestamp: new Date("2025-09-16T03:00:00"),
    type: "backup",
    severity: "info",
    message: "Respaldo automático completado",
    details: "Respaldo de base de datos y archivos del sistema",
    affectedModules: ["database", "files"],
    resolved: true
  },
  {
    id: "SYS-003",
    timestamp: new Date("2025-09-15T16:30:00"),
    type: "warning",
    severity: "warning",
    message: "Espacio en disco bajo",
    details: "El disco principal tiene menos del 15% de espacio libre",
    affectedModules: ["storage"],
    resolved: false
  }
];

export default function AuditModule() {
  const [auditLogs] = useState<AuditLog[]>(mockAuditLogs);
  const [userSessions] = useState<UserSession[]>(mockUserSessions);
  const [systemEvents] = useState<SystemEvent[]>(mockSystemEvents);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedModule, setSelectedModule] = useState("todos");
  const [selectedAction, setSelectedAction] = useState("todas");
  const [selectedSeverity, setSelectedSeverity] = useState("todas");
  const [selectedUser, setSelectedUser] = useState("todos");
  const [dateRange, setDateRange] = useState("hoy");
  const [activeTab, setActiveTab] = useState("logs");
  const [selectedLog, setSelectedLog] = useState<AuditLog | null>(null);
  const [showLogDialog, setShowLogDialog] = useState(false);

  const { toast } = useToast();

  const filteredLogs = auditLogs.filter(log => {
    const matchesSearch = log.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         log.entityName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         log.userName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesModule = selectedModule === "todos" || log.module === selectedModule;
    const matchesAction = selectedAction === "todas" || log.action === selectedAction;
    const matchesSeverity = selectedSeverity === "todas" || log.severity === selectedSeverity;
    const matchesUser = selectedUser === "todos" || log.userId === selectedUser;
    
    // Filtro de fecha (simplificado para el ejemplo)
    const today = new Date();
    const logDate = new Date(log.timestamp);
    let matchesDate = true;
    
    if (dateRange === "hoy") {
      matchesDate = logDate.toDateString() === today.toDateString();
    } else if (dateRange === "semana") {
      const weekAgo = new Date(today.getTime() - 7 * 24 * 60 * 60 * 1000);
      matchesDate = logDate >= weekAgo;
    }
    
    return matchesSearch && matchesModule && matchesAction && matchesSeverity && matchesUser && matchesDate;
  });

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'low': return 'text-pos-success';
      case 'medium': return 'text-pos-warning';
      case 'high': return 'text-pos-danger';
      case 'critical': return 'text-red-600';
      default: return 'text-muted-foreground';
    }
  };

  const getSeverityBadge = (severity: string) => {
    switch (severity) {
      case 'low': return 'default';
      case 'medium': return 'secondary';
      case 'high': return 'destructive';
      case 'critical': return 'destructive';
      default: return 'outline';
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'create': return <Plus className="w-4 h-4 text-pos-success" />;
      case 'update': return <Edit className="w-4 h-4 text-pos-warning" />;
      case 'delete': return <Trash2 className="w-4 h-4 text-pos-danger" />;
      case 'view': return <Eye className="w-4 h-4 text-pos-info" />;
      case 'export': return <Download className="w-4 h-4 text-pos-primary" />;
      case 'login': return <Unlock className="w-4 h-4 text-pos-success" />;
      case 'logout': return <Lock className="w-4 h-4 text-muted-foreground" />;
      case 'approve': return <CheckCircle className="w-4 h-4 text-pos-success" />;
      case 'cancel': return <AlertTriangle className="w-4 h-4 text-pos-danger" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getModuleIcon = (module: string) => {
    switch (module) {
      case 'products': return <Package className="w-4 h-4" />;
      case 'sales': return <ShoppingCart className="w-4 h-4" />;
      case 'customers': return <Users className="w-4 h-4" />;
      case 'invoices': return <Receipt className="w-4 h-4" />;
      case 'payments': return <CreditCard className="w-4 h-4" />;
      case 'inventory': return <Database className="w-4 h-4" />;
      case 'users': return <User className="w-4 h-4" />;
      case 'settings': return <Settings className="w-4 h-4" />;
      case 'cash': return <DollarSign className="w-4 h-4" />;
      case 'reports': return <FileText className="w-4 h-4" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'create': return 'Crear';
      case 'update': return 'Actualizar';
      case 'delete': return 'Eliminar';
      case 'view': return 'Ver';
      case 'export': return 'Exportar';
      case 'login': return 'Iniciar Sesión';
      case 'logout': return 'Cerrar Sesión';
      case 'approve': return 'Aprobar';
      case 'cancel': return 'Cancelar';
      default: return action;
    }
  };

  const getModuleLabel = (module: string) => {
    switch (module) {
      case 'products': return 'Productos';
      case 'sales': return 'Ventas';
      case 'customers': return 'Clientes';
      case 'invoices': return 'Facturas';
      case 'payments': return 'Pagos';
      case 'inventory': return 'Inventario';
      case 'users': return 'Usuarios';
      case 'settings': return 'Configuración';
      case 'cash': return 'Caja';
      case 'reports': return 'Reportes';
      default: return module;
    }
  };

  const handleExportAudit = () => {
    try {
      // Preparar datos de auditoría para exportación
      const exportData = {
        generatedAt: new Date().toISOString(),
        totalLogs: auditLogs.length,
        reportPeriod: {
          from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          to: new Date().toISOString().split('T')[0]
        },
        summary: {
          total: auditLogs.length,
          critical: auditLogs.filter(log => log.severity === 'critical').length,
          warning: auditLogs.filter(log => log.severity === 'warning').length,
          info: auditLogs.filter(log => log.severity === 'info').length
        },
        logs: auditLogs.map(log => ({
          timestamp: log.timestamp,
          action: log.action,
          user: log.user,
          module: log.module,
          severity: log.severity,
          details: log.details,
          ipAddress: log.ipAddress
        }))
      };

      // Crear archivo JSON
      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      // Crear enlace de descarga
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `auditoria-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      
      // Limpiar URL
      URL.revokeObjectURL(url);
      
      toast({
        title: "✅ Exportación completada",
        description: "El reporte de auditoría ha sido descargado exitosamente",
      });
    } catch (error) {
      toast({
        title: "❌ Error en la exportación",
        description: "No se pudo generar el reporte de auditoría",
        variant: "destructive"
      });
    }
  };

  const handleViewLogDetail = (log: AuditLog) => {
    setSelectedLog(log);
    setShowLogDialog(true);
  };

  // Estadísticas
  const totalLogs = auditLogs.length;
  const todayLogs = auditLogs.filter(log => {
    const today = new Date();
    const logDate = new Date(log.timestamp);
    return logDate.toDateString() === today.toDateString();
  }).length;
  const criticalLogs = auditLogs.filter(log => log.severity === 'critical').length;
  const activeSessions = userSessions.filter(session => session.status === 'active').length;
  const failedActions = auditLogs.filter(log => log.status === 'failed').length;

  return (
    <div className="space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Auditoría y Trazabilidad</h2>
          <p className="text-muted-foreground">
            Registro completo de cambios y actividades del sistema
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="glass" onClick={handleExportAudit}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          <Button variant="outline" className="glass">
            <RefreshCw className="h-4 w-4 mr-2" />
            Actualizar
          </Button>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total de Registros</CardTitle>
            <BookOpen className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-primary">{totalLogs}</div>
            <p className="text-xs text-muted-foreground">
              Eventos registrados
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Actividad Hoy</CardTitle>
            <Activity className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-success">{todayLogs}</div>
            <p className="text-xs text-muted-foreground">
              Eventos del día
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Eventos Críticos</CardTitle>
            <AlertTriangle className="h-4 w-4 text-pos-danger" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-danger">{criticalLogs}</div>
            <p className="text-xs text-muted-foreground">
              Requieren atención
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sesiones Activas</CardTitle>
            <UserCheck className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-info">{activeSessions}</div>
            <p className="text-xs text-muted-foreground">
              Usuarios conectados
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Acciones Fallidas</CardTitle>
            <AlertCircle className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-warning">{failedActions}</div>
            <p className="text-xs text-muted-foreground">
              Errores detectados
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="glass">
          <TabsTrigger value="logs">Registro de Auditoría</TabsTrigger>
          <TabsTrigger value="sessions">Sesiones de Usuario</TabsTrigger>
          <TabsTrigger value="system">Eventos del Sistema</TabsTrigger>
          <TabsTrigger value="analytics">Análisis</TabsTrigger>
        </TabsList>

        <TabsContent value="logs" className="space-y-4">
          {/* Filtros */}
          <Card className="glass">
            <CardContent className="p-6">
              <div className="grid grid-cols-2 md:grid-cols-6 gap-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 glass"
                  />
                </div>
                
                <Select value={selectedModule} onValueChange={setSelectedModule}>
                  <SelectTrigger className="glass">
                    <SelectValue placeholder="Módulo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos los módulos</SelectItem>
                    <SelectItem value="products">Productos</SelectItem>
                    <SelectItem value="sales">Ventas</SelectItem>
                    <SelectItem value="customers">Clientes</SelectItem>
                    <SelectItem value="invoices">Facturas</SelectItem>
                    <SelectItem value="inventory">Inventario</SelectItem>
                    <SelectItem value="cash">Caja</SelectItem>
                    <SelectItem value="users">Usuarios</SelectItem>
                    <SelectItem value="settings">Configuración</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={selectedAction} onValueChange={setSelectedAction}>
                  <SelectTrigger className="glass">
                    <SelectValue placeholder="Acción" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas las acciones</SelectItem>
                    <SelectItem value="create">Crear</SelectItem>
                    <SelectItem value="update">Actualizar</SelectItem>
                    <SelectItem value="delete">Eliminar</SelectItem>
                    <SelectItem value="view">Ver</SelectItem>
                    <SelectItem value="export">Exportar</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={selectedSeverity} onValueChange={setSelectedSeverity}>
                  <SelectTrigger className="glass">
                    <SelectValue placeholder="Severidad" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todas">Todas</SelectItem>
                    <SelectItem value="low">Baja</SelectItem>
                    <SelectItem value="medium">Media</SelectItem>
                    <SelectItem value="high">Alta</SelectItem>
                    <SelectItem value="critical">Crítica</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={selectedUser} onValueChange={setSelectedUser}>
                  <SelectTrigger className="glass">
                    <SelectValue placeholder="Usuario" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos los usuarios</SelectItem>
                    <SelectItem value="USR-001">María González</SelectItem>
                    <SelectItem value="USR-002">Carlos Ruiz</SelectItem>
                    <SelectItem value="USR-003">Ana Martínez</SelectItem>
                  </SelectContent>
                </Select>
                
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="glass">
                    <SelectValue placeholder="Período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="hoy">Hoy</SelectItem>
                    <SelectItem value="semana">Última semana</SelectItem>
                    <SelectItem value="mes">Último mes</SelectItem>
                    <SelectItem value="todos">Todos</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Logs */}
          <Card className="glass">
            <CardHeader>
              <CardTitle>Registro de Eventos ({filteredLogs.length})</CardTitle>
              <CardDescription>
                Historial detallado de todas las actividades del sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredLogs.map((log) => (
                  <div key={log.id} className="flex items-start justify-between p-4 glass rounded-lg hover:shadow-elevated transition-all duration-200">
                    <div className="flex items-start space-x-4 flex-1">
                      <div className="flex items-center space-x-2">
                        {getModuleIcon(log.module)}
                        {getActionIcon(log.action)}
                      </div>
                      <div className="space-y-2 flex-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-medium">{log.description}</h4>
                          <Badge variant={getSeverityBadge(log.severity)} className="capitalize">
                            {log.severity === 'low' ? 'Baja' : 
                             log.severity === 'medium' ? 'Media' : 
                             log.severity === 'high' ? 'Alta' : 'Crítica'}
                          </Badge>
                          <Badge variant="outline" className="text-xs">
                            {getModuleLabel(log.module)}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {log.entityType}: {log.entityName}
                        </p>
                        <div className="flex items-center text-xs text-muted-foreground space-x-4">
                          <span className="flex items-center">
                            <User className="w-3 h-3 mr-1" />
                            {log.userName} ({log.userRole})
                          </span>
                          <span className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {log.timestamp.toLocaleString()}
                          </span>
                          <span className="flex items-center">
                            <Building className="w-3 h-3 mr-1" />
                            {log.ipAddress}
                          </span>
                        </div>
                        {log.changes && log.changes.length > 0 && (
                          <div className="text-xs text-pos-warning">
                            Cambios: {log.changes.join(", ")}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Badge variant={log.status === 'success' ? 'default' : 'destructive'} className="text-xs">
                        {log.status === 'success' ? 'Exitoso' : 'Fallido'}
                      </Badge>
                      <Button 
                        variant="outline" 
                        size="sm" 
                        className="glass"
                        onClick={() => handleViewLogDetail(log)}
                      >
                        <Eye className="w-3 h-3 mr-2" />
                        Ver
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessions" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Sesiones de Usuario</CardTitle>
              <CardDescription>
                Actividad y estado de las sesiones de usuario
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {userSessions.map((session) => (
                  <div key={session.id} className="flex items-center justify-between p-4 glass rounded-lg">
                    <div className="space-y-2">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium">{session.userName}</h4>
                        <Badge variant={session.status === 'active' ? 'default' : 'secondary'}>
                          {session.status === 'active' ? 'Activa' : 
                           session.status === 'expired' ? 'Expirada' : 'Cerrada'}
                        </Badge>
                        {session.status === 'active' && (
                          <div className="flex h-2 w-2">
                            <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-pos-success opacity-75"></span>
                            <span className="relative inline-flex rounded-full h-2 w-2 bg-pos-success"></span>
                          </div>
                        )}
                      </div>
                      <div className="flex items-center text-sm text-muted-foreground space-x-4">
                        <span>Inicio: {session.startTime.toLocaleString()}</span>
                        {session.endTime && (
                          <span>Fin: {session.endTime.toLocaleString()}</span>
                        )}
                        <span>IP: {session.ipAddress}</span>
                        {session.location && <span>Ubicación: {session.location}</span>}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {session.deviceInfo}
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="text-sm font-medium">{session.actionsCount} acciones</div>
                      <div className="text-xs text-muted-foreground">
                        Última actividad: {session.lastActivity.toLocaleTimeString()}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Eventos del Sistema</CardTitle>
              <CardDescription>
                Registros de eventos técnicos y del sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {systemEvents.map((event) => (
                  <div key={event.id} className="flex items-start justify-between p-4 glass rounded-lg">
                    <div className="space-y-2 flex-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium">{event.message}</h4>
                        <Badge variant={
                          event.severity === 'info' ? 'default' :
                          event.severity === 'warning' ? 'secondary' :
                          event.severity === 'error' ? 'destructive' : 'destructive'
                        }>
                          {event.severity === 'info' ? 'Info' :
                           event.severity === 'warning' ? 'Advertencia' :
                           event.severity === 'error' ? 'Error' : 'Crítico'}
                        </Badge>
                        <Badge variant="outline" className="text-xs capitalize">
                          {event.type.replace('_', ' ')}
                        </Badge>
                      </div>
                      {event.details && (
                        <p className="text-sm text-muted-foreground">{event.details}</p>
                      )}
                      <div className="flex items-center text-xs text-muted-foreground space-x-4">
                        <span className="flex items-center">
                          <Clock className="w-3 h-3 mr-1" />
                          {event.timestamp.toLocaleString()}
                        </span>
                        <span>Módulos: {event.affectedModules.join(", ")}</span>
                        {event.resolvedBy && (
                          <span>Resuelto por: {event.resolvedBy}</span>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center">
                      {event.resolved ? (
                        <CheckCircle className="w-5 h-5 text-pos-success" />
                      ) : (
                        <AlertTriangle className="w-5 h-5 text-pos-warning" />
                      )}
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="glass">
              <CardHeader>
                <CardTitle>Actividad por Módulo</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['products', 'sales', 'inventory', 'cash', 'customers'].map((module) => {
                    const moduleCount = auditLogs.filter(log => log.module === module).length;
                    const percentage = totalLogs > 0 ? (moduleCount / totalLogs) * 100 : 0;
                    
                    return (
                      <div key={module} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="flex items-center">
                            {getModuleIcon(module)}
                            <span className="ml-2">{getModuleLabel(module)}</span>
                          </span>
                          <span className="font-medium">{moduleCount} eventos</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className="bg-pos-primary h-2 rounded-full transition-all w-1/2"
                          />
                        </div>
                        <div className="text-xs text-muted-foreground text-right">
                          {percentage.toFixed(1)}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle>Acciones más Frecuentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {['create', 'update', 'view', 'delete', 'export'].map((action) => {
                    const actionCount = auditLogs.filter(log => log.action === action).length;
                    const percentage = totalLogs > 0 ? (actionCount / totalLogs) * 100 : 0;
                    
                    return (
                      <div key={action} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span className="flex items-center">
                            {getActionIcon(action)}
                            <span className="ml-2">{getActionLabel(action)}</span>
                          </span>
                          <span className="font-medium">{actionCount} veces</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className="bg-pos-success h-2 rounded-full transition-all w-1/3"
                          />
                        </div>
                        <div className="text-xs text-muted-foreground text-right">
                          {percentage.toFixed(1)}%
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog de Detalle del Log */}
      <Dialog open={showLogDialog} onOpenChange={setShowLogDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Detalle del Evento de Auditoría</DialogTitle>
            <DialogDescription>
              Información completa del evento registrado
            </DialogDescription>
          </DialogHeader>
          
          {selectedLog && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">ID del Evento</Label>
                  <p className="text-sm text-muted-foreground">{selectedLog.id}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Fecha y Hora</Label>
                  <p className="text-sm text-muted-foreground">{selectedLog.timestamp.toLocaleString()}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Usuario</Label>
                  <p className="text-sm text-muted-foreground">{selectedLog.userName} ({selectedLog.userRole})</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Acción</Label>
                  <div className="flex items-center space-x-2">
                    {getActionIcon(selectedLog.action)}
                    <span className="text-sm">{getActionLabel(selectedLog.action)}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Módulo</Label>
                  <div className="flex items-center space-x-2">
                    {getModuleIcon(selectedLog.module)}
                    <span className="text-sm">{getModuleLabel(selectedLog.module)}</span>
                  </div>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Severidad</Label>
                  <Badge variant={getSeverityBadge(selectedLog.severity)}>
                    {selectedLog.severity === 'low' ? 'Baja' : 
                     selectedLog.severity === 'medium' ? 'Media' : 
                     selectedLog.severity === 'high' ? 'Alta' : 'Crítica'}
                  </Badge>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Descripción</Label>
                  <p className="text-sm text-muted-foreground">{selectedLog.description}</p>
                </div>
                
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Entidad Afectada</Label>
                  <p className="text-sm text-muted-foreground">
                    {selectedLog.entityType}: {selectedLog.entityName} (ID: {selectedLog.entityId})
                  </p>
                </div>
                
                {selectedLog.oldValues && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Valores Anteriores</Label>
                    <div className="p-3 glass rounded-lg">
                      <pre className="text-xs text-muted-foreground">
                        {JSON.stringify(selectedLog.oldValues, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
                
                {selectedLog.newValues && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Valores Nuevos</Label>
                    <div className="p-3 glass rounded-lg">
                      <pre className="text-xs text-muted-foreground">
                        {JSON.stringify(selectedLog.newValues, null, 2)}
                      </pre>
                    </div>
                  </div>
                )}
                
                {selectedLog.changes && selectedLog.changes.length > 0 && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Cambios Realizados</Label>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      {selectedLog.changes.map((change, index) => (
                        <li key={index}>{change}</li>
                      ))}
                    </ul>
                  </div>
                )}
                
                {selectedLog.notes && (
                  <div className="space-y-2">
                    <Label className="text-sm font-medium">Notas</Label>
                    <p className="text-sm text-muted-foreground">{selectedLog.notes}</p>
                  </div>
                )}
              </div>
              
              <Separator />
              
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Dirección IP</Label>
                  <p className="text-sm text-muted-foreground">{selectedLog.ipAddress}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Información del Dispositivo</Label>
                  <p className="text-sm text-muted-foreground">{selectedLog.deviceInfo}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">ID de Sesión</Label>
                  <p className="text-sm text-muted-foreground">{selectedLog.sessionId}</p>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Estado</Label>
                  <Badge variant={selectedLog.status === 'success' ? 'default' : 'destructive'}>
                    {selectedLog.status === 'success' ? 'Exitoso' : 'Fallido'}
                  </Badge>
                </div>
              </div>
            </div>
          )}
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setShowLogDialog(false)} className="glass">
              Cerrar
            </Button>
            <Button className="gradient-primary">
              <Download className="w-4 h-4 mr-2" />
              Exportar Evento
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
import React, { useState, useEffect, useCallback } from 'react';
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
import { Calendar } from '../ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '../ui/popover';
import { Progress } from '../ui/progress';
import { useToast } from '@/hooks/use-toast';
import { auditService, AuditEvent, AuditStats, AuditFilters } from '@/services/auditService';
import { generateAuditData } from '@/utils/generateAuditData';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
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
  Calendar as CalendarIcon,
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
  Zap,
  BarChart3,
  PieChart,
  XCircle,
  Play,
  Loader2,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Copy,
  Share
} from 'lucide-react';

// Componente de estadísticas en tiempo real
const StatsCard: React.FC<{
  title: string;
  value: string | number;
  icon: React.ReactNode;
  trend?: number;
  description?: string;
  color?: 'default' | 'success' | 'warning' | 'error';
}> = ({ title, value, icon, trend, description, color = 'default' }) => {
  const colorClasses = {
    default: 'text-blue-600 bg-blue-100',
    success: 'text-green-600 bg-green-100',
    warning: 'text-yellow-600 bg-yellow-100',
    error: 'text-red-600 bg-red-100'
  };

  return (
    <Card>
      <CardContent className="p-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-600">{title}</p>
            <div className="flex items-center space-x-2">
              <p className="text-2xl font-bold">{value}</p>
              {trend !== undefined && (
                <Badge variant={trend > 0 ? "default" : "secondary"} className="text-xs">
                  {trend > 0 ? '+' : ''}{trend}%
                </Badge>
              )}
            </div>
            {description && (
              <p className="text-xs text-gray-500 mt-1">{description}</p>
            )}
          </div>
          <div className={`p-3 rounded-full ${colorClasses[color]}`}>
            {icon}
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Componente de evento de auditoría mejorado
const AuditEventItem: React.FC<{ 
  event: AuditEvent; 
  onViewDetails: (event: AuditEvent) => void;
  isExpanded?: boolean;
}> = ({ event, onViewDetails, isExpanded = false }) => {
  const [expanded, setExpanded] = useState(isExpanded);

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'success': return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'error': return <XCircle className="w-4 h-4 text-red-500" />;
      case 'warning': return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      default: return <Info className="w-4 h-4 text-blue-500" />;
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      default: return 'bg-green-100 text-green-800 border-green-200';
    }
  };

  const formatTimestamp = (timestamp: Date | any) => {
    const date = timestamp instanceof Date ? timestamp : timestamp?.toDate?.() || new Date();
    return format(date, 'dd/MM/yyyy HH:mm:ss', { locale: es });
  };

  return (
    <Card className={`hover:shadow-md transition-all ${expanded ? 'ring-2 ring-blue-200' : ''}`}>
      <CardContent className="p-4">
        <div className="flex items-start justify-between">
          <div className="flex items-start space-x-3 flex-1">
            <div className="flex-shrink-0 mt-1">
              {getStatusIcon(event.status)}
            </div>
            
            <div className="flex-1 min-w-0">
              <div className="flex items-center space-x-2 mb-1">
                <Badge variant="outline" className="text-xs">
                  {event.module}
                </Badge>
                <Badge className={`text-xs ${getSeverityColor(event.severity)}`}>
                  {event.severity}
                </Badge>
                {event.riskLevel && event.riskLevel !== 'none' && (
                  <Badge variant="destructive" className="text-xs">
                    riesgo: {event.riskLevel}
                  </Badge>
                )}
                <Badge variant="secondary" className="text-xs">
                  {event.action}
                </Badge>
              </div>
              
              <p className="text-sm font-medium text-gray-900 mb-1">
                {event.description}
              </p>
              
              <div className="flex items-center space-x-4 text-xs text-gray-500 mb-2">
                <span className="flex items-center">
                  <User className="w-3 h-3 mr-1" />
                  {event.userName} ({event.userRole})
                </span>
                <span className="flex items-center">
                  <Clock className="w-3 h-3 mr-1" />
                  {formatTimestamp(event.timestamp)}
                </span>
                {event.entityName && (
                  <span className="flex items-center">
                    <FileText className="w-3 h-3 mr-1" />
                    {event.entityName}
                  </span>
                )}
                {event.duration && (
                  <span className="flex items-center">
                    <Zap className="w-3 h-3 mr-1" />
                    {event.duration}ms
                  </span>
                )}
              </div>

              {event.tags && event.tags.length > 0 && (
                <div className="flex flex-wrap gap-1 mb-2">
                  {event.tags.slice(0, expanded ? event.tags.length : 3).map((tag, index) => (
                    <Badge key={index} variant="secondary" className="text-xs px-1 py-0">
                      #{tag}
                    </Badge>
                  ))}
                  {!expanded && event.tags.length > 3 && (
                    <Badge variant="secondary" className="text-xs px-1 py-0">
                      +{event.tags.length - 3}
                    </Badge>
                  )}
                </div>
              )}

              {/* Detalles expandidos */}
              {expanded && (
                <div className="mt-3 space-y-3 border-t pt-3">
                  {event.metadata && (
                    <div>
                      <Label className="text-xs font-semibold text-gray-700">Metadatos:</Label>
                      <div className="bg-gray-50 p-2 rounded text-xs font-mono">
                        {JSON.stringify(event.metadata, null, 2)}
                      </div>
                    </div>
                  )}
                  
                  {event.changes && event.changes.length > 0 && (
                    <div>
                      <Label className="text-xs font-semibold text-gray-700">Cambios:</Label>
                      <ul className="text-xs space-y-1 mt-1">
                        {event.changes.map((change, index) => (
                          <li key={index} className="flex items-center">
                            <Edit className="w-3 h-3 mr-1 text-blue-500" />
                            {change}
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {event.oldValues && event.newValues && (
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label className="text-xs font-semibold text-red-700">Valores Anteriores:</Label>
                        <div className="bg-red-50 p-2 rounded text-xs font-mono">
                          {JSON.stringify(event.oldValues, null, 2)}
                        </div>
                      </div>
                      <div>
                        <Label className="text-xs font-semibold text-green-700">Valores Nuevos:</Label>
                        <div className="bg-green-50 p-2 rounded text-xs font-mono">
                          {JSON.stringify(event.newValues, null, 2)}
                        </div>
                      </div>
                    </div>
                  )}

                  {event.details && (
                    <div>
                      <Label className="text-xs font-semibold text-gray-700">Detalles:</Label>
                      <p className="text-xs text-gray-600 mt-1">{event.details}</p>
                    </div>
                  )}

                  <div className="flex space-x-2">
                    <Button size="sm" variant="outline" onClick={() => onViewDetails(event)}>
                      <ExternalLink className="w-3 h-3 mr-1" />
                      Ver Completo
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      onClick={() => navigator.clipboard.writeText(JSON.stringify(event, null, 2))}
                    >
                      <Copy className="w-3 h-3 mr-1" />
                      Copiar JSON
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex space-x-1">
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => setExpanded(!expanded)}
              className="flex-shrink-0"
            >
              {expanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </Button>
            <Button 
              variant="ghost" 
              size="sm" 
              onClick={() => onViewDetails(event)}
              className="flex-shrink-0"
            >
              <Eye className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
};

// Modal de detalles del evento
const EventDetailsModal: React.FC<{
  event: AuditEvent | null;
  isOpen: boolean;
  onClose: () => void;
}> = ({ event, isOpen, onClose }) => {
  if (!event) return null;

  const formatTimestamp = (timestamp: Date | any) => {
    const date = timestamp instanceof Date ? timestamp : timestamp?.toDate?.() || new Date();
    return format(date, 'dd/MM/yyyy HH:mm:ss', { locale: es });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[80vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center space-x-2">
            <Shield className="w-5 h-5" />
            <span>Detalles del Evento de Auditoría</span>
          </DialogTitle>
          <DialogDescription>
            ID: {event.id} - {formatTimestamp(event.timestamp)}
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-6">
          {/* Información básica */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <Label className="font-semibold">Usuario</Label>
              <p className="text-sm">{event.userName} ({event.userRole})</p>
              {event.userEmail && <p className="text-xs text-gray-500">{event.userEmail}</p>}
            </div>
            <div>
              <Label className="font-semibold">Módulo</Label>
              <p className="text-sm">{event.module}</p>
            </div>
            <div>
              <Label className="font-semibold">Acción</Label>
              <p className="text-sm">{event.action}</p>
            </div>
            <div>
              <Label className="font-semibold">Estado</Label>
              <Badge variant={event.status === 'success' ? 'default' : 'destructive'}>
                {event.status}
              </Badge>
            </div>
            <div>
              <Label className="font-semibold">Severidad</Label>
              <Badge variant={event.severity === 'critical' ? 'destructive' : 'default'}>
                {event.severity}
              </Badge>
            </div>
            <div>
              <Label className="font-semibold">Entidad</Label>
              <p className="text-sm">{event.entityType}: {event.entityName}</p>
            </div>
          </div>

          {/* Descripción */}
          <div>
            <Label className="font-semibold">Descripción</Label>
            <p className="text-sm bg-gray-50 p-3 rounded">{event.description}</p>
          </div>

          {/* Metadatos técnicos */}
          <div className="grid grid-cols-2 gap-4">
            {event.ipAddress && (
              <div>
                <Label className="font-semibold">IP Address</Label>
                <p className="text-sm font-mono">{event.ipAddress}</p>
              </div>
            )}
            {event.deviceInfo && (
              <div>
                <Label className="font-semibold">Device Info</Label>
                <p className="text-sm">{event.deviceInfo}</p>
              </div>
            )}
            {event.sessionId && (
              <div>
                <Label className="font-semibold">Session ID</Label>
                <p className="text-sm font-mono">{event.sessionId}</p>
              </div>
            )}
            {event.duration && (
              <div>
                <Label className="font-semibold">Duración</Label>
                <p className="text-sm">{event.duration} ms</p>
              </div>
            )}
          </div>

          {/* Tags */}
          {event.tags && event.tags.length > 0 && (
            <div>
              <Label className="font-semibold">Tags</Label>
              <div className="flex flex-wrap gap-1 mt-1">
                {event.tags.map((tag, index) => (
                  <Badge key={index} variant="secondary" className="text-xs">
                    #{tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}

          {/* Cambios realizados */}
          {event.changes && event.changes.length > 0 && (
            <div>
              <Label className="font-semibold">Cambios Realizados</Label>
              <ul className="space-y-1 mt-2">
                {event.changes.map((change, index) => (
                  <li key={index} className="flex items-center text-sm">
                    <Edit className="w-4 h-4 mr-2 text-blue-500" />
                    {change}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Valores anteriores y nuevos */}
          {(event.oldValues || event.newValues) && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {event.oldValues && (
                <div>
                  <Label className="font-semibold text-red-700">Valores Anteriores</Label>
                  <div className="bg-red-50 p-3 rounded mt-1">
                    <pre className="text-xs overflow-x-auto">
                      {JSON.stringify(event.oldValues, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
              {event.newValues && (
                <div>
                  <Label className="font-semibold text-green-700">Valores Nuevos</Label>
                  <div className="bg-green-50 p-3 rounded mt-1">
                    <pre className="text-xs overflow-x-auto">
                      {JSON.stringify(event.newValues, null, 2)}
                    </pre>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Metadata completa */}
          {event.metadata && (
            <div>
              <Label className="font-semibold">Metadata Completa</Label>
              <div className="bg-gray-100 p-3 rounded mt-1">
                <pre className="text-xs overflow-x-auto">
                  {JSON.stringify(event.metadata, null, 2)}
                </pre>
              </div>
            </div>
          )}

          {/* Acciones */}
          <div className="flex space-x-2 border-t pt-4">
            <Button 
              variant="outline" 
              onClick={() => navigator.clipboard.writeText(JSON.stringify(event, null, 2))}
            >
              <Copy className="w-4 h-4 mr-2" />
              Copiar JSON
            </Button>
            <Button variant="outline">
              <Share className="w-4 h-4 mr-2" />
              Compartir
            </Button>
            <Button variant="outline">
              <Download className="w-4 h-4 mr-2" />
              Exportar
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
};

// Componente principal del módulo de auditoría
const AuditModule: React.FC = () => {
  const { toast } = useToast();
  
  // Estados principales
  const [events, setEvents] = useState<AuditEvent[]>([]);
  const [stats, setStats] = useState<AuditStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [selectedEvent, setSelectedEvent] = useState<AuditEvent | null>(null);
  const [showEventDetails, setShowEventDetails] = useState(false);

  // Estados de filtros
  const [filters, setFilters] = useState<AuditFilters>({
    limit: 50
  });
  const [searchText, setSearchText] = useState('');
  const [dateFrom, setDateFrom] = useState<Date>();
  const [dateTo, setDateTo] = useState<Date>();

  // Estados de UI
  const [activeTab, setActiveTab] = useState('events');
  const [realTimeEnabled, setRealTimeEnabled] = useState(true);

  // Cargar eventos iniciales
  const loadEvents = useCallback(async () => {
    try {
      setLoading(true);
      const eventData = await auditService.getEvents({
        ...filters,
        searchText,
        dateFrom,
        dateTo
      });
      setEvents(eventData);
    } catch (error) {
      console.error('Error loading events:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los eventos de auditoría",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  }, [filters, searchText, dateFrom, dateTo, toast]);

  // Cargar estadísticas
  const loadStats = useCallback(async () => {
    try {
      const statsData = await auditService.getStats('month');
      setStats(statsData);
    } catch (error) {
      console.error('Error loading stats:', error);
    }
  }, []);

  // Efecto inicial
  useEffect(() => {
    loadEvents();
    loadStats();
  }, [loadEvents, loadStats]);

  // Suscripción a eventos en tiempo real
  useEffect(() => {
    if (!realTimeEnabled) return;

    const unsubscribe = auditService.subscribeToEvents(
      (newEvents) => {
        setEvents(newEvents);
        loadStats(); // Actualizar stats también
      },
      { limit: filters.limit }
    );

    return unsubscribe;
  }, [realTimeEnabled, filters.limit, loadStats]);

  // Generar datos de prueba
  const handleGenerateData = async () => {
    try {
      setGenerating(true);
      await generateAuditData();
      
      toast({
        title: "✅ Datos generados",
        description: "Se han generado más eventos de auditoría con datos realistas",
      });

      // Recargar datos
      setTimeout(() => {
        loadEvents();
        loadStats();
      }, 2000);
      
    } catch (error) {
      console.error('Error generating data:', error);
      toast({
        title: "Error",
        description: "Error al generar datos de prueba",
        variant: "destructive"
      });
    } finally {
      setGenerating(false);
    }
  };

  // Exportar eventos
  const handleExport = () => {
    try {
      const dataStr = JSON.stringify(events, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `audit-events-${format(new Date(), 'yyyy-MM-dd')}.json`;
      link.click();
      URL.revokeObjectURL(url);

      toast({
        title: "Exportación completada",
        description: `Se exportaron ${events.length} eventos`,
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "Error al exportar eventos",
        variant: "destructive"
      });
    }
  };

  // Aplicar filtros
  const applyFilters = () => {
    loadEvents();
  };

  // Limpiar filtros
  const clearFilters = () => {
    setFilters({ limit: 50 });
    setSearchText('');
    setDateFrom(undefined);
    setDateTo(undefined);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center">
            <Shield className="w-8 h-8 mr-3 text-blue-600" />
            Auditoría del Sistema
          </h1>
          <p className="text-gray-600 mt-1">
            Monitoreo completo de actividades y eventos del sistema
          </p>
        </div>

        <div className="flex space-x-2">
          <Button
            variant="outline"
            onClick={() => setRealTimeEnabled(!realTimeEnabled)}
            className={realTimeEnabled ? 'bg-green-50 border-green-200' : ''}
          >
            <Activity className={`w-4 h-4 mr-2 ${realTimeEnabled ? 'text-green-600' : ''}`} />
            {realTimeEnabled ? 'En Tiempo Real' : 'Tiempo Real Off'}
          </Button>
          
          <Button variant="outline" onClick={loadEvents} disabled={loading}>
            <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>

          <Button 
            variant="outline" 
            onClick={handleGenerateData}
            disabled={generating}
          >
            {generating ? (
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Database className="w-4 h-4 mr-2" />
            )}
            {generating ? 'Generando...' : 'Generar Datos'}
          </Button>
        </div>
      </div>

      {/* Estadísticas */}
      {stats && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <StatsCard
            title="Total Eventos"
            value={stats.totalEvents.toLocaleString()}
            icon={<Activity className="w-5 h-5" />}
            description="Eventos registrados"
            color="default"
          />
          <StatsCard
            title="Eventos Hoy"
            value={stats.todayEvents}
            icon={<Clock className="w-5 h-5" />}
            description="Actividad de hoy"
            color="success"
          />
          <StatsCard
            title="Eventos Críticos"
            value={stats.criticalEvents}
            icon={<AlertTriangle className="w-5 h-5" />}
            description="Requieren atención"
            color="error"
          />
          <StatsCard
            title="Score Cumplimiento"
            value={`${Math.round(stats.complianceScore)}%`}
            icon={<Shield className="w-5 h-5" />}
            description="Nivel de cumplimiento"
            color={stats.complianceScore > 80 ? "success" : stats.complianceScore > 60 ? "warning" : "error"}
          />
        </div>
      )}

      {/* Tabs principales */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="events" className="flex items-center">
            <History className="w-4 h-4 mr-2" />
            Eventos ({events.length})
          </TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center">
            <BarChart3 className="w-4 h-4 mr-2" />
            Analytics
          </TabsTrigger>
          <TabsTrigger value="security" className="flex items-center">
            <Lock className="w-4 h-4 mr-2" />
            Seguridad
          </TabsTrigger>
          <TabsTrigger value="reports" className="flex items-center">
            <FileText className="w-4 h-4 mr-2" />
            Reportes
          </TabsTrigger>
        </TabsList>

        {/* Tab de Eventos */}
        <TabsContent value="events" className="space-y-4">
          {/* Filtros */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Filter className="w-5 h-5 mr-2" />
                Filtros de Búsqueda
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
                <div>
                  <Label>Búsqueda</Label>
                  <div className="relative">
                    <Search className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                    <Input
                      placeholder="Buscar eventos..."
                      value={searchText}
                      onChange={(e) => setSearchText(e.target.value)}
                      className="pl-10"
                    />
                  </div>
                </div>

                <div>
                  <Label>Módulo</Label>
                  <Select
                    value={filters.module || 'all'}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, module: value === 'all' ? undefined : value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Todos los módulos" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los módulos</SelectItem>
                      <SelectItem value="ventas">Ventas</SelectItem>
                      <SelectItem value="inventario">Inventario</SelectItem>
                      <SelectItem value="usuarios">Usuarios</SelectItem>
                      <SelectItem value="sistema">Sistema</SelectItem>
                      <SelectItem value="promociones">Promociones</SelectItem>
                      <SelectItem value="reportes">Reportes</SelectItem>
                      <SelectItem value="security">Seguridad</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Severidad</Label>
                  <Select
                    value={filters.severity || 'all'}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, severity: value === 'all' ? undefined : value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Todas las severidades" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todas las severidades</SelectItem>
                      <SelectItem value="low">Baja</SelectItem>
                      <SelectItem value="medium">Media</SelectItem>
                      <SelectItem value="high">Alta</SelectItem>
                      <SelectItem value="critical">Crítica</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label>Estado</Label>
                  <Select
                    value={filters.status || 'all'}
                    onValueChange={(value) => setFilters(prev => ({ ...prev, status: value === 'all' ? undefined : value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Todos los estados" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="all">Todos los estados</SelectItem>
                      <SelectItem value="success">Éxito</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                      <SelectItem value="warning">Advertencia</SelectItem>
                      <SelectItem value="info">Información</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-4 mt-4">
                <div className="flex items-center space-x-2">
                  <Label>Desde:</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-[180px] justify-start text-left font-normal">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateFrom ? format(dateFrom, 'dd/MM/yyyy', { locale: es }) : 'Seleccionar'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dateFrom}
                        onSelect={setDateFrom}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <div className="flex items-center space-x-2">
                  <Label>Hasta:</Label>
                  <Popover>
                    <PopoverTrigger asChild>
                      <Button variant="outline" className="w-[180px] justify-start text-left font-normal">
                        <CalendarIcon className="mr-2 h-4 w-4" />
                        {dateTo ? format(dateTo, 'dd/MM/yyyy', { locale: es }) : 'Seleccionar'}
                      </Button>
                    </PopoverTrigger>
                    <PopoverContent className="w-auto p-0">
                      <Calendar
                        mode="single"
                        selected={dateTo}
                        onSelect={setDateTo}
                        initialFocus
                      />
                    </PopoverContent>
                  </Popover>
                </div>

                <Button onClick={applyFilters} disabled={loading}>
                  <Search className="w-4 h-4 mr-2" />
                  Buscar
                </Button>

                <Button variant="outline" onClick={clearFilters}>
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Limpiar
                </Button>

                <Button variant="outline" onClick={handleExport}>
                  <Download className="w-4 h-4 mr-2" />
                  Exportar
                </Button>
              </div>
            </CardContent>
          </Card>

          {/* Lista de eventos */}
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center">
                  <History className="w-5 h-5 mr-2" />
                  Eventos de Auditoría
                  <Badge variant="secondary" className="ml-2">
                    {events.length} registros
                  </Badge>
                </CardTitle>
                {realTimeEnabled && (
                  <div className="flex items-center text-sm text-green-600">
                    <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse mr-2"></div>
                    En vivo
                  </div>
                )}
              </div>
            </CardHeader>
            <CardContent>
              {loading ? (
                <div className="flex items-center justify-center py-12">
                  <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
                  <span className="ml-3 text-gray-600">Cargando eventos...</span>
                </div>
              ) : events.length === 0 ? (
                <div className="text-center py-12">
                  <Database className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <h3 className="text-lg font-medium text-gray-900 mb-2">No hay eventos</h3>
                  <p className="text-gray-600 mb-4">
                    No se encontraron eventos de auditoría con los filtros aplicados.
                  </p>
                  <Button onClick={handleGenerateData} disabled={generating}>
                    {generating ? (
                      <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                    ) : (
                      <Play className="w-4 h-4 mr-2" />
                    )}
                    Generar Eventos de Prueba
                  </Button>
                </div>
              ) : (
                <ScrollArea className="h-[600px]">
                  <div className="space-y-3">
                    {events.map((event) => (
                      <AuditEventItem
                        key={event.id}
                        event={event}
                        onViewDetails={(event) => {
                          setSelectedEvent(event);
                          setShowEventDetails(true);
                        }}
                      />
                    ))}
                  </div>
                </ScrollArea>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Analytics */}
        <TabsContent value="analytics" className="space-y-4">
          {stats && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <BarChart3 className="w-5 h-5 mr-2" />
                    Usuarios Más Activos
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.topUsers.map((user, index) => (
                      <div key={user.userId} className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                            <span className="text-sm font-bold text-blue-600">{index + 1}</span>
                          </div>
                          <div>
                            <p className="font-medium">{user.userName}</p>
                            <p className="text-sm text-gray-500">{user.eventCount} eventos</p>
                          </div>
                        </div>
                        <Badge variant="outline">{user.eventCount}</Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <PieChart className="w-5 h-5 mr-2" />
                    Actividad por Módulo
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {stats.moduleStats.map((module, index) => (
                      <div key={module.module} className="space-y-1">
                        <div className="flex justify-between">
                          <span className="text-sm font-medium">{module.module}</span>
                          <span className="text-sm text-gray-500">{module.eventCount} eventos</span>
                        </div>
                        <Progress 
                          value={(module.eventCount / stats.totalEvents) * 100} 
                          className="h-2"
                        />
                        <div className="flex justify-between text-xs text-gray-500">
                          <span>{((module.eventCount / stats.totalEvents) * 100).toFixed(1)}%</span>
                          <span>Error: {(module.errorRate * 100).toFixed(1)}%</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <TrendingUp className="w-5 h-5 mr-2" />
                    Tendencia Diaria
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {stats.recentTrends.dailyEvents.map((count, index) => {
                      const date = new Date();
                      date.setDate(date.getDate() - (6 - index));
                      return (
                        <div key={index} className="flex items-center justify-between">
                          <span className="text-sm">
                            {format(date, 'dd/MM', { locale: es })}
                          </span>
                          <div className="flex items-center space-x-2">
                            <div 
                              className="bg-blue-200 h-4 rounded"
                              style={{ width: `${Math.max(count / Math.max(...stats.recentTrends.dailyEvents) * 100, 5)}px` }}
                            />
                            <span className="text-sm w-8 text-right">{count}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Shield className="w-5 h-5 mr-2" />
                    Métricas de Cumplimiento
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">Score de Cumplimiento</span>
                      <span className="text-sm text-gray-500">{Math.round(stats.complianceScore)}%</span>
                    </div>
                    <Progress value={stats.complianceScore} className="h-3" />
                  </div>
                  
                  <div>
                    <div className="flex justify-between mb-1">
                      <span className="text-sm font-medium">Score de Riesgo</span>
                      <span className="text-sm text-gray-500">{Math.round(stats.riskScore)}%</span>
                    </div>
                    <Progress value={stats.riskScore} className="h-3" />
                  </div>

                  <div className="grid grid-cols-2 gap-4 pt-2">
                    <div className="text-center">
                      <p className="text-2xl font-bold text-green-600">{stats.totalEvents - stats.errorEvents}</p>
                      <p className="text-xs text-gray-600">Eventos Exitosos</p>
                    </div>
                    <div className="text-center">
                      <p className="text-2xl font-bold text-red-600">{stats.errorEvents}</p>
                      <p className="text-xs text-gray-600">Eventos con Error</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          )}
        </TabsContent>

        {/* Tab de Seguridad */}
        <TabsContent value="security" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-red-600">
                  <AlertTriangle className="w-5 h-5 mr-2" />
                  Eventos Críticos Recientes
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ScrollArea className="h-[300px]">
                  <div className="space-y-2">
                    {events
                      .filter(e => e.severity === 'critical' || e.status === 'error')
                      .slice(0, 10)
                      .map((event) => (
                        <div key={event.id} className="p-3 border border-red-200 rounded bg-red-50">
                          <div className="flex items-start space-x-2">
                            <XCircle className="w-4 h-4 text-red-500 mt-0.5" />
                            <div className="flex-1">
                              <p className="text-sm font-medium">{event.description}</p>
                              <p className="text-xs text-gray-600">
                                {event.userName} - {format(
                                  event.timestamp instanceof Date ? event.timestamp : event.timestamp?.toDate?.() || new Date(),
                                  'dd/MM HH:mm',
                                  { locale: es }
                                )}
                              </p>
                            </div>
                          </div>
                        </div>
                      ))}
                  </div>
                </ScrollArea>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center text-green-600">
                  <UserCheck className="w-5 h-5 mr-2" />
                  Actividad de Usuarios
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {events
                    .filter(e => e.module === 'usuarios' || e.module === 'security')
                    .slice(0, 8)
                    .map((event) => (
                      <div key={event.id} className="flex items-center space-x-3 p-2 hover:bg-gray-50 rounded">
                        <div className={`w-2 h-2 rounded-full ${
                          event.status === 'success' ? 'bg-green-500' : 
                          event.status === 'error' ? 'bg-red-500' : 'bg-yellow-500'
                        }`} />
                        <div className="flex-1">
                          <p className="text-sm">{event.description}</p>
                          <p className="text-xs text-gray-500">{event.userName}</p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {event.action}
                        </Badge>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab de Reportes */}
        <TabsContent value="reports" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <FileText className="w-5 h-5 mr-2" />
                  Exportar Datos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button onClick={handleExport} className="w-full">
                  <Download className="w-4 h-4 mr-2" />
                  Exportar JSON
                </Button>
                <Button variant="outline" className="w-full" disabled>
                  <FileText className="w-4 h-4 mr-2" />
                  Exportar PDF
                </Button>
                <Button variant="outline" className="w-full" disabled>
                  <FileText className="w-4 h-4 mr-2" />
                  Exportar Excel
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <BarChart3 className="w-5 h-5 mr-2" />
                  Reportes Automáticos
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <p className="text-sm">Reporte Diario</p>
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm text-gray-600">Último: Hoy 06:00</span>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <p className="text-sm">Reporte Semanal</p>
                  <div className="flex items-center space-x-2">
                    <CheckCircle className="w-4 h-4 text-green-500" />
                    <span className="text-sm text-gray-600">Último: Lunes 06:00</span>
                  </div>
                </div>
                <Separator />
                <div className="space-y-2">
                  <p className="text-sm">Reporte Mensual</p>
                  <div className="flex items-center space-x-2">
                    <Clock className="w-4 h-4 text-yellow-500" />
                    <span className="text-sm text-gray-600">Próximo: 01/11</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Settings className="w-5 h-5 mr-2" />
                  Configuración
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Retención de Datos</Label>
                  <Select defaultValue="90">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="30">30 días</SelectItem>
                      <SelectItem value="90">90 días</SelectItem>
                      <SelectItem value="180">180 días</SelectItem>
                      <SelectItem value="365">1 año</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label className="text-sm font-medium">Nivel de Log</Label>
                  <Select defaultValue="info">
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="debug">Debug</SelectItem>
                      <SelectItem value="info">Info</SelectItem>
                      <SelectItem value="warn">Warning</SelectItem>
                      <SelectItem value="error">Error</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Button variant="outline" className="w-full">
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Configuración
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Modal de detalles del evento */}
      <EventDetailsModal
        event={selectedEvent}
        isOpen={showEventDetails}
        onClose={() => {
          setShowEventDetails(false);
          setSelectedEvent(null);
        }}
      />

      {/* Indicator de estado en tiempo real */}
      {realTimeEnabled && (
        <div className="fixed bottom-4 right-4 bg-green-100 border border-green-200 rounded-lg p-3">
          <div className="flex items-center space-x-2">
            <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
            <span className="text-sm text-green-800 font-medium">Auditoría en tiempo real activa</span>
          </div>
        </div>
      )}
    </div>
  );
};

export default AuditModule;
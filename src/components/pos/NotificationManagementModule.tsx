import React, { useState } from 'react';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle
} from "@/components/ui/card";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger
} from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Separator } from "@/components/ui/separator";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import {
  Alert,
  AlertDescription,
  AlertTitle
} from "@/components/ui/alert";
import {
  Bell,
  Settings,
  Plus,
  Trash2,
  Edit,
  Play,
  Pause,
  Volume2,
  VolumeX,
  Monitor,
  Smartphone,
  Computer,
  CheckCircle,
  XCircle,
  AlertTriangle,
  Info,
  MessageSquare,
  Calendar,
  BarChart3,
  Download,
  Upload,
  RefreshCw,
  Clock,
  Zap,
  Filter,
  Eye,
  EyeOff,
  Save,
  RotateCcw,
  Target,
  CreditCard,
  Shield
} from 'lucide-react';
import { useNotifications } from '@/hooks/useNotifications';
import { 
  NotificationConfig, 
  SystemNotification, 
  NotificationCondition,
  NotificationAction,
  NotificationScheduling
} from '@/services/notificationService';

interface NotificationManagementModuleProps {
  onClose?: () => void;
}

interface NotificationFormData {
  name: string;
  type: 'sales' | 'inventory' | 'payments' | 'users' | 'system' | 'security';
  title: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  enabled: boolean;
  channels: string[];
  conditions: NotificationCondition[];
  scheduling: NotificationScheduling;
  actions: NotificationAction[];
  sound: {
    enabled: boolean;
    file?: string;
    volume: number;
    repeat: number;
  };
}

const defaultFormData: NotificationFormData = {
  name: '',
  type: 'system',
  title: '',
  message: '',
  priority: 'medium',
  enabled: true,
  channels: ['browser'],
  conditions: [],
  scheduling: {
    immediate: true,
    delay: 0,
    recurring: false,
    interval: 0,
    workingHours: false
  },
  actions: [],
  sound: {
    enabled: true,
    volume: 0.5,
    repeat: 1
  }
};

const notificationTypes = [
  { value: 'system' as const, label: 'Sistema', icon: Monitor, color: 'text-gray-500' },
  { value: 'sales' as const, label: 'Ventas', icon: BarChart3, color: 'text-purple-500' },
  { value: 'inventory' as const, label: 'Inventario', icon: Target, color: 'text-orange-500' },
  { value: 'payments' as const, label: 'Pagos', icon: CreditCard, color: 'text-green-500' },
  { value: 'users' as const, label: 'Usuarios', icon: MessageSquare, color: 'text-cyan-500' },
  { value: 'security' as const, label: 'Seguridad', icon: Shield, color: 'text-red-500' }
];

const channels = [
  { value: 'browser', label: 'Navegador', icon: Computer },
  { value: 'toast', label: 'Toast', icon: Smartphone },
  { value: 'popup', label: 'Popup', icon: MessageSquare },
  { value: 'sound', label: 'Sonido', icon: Volume2 }
];

const priorities = [
  { value: 'low' as const, label: 'Baja', color: 'bg-gray-100 text-gray-800' },
  { value: 'medium' as const, label: 'Media', color: 'bg-blue-100 text-blue-800' },
  { value: 'high' as const, label: 'Alta', color: 'bg-orange-100 text-orange-800' },
  { value: 'critical' as const, label: 'Crítica', color: 'bg-red-100 text-red-800' }
];

export default function NotificationManagementModule({ onClose }: NotificationManagementModuleProps) {
  const {
    configs,
    notifications,
    stats,
    updateConfig,
    addConfig,
    removeConfig,
    markAsRead,
    markAllAsRead,
    dismissNotification,
    clearAll,
    sendTestNotification,
    permissionStatus,
    requestPermission,
    triggerEvent
  } = useNotifications();

  const [activeTab, setActiveTab] = useState('configurations');
  const [isCreating, setIsCreating] = useState(false);
  const [editingConfig, setEditingConfig] = useState<NotificationConfig | null>(null);
  const [formData, setFormData] = useState<NotificationFormData>(defaultFormData);
  const [filter, setFilter] = useState<string>('all');
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Función para obtener el icono según el tipo
  const getTypeIcon = (type: string) => {
    const typeInfo = notificationTypes.find(t => t.value === type);
    return typeInfo ? typeInfo.icon : Info;
  };

  // Función para obtener el color según el tipo
  const getTypeColor = (type: string) => {
    const typeInfo = notificationTypes.find(t => t.value === type);
    return typeInfo ? typeInfo.color : 'text-gray-500';
  };

  // Manejar cambios del formulario
  const handleFormChange = (field: string, value: any) => {
    setFormData(prev => {
      const keys = field.split('.');
      const newData = { ...prev };
      let current: any = newData;
      
      for (let i = 0; i < keys.length - 1; i++) {
        current = current[keys[i]];
      }
      
      current[keys[keys.length - 1]] = value;
      return newData;
    });
  };

  // Guardar configuración
  const handleSaveConfig = () => {
    const config: NotificationConfig = {
      id: editingConfig?.id || `config_${Date.now()}`,
      type: formData.type,
      title: formData.title,
      enabled: formData.enabled,
      conditions: formData.conditions,
      actions: formData.actions,
      scheduling: formData.scheduling,
      priority: formData.priority,
      channels: formData.channels.map(channel => ({
        type: channel as any,
        enabled: true,
        config: {}
      }))
    };

    if (editingConfig) {
      updateConfig(config.id, config);
    } else {
      addConfig(config);
    }

    setIsCreating(false);
    setEditingConfig(null);
    setFormData(defaultFormData);
  };

  // Editar configuración
  const handleEditConfig = (config: NotificationConfig) => {
    setEditingConfig(config);
    setFormData({
      name: config.title, // Usamos title como name
      type: config.type,
      title: config.title,
      message: '', // No existe en NotificationConfig, usar valor por defecto
      priority: config.priority,
      enabled: config.enabled,
      channels: config.channels.map(channel => channel.type),
      conditions: config.conditions,
      scheduling: config.scheduling,
      actions: config.actions,
      sound: {
        enabled: true,
        volume: 0.5,
        repeat: 1
      }
    });
    setIsCreating(true);
  };

  // Solicitar permisos si es necesario
  const handleRequestPermission = async () => {
    if (permissionStatus !== 'granted') {
      await requestPermission();
    }
  };

  // Filtrar notificaciones
  const filteredNotifications = notifications.filter(notification => {
    if (filter === 'all') return true;
    if (filter === 'unread') return !notification.read;
    if (filter === 'today') {
      const today = new Date().toDateString();
      return new Date(notification.timestamp).toDateString() === today;
    }
    return notification.type === filter;
  });

  return (
    <Card className="w-full h-full max-w-6xl mx-auto">
      <CardHeader className="pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Bell className="h-6 w-6 text-blue-500" />
            <CardTitle>Sistema de Notificaciones</CardTitle>
            <Badge variant="secondary">{stats.total} Total</Badge>
            {stats.unread > 0 && (
              <Badge variant="destructive">{stats.unread} Sin Leer</Badge>
            )}
          </div>
          <div className="flex items-center gap-2">
            {permissionStatus !== 'granted' && (
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleRequestPermission}
                className="text-orange-600"
              >
                <Bell className="h-4 w-4 mr-2" />
                Activar Notificaciones
              </Button>
            )}
            {onClose && (
              <Button variant="outline" size="sm" onClick={onClose}>
                Cerrar
              </Button>
            )}
          </div>
        </div>
      </CardHeader>

      <CardContent>
        <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="configurations" className="flex items-center gap-2">
              <Settings className="h-4 w-4" />
              Configuraciones
            </TabsTrigger>
            <TabsTrigger value="notifications" className="flex items-center gap-2">
              <Bell className="h-4 w-4" />
              Historial
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <BarChart3 className="h-4 w-4" />
              Analíticas
            </TabsTrigger>
            <TabsTrigger value="test" className="flex items-center gap-2">
              <Zap className="h-4 w-4" />
              Pruebas
            </TabsTrigger>
          </TabsList>

          {/* Pestaña de Configuraciones */}
          <TabsContent value="configurations" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Configuraciones de Notificación</h3>
              <Button onClick={() => setIsCreating(true)}>
                <Plus className="h-4 w-4 mr-2" />
                Nueva Configuración
              </Button>
            </div>

            <div className="grid gap-4">
              {configs.map((config) => {
                const TypeIcon = getTypeIcon(config.type);
                
                return (
                  <Card key={config.id} className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <TypeIcon className={`h-5 w-5 ${getTypeColor(config.type)}`} />
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="font-medium">{config.title}</h4>
                            <Badge 
                              variant="secondary" 
                              className={priorities.find(p => p.value === config.priority)?.color}
                            >
                              {priorities.find(p => p.value === config.priority)?.label}
                            </Badge>
                            {!config.enabled && (
                              <Badge variant="outline" className="text-gray-500">
                                Deshabilitado
                              </Badge>
                            )}
                          </div>
                          <p className="text-sm text-gray-600">{config.title}</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={config.enabled}
                          onCheckedChange={(enabled) => updateConfig(config.id, { enabled })}
                        />
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => handleEditConfig(config)}
                        >
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="destructive"
                          size="sm"
                          onClick={() => removeConfig(config.id)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                    
                    <div className="mt-3 flex flex-wrap gap-2">
                      {config.channels.map((channel, index) => {
                        const channelInfo = channels.find(c => c.value === channel.type);
                        return channelInfo ? (
                          <Badge key={index} variant="outline" className="flex items-center gap-1">
                            <channelInfo.icon className="h-3 w-3" />
                            {channelInfo.label}
                          </Badge>
                        ) : null;
                      })}
                    </div>
                  </Card>
                );
              })}
            </div>
          </TabsContent>

          {/* Pestaña de Historial */}
          <TabsContent value="notifications" className="space-y-4">
            <div className="flex items-center justify-between">
              <h3 className="text-lg font-semibold">Historial de Notificaciones</h3>
              <div className="flex items-center gap-2">
                <Select value={filter} onValueChange={setFilter}>
                  <SelectTrigger className="w-40">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todas</SelectItem>
                    <SelectItem value="unread">Sin Leer</SelectItem>
                    <SelectItem value="today">Hoy</SelectItem>
                    <Separator />
                    {notificationTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Button variant="outline" onClick={markAllAsRead}>
                  <CheckCircle className="h-4 w-4 mr-2" />
                  Marcar Todo como Leído
                </Button>
                <Button variant="destructive" onClick={clearAll}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Limpiar Todo
                </Button>
              </div>
            </div>

            <ScrollArea className="h-96">
              <div className="space-y-2">
                {filteredNotifications.map((notification) => {
                  const TypeIcon = getTypeIcon(notification.type);
                  
                  return (
                    <Card 
                      key={notification.id} 
                      className={`p-3 ${notification.read ? 'opacity-60' : ''}`}
                    >
                      <div className="flex items-start justify-between">
                        <div className="flex items-start gap-3">
                          <TypeIcon className={`h-4 w-4 mt-1 ${getTypeColor(notification.type)}`} />
                          <div className="flex-1">
                            <h5 className="font-medium">{notification.title}</h5>
                            <p className="text-sm text-gray-600">{notification.message}</p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant="outline" className="text-xs">
                                {new Date(notification.timestamp).toLocaleString()}
                              </Badge>
                              {!notification.read && (
                                <Badge variant="secondary" className="text-xs">
                                  Nuevo
                                </Badge>
                              )}
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-1">
                          {!notification.read && (
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => markAsRead(notification.id)}
                            >
                              <Eye className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => dismissNotification(notification.id)}
                          >
                            <XCircle className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  );
                })}
              </div>
            </ScrollArea>
          </TabsContent>

          {/* Pestaña de Analíticas */}
          <TabsContent value="analytics" className="space-y-4">
            <h3 className="text-lg font-semibold">Analíticas de Notificaciones</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <Bell className="h-5 w-5 text-blue-500" />
                  <div>
                    <p className="text-sm text-gray-600">Total</p>
                    <p className="text-2xl font-bold">{stats.total}</p>
                  </div>
                </div>
              </Card>
              
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <MessageSquare className="h-5 w-5 text-orange-500" />
                  <div>
                    <p className="text-sm text-gray-600">Sin Leer</p>
                    <p className="text-2xl font-bold">{stats.unread}</p>
                  </div>
                </div>
              </Card>
              
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <Calendar className="h-5 w-5 text-green-500" />
                  <div>
                    <p className="text-sm text-gray-600">Hoy</p>
                    <p className="text-2xl font-bold">{stats.todayCount}</p>
                  </div>
                </div>
              </Card>
              
              <Card className="p-4">
                <div className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5 text-purple-500" />
                  <div>
                    <p className="text-sm text-gray-600">Esta Semana</p>
                    <p className="text-2xl font-bold">{stats.weekCount}</p>
                  </div>
                </div>
              </Card>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="p-4">
                <h4 className="font-medium mb-3">Por Tipo</h4>
                <div className="space-y-2">
                  {Object.entries(stats.byType).map(([type, count]) => {
                    const typeInfo = notificationTypes.find(t => t.value === type);
                    return typeInfo ? (
                      <div key={type} className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <typeInfo.icon className={`h-4 w-4 ${typeInfo.color}`} />
                          <span>{typeInfo.label}</span>
                        </div>
                        <Badge variant="secondary">{count}</Badge>
                      </div>
                    ) : null;
                  })}
                </div>
              </Card>

              <Card className="p-4">
                <h4 className="font-medium mb-3">Por Prioridad</h4>
                <div className="space-y-2">
                  {Object.entries(stats.byPriority).map(([priority, count]) => {
                    const priorityInfo = priorities.find(p => p.value === priority);
                    return priorityInfo ? (
                      <div key={priority} className="flex items-center justify-between">
                        <span>{priorityInfo.label}</span>
                        <Badge variant="secondary" className={priorityInfo.color}>
                          {count}
                        </Badge>
                      </div>
                    ) : null;
                  })}
                </div>
              </Card>
            </div>
          </TabsContent>

          {/* Pestaña de Pruebas */}
          <TabsContent value="test" className="space-y-4">
            <h3 className="text-lg font-semibold">Pruebas del Sistema</h3>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {notificationTypes.map((type) => (
                <Button
                  key={type.value}
                  variant="outline"
                  onClick={() => sendTestNotification(type.value)}
                  className="flex flex-col items-center gap-2 h-20"
                >
                  <type.icon className={`h-6 w-6 ${type.color}`} />
                  <span>Test {type.label}</span>
                </Button>
              ))}
            </div>

            <Card className="p-4">
              <h4 className="font-medium mb-3">Eventos de Sistema Disponibles</h4>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                <Button
                  variant="outline"
                  onClick={() => triggerEvent('sales', 'high-amount', { amount: 1000, customer: 'Test Customer' })}
                >
                  Venta Alto Monto
                </Button>
                <Button
                  variant="outline"
                  onClick={() => triggerEvent('inventory', 'low-stock', { product: 'Test Product', stock: 5 })}
                >
                  Stock Bajo
                </Button>
                <Button
                  variant="outline"
                  onClick={() => triggerEvent('user', 'login-failed', { username: 'test@example.com', attempts: 3 })}
                >
                  Fallo de Login
                </Button>
                <Button
                  variant="outline"
                  onClick={() => triggerEvent('system', 'backup', { date: new Date().toISOString() })}
                >
                  Recordatorio Backup
                </Button>
              </div>
            </Card>

            {permissionStatus !== 'granted' && (
              <Alert>
                <AlertTriangle className="h-4 w-4" />
                <AlertTitle>Permisos Requeridos</AlertTitle>
                <AlertDescription>
                  Para probar las notificaciones del navegador, necesitas activar los permisos.
                  <Button 
                    variant="link" 
                    className="p-0 ml-2" 
                    onClick={handleRequestPermission}
                  >
                    Activar Ahora
                  </Button>
                </AlertDescription>
              </Alert>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>

      {/* Dialog para crear/editar configuración */}
      <Dialog open={isCreating} onOpenChange={setIsCreating}>
        <DialogContent className="max-w-2xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingConfig ? 'Editar Configuración' : 'Nueva Configuración'}
            </DialogTitle>
          </DialogHeader>
          
          <div className="space-y-4">
            {/* Información básica */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="name">Nombre</Label>
                <Input
                  id="name"
                  value={formData.name}
                  onChange={(e) => handleFormChange('name', e.target.value)}
                  placeholder="Nombre de la configuración"
                />
              </div>
              <div>
                <Label htmlFor="type">Tipo</Label>
                <Select value={formData.type} onValueChange={(value) => handleFormChange('type', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {notificationTypes.map((type) => (
                      <SelectItem key={type.value} value={type.value}>
                        {type.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div>
              <Label htmlFor="title">Título</Label>
              <Input
                id="title"
                value={formData.title}
                onChange={(e) => handleFormChange('title', e.target.value)}
                placeholder="Título de la notificación"
              />
            </div>

            <div>
              <Label htmlFor="message">Mensaje</Label>
              <Textarea
                id="message"
                value={formData.message}
                onChange={(e) => handleFormChange('message', e.target.value)}
                placeholder="Contenido del mensaje"
                rows={3}
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <Label htmlFor="priority">Prioridad</Label>
                <Select value={formData.priority} onValueChange={(value) => handleFormChange('priority', value)}>
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {priorities.map((priority) => (
                      <SelectItem key={priority.value} value={priority.value}>
                        {priority.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="flex items-center space-x-2 pt-6">
                <Switch
                  id="enabled"
                  checked={formData.enabled}
                  onCheckedChange={(checked) => handleFormChange('enabled', checked)}
                />
                <Label htmlFor="enabled">Habilitado</Label>
              </div>
            </div>

            {/* Canales */}
            <div>
              <Label>Canales de Notificación</Label>
              <div className="grid grid-cols-2 gap-2 mt-2">
                {channels.map((channel) => (
                  <div key={channel.value} className="flex items-center space-x-2">
                    <input
                      type="checkbox"
                      id={`channel-${channel.value}`}
                      title={`Activar canal ${channel.label}`}
                      checked={formData.channels.includes(channel.value)}
                      onChange={(e) => {
                        const newChannels = e.target.checked
                          ? [...formData.channels, channel.value]
                          : formData.channels.filter(c => c !== channel.value);
                        handleFormChange('channels', newChannels);
                      }}
                    />
                    <label htmlFor={`channel-${channel.value}`} className="flex items-center gap-2">
                      <channel.icon className="h-4 w-4" />
                      {channel.label}
                    </label>
                  </div>
                ))}
              </div>
            </div>

            {/* Configuración de sonido */}
            {formData.channels.includes('sound') && (
              <Card className="p-4">
                <h4 className="font-medium mb-3">Configuración de Sonido</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={formData.sound.enabled}
                      onCheckedChange={(checked) => handleFormChange('sound.enabled', checked)}
                    />
                    <Label>Sonido habilitado</Label>
                  </div>
                  {formData.sound.enabled && (
                    <>
                      <div>
                        <Label>Volumen: {Math.round(formData.sound.volume * 100)}%</Label>
                        <input
                          type="range"
                          min="0"
                          max="1"
                          step="0.1"
                          value={formData.sound.volume}
                          onChange={(e) => handleFormChange('sound.volume', parseFloat(e.target.value))}
                          className="w-full"
                          title="Control de volumen del sonido"
                        />
                      </div>
                      <div>
                        <Label htmlFor="repeat">Repeticiones</Label>
                        <Input
                          id="repeat"
                          type="number"
                          min="1"
                          max="10"
                          value={formData.sound.repeat}
                          onChange={(e) => handleFormChange('sound.repeat', parseInt(e.target.value))}
                        />
                      </div>
                    </>
                  )}
                </div>
              </Card>
            )}

            {/* Configuración avanzada */}
            <div>
              <Button
                variant="outline"
                onClick={() => setShowAdvanced(!showAdvanced)}
                className="w-full"
              >
                {showAdvanced ? 'Ocultar' : 'Mostrar'} Configuración Avanzada
              </Button>
            </div>

            {showAdvanced && (
              <Card className="p-4">
                <h4 className="font-medium mb-3">Programación</h4>
                <div className="space-y-3">
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={formData.scheduling.immediate}
                      onCheckedChange={(checked) => handleFormChange('scheduling.immediate', checked)}
                    />
                    <Label>Inmediata</Label>
                  </div>
                  {!formData.scheduling.immediate && (
                    <div>
                      <Label htmlFor="delay">Retraso (segundos)</Label>
                      <Input
                        id="delay"
                        type="number"
                        min="0"
                        value={formData.scheduling.delay}
                        onChange={(e) => handleFormChange('scheduling.delay', parseInt(e.target.value))}
                      />
                    </div>
                  )}
                  <div className="flex items-center space-x-2">
                    <Switch
                      checked={formData.scheduling.recurring}
                      onCheckedChange={(checked) => handleFormChange('scheduling.recurring', checked)}
                    />
                    <Label>Recurrente</Label>
                  </div>
                </div>
              </Card>
            )}

            {/* Botones de acción */}
            <div className="flex justify-between pt-4">
              <Button variant="outline" onClick={() => setIsCreating(false)}>
                Cancelar
              </Button>
              <div className="space-x-2">
                <Button variant="outline" onClick={() => setFormData(defaultFormData)}>
                  <RotateCcw className="h-4 w-4 mr-2" />
                  Resetear
                </Button>
                <Button onClick={handleSaveConfig}>
                  <Save className="h-4 w-4 mr-2" />
                  Guardar
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </Card>
  );
}
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Switch } from '../ui/switch';
import { Alert, AlertDescription } from '../ui/alert';
import { ScrollArea } from '../ui/scroll-area';
import { useToast } from '@/hooks/use-toast';
import { cashDrawerService, type CashDrawerConfig, type CashDrawerStatus, type DrawerTransaction } from '@/services/cashDrawerService';
import {
  DollarSign,
  Settings,
  TestTube,
  Activity,
  Clock,
  AlertTriangle,
  CheckCircle,
  Plus,
  Edit,
  Trash2,
  RefreshCw,
  Volume2,
  VolumeX,
  Usb,
  Cable,
  Wifi,
  Bluetooth,
  Printer,
  Monitor,
  History
} from 'lucide-react';

const connectionIcons = {
  printer_connected: Printer,
  standalone_usb: Usb,
  serial: Cable,
  network: Wifi
};

export function CashDrawerManager() {
  const [drawers, setDrawers] = useState<CashDrawerConfig[]>([]);
  const [activeDrawer, setActiveDrawer] = useState<CashDrawerConfig | null>(null);
  const [drawerStatus, setDrawerStatus] = useState<CashDrawerStatus | null>(null);
  const [transactions, setTransactions] = useState<DrawerTransaction[]>([]);
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [showHistoryDialog, setShowHistoryDialog] = useState(false);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isTesting, setIsTesting] = useState(false);
  const [editingDrawer, setEditingDrawer] = useState<CashDrawerConfig | null>(null);
  const { toast } = useToast();

  // Form state para configuración
  const [drawerForm, setDrawerForm] = useState({
    name: '',
    type: 'printer_connected' as CashDrawerConfig['type'],
    connection: {
      pin: 2,
      vendorId: 0,
      productId: 0,
      path: 'COM1',
      baudRate: 9600,
      host: '',
      port: 9100
    },
    timing: {
      pulseDuration: 120,
      openDelay: 50,
      autoCloseDelay: 0
    },
    commands: {
      openCommand: '\\x1B\\x70\\x00\\x19\\x19'
    },
    alerts: {
      beepOnOpen: true,
      alertOnLongOpen: true,
      maxOpenTime: 60
    }
  });

  useEffect(() => {
    loadDrawers();
    loadStatus();
    loadTransactions();

    // Actualizar estado cada 5 segundos
    const interval = setInterval(() => {
      if (activeDrawer) {
        loadStatus();
      }
    }, 5000);

    // Escuchar eventos de cajón abierto por mucho tiempo
    const handleLongOpen = (event: CustomEvent) => {
      toast({
        title: "⚠️ Cajón abierto por mucho tiempo",
        description: `El cajón lleva ${event.detail.duration} segundos abierto`,
        variant: "destructive"
      });
    };

    window.addEventListener('drawerLongOpen', handleLongOpen as EventListener);

    return () => {
      clearInterval(interval);
      window.removeEventListener('drawerLongOpen', handleLongOpen as EventListener);
    };
  }, [activeDrawer]);

  const loadDrawers = () => {
    setDrawers(cashDrawerService.getDrawers());
    setActiveDrawer(cashDrawerService.getActiveDrawer());
  };

  const loadStatus = async () => {
    if (activeDrawer) {
      const status = await cashDrawerService.checkDrawerStatus(activeDrawer.id);
      setDrawerStatus(status);
    }
  };

  const loadTransactions = () => {
    setTransactions(cashDrawerService.getTransactionHistory(50));
  };

  const handleDetectDrawers = async () => {
    setIsDetecting(true);
    try {
      const detected = await cashDrawerService.detectDrawers();
      
      if (detected.length > 0) {
        toast({
          title: "Cajones detectados",
          description: `Se encontraron ${detected.length} cajón(es) disponible(s)`
        });
        
        // Agregar cajones detectados
        for (const drawer of detected) {
          cashDrawerService.addDrawer(drawer);
        }
        
        loadDrawers();
      } else {
        toast({
          title: "Sin cajones detectados",
          description: "No se encontraron cajones disponibles. Verifica las conexiones.",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error en detección",
        description: "No se pudieron detectar cajones automáticamente",
        variant: "destructive"
      });
    } finally {
      setIsDetecting(false);
    }
  };

  const handleTestDrawer = async (drawer: CashDrawerConfig) => {
    setIsTesting(true);
    try {
      // Cambiar temporalmente al cajón a probar
      const originalActive = cashDrawerService.getActiveDrawer();
      cashDrawerService.setActiveDrawer(drawer.id);
      
      await cashDrawerService.openDrawer('manual_test');
      
      toast({
        title: "✅ Prueba exitosa",
        description: `El cajón ${drawer.name} se abrió correctamente`
      });

      // Restaurar cajón activo original
      if (originalActive) {
        cashDrawerService.setActiveDrawer(originalActive.id);
      }
      
      loadTransactions();
    } catch (error) {
      toast({
        title: "❌ Error en la prueba",
        description: error instanceof Error ? error.message : 'Error desconocido',
        variant: "destructive"
      });
    } finally {
      setIsTesting(false);
      loadStatus();
    }
  };

  const handleOpenDrawer = async () => {
    if (!activeDrawer) return;
    
    try {
      await cashDrawerService.openDrawer('manual_open');
      toast({
        title: "Cajón abierto",
        description: "El cajón se abrió manualmente"
      });
      loadTransactions();
    } catch (error) {
      toast({
        title: "Error abriendo cajón",
        description: error instanceof Error ? error.message : 'Error desconocido',
        variant: "destructive"
      });
    } finally {
      loadStatus();
    }
  };

  const handleCloseDrawer = () => {
    if (!activeDrawer) return;
    
    cashDrawerService.closeDrawer(activeDrawer.id);
    toast({
      title: "Cajón cerrado",
      description: "El cajón se marcó como cerrado"
    });
    loadStatus();
    loadTransactions();
  };

  const handleSaveDrawer = () => {
    if (!drawerForm.name) {
      toast({
        title: "Nombre requerido",
        description: "El cajón debe tener un nombre",
        variant: "destructive"
      });
      return;
    }

    const drawerData = {
      name: drawerForm.name,
      type: drawerForm.type,
      connection: drawerForm.connection,
      timing: drawerForm.timing,
      commands: drawerForm.commands,
      alerts: drawerForm.alerts,
      active: true,
      isDefault: drawers.length === 0
    };

    if (editingDrawer) {
      cashDrawerService.updateDrawer(editingDrawer.id, drawerData);
      toast({
        title: "Cajón actualizado",
        description: `${drawerForm.name} ha sido actualizado`
      });
    } else {
      cashDrawerService.addDrawer(drawerData);
      toast({
        title: "Cajón agregado",
        description: `${drawerForm.name} ha sido agregado`
      });
    }

    resetForm();
    setShowConfigDialog(false);
    loadDrawers();
  };

  const handleEditDrawer = (drawer: CashDrawerConfig) => {
    setEditingDrawer(drawer);
    setDrawerForm({
      name: drawer.name,
      type: drawer.type,
      connection: drawer.connection,
      timing: drawer.timing,
      commands: drawer.commands,
      alerts: drawer.alerts
    });
    setShowConfigDialog(true);
  };

  const handleDeleteDrawer = (drawer: CashDrawerConfig) => {
    if (confirm(`¿Estás seguro de eliminar el cajón "${drawer.name}"?`)) {
      cashDrawerService.removeDrawer(drawer.id);
      toast({
        title: "Cajón eliminado",
        description: `${drawer.name} ha sido eliminado`
      });
      loadDrawers();
    }
  };

  const handleSetActive = (drawer: CashDrawerConfig) => {
    cashDrawerService.setActiveDrawer(drawer.id);
    setActiveDrawer(drawer);
    toast({
      title: "Cajón activo cambiado",
      description: `${drawer.name} es ahora el cajón activo`
    });
  };

  const resetForm = () => {
    setEditingDrawer(null);
    setDrawerForm({
      name: '',
      type: 'printer_connected',
      connection: {
        pin: 2,
        vendorId: 0,
        productId: 0,
        path: 'COM1',
        baudRate: 9600,
        host: '',
        port: 9100
      },
      timing: {
        pulseDuration: 120,
        openDelay: 50,
        autoCloseDelay: 0
      },
      commands: {
        openCommand: '\\x1B\\x70\\x00\\x19\\x19'
      },
      alerts: {
        beepOnOpen: true,
        alertOnLongOpen: true,
        maxOpenTime: 60
      }
    });
  };

  const stats = cashDrawerService.getDrawerStats();

  return (
    <div className="space-y-6">
      {/* Header con controles */}
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold">Cajones de Dinero</h3>
          <p className="text-muted-foreground">Gestión y control de cajones registradores</p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            onClick={handleDetectDrawers}
            disabled={isDetecting}
            className="glass"
          >
            {isDetecting ? (
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <Activity className="w-4 h-4 mr-2" />
            )}
            Detectar
          </Button>
          
          <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>
            <DialogTrigger asChild>
              <Button onClick={resetForm} className="glass">
                <Plus className="w-4 h-4 mr-2" />
                Agregar Cajón
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>
                  {editingDrawer ? 'Editar Cajón' : 'Nuevo Cajón'}
                </DialogTitle>
                <DialogDescription>
                  Configura un cajón de dinero para el sistema POS
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                {/* Información básica */}
                <div className="space-y-3">
                  <Label>Información Básica</Label>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <Label htmlFor="name">Nombre</Label>
                      <Input
                        id="name"
                        placeholder="Cajón Principal"
                        value={drawerForm.name}
                        onChange={(e) => setDrawerForm({...drawerForm, name: e.target.value})}
                      />
                    </div>
                    <div>
                      <Label htmlFor="type">Tipo de Conexión</Label>
                      <Select
                        value={drawerForm.type}
                        onValueChange={(value: CashDrawerConfig['type']) => 
                          setDrawerForm({...drawerForm, type: value})
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="printer_connected">Conectado a Impresora</SelectItem>
                          <SelectItem value="standalone_usb">USB Independiente</SelectItem>
                          <SelectItem value="serial">Puerto Serie</SelectItem>
                          <SelectItem value="network">Red/IP</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Configuración de conexión */}
                <div className="space-y-3">
                  <Label>Configuración de Conexión</Label>
                  
                  {drawerForm.type === 'printer_connected' && (
                    <div>
                      <Label htmlFor="pin">Pin de Control</Label>
                      <Select
                        value={drawerForm.connection.pin?.toString()}
                        onValueChange={(value) => 
                          setDrawerForm({
                            ...drawerForm, 
                            connection: {...drawerForm.connection, pin: parseInt(value)}
                          })
                        }
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="2">Pin 2 (Estándar)</SelectItem>
                          <SelectItem value="5">Pin 5 (Alternativo)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {drawerForm.type === 'standalone_usb' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="vendorId">Vendor ID (Hex)</Label>
                        <Input
                          id="vendorId"
                          placeholder="0x1504"
                          value={drawerForm.connection.vendorId?.toString(16) || ''}
                          onChange={(e) => setDrawerForm({
                            ...drawerForm,
                            connection: {
                              ...drawerForm.connection,
                              vendorId: parseInt(e.target.value, 16) || 0
                            }
                          })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="productId">Product ID (Hex)</Label>
                        <Input
                          id="productId"
                          placeholder="0x0001"
                          value={drawerForm.connection.productId?.toString(16) || ''}
                          onChange={(e) => setDrawerForm({
                            ...drawerForm,
                            connection: {
                              ...drawerForm.connection,
                              productId: parseInt(e.target.value, 16) || 0
                            }
                          })}
                        />
                      </div>
                    </div>
                  )}

                  {drawerForm.type === 'serial' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="path">Puerto</Label>
                        <Input
                          id="path"
                          placeholder="COM1"
                          value={drawerForm.connection.path || ''}
                          onChange={(e) => setDrawerForm({
                            ...drawerForm,
                            connection: {...drawerForm.connection, path: e.target.value}
                          })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="baudRate">Baud Rate</Label>
                        <Select
                          value={drawerForm.connection.baudRate?.toString()}
                          onValueChange={(value) => 
                            setDrawerForm({
                              ...drawerForm,
                              connection: {...drawerForm.connection, baudRate: parseInt(value)}
                            })
                          }
                        >
                          <SelectTrigger>
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            <SelectItem value="9600">9600</SelectItem>
                            <SelectItem value="19200">19200</SelectItem>
                            <SelectItem value="38400">38400</SelectItem>
                            <SelectItem value="115200">115200</SelectItem>
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  )}

                  {drawerForm.type === 'network' && (
                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <Label htmlFor="host">Dirección IP</Label>
                        <Input
                          id="host"
                          placeholder="192.168.1.100"
                          value={drawerForm.connection.host || ''}
                          onChange={(e) => setDrawerForm({
                            ...drawerForm,
                            connection: {...drawerForm.connection, host: e.target.value}
                          })}
                        />
                      </div>
                      <div>
                        <Label htmlFor="port">Puerto</Label>
                        <Input
                          id="port"
                          type="number"
                          placeholder="9100"
                          value={drawerForm.connection.port || ''}
                          onChange={(e) => setDrawerForm({
                            ...drawerForm,
                            connection: {...drawerForm.connection, port: parseInt(e.target.value) || 9100}
                          })}
                        />
                      </div>
                    </div>
                  )}
                </div>

                <Separator />

                {/* Configuración de tiempo */}
                <div className="space-y-3">
                  <Label>Configuración de Tiempo</Label>
                  <div className="grid grid-cols-3 gap-3">
                    <div>
                      <Label htmlFor="pulseDuration">Duración del Pulso (ms)</Label>
                      <Input
                        id="pulseDuration"
                        type="number"
                        placeholder="120"
                        value={drawerForm.timing.pulseDuration}
                        onChange={(e) => setDrawerForm({
                          ...drawerForm,
                          timing: {...drawerForm.timing, pulseDuration: parseInt(e.target.value) || 120}
                        })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="openDelay">Delay de Apertura (ms)</Label>
                      <Input
                        id="openDelay"
                        type="number"
                        placeholder="50"
                        value={drawerForm.timing.openDelay}
                        onChange={(e) => setDrawerForm({
                          ...drawerForm,
                          timing: {...drawerForm.timing, openDelay: parseInt(e.target.value) || 50}
                        })}
                      />
                    </div>
                    <div>
                      <Label htmlFor="autoCloseDelay">Auto-cerrar (ms, 0=manual)</Label>
                      <Input
                        id="autoCloseDelay"
                        type="number"
                        placeholder="0"
                        value={drawerForm.timing.autoCloseDelay || 0}
                        onChange={(e) => setDrawerForm({
                          ...drawerForm,
                          timing: {...drawerForm.timing, autoCloseDelay: parseInt(e.target.value) || 0}
                        })}
                      />
                    </div>
                  </div>
                </div>

                <Separator />

                {/* Alertas */}
                <div className="space-y-3">
                  <Label>Configuración de Alertas</Label>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Sonido al abrir</Label>
                        <p className="text-xs text-muted-foreground">Reproduce un beep cuando se abre</p>
                      </div>
                      <Switch
                        checked={drawerForm.alerts.beepOnOpen}
                        onCheckedChange={(checked) => setDrawerForm({
                          ...drawerForm,
                          alerts: {...drawerForm.alerts, beepOnOpen: checked}
                        })}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <div>
                        <Label>Alerta por tiempo</Label>
                        <p className="text-xs text-muted-foreground">Alerta si está abierto mucho tiempo</p>
                      </div>
                      <Switch
                        checked={drawerForm.alerts.alertOnLongOpen}
                        onCheckedChange={(checked) => setDrawerForm({
                          ...drawerForm,
                          alerts: {...drawerForm.alerts, alertOnLongOpen: checked}
                        })}
                      />
                    </div>

                    {drawerForm.alerts.alertOnLongOpen && (
                      <div>
                        <Label htmlFor="maxOpenTime">Tiempo máximo abierto (segundos)</Label>
                        <Input
                          id="maxOpenTime"
                          type="number"
                          placeholder="60"
                          value={drawerForm.alerts.maxOpenTime}
                          onChange={(e) => setDrawerForm({
                            ...drawerForm,
                            alerts: {...drawerForm.alerts, maxOpenTime: parseInt(e.target.value) || 60}
                          })}
                        />
                      </div>
                    )}
                  </div>
                </div>

                {/* Botones */}
                <div className="flex space-x-2 pt-4">
                  <Button variant="outline" onClick={() => setShowConfigDialog(false)} className="flex-1">
                    Cancelar
                  </Button>
                  <Button onClick={handleSaveDrawer} className="flex-1">
                    {editingDrawer ? 'Actualizar' : 'Agregar'}
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Estado del cajón activo */}
      {activeDrawer && (
        <Card className="glass border-l-4 border-l-green-500">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center">
                  <DollarSign className="w-5 h-5 mr-2 text-green-600" />
                  {activeDrawer.name}
                  <Badge className="ml-2 bg-green-100 text-green-800">Activo</Badge>
                </CardTitle>
                <CardDescription>
                  {connectionIcons[activeDrawer.type] && 
                    React.createElement(connectionIcons[activeDrawer.type], { 
                      className: "w-4 h-4 inline mr-1" 
                    })
                  }
                  {activeDrawer.type === 'printer_connected' && 'Conectado a impresora'}
                  {activeDrawer.type === 'standalone_usb' && 'USB independiente'}
                  {activeDrawer.type === 'serial' && 'Puerto serie'}
                  {activeDrawer.type === 'network' && 'Red/IP'}
                </CardDescription>
              </div>
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={handleOpenDrawer}
                  className="glass"
                >
                  <DollarSign className="w-4 h-4 mr-1" />
                  Abrir
                </Button>
                {drawerStatus?.isOpen && (
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleCloseDrawer}
                    className="glass border-orange-300"
                  >
                    <CheckCircle className="w-4 h-4 mr-1" />
                    Cerrar
                  </Button>
                )}
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-4 gap-4">
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  drawerStatus?.connectionStatus === 'connected' ? 'bg-green-500' :
                  drawerStatus?.connectionStatus === 'error' ? 'bg-red-500' : 'bg-gray-400'
                }`} />
                <span className="text-sm">
                  {drawerStatus?.connectionStatus === 'connected' ? 'Conectado' :
                   drawerStatus?.connectionStatus === 'error' ? 'Error' : 'Desconectado'}
                </span>
              </div>
              
              <div className="flex items-center space-x-2">
                <div className={`w-3 h-3 rounded-full ${
                  drawerStatus?.isOpen ? 'bg-orange-500' : 'bg-green-500'
                }`} />
                <span className="text-sm">
                  {drawerStatus?.isOpen ? 'Abierto' : 'Cerrado'}
                </span>
              </div>

              {drawerStatus?.isOpen && drawerStatus.openDuration !== undefined && (
                <div className="flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-orange-500" />
                  <span className="text-sm">
                    {drawerStatus.openDuration}s abierto
                  </span>
                </div>
              )}

              <div className="flex items-center space-x-2">
                {activeDrawer.alerts.beepOnOpen ? (
                  <Volume2 className="w-4 h-4 text-blue-500" />
                ) : (
                  <VolumeX className="w-4 h-4 text-gray-400" />
                )}
                <span className="text-sm">
                  {activeDrawer.alerts.beepOnOpen ? 'Sonido ON' : 'Sonido OFF'}
                </span>
              </div>
            </div>

            {drawerStatus?.errorMessage && (
              <Alert className="mt-3 border-red-200 bg-red-50">
                <AlertTriangle className="h-4 w-4 text-red-600" />
                <AlertDescription className="text-red-700">
                  {drawerStatus.errorMessage}
                </AlertDescription>
              </Alert>
            )}
          </CardContent>
        </Card>
      )}

      {/* Lista de cajones */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {drawers.map((drawer) => {
          const IconComponent = connectionIcons[drawer.type];
          return (
            <Card key={drawer.id} className={`glass ${drawer.id === activeDrawer?.id ? 'border-green-500' : ''}`}>
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center">
                    <IconComponent className="w-5 h-5 mr-2 text-blue-600" />
                    <div>
                      <CardTitle className="text-lg">{drawer.name}</CardTitle>
                      <CardDescription>
                        {drawer.type.replace('_', ' ').toUpperCase()}
                      </CardDescription>
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    {drawer.id === activeDrawer?.id && (
                      <Badge className="bg-green-100 text-green-800">Activo</Badge>
                    )}
                    {drawer.isDefault && (
                      <Badge variant="secondary">Default</Badge>
                    )}
                  </div>
                </div>
              </CardHeader>
              <CardContent className="pt-0">
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-4 text-sm text-muted-foreground">
                    <span>Pulso: {drawer.timing.pulseDuration}ms</span>
                    <span>Delay: {drawer.timing.openDelay}ms</span>
                  </div>
                  <div className="flex items-center space-x-1">
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleTestDrawer(drawer)}
                      disabled={isTesting}
                      className="glass"
                    >
                      {isTesting ? (
                        <RefreshCw className="w-3 h-3 animate-spin" />
                      ) : (
                        <TestTube className="w-3 h-3" />
                      )}
                    </Button>
                    
                    {drawer.id !== activeDrawer?.id && (
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleSetActive(drawer)}
                        className="glass"
                      >
                        <Activity className="w-3 h-3" />
                      </Button>
                    )}
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleEditDrawer(drawer)}
                      className="glass"
                    >
                      <Edit className="w-3 h-3" />
                    </Button>
                    
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => handleDeleteDrawer(drawer)}
                      className="glass text-red-600 hover:text-red-800"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-4 gap-4">
        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <Activity className="w-8 h-8 text-blue-600" />
              <div className="ml-3">
                <p className="text-2xl font-bold text-blue-600">{stats.totalOpens}</p>
                <p className="text-sm text-muted-foreground">Aperturas totales</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <Clock className="w-8 h-8 text-green-600" />
              <div className="ml-3">
                <p className="text-2xl font-bold text-green-600">{Math.round(stats.averageOpenTime)}s</p>
                <p className="text-sm text-muted-foreground">Tiempo promedio</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <AlertTriangle className="w-8 h-8 text-orange-600" />
              <div className="ml-3">
                <p className="text-2xl font-bold text-orange-600">{stats.longestOpenTime}s</p>
                <p className="text-sm text-muted-foreground">Tiempo máximo</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <Monitor className="w-8 h-8 text-purple-600" />
              <div className="ml-3">
                <p className="text-2xl font-bold text-purple-600">{stats.todayOpens}</p>
                <p className="text-sm text-muted-foreground">Hoy</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Historial de transacciones */}
      <Card className="glass">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center">
              <History className="w-5 h-5 mr-2" />
              Historial Reciente
            </CardTitle>
            <Dialog open={showHistoryDialog} onOpenChange={setShowHistoryDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" size="sm" className="glass">
                  Ver Todo
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-4xl max-h-[80vh]">
                <DialogHeader>
                  <DialogTitle>Historial Completo de Transacciones</DialogTitle>
                </DialogHeader>
                <ScrollArea className="h-[60vh]">
                  <div className="space-y-2">
                    {transactions.map((transaction) => (
                      <div key={transaction.id} className="flex justify-between items-center p-3 glass rounded-lg">
                        <div>
                          <p className="font-medium">{transaction.action === 'open' ? '🔓 Abierto' : '🔒 Cerrado'}</p>
                          <p className="text-sm text-muted-foreground">{transaction.reason}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-sm">{transaction.timestamp.toLocaleString()}</p>
                          {transaction.duration && (
                            <p className="text-xs text-muted-foreground">{transaction.duration}s</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </ScrollArea>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="space-y-2">
            {transactions.slice(0, 5).map((transaction) => (
              <div key={transaction.id} className="flex justify-between items-center p-2 glass rounded">
                <div className="flex items-center space-x-2">
                  {transaction.action === 'open' ? (
                    <div className="w-2 h-2 bg-green-500 rounded-full" />
                  ) : (
                    <div className="w-2 h-2 bg-gray-400 rounded-full" />
                  )}
                  <span className="text-sm">{transaction.reason}</span>
                  {transaction.saleId && (
                    <Badge variant="secondary" className="text-xs">
                      Venta
                    </Badge>
                  )}
                </div>
                <div className="text-right">
                  <p className="text-xs text-muted-foreground">
                    {transaction.timestamp.toLocaleTimeString()}
                  </p>
                  {transaction.duration && (
                    <p className="text-xs text-orange-600">{transaction.duration}s</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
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
import { Switch } from '../ui/switch';
import { useToast } from '@/hooks/use-toast';
import { cashDrawerService } from '@/services/cashDrawerService';
import { CashDrawerManager } from './CashDrawerManager';
import {
  Printer,
  Wifi,
  Usb,
  Bluetooth,
  Settings,
  CheckCircle,
  AlertTriangle,
  Info,
  Plus,
  Edit,
  Trash2,
  Search,
  RefreshCw,
  TestTube,
  Zap,
  DollarSign,
  Monitor,
  Cable,
  Activity,
  Shield,
  Clock,
  FileText,
  Save,
  Download,
  Upload,
  Power,
  Volume2,
  VolumeX,
  Gauge,
  Thermometer,
  Battery,
  HardDrive,
  Cpu,
  MemoryStick,
  Router,
  Smartphone,
  Tablet,
  Laptop,
  Building
} from 'lucide-react';

interface HardwareDevice {
  id: string;
  name: string;
  type: 'thermal_printer' | 'cash_drawer' | 'barcode_scanner' | 'display' | 'scale' | 'card_reader';
  brand: string;
  model: string;
  connectionType: 'usb' | 'ethernet' | 'bluetooth' | 'serial' | 'wifi';
  status: 'connected' | 'disconnected' | 'error' | 'testing';
  ipAddress?: string;
  port?: string;
  devicePath?: string;
  configuration: Record<string, any>;
  lastConnection: Date;
  station: string;
  isDefault: boolean;
  enabled: boolean;
  description?: string;
}

interface PrinterConfiguration {
  paperWidth: number;
  charactersPerLine: number;
  cutType: 'full' | 'partial' | 'none';
  encoding: 'utf8' | 'cp1252' | 'cp850';
  density: number;
  speed: number;
  autoConnect: boolean;
  openDrawer: boolean;
  drawerPin: number;
  testPrint: boolean;
  logoEnabled: boolean;
  logoPath?: string;
  footerText?: string;
  headerText?: string;
}

interface CashDrawerConfiguration {
  openCommand: string;
  openDelay: number;
  signalDuration: number;
  autoOpen: boolean;
  lockAfterClose: boolean;
  alertSound: boolean;
  maxOpenTime: number;
  enableSensor: boolean;
}

const mockDevices: HardwareDevice[] = [
  {
    id: "DEV-001",
    name: "Impresora Principal",
    type: "thermal_printer",
    brand: "Epson",
    model: "TM-T88VI",
    connectionType: "usb",
    status: "connected",
    devicePath: "/dev/usb/lp0",
    configuration: {
      paperWidth: 80,
      charactersPerLine: 48,
      cutType: "partial",
      encoding: "utf8",
      density: 8,
      speed: 6,
      autoConnect: true,
      openDrawer: true,
      drawerPin: 2
    },
    lastConnection: new Date("2025-09-16T08:00:00"),
    station: "Caja Principal",
    isDefault: true,
    enabled: true,
    description: "Impresora térmica para tickets y facturas"
  },
  {
    id: "DEV-002",
    name: "Cajón de Dinero Principal",
    type: "cash_drawer",
    brand: "Star Micronics",
    model: "CD-3-1616",
    connectionType: "usb",
    status: "connected",
    devicePath: "/dev/cash_drawer",
    configuration: {
      openCommand: "DLE DC4 fn m t1 t2",
      openDelay: 100,
      signalDuration: 200,
      autoOpen: false,
      lockAfterClose: true,
      alertSound: true,
      maxOpenTime: 60,
      enableSensor: true
    },
    lastConnection: new Date("2025-09-16T08:00:00"),
    station: "Caja Principal",
    isDefault: true,
    enabled: true,
    description: "Cajón de dinero con sensor de apertura"
  },
  {
    id: "DEV-003",
    name: "Impresora Secundaria",
    type: "thermal_printer",
    brand: "Citizen",
    model: "CT-S310II",
    connectionType: "ethernet",
    status: "connected",
    ipAddress: "192.168.1.50",
    port: "9100",
    configuration: {
      paperWidth: 80,
      charactersPerLine: 48,
      cutType: "full",
      encoding: "cp1252",
      density: 6,
      speed: 8,
      autoConnect: true,
      openDrawer: false
    },
    lastConnection: new Date("2025-09-16T07:30:00"),
    station: "Caja Secundaria",
    isDefault: false,
    enabled: true,
    description: "Impresora de red para caja secundaria"
  },
  {
    id: "DEV-004",
    name: "Lector de Códigos",
    type: "barcode_scanner",
    brand: "Honeywell",
    model: "Voyager 1200g",
    connectionType: "usb",
    status: "connected",
    devicePath: "/dev/input/scanner",
    configuration: {
      autoScan: true,
      beepOnScan: true,
      scanDelay: 100,
      triggerMode: "auto",
      codeTypes: ["ean13", "ean8", "code128", "code39"]
    },
    lastConnection: new Date("2025-09-16T08:00:00"),
    station: "Caja Principal",
    isDefault: true,
    enabled: true,
    description: "Lector láser de códigos de barras"
  }
];

const deviceIcons = {
  thermal_printer: Printer,
  cash_drawer: DollarSign,
  barcode_scanner: Search,
  display: Monitor,
  scale: Gauge,
  card_reader: Smartphone
};

const connectionIcons = {
  usb: Usb,
  ethernet: Cable,
  bluetooth: Bluetooth,
  serial: Cable,
  wifi: Wifi
};

export default function HardwareModule() {
  const [devices] = useState<HardwareDevice[]>(mockDevices);
  const [selectedDevice, setSelectedDevice] = useState<HardwareDevice | null>(null);
  const [activeTab, setActiveTab] = useState("devices");
  const [showDeviceDialog, setShowDeviceDialog] = useState(false);
  const [showConfigDialog, setShowConfigDialog] = useState(false);
  const [isTestingDevice, setIsTestingDevice] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("todos");
  const [selectedStatus, setSelectedStatus] = useState("todos");

  const [deviceForm, setDeviceForm] = useState({
    name: "",
    type: "thermal_printer",
    brand: "",
    model: "",
    connectionType: "usb",
    ipAddress: "",
    port: "",
    devicePath: "",
    station: "",
    description: ""
  });

  const [printerConfig, setPrinterConfig] = useState<PrinterConfiguration>({
    paperWidth: 80,
    charactersPerLine: 48,
    cutType: "partial",
    encoding: "utf8",
    density: 8,
    speed: 6,
    autoConnect: true,
    openDrawer: true,
    drawerPin: 2,
    testPrint: false,
    logoEnabled: false,
    logoPath: "",
    footerText: "",
    headerText: ""
  });

  const [drawerConfig, setCashDrawerConfig] = useState<CashDrawerConfiguration>({
    openCommand: "DLE DC4 fn m t1 t2",
    openDelay: 100,
    signalDuration: 200,
    autoOpen: false,
    lockAfterClose: true,
    alertSound: true,
    maxOpenTime: 60,
    enableSensor: true
  });

  const { toast } = useToast();

  const filteredDevices = devices.filter(device => {
    const matchesSearch = device.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         device.brand.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         device.model.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = selectedType === "todos" || device.type === selectedType;
    const matchesStatus = selectedStatus === "todos" || device.status === selectedStatus;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'connected': return 'text-pos-success';
      case 'disconnected': return 'text-muted-foreground';
      case 'error': return 'text-pos-danger';
      case 'testing': return 'text-pos-warning';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected': return 'default';
      case 'disconnected': return 'secondary';
      case 'error': return 'destructive';
      case 'testing': return 'secondary';
      default: return 'outline';
    }
  };

  const getDeviceTypeLabel = (type: string) => {
    switch (type) {
      case 'thermal_printer': return 'Impresora Térmica';
      case 'cash_drawer': return 'Cajón de Dinero';
      case 'barcode_scanner': return 'Lector de Códigos';
      case 'display': return 'Pantalla Cliente';
      case 'scale': return 'Balanza';
      case 'card_reader': return 'Lector de Tarjetas';
      default: return type;
    }
  };

  const getConnectionTypeLabel = (type: string) => {
    switch (type) {
      case 'usb': return 'USB';
      case 'ethernet': return 'Ethernet';
      case 'bluetooth': return 'Bluetooth';
      case 'serial': return 'Serial';
      case 'wifi': return 'WiFi';
      default: return type;
    }
  };

  const handleTestDevice = async (device: HardwareDevice) => {
    setIsTestingDevice(true);
    
    try {
      if (device.type === 'thermal_printer') {
        // Simular prueba de impresora
        await new Promise(resolve => setTimeout(resolve, 2000));
        toast({
          title: "Prueba de impresora",
          description: "Ticket de prueba enviado a la impresora",
        });
      } else if (device.type === 'cash_drawer') {
        // Prueba REAL del cajón de dinero
        try {
          await cashDrawerService.openDrawer('device_test');
          toast({
            title: "¡Prueba exitosa!",
            description: "El cajón de dinero se abrió correctamente",
          });
        } catch (error) {
          throw new Error(`Error probando cajón: ${error instanceof Error ? error.message : 'Error desconocido'}`);
        }
      } else {
        // Simular otros dispositivos
        await new Promise(resolve => setTimeout(resolve, 1500));
        toast({
          title: "Prueba de dispositivo",
          description: `Dispositivo ${device.name} probado exitosamente`,
        });
      }
    } catch (error) {
      toast({
        title: "Error en la prueba",
        description: error instanceof Error ? error.message : 'Error desconocido',
        variant: "destructive"
      });
    } finally {
      setIsTestingDevice(false);
    }
  };

  const handleSaveDevice = () => {
    if (!deviceForm.name || !deviceForm.brand || !deviceForm.model) {
      toast({
        title: "Datos incompletos",
        description: "Por favor completa todos los campos requeridos",
        variant: "destructive"
      });
      return;
    }

    const newDevice: HardwareDevice = {
      id: `DEV-${Date.now().toString().slice(-3)}`,
      name: deviceForm.name,
      type: deviceForm.type as any,
      brand: deviceForm.brand,
      model: deviceForm.model,
      connectionType: deviceForm.connectionType as any,
      status: "disconnected",
      ipAddress: deviceForm.ipAddress,
      port: deviceForm.port,
      devicePath: deviceForm.devicePath,
      configuration: {},
      lastConnection: new Date(),
      station: deviceForm.station,
      isDefault: false,
      enabled: true,
      description: deviceForm.description
    };

    toast({
      title: "Dispositivo agregado",
      description: `${newDevice.name} configurado exitosamente`,
    });

    setShowDeviceDialog(false);
    setDeviceForm({
      name: "",
      type: "thermal_printer",
      brand: "",
      model: "",
      connectionType: "usb",
      ipAddress: "",
      port: "",
      devicePath: "",
      station: "",
      description: ""
    });
  };

  const handleSaveConfiguration = () => {
    if (!selectedDevice) return;

    toast({
      title: "Configuración guardada",
      description: `Configuración de ${selectedDevice.name} actualizada`,
    });

    setShowConfigDialog(false);
    setSelectedDevice(null);
  };

  const handlePrintTestTicket = () => {
    toast({
      title: "Ticket de prueba",
      description: "Imprimiendo ticket de prueba...",
    });
  };

  const handleOpenDrawer = () => {
    toast({
      title: "Abrir cajón",
      description: "Comando enviado al cajón de dinero",
    });
  };

  // Estadísticas
  const connectedDevices = devices.filter(d => d.status === 'connected').length;
  const thermalPrinters = devices.filter(d => d.type === 'thermal_printer').length;
  const cashDrawers = devices.filter(d => d.type === 'cash_drawer').length;
  const errorDevices = devices.filter(d => d.status === 'error').length;

  return (
    <div className="space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Configuración de Hardware</h2>
          <p className="text-muted-foreground">
            Gestión de impresoras térmicas, cajones de dinero y periféricos
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="glass">
            <RefreshCw className="h-4 w-4 mr-2" />
            Detectar
          </Button>
          <Dialog open={showDeviceDialog} onOpenChange={setShowDeviceDialog}>
            <DialogTrigger asChild>
              <Button className="gradient-primary">
                <Plus className="h-4 w-4 mr-2" />
                Agregar Dispositivo
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Nuevo Dispositivo de Hardware</DialogTitle>
                <DialogDescription>
                  Configura un nuevo dispositivo para el sistema POS
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nombre del Dispositivo *</Label>
                    <Input
                      placeholder="Ej: Impresora Principal"
                      value={deviceForm.name}
                      onChange={(e) => setDeviceForm({...deviceForm, name: e.target.value})}
                      className="glass"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Tipo de Dispositivo *</Label>
                    <Select 
                      value={deviceForm.type} 
                      onValueChange={(value) => setDeviceForm({...deviceForm, type: value})}
                    >
                      <SelectTrigger className="glass">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="thermal_printer">Impresora Térmica</SelectItem>
                        <SelectItem value="cash_drawer">Cajón de Dinero</SelectItem>
                        <SelectItem value="barcode_scanner">Lector de Códigos</SelectItem>
                        <SelectItem value="display">Pantalla Cliente</SelectItem>
                        <SelectItem value="scale">Balanza</SelectItem>
                        <SelectItem value="card_reader">Lector de Tarjetas</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Marca *</Label>
                    <Input
                      placeholder="Ej: Epson, Star, Citizen"
                      value={deviceForm.brand}
                      onChange={(e) => setDeviceForm({...deviceForm, brand: e.target.value})}
                      className="glass"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Modelo *</Label>
                    <Input
                      placeholder="Ej: TM-T88VI"
                      value={deviceForm.model}
                      onChange={(e) => setDeviceForm({...deviceForm, model: e.target.value})}
                      className="glass"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Tipo de Conexión</Label>
                  <Select 
                    value={deviceForm.connectionType} 
                    onValueChange={(value) => setDeviceForm({...deviceForm, connectionType: value})}
                  >
                    <SelectTrigger className="glass">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="usb">USB</SelectItem>
                      <SelectItem value="ethernet">Ethernet</SelectItem>
                      <SelectItem value="bluetooth">Bluetooth</SelectItem>
                      <SelectItem value="serial">Serial</SelectItem>
                      <SelectItem value="wifi">WiFi</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                {(deviceForm.connectionType === 'ethernet' || deviceForm.connectionType === 'wifi') && (
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Dirección IP</Label>
                      <Input
                        placeholder="192.168.1.100"
                        value={deviceForm.ipAddress}
                        onChange={(e) => setDeviceForm({...deviceForm, ipAddress: e.target.value})}
                        className="glass"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Puerto</Label>
                      <Input
                        placeholder="9100"
                        value={deviceForm.port}
                        onChange={(e) => setDeviceForm({...deviceForm, port: e.target.value})}
                        className="glass"
                      />
                    </div>
                  </div>
                )}
                
                {(deviceForm.connectionType === 'usb' || deviceForm.connectionType === 'serial') && (
                  <div className="space-y-2">
                    <Label>Ruta del Dispositivo</Label>
                    <Input
                      placeholder="/dev/usb/lp0 o COM1"
                      value={deviceForm.devicePath}
                      onChange={(e) => setDeviceForm({...deviceForm, devicePath: e.target.value})}
                      className="glass"
                    />
                  </div>
                )}
                
                <div className="space-y-2">
                  <Label>Estación</Label>
                  <Input
                    placeholder="Ej: Caja Principal"
                    value={deviceForm.station}
                    onChange={(e) => setDeviceForm({...deviceForm, station: e.target.value})}
                    className="glass"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Descripción</Label>
                  <Textarea
                    placeholder="Información adicional sobre el dispositivo..."
                    value={deviceForm.description}
                    onChange={(e) => setDeviceForm({...deviceForm, description: e.target.value})}
                    className="glass"
                    rows={3}
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowDeviceDialog(false)} className="glass">
                  Cancelar
                </Button>
                <Button onClick={handleSaveDevice} className="gradient-primary">
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Dispositivo
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Dispositivos Conectados</CardTitle>
            <Activity className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-success">{connectedDevices}</div>
            <p className="text-xs text-muted-foreground">
              de {devices.length} totales
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Impresoras</CardTitle>
            <Printer className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-primary">{thermalPrinters}</div>
            <p className="text-xs text-muted-foreground">
              Térmicas configuradas
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cajones</CardTitle>
            <DollarSign className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-info">{cashDrawers}</div>
            <p className="text-xs text-muted-foreground">
              De dinero activos
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Con Errores</CardTitle>
            <AlertTriangle className="h-4 w-4 text-pos-danger" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-danger">{errorDevices}</div>
            <p className="text-xs text-muted-foreground">
              Requieren atención
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="glass">
          <TabsTrigger value="devices">Dispositivos</TabsTrigger>
          <TabsTrigger value="printers">Configuración Impresoras</TabsTrigger>
          <TabsTrigger value="drawers">Configuración Cajones</TabsTrigger>
          <TabsTrigger value="testing">Pruebas de Hardware</TabsTrigger>
        </TabsList>

        <TabsContent value="devices" className="space-y-4">
          {/* Filtros */}
          <Card className="glass">
            <CardContent className="p-6">
              <div className="flex space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar dispositivos..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 glass"
                  />
                </div>
                <Select value={selectedType} onValueChange={setSelectedType}>
                  <SelectTrigger className="w-48 glass">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos los tipos</SelectItem>
                    <SelectItem value="thermal_printer">Impresoras</SelectItem>
                    <SelectItem value="cash_drawer">Cajones</SelectItem>
                    <SelectItem value="barcode_scanner">Lectores</SelectItem>
                    <SelectItem value="display">Pantallas</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-48 glass">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos los estados</SelectItem>
                    <SelectItem value="connected">Conectados</SelectItem>
                    <SelectItem value="disconnected">Desconectados</SelectItem>
                    <SelectItem value="error">Con errores</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Dispositivos */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredDevices.map((device) => {
              const DeviceIcon = deviceIcons[device.type] || Settings;
              const ConnectionIcon = connectionIcons[device.connectionType] || Cable;
              
              return (
                <Card key={device.id} className="glass hover:shadow-elevated transition-all duration-200">
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 glass rounded-lg">
                            <DeviceIcon className="h-6 w-6 text-pos-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{device.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {device.brand} {device.model}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          {device.isDefault && (
                            <Badge variant="outline" className="text-xs">
                              Principal
                            </Badge>
                          )}
                          <Badge variant={getStatusBadge(device.status)}>
                            {device.status === 'connected' ? 'Conectado' : 
                             device.status === 'disconnected' ? 'Desconectado' : 
                             device.status === 'error' ? 'Error' : 'Probando'}
                          </Badge>
                          {device.status === 'connected' && (
                            <div className="flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-pos-success opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-pos-success"></span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Tipo:</span>
                          <span>{getDeviceTypeLabel(device.type)}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Conexión:</span>
                          <div className="flex items-center space-x-1">
                            <ConnectionIcon className="h-3 w-3" />
                            <span>{getConnectionTypeLabel(device.connectionType)}</span>
                          </div>
                        </div>
                        {device.ipAddress && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">IP:</span>
                            <span>{device.ipAddress}:{device.port}</span>
                          </div>
                        )}
                        {device.devicePath && (
                          <div className="flex items-center justify-between text-sm">
                            <span className="text-muted-foreground">Ruta:</span>
                            <span className="text-xs font-mono">{device.devicePath}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Estación:</span>
                          <span>{device.station}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Última conexión:</span>
                          <span>{device.lastConnection.toLocaleTimeString()}</span>
                        </div>
                      </div>
                      
                      {device.description && (
                        <p className="text-xs text-muted-foreground">{device.description}</p>
                      )}
                      
                      <Separator />
                      
                      <div className="flex space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1 glass"
                          onClick={() => handleTestDevice(device)}
                          disabled={isTestingDevice}
                        >
                          <TestTube className="w-3 h-3 mr-2" />
                          {isTestingDevice ? 'Probando...' : 'Probar'}
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1 glass"
                          onClick={() => {
                            setSelectedDevice(device);
                            setShowConfigDialog(true);
                          }}
                        >
                          <Settings className="w-3 h-3 mr-2" />
                          Config
                        </Button>
                      </div>
                      
                      {(device.type === 'thermal_printer' || device.type === 'cash_drawer') && (
                        <div className="flex space-x-2">
                          {device.type === 'thermal_printer' && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="flex-1 glass"
                              onClick={handlePrintTestTicket}
                            >
                              <Printer className="w-3 h-3 mr-2" />
                              Imprimir Prueba
                            </Button>
                          )}
                          {device.type === 'cash_drawer' && (
                            <Button 
                              variant="outline" 
                              size="sm" 
                              className="flex-1 glass"
                              onClick={handleOpenDrawer}
                            >
                              <DollarSign className="w-3 h-3 mr-2" />
                              Abrir Cajón
                            </Button>
                          )}
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="printers" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Configuración de Impresoras Térmicas</CardTitle>
              <CardDescription>
                Ajusta los parámetros de impresión y comportamiento
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Configuración de Papel</h4>
                  <div className="space-y-2">
                    <Label>Ancho de Papel (mm)</Label>
                    <Select 
                      value={printerConfig.paperWidth.toString()} 
                      onValueChange={(value) => setPrinterConfig({...printerConfig, paperWidth: parseInt(value)})}
                    >
                      <SelectTrigger className="glass">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="58">58mm</SelectItem>
                        <SelectItem value="80">80mm</SelectItem>
                        <SelectItem value="112">112mm</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Caracteres por Línea</Label>
                    <Input
                      type="number"
                      value={printerConfig.charactersPerLine}
                      onChange={(e) => setPrinterConfig({...printerConfig, charactersPerLine: parseInt(e.target.value)})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Tipo de Corte</Label>
                    <Select 
                      value={printerConfig.cutType} 
                      onValueChange={(value) => setPrinterConfig({...printerConfig, cutType: value as any})}
                    >
                      <SelectTrigger className="glass">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="none">Sin corte</SelectItem>
                        <SelectItem value="partial">Corte parcial</SelectItem>
                        <SelectItem value="full">Corte completo</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Codificación</Label>
                    <Select 
                      value={printerConfig.encoding} 
                      onValueChange={(value) => setPrinterConfig({...printerConfig, encoding: value as any})}
                    >
                      <SelectTrigger className="glass">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="utf8">UTF-8</SelectItem>
                        <SelectItem value="cp1252">CP1252</SelectItem>
                        <SelectItem value="cp850">CP850</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-medium">Configuración de Impresión</h4>
                  <div className="space-y-2">
                    <Label>Densidad (1-15)</Label>
                    <Input
                      type="number"
                      min="1"
                      max="15"
                      value={printerConfig.density}
                      onChange={(e) => setPrinterConfig({...printerConfig, density: parseInt(e.target.value)})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Velocidad (1-10)</Label>
                    <Input
                      type="number"
                      min="1"
                      max="10"
                      value={printerConfig.speed}
                      onChange={(e) => setPrinterConfig({...printerConfig, speed: parseInt(e.target.value)})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Conexión Automática</Label>
                      <Switch 
                        checked={printerConfig.autoConnect}
                        onCheckedChange={(checked) => setPrinterConfig({...printerConfig, autoConnect: checked})}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label>Abrir Cajón al Imprimir</Label>
                      <Switch 
                        checked={printerConfig.openDrawer}
                        onCheckedChange={(checked) => setPrinterConfig({...printerConfig, openDrawer: checked})}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label>Incluir Logo</Label>
                      <Switch 
                        checked={printerConfig.logoEnabled}
                        onCheckedChange={(checked) => setPrinterConfig({...printerConfig, logoEnabled: checked})}
                      />
                    </div>
                  </div>
                  
                  {printerConfig.openDrawer && (
                    <div className="space-y-2">
                      <Label>Pin del Cajón</Label>
                      <Select 
                        value={printerConfig.drawerPin.toString()} 
                        onValueChange={(value) => setPrinterConfig({...printerConfig, drawerPin: parseInt(value)})}
                      >
                        <SelectTrigger className="glass">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="2">Pin 2</SelectItem>
                          <SelectItem value="5">Pin 5</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Personalización</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Texto de Encabezado</Label>
                    <Textarea
                      placeholder="Texto que aparece al inicio del ticket..."
                      value={printerConfig.headerText}
                      onChange={(e) => setPrinterConfig({...printerConfig, headerText: e.target.value})}
                      className="glass"
                      rows={3}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Texto de Pie</Label>
                    <Textarea
                      placeholder="Texto que aparece al final del ticket..."
                      value={printerConfig.footerText}
                      onChange={(e) => setPrinterConfig({...printerConfig, footerText: e.target.value})}
                      className="glass"
                      rows={3}
                    />
                  </div>
                </div>
                
                {printerConfig.logoEnabled && (
                  <div className="space-y-2">
                    <Label>Ruta del Logo</Label>
                    <div className="flex space-x-2">
                      <Input
                        placeholder="/ruta/al/logo.png"
                        value={printerConfig.logoPath}
                        onChange={(e) => setPrinterConfig({...printerConfig, logoPath: e.target.value})}
                        className="glass"
                      />
                      <Button variant="outline" className="glass">
                        <Upload className="w-4 h-4 mr-2" />
                        Subir
                      </Button>
                    </div>
                  </div>
                )}
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" className="glass">
                  Restablecer
                </Button>
                <Button className="gradient-primary">
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Configuración
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="drawers" className="space-y-4">
          <CashDrawerManager />
        </TabsContent>

        {/* Old drawer config - keeping as backup */}
        <TabsContent value="old-drawers" className="space-y-4" style={{display: 'none'}}>
          <Card className="glass">
            <CardHeader>
              <CardTitle>Configuración de Cajones de Dinero</CardTitle>
              <CardDescription>
                Ajusta los parámetros de apertura y seguridad
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Configuración de Apertura</h4>
                  <div className="space-y-2">
                    <Label>Comando de Apertura</Label>
                    <Input
                      placeholder="DLE DC4 fn m t1 t2"
                      value={drawerConfig.openCommand}
                      onChange={(e) => setCashDrawerConfig({...drawerConfig, openCommand: e.target.value})}
                      className="glass font-mono text-sm"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Retraso de Apertura (ms)</Label>
                    <Input
                      type="number"
                      value={drawerConfig.openDelay}
                      onChange={(e) => setCashDrawerConfig({...drawerConfig, openDelay: parseInt(e.target.value)})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Duración de Señal (ms)</Label>
                    <Input
                      type="number"
                      value={drawerConfig.signalDuration}
                      onChange={(e) => setCashDrawerConfig({...drawerConfig, signalDuration: parseInt(e.target.value)})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Tiempo Máximo Abierto (seg)</Label>
                    <Input
                      type="number"
                      value={drawerConfig.maxOpenTime}
                      onChange={(e) => setCashDrawerConfig({...drawerConfig, maxOpenTime: parseInt(e.target.value)})}
                      className="glass"
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-medium">Configuración de Seguridad</h4>
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Apertura Automática</Label>
                      <Switch 
                        checked={drawerConfig.autoOpen}
                        onCheckedChange={(checked) => setCashDrawerConfig({...drawerConfig, autoOpen: checked})}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label>Bloquear al Cerrar</Label>
                      <Switch 
                        checked={drawerConfig.lockAfterClose}
                        onCheckedChange={(checked) => setCashDrawerConfig({...drawerConfig, lockAfterClose: checked})}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label>Sonido de Alerta</Label>
                      <Switch 
                        checked={drawerConfig.alertSound}
                        onCheckedChange={(checked) => setCashDrawerConfig({...drawerConfig, alertSound: checked})}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label>Habilitar Sensor</Label>
                      <Switch 
                        checked={drawerConfig.enableSensor}
                        onCheckedChange={(checked) => setCashDrawerConfig({...drawerConfig, enableSensor: checked})}
                      />
                    </div>
                  </div>
                  
                  <Alert className="border-pos-info/20 bg-pos-info/10">
                    <Info className="h-4 w-4 text-pos-info" />
                    <AlertDescription className="text-pos-info">
                      El sensor detecta si el cajón está abierto o cerrado. Útil para alertas de seguridad.
                    </AlertDescription>
                  </Alert>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" className="glass">
                  Restablecer
                </Button>
                <Button className="gradient-primary">
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Configuración
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="testing" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Pruebas de Hardware</CardTitle>
              <CardDescription>
                Realiza pruebas de funcionamiento de los dispositivos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="text-lg">Pruebas de Impresión</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Seleccionar Impresora</Label>
                      <Select>
                        <SelectTrigger className="glass">
                          <SelectValue placeholder="Elegir impresora" />
                        </SelectTrigger>
                        <SelectContent>
                          {devices.filter(d => d.type === 'thermal_printer').map(printer => (
                            <SelectItem key={printer.id} value={printer.id}>
                              {printer.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Button className="w-full glass" variant="outline">
                        <Printer className="w-4 h-4 mr-2" />
                        Ticket de Prueba
                      </Button>
                      <Button className="w-full glass" variant="outline">
                        <FileText className="w-4 h-4 mr-2" />
                        Prueba de Alineación
                      </Button>
                      <Button className="w-full glass" variant="outline">
                        <TestTube className="w-4 h-4 mr-2" />
                        Prueba de Densidad
                      </Button>
                    </div>
                  </CardContent>
                </Card>
                
                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="text-lg">Pruebas de Cajón</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label>Seleccionar Cajón</Label>
                      <Select>
                        <SelectTrigger className="glass">
                          <SelectValue placeholder="Elegir cajón" />
                        </SelectTrigger>
                        <SelectContent>
                          {devices.filter(d => d.type === 'cash_drawer').map(drawer => (
                            <SelectItem key={drawer.id} value={drawer.id}>
                              {drawer.name}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    
                    <div className="space-y-2">
                      <Button className="w-full glass" variant="outline">
                        <DollarSign className="w-4 h-4 mr-2" />
                        Abrir Cajón
                      </Button>
                      <Button className="w-full glass" variant="outline">
                        <Activity className="w-4 h-4 mr-2" />
                        Probar Sensor
                      </Button>
                      <Button className="w-full glass" variant="outline">
                        <Volume2 className="w-4 h-4 mr-2" />
                        Probar Alarma
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
              
              <div className="mt-6">
                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="text-lg">Diagnóstico del Sistema</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-4">
                      <Button className="w-full glass" variant="outline">
                        <RefreshCw className="w-4 h-4 mr-2" />
                        Detectar Dispositivos
                      </Button>
                      <Button className="w-full glass" variant="outline">
                        <Download className="w-4 h-4 mr-2" />
                        Generar Reporte de Diagnóstico
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog de Configuración de Dispositivo */}
      <Dialog open={showConfigDialog} onOpenChange={setShowConfigDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {selectedDevice && `Configuración de ${selectedDevice.name}`}
            </DialogTitle>
            <DialogDescription>
              Ajusta los parámetros específicos del dispositivo
            </DialogDescription>
          </DialogHeader>
          
          {selectedDevice && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Estado del Dispositivo</Label>
                  <div className="flex items-center space-x-2">
                    <Badge variant={getStatusBadge(selectedDevice.status)}>
                      {selectedDevice.status === 'connected' ? 'Conectado' : 
                       selectedDevice.status === 'disconnected' ? 'Desconectado' : 
                       selectedDevice.status === 'error' ? 'Error' : 'Probando'}
                    </Badge>
                    {selectedDevice.status === 'connected' && (
                      <CheckCircle className="w-4 h-4 text-pos-success" />
                    )}
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Dispositivo Principal</Label>
                  <Switch 
                    checked={selectedDevice.isDefault}
                    onCheckedChange={() => {}}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Habilitado</Label>
                  <Switch 
                    checked={selectedDevice.enabled}
                    onCheckedChange={() => {}}
                  />
                </div>
              </div>
              
              <Separator />
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Información del Dispositivo</h4>
                  <div className="space-y-2">
                    <Label>Nombre</Label>
                    <Input value={selectedDevice.name} className="glass" />
                  </div>
                  <div className="space-y-2">
                    <Label>Estación</Label>
                    <Input value={selectedDevice.station} className="glass" />
                  </div>
                  <div className="space-y-2">
                    <Label>Descripción</Label>
                    <Textarea 
                      value={selectedDevice.description || ""} 
                      className="glass"
                      rows={3}
                    />
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-medium">Configuración de Conexión</h4>
                  {selectedDevice.ipAddress && (
                    <div className="space-y-2">
                      <Label>Dirección IP</Label>
                      <Input value={selectedDevice.ipAddress} className="glass" />
                    </div>
                  )}
                  {selectedDevice.port && (
                    <div className="space-y-2">
                      <Label>Puerto</Label>
                      <Input value={selectedDevice.port} className="glass" />
                    </div>
                  )}
                  {selectedDevice.devicePath && (
                    <div className="space-y-2">
                      <Label>Ruta del Dispositivo</Label>
                      <Input value={selectedDevice.devicePath} className="glass font-mono text-sm" />
                    </div>
                  )}
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Configuración Específica</h4>
                <div className="p-4 glass rounded-lg">
                  <pre className="text-sm text-muted-foreground">
                    {JSON.stringify(selectedDevice.configuration, null, 2)}
                  </pre>
                </div>
              </div>
            </div>
          )}
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setShowConfigDialog(false)} className="glass">
              Cancelar
            </Button>
            <Button 
              variant="outline" 
              className="glass"
              onClick={() => selectedDevice && handleTestDevice(selectedDevice)}
            >
              <TestTube className="w-4 h-4 mr-2" />
              Probar
            </Button>
            <Button onClick={handleSaveConfiguration} className="gradient-primary">
              <Save className="w-4 h-4 mr-2" />
              Guardar Cambios
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
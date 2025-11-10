import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Separator } from '../ui/separator';
import { useToast } from '../../hooks/use-toast';
import { 
  Printer, 
  Settings, 
  Wifi, 
  Usb, 
  Bluetooth,
  Search,
  CheckCircle,
  XCircle,
  RotateCw,
  Eye,
  Trash2,
  Plus,
  Download,
  Upload,
  AlertTriangle,
  Monitor,
  Activity,
  Cable,
  Server
} from 'lucide-react';
import { 
  thermalPrinterService, 
  PrinterConfig, 
  ReceiptTemplate, 
  SaleData 
} from '../../services/thermalPrinter';
import PrinterDriverManager from './PrinterDriverManager';

interface DetectedPrinter extends PrinterConfig {
  isDetecting?: boolean;
  connectionStatus?: 'connected' | 'disconnected' | 'testing' | 'error';
  lastTest?: Date;
  errorMessage?: string;
}

export default function AdvancedPrinterModule() {
  const { toast } = useToast();
  
  // Estados principales
  const [printers, setPrinters] = useState<DetectedPrinter[]>([]);
  const [activePrinterId, setActivePrinterId] = useState<string | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [activeTab, setActiveTab] = useState('detection');
  
  // Estados para configuraciÃ³n manual
  const [showManualConfig, setShowManualConfig] = useState(false);
  const [manualPrinter, setManualPrinter] = useState<Partial<PrinterConfig>>({
    name: '',
    type: 'network',
    connection: {},
    paperWidth: 80,
    active: false
  });
  
  // Estados para preview
  const [showPreview, setShowPreview] = useState(false);
  const [previewPrinterId, setPreviewPrinterId] = useState<string | null>(null);
  const [previewTemplate, setPreviewTemplate] = useState<ReceiptTemplate | null>(null);
  
  // Estados para estadÃ­sticas
  const [printerStats, setPrinterStats] = useState<{
    totalPrinters: number;
    connectedPrinters: number;
    activePrinter: string | null;
    lastDetection: Date | null;
  }>({
    totalPrinters: 0,
    connectedPrinters: 0,
    activePrinter: null,
    lastDetection: null
  });

  // Referencias
  const previewRef = useRef<HTMLDivElement>(null);

  // Cargar impresoras al montar
  useEffect(() => {
    loadPrinters();
    loadStats();
  }, []);

  // Actualizar estadÃ­sticas cuando cambien las impresoras
  useEffect(() => {
    updateStats();
  }, [printers, activePrinterId]);

  // Cargar impresoras guardadas
  const loadPrinters = () => {
    const savedPrinters = thermalPrinterService.getPrinters();
    const activePrinter = thermalPrinterService.getActivePrinter();
    
    setPrinters(savedPrinters.map(printer => ({
      ...printer,
      connectionStatus: 'disconnected'
    })));
    
    setActivePrinterId(activePrinter?.id || null);
  };

  // Cargar estadÃ­sticas
  const loadStats = () => {
    const lastDetection = localStorage.getItem('lastPrinterDetection');
    setPrinterStats(prev => ({
      ...prev,
      lastDetection: lastDetection ? new Date(lastDetection) : null
    }));
  };

  // Actualizar estadÃ­sticas
  const updateStats = () => {
    const connectedCount = printers.filter(p => p.connectionStatus === 'connected').length;
    const activePrinter = printers.find(p => p.id === activePrinterId);
    
    setPrinterStats(prev => ({
      ...prev,
      totalPrinters: printers.length,
      connectedPrinters: connectedCount,
      activePrinter: activePrinter?.name || null
    }));
  };

  // Detectar impresoras automÃ¡ticamente
  const detectPrinters = async () => {
    setIsDetecting(true);
    
    try {
      toast({
        title: "ðŸ” Detectando impresoras",
        description: "Buscando impresoras disponibles en USB, red y puertos serie..."
      });

      const detectedPrinters = await thermalPrinterService.detectPrinters();
      
      // Combinar con impresoras existentes
      const updatedPrinters = [...printers];
      
      detectedPrinters.forEach(detected => {
        const existingIndex = updatedPrinters.findIndex(p => p.id === detected.id);
        if (existingIndex >= 0) {
          // Actualizar impresora existente
          updatedPrinters[existingIndex] = {
            ...updatedPrinters[existingIndex],
            ...detected,
            connectionStatus: 'connected'
          };
        } else {
          // Agregar nueva impresora
          updatedPrinters.push({
            ...detected,
            connectionStatus: 'connected'
          });
          thermalPrinterService.addPrinter(detected);
        }
      });

      setPrinters(updatedPrinters);
      
      // Guardar timestamp de Ãºltima detecciÃ³n
      localStorage.setItem('lastPrinterDetection', new Date().toISOString());
      
      toast({
        title: "âœ… DetecciÃ³n completada",
        description: `Se encontraron ${detectedPrinters.length} impresoras disponibles`
      });

    } catch (error) {
      console.error('Error detecting printers:', error);
      toast({
        title: "âŒ Error en detecciÃ³n",
        description: "No se pudieron detectar impresoras automÃ¡ticamente",
        variant: "destructive"
      });
    } finally {
      setIsDetecting(false);
    }
  };

  // Probar conexiÃ³n de impresora
  const testPrinter = async (printerId: string) => {
    const printerIndex = printers.findIndex(p => p.id === printerId);
    if (printerIndex < 0) return;

    // Actualizar estado a "testing"
    const updatedPrinters = [...printers];
    updatedPrinters[printerIndex] = {
      ...updatedPrinters[printerIndex],
      connectionStatus: 'testing'
    };
    setPrinters(updatedPrinters);

    try {
      toast({
        title: "ðŸ–¨ï¸ Probando impresora",
        description: "Enviando pÃ¡gina de prueba..."
      });

      const success = await thermalPrinterService.testPrint(printerId);
      
      // Actualizar resultado
      updatedPrinters[printerIndex] = {
        ...updatedPrinters[printerIndex],
        connectionStatus: success ? 'connected' : 'error',
        lastTest: new Date(),
        errorMessage: success ? undefined : 'Error al imprimir pÃ¡gina de prueba'
      };
      
      setPrinters([...updatedPrinters]);

      if (success) {
        toast({
          title: "âœ… Prueba exitosa",
          description: "La impresora funciona correctamente"
        });
      } else {
        toast({
          title: "âŒ Prueba fallida",
          description: "No se pudo imprimir en esta impresora",
          variant: "destructive"
        });
      }

    } catch (error) {
      console.error('Test print error:', error);
      updatedPrinters[printerIndex] = {
        ...updatedPrinters[printerIndex],
        connectionStatus: 'error',
        lastTest: new Date(),
        errorMessage: error instanceof Error ? error.message : 'Error desconocido'
      };
      setPrinters([...updatedPrinters]);

      toast({
        title: "âŒ Error en prueba",
        description: "Error al probar la impresora",
        variant: "destructive"
      });
    }
  };

  // Establecer impresora activa
  const setActivePrinter = (printerId: string) => {
    const success = thermalPrinterService.setActivePrinter(printerId);
    
    if (success) {
      setActivePrinterId(printerId);
      toast({
        title: "âœ… Impresora configurada",
        description: "Impresora activa establecida correctamente"
      });
    } else {
      toast({
        title: "âŒ Error",
        description: "No se pudo establecer la impresora activa",
        variant: "destructive"
      });
    }
  };

  // Agregar impresora manualmente
  const addManualPrinter = () => {
    if (!manualPrinter.name || !manualPrinter.type) {
      toast({
        title: "âŒ Datos incompletos",
        description: "Complete todos los campos requeridos",
        variant: "destructive"
      });
      return;
    }

    const newPrinter: PrinterConfig = {
      id: `manual-${Date.now()}`,
      name: manualPrinter.name,
      type: manualPrinter.type as 'usb' | 'network' | 'bluetooth' | 'serial',
      connection: manualPrinter.connection || {},
      paperWidth: manualPrinter.paperWidth || 80,
      active: false
    };

    thermalPrinterService.addPrinter(newPrinter);
    setPrinters(prev => [...prev, { ...newPrinter, connectionStatus: 'disconnected' }]);
    
    // Resetear formulario
    setManualPrinter({
      name: '',
      type: 'network',
      connection: {},
      paperWidth: 80,
      active: false
    });
    setShowManualConfig(false);

    toast({
      title: "âœ… Impresora agregada",
      description: "Impresora configurada manualmente"
    });
  };

  // Eliminar impresora
  const removePrinter = (printerId: string) => {
    thermalPrinterService.removePrinter(printerId);
    setPrinters(prev => prev.filter(p => p.id !== printerId));
    
    if (activePrinterId === printerId) {
      setActivePrinterId(null);
    }

    toast({
      title: "ðŸ—‘ï¸ Impresora eliminada",
      description: "Impresora removida del sistema"
    });
  };

  // Generar datos de prueba para preview
  const generatePreviewData = (): SaleData => ({
    id: 'preview-001',
    receiptNumber: 'PREV-001',
    date: new Date(),
    cashier: 'Usuario Demo',
    customer: {
      name: 'Cliente de Prueba',
      taxId: 'RFC123456789'
    },
    items: [
      {
        code: 'PROD001',
        name: 'Producto de Ejemplo 1',
        quantity: 2,
        unitPrice: 15.50,
        discount: 0,
        tax: 2.48,
        subtotal: 31.00
      },
      {
        code: 'PROD002',
        name: 'Producto de Ejemplo 2',
        quantity: 1,
        unitPrice: 25.00,
        discount: 2.50,
        tax: 3.60,
        subtotal: 22.50
      }
    ],
    totals: {
      subtotal: 53.50,
      discount: 2.50,
      tax: 6.08,
      total: 57.08
    },
    payment: {
      method: 'Efectivo',
      amount: 60.00,
      change: 2.92
    }
  });

  // Mostrar preview de impresiÃ³n
  const showPrintPreview = (printerId: string) => {
    const printer = printers.find(p => p.id === printerId);
    if (!printer) return;

    setPreviewPrinterId(printerId);
    setPreviewTemplate(thermalPrinterService.getDefaultReceiptTemplate());
    setShowPreview(true);
  };

  // Obtener icono segÃºn tipo de impresora
  const getPrinterIcon = (type: string) => {
    switch (type) {
      case 'usb': return <Usb className="h-4 w-4" />;
      case 'network': return <Wifi className="h-4 w-4" />;
      case 'bluetooth': return <Bluetooth className="h-4 w-4" />;
      case 'serial': return <Cable className="h-4 w-4" />;
      default: return <Printer className="h-4 w-4" />;
    }
  };

  // Obtener color de estado
  const getStatusColor = (status?: string) => {
    switch (status) {
      case 'connected': return 'text-green-600';
      case 'testing': return 'text-yellow-600';
      case 'error': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  // Obtener badge de estado
  const getStatusBadge = (status?: string) => {
    switch (status) {
      case 'connected':
        return <Badge className="bg-green-100 text-green-800">Conectada</Badge>;
      case 'testing':
        return <Badge className="bg-yellow-100 text-yellow-800">Probando...</Badge>;
      case 'error':
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="secondary">Desconectada</Badge>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header con estadÃ­sticas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Impresoras</p>
                <p className="text-2xl font-bold">{printerStats.totalPrinters}</p>
              </div>
              <Printer className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Conectadas</p>
                <p className="text-2xl font-bold text-green-600">{printerStats.connectedPrinters}</p>
              </div>
              <Activity className="h-8 w-8 text-green-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Impresora Activa</p>
                <p className="text-sm font-medium truncate">
                  {printerStats.activePrinter || 'Ninguna'}
                </p>
              </div>
              <CheckCircle className="h-8 w-8 text-blue-600" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Ãšltima DetecciÃ³n</p>
                <p className="text-sm">
                  {printerStats.lastDetection 
                    ? printerStats.lastDetection.toLocaleDateString() 
                    : 'Nunca'
                  }
                </p>
              </div>
              <Search className="h-8 w-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Contenido principal con tabs */}
      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="detection">
            <Search className="h-4 w-4 mr-2" />
            DetecciÃ³n
          </TabsTrigger>
          <TabsTrigger value="management">
            <Settings className="h-4 w-4 mr-2" />
            GestiÃ³n
          </TabsTrigger>
          <TabsTrigger value="preview">
            <Eye className="h-4 w-4 mr-2" />
            Preview
          </TabsTrigger>
          <TabsTrigger value="drivers">
            <Monitor className="h-4 w-4 mr-2" />
            Drivers
          </TabsTrigger>
        </TabsList>

        {/* Tab: DetecciÃ³n de Impresoras */}
        <TabsContent value="detection" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Search className="h-5 w-5" />
                DetecciÃ³n AutomÃ¡tica de Impresoras
              </CardTitle>
              <CardDescription>
                Buscar impresoras conectadas via USB, red, Bluetooth y puertos serie
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex gap-2">
                <Button 
                  onClick={detectPrinters} 
                  disabled={isDetecting}
                  className="flex-1"
                >
                  {isDetecting ? (
                    <>
                      <RotateCw className="h-4 w-4 mr-2 animate-spin" />
                      Detectando...
                    </>
                  ) : (
                    <>
                      <Search className="h-4 w-4 mr-2" />
                      Detectar Impresoras
                    </>
                  )}
                </Button>
                <Button 
                  variant="outline" 
                  onClick={() => setShowManualConfig(true)}
                >
                  <Plus className="h-4 w-4 mr-2" />
                  ConfiguraciÃ³n Manual
                </Button>
              </div>

              {isDetecting && (
                <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
                  <div className="flex items-center gap-2 text-blue-700">
                    <RotateCw className="h-4 w-4 animate-spin" />
                    <span className="font-medium">Buscando impresoras...</span>
                  </div>
                  <p className="text-sm text-blue-600 mt-1">
                    Escaneando USB, red (192.168.x.x), Bluetooth y puertos serie
                  </p>
                </div>
              )}

              {/* Lista de impresoras detectadas */}
              <div className="space-y-3">
                {printers.length === 0 ? (
                  <div className="text-center py-8 text-muted-foreground">
                    <Printer className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>No hay impresoras configuradas</p>
                    <p className="text-sm">Use la detecciÃ³n automÃ¡tica o configuraciÃ³n manual</p>
                  </div>
                ) : (
                  printers.map((printer) => (
                    <Card key={printer.id} className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <div className={`p-2 rounded-lg ${getStatusColor(printer.connectionStatus)}`}>
                            {getPrinterIcon(printer.type)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{printer.name}</h4>
                              {getStatusBadge(printer.connectionStatus)}
                              {activePrinterId === printer.id && (
                                <Badge className="bg-blue-100 text-blue-800">Activa</Badge>
                              )}
                            </div>
                            <p className="text-sm text-muted-foreground">
                              {printer.type.toUpperCase()} â€¢ {printer.paperWidth}mm
                              {printer.connection.host && ` â€¢ ${printer.connection.host}:${printer.connection.port}`}
                              {printer.connection.path && ` â€¢ ${printer.connection.path}`}
                            </p>
                            {printer.errorMessage && (
                              <p className="text-sm text-red-600 flex items-center gap-1 mt-1">
                                <AlertTriangle className="h-3 w-3" />
                                {printer.errorMessage}
                              </p>
                            )}
                            {printer.lastTest && (
                              <p className="text-xs text-muted-foreground mt-1">
                                Ãšltima prueba: {printer.lastTest.toLocaleString()}
                              </p>
                            )}
                          </div>
                        </div>
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => testPrinter(printer.id)}
                            disabled={printer.connectionStatus === 'testing'}
                          >
                            {printer.connectionStatus === 'testing' ? (
                              <RotateCw className="h-4 w-4 animate-spin" />
                            ) : (
                              <Activity className="h-4 w-4" />
                            )}
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => showPrintPreview(printer.id)}
                          >
                            <Eye className="h-4 w-4" />
                          </Button>
                          {activePrinterId !== printer.id ? (
                            <Button
                              size="sm"
                              onClick={() => setActivePrinter(printer.id)}
                              disabled={printer.connectionStatus !== 'connected'}
                            >
                              Activar
                            </Button>
                          ) : (
                            <Button size="sm" disabled>
                              <CheckCircle className="h-4 w-4" />
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => removePrinter(printer.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </Card>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: GestiÃ³n de Impresoras */}
        <TabsContent value="management" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                GestiÃ³n de Impresoras
              </CardTitle>
              <CardDescription>
                Configurar y administrar impresoras del sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {printers.map((printer) => (
                  <Card key={printer.id} className="p-4">
                    <div className="space-y-4">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">{printer.name}</h4>
                        <div className="flex gap-2">
                          {getStatusBadge(printer.connectionStatus)}
                          {activePrinterId === printer.id && (
                            <Badge className="bg-blue-100 text-blue-800">Activa</Badge>
                          )}
                        </div>
                      </div>
                      
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <Label className="text-muted-foreground">Tipo</Label>
                          <p className="font-medium">{printer.type.toUpperCase()}</p>
                        </div>
                        <div>
                          <Label className="text-muted-foreground">Papel</Label>
                          <p className="font-medium">{printer.paperWidth}mm</p>
                        </div>
                        <div>
                          <Label className="text-muted-foreground">ConexiÃ³n</Label>
                          <p className="font-medium text-xs">
                            {printer.connection.host && `${printer.connection.host}:${printer.connection.port}`}
                            {printer.connection.path && printer.connection.path}
                            {printer.connection.vendorId && `VID:${printer.connection.vendorId.toString(16).toUpperCase()}`}
                          </p>
                        </div>
                        <div>
                          <Label className="text-muted-foreground">Estado</Label>
                          <p className={`font-medium ${getStatusColor(printer.connectionStatus)}`}>
                            {printer.connectionStatus || 'Desconocido'}
                          </p>
                        </div>
                      </div>

                      <Separator />
                      
                      <div className="flex justify-between items-center">
                        <div className="flex gap-2">
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => testPrinter(printer.id)}
                          >
                            <Activity className="h-4 w-4 mr-2" />
                            Probar
                          </Button>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => showPrintPreview(printer.id)}
                          >
                            <Eye className="h-4 w-4 mr-2" />
                            Preview
                          </Button>
                        </div>
                        
                        <div className="flex gap-2">
                          {activePrinterId !== printer.id ? (
                            <Button
                              size="sm"
                              onClick={() => setActivePrinter(printer.id)}
                              disabled={printer.connectionStatus !== 'connected'}
                            >
                              Establecer como Activa
                            </Button>
                          ) : (
                            <Button size="sm" disabled>
                              <CheckCircle className="h-4 w-4 mr-2" />
                              Activa
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="destructive"
                            onClick={() => removePrinter(printer.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Preview de ImpresiÃ³n */}
        <TabsContent value="preview" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Eye className="h-5 w-5" />
                Preview de ImpresiÃ³n
              </CardTitle>
              <CardDescription>
                Previsualizar cÃ³mo se verÃ¡n los recibos antes de imprimir
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex gap-4">
                  <div className="flex-1">
                    <Label>Seleccionar Impresora</Label>
                    <select 
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-background"
                      title="Seleccionar impresora para preview"
                      value={previewPrinterId || ''}
                      onChange={(e) => setPreviewPrinterId(e.target.value || null)}
                    >
                      <option value="">Seleccione una impresora</option>
                      {printers.map(printer => (
                        <option key={printer.id} value={printer.id}>
                          {printer.name} ({printer.type})
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex gap-2 items-end">
                    <Button 
                      onClick={() => setShowPreview(true)}
                      disabled={!previewPrinterId}
                    >
                      <Eye className="h-4 w-4 mr-2" />
                      Generar Preview
                    </Button>
                  </div>
                </div>

                {showPreview && previewPrinterId && (
                  <Card className="p-4 bg-gray-50">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between">
                        <h4 className="font-medium">Preview del Recibo</h4>
                        <div className="flex gap-2">
                          <Button size="sm" variant="outline">
                            <Download className="h-4 w-4 mr-2" />
                            Exportar
                          </Button>
                          <Button 
                            size="sm"
                            onClick={() => testPrinter(previewPrinterId)}
                          >
                            <Printer className="h-4 w-4 mr-2" />
                            Imprimir Prueba
                          </Button>
                        </div>
                      </div>
                      
                      <div 
                        ref={previewRef}
                        className="bg-white p-4 border-2 border-dashed border-gray-300 rounded font-mono text-xs w-70 mx-auto"
                      >
                        <div className="text-center space-y-1">
                          <div className="font-bold">MI NEGOCIO</div>
                          <div>DirecciÃ³n de mi negocio</div>
                          <div>Tel: +1 234 567 8900</div>
                          <div>RFC/NIT: RFC123456789</div>
                          <div>================================</div>
                          <div className="text-left space-y-1">
                            <div>Recibo #: PREV-001</div>
                            <div>Fecha: {new Date().toLocaleDateString()}</div>
                            <div>Hora: {new Date().toLocaleTimeString()}</div>
                            <div>Cajero: Usuario Demo</div>
                            <div>Cliente: Cliente de Prueba</div>
                          </div>
                          <div>================================</div>
                          <div className="text-left space-y-1">
                            <div>CANT  DESCRIPCION         PRECIO    TOTAL</div>
                            <div>--------------------------------</div>
                            <div>2     Producto de Ejemplo 1 $15.50   $31.00</div>
                            <div>1     Producto de Ejemplo 2 $25.00   $22.50</div>
                          </div>
                          <div>--------------------------------</div>
                          <div className="text-right space-y-1">
                            <div>Subtotal: $56.00</div>
                            <div>Descuento: -$2.50</div>
                            <div>Impuestos: $6.08</div>
                            <div className="font-bold text-lg">TOTAL: $57.08</div>
                          </div>
                          <div>================================</div>
                          <div className="text-left space-y-1">
                            <div>MÃ©todo de pago: Efectivo</div>
                            <div>Monto pagado: $60.00</div>
                            <div>Cambio: $2.92</div>
                          </div>
                          <div>================================</div>
                          <div>Â¡Gracias por su preferencia!</div>
                          <div>Conserve su recibo</div>
                        </div>
                      </div>
                    </div>
                  </Card>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab: Drivers e InformaciÃ³n */}
        <TabsContent value="drivers" className="space-y-4">
          <PrinterDriverManager />
        </TabsContent>
      </Tabs>

      {/* Modal de configuraciÃ³n manual */}
      {showManualConfig && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
          <Card className="w-full max-w-md mx-4">
            <CardHeader>
              <CardTitle>ConfiguraciÃ³n Manual de Impresora</CardTitle>
              <CardDescription>
                Agregue una impresora manualmente
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label>Nombre de la Impresora</Label>
                <Input
                  value={manualPrinter.name}
                  onChange={(e) => setManualPrinter(prev => ({...prev, name: e.target.value}))}
                  placeholder="Ej: Impresora Principal"
                />
              </div>

              <div className="space-y-2">
                <Label>Tipo de ConexiÃ³n</Label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-background"
                  title="Seleccionar tipo de conexiÃ³n"
                  value={manualPrinter.type}
                  onChange={(e) => setManualPrinter(prev => ({...prev, type: e.target.value as any}))}
                >
                  <option value="network">Red (IP)</option>
                  <option value="usb">USB</option>
                  <option value="serial">Puerto Serie</option>
                  <option value="bluetooth">Bluetooth</option>
                </select>
              </div>

              {manualPrinter.type === 'network' && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>DirecciÃ³n IP</Label>
                    <Input
                      value={manualPrinter.connection?.host || ''}
                      onChange={(e) => setManualPrinter(prev => ({
                        ...prev, 
                        connection: {...prev.connection, host: e.target.value}
                      }))}
                      placeholder="192.168.1.100"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Puerto</Label>
                    <Input
                      type="number"
                      value={manualPrinter.connection?.port || 9100}
                      onChange={(e) => setManualPrinter(prev => ({
                        ...prev, 
                        connection: {...prev.connection, port: parseInt(e.target.value)}
                      }))}
                    />
                  </div>
                </div>
              )}

              {manualPrinter.type === 'serial' && (
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-2">
                    <Label>Puerto</Label>
                    <Input
                      value={manualPrinter.connection?.path || ''}
                      onChange={(e) => setManualPrinter(prev => ({
                        ...prev, 
                        connection: {...prev.connection, path: e.target.value}
                      }))}
                      placeholder="COM1 o /dev/ttyUSB0"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Baud Rate</Label>
                    <select
                      className="w-full px-3 py-2 border border-gray-300 rounded-md bg-background"
                      title="Seleccionar velocidad de baudios"
                      value={manualPrinter.connection?.baudRate || 9600}
                      onChange={(e) => setManualPrinter(prev => ({
                        ...prev, 
                        connection: {...prev.connection, baudRate: parseInt(e.target.value)}
                      }))}
                    >
                      <option value="9600">9600</option>
                      <option value="19200">19200</option>
                      <option value="38400">38400</option>
                      <option value="115200">115200</option>
                    </select>
                  </div>
                </div>
              )}

              <div className="space-y-2">
                <Label>Ancho del Papel (mm)</Label>
                <select
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-background"
                  title="Seleccionar ancho de papel"
                  value={manualPrinter.paperWidth}
                  onChange={(e) => setManualPrinter(prev => ({...prev, paperWidth: parseInt(e.target.value)}))}
                >
                  <option value="58">58mm</option>
                  <option value="80">80mm</option>
                </select>
              </div>

              <div className="flex justify-end gap-2 pt-4">
                <Button 
                  variant="outline" 
                  onClick={() => setShowManualConfig(false)}
                >
                  Cancelar
                </Button>
                <Button onClick={addManualPrinter}>
                  <Plus className="h-4 w-4 mr-2" />
                  Agregar
                </Button>
              </div>
            </CardContent>
          </Card>
        </div>
      )}
    </div>
  );
}
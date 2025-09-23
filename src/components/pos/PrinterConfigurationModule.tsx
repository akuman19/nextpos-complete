import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { PrinterConfig, thermalPrinterService } from "@/services/thermalPrinter";
import { PrinterDiagnostics } from "./PrinterDiagnostics";
import {
  Printer,
  Plus,
  Search,
  Settings,
  Wifi,
  Usb,
  Bluetooth,
  CheckCircle,
  AlertCircle,
  Play,
  Trash2,
  Edit,
  RefreshCw,
  Activity
} from "lucide-react";

export function PrinterConfigurationModule() {
  const { toast } = useToast();
  const [printers, setPrinters] = useState<PrinterConfig[]>([]);
  const [activePrinter, setActivePrinter] = useState<PrinterConfig | null>(null);
  const [isDetecting, setIsDetecting] = useState(false);
  const [isAddingPrinter, setIsAddingPrinter] = useState(false);
  const [editingPrinter, setEditingPrinter] = useState<PrinterConfig | null>(null);
  const [testingPrinter, setTestingPrinter] = useState<string | null>(null);

  useEffect(() => {
    loadPrinters();
  }, []);

  // Cargar impresoras configuradas
  const loadPrinters = () => {
    setPrinters(thermalPrinterService.getPrinters());
    setActivePrinter(thermalPrinterService.getActivePrinter());
  };

  // Detectar impresoras automáticamente
  const handleDetectPrinters = async () => {
    setIsDetecting(true);
    try {
      const detected = await thermalPrinterService.detectPrinters();
      toast({
        title: "Detección completada",
        description: `Se encontraron ${detected.length} impresoras`
      });
      
      // Agregar impresoras detectadas que no estén ya configuradas
      detected.forEach(printer => {
        const exists = printers.find(p => p.id === printer.id);
        if (!exists) {
          thermalPrinterService.addPrinter(printer);
        }
      });
      
      loadPrinters();
    } catch (error) {
      toast({
        title: "Error en detección",
        description: "No se pudo completar la detección automática",
        variant: "destructive"
      });
    } finally {
      setIsDetecting(false);
    }
  };

  // Activar impresora
  const handleActivatePrinter = (printerId: string) => {
    if (thermalPrinterService.setActivePrinter(printerId)) {
      setActivePrinter(thermalPrinterService.getActivePrinter());
      toast({
        title: "Impresora activada",
        description: "La impresora se ha configurado como predeterminada"
      });
    }
  };

  // Probar impresora
  const handleTestPrinter = async (printerId: string) => {
    setTestingPrinter(printerId);
    try {
      const success = await thermalPrinterService.testPrint(printerId);
      if (success) {
        toast({
          title: "Prueba exitosa",
          description: "El recibo de prueba se envió correctamente"
        });
      } else {
        toast({
          title: "Error en prueba",
          description: "No se pudo imprimir el recibo de prueba",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error en prueba",
        description: "Error al comunicarse con la impresora",
        variant: "destructive"
      });
    } finally {
      setTestingPrinter(null);
    }
  };

  // Eliminar impresora
  const handleDeletePrinter = (printerId: string) => {
    const printer = printers.find(p => p.id === printerId);
    if (!printer) return;

    // Si es la impresora activa, desactivarla primero
    if (activePrinter?.id === printerId) {
      thermalPrinterService.setActivePrinter('');
      setActivePrinter(null);
    }

    // Eliminar de la lista de impresoras
    thermalPrinterService.removePrinter(printerId);
    
    toast({
      title: "Impresora eliminada",
      description: `La configuración de "${printer.name}" se ha eliminado`
    });
    loadPrinters();
  };

  // Obtener icono según tipo de conexión
  const getConnectionIcon = (type: string) => {
    switch (type) {
      case 'usb': return <Usb className="w-4 h-4" />;
      case 'network': return <Wifi className="w-4 h-4" />;
      case 'bluetooth': return <Bluetooth className="w-4 h-4" />;
      default: return <Printer className="w-4 h-4" />;
    }
  };

  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Configuración de Impresoras</h1>
          <p className="text-muted-foreground">
            Gestiona las impresoras térmicas conectadas al sistema
          </p>
        </div>
      </div>

      {/* Pestañas principales */}
      <Tabs defaultValue="configuration" className="space-y-6">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="configuration" className="flex items-center space-x-2">
            <Settings className="w-4 h-4" />
            <span>Configuración</span>
          </TabsTrigger>
          <TabsTrigger value="diagnostics" className="flex items-center space-x-2">
            <Activity className="w-4 h-4" />
            <span>Diagnósticos</span>
          </TabsTrigger>
        </TabsList>

        {/* Pestaña de Configuración */}
        <TabsContent value="configuration" className="space-y-6">
          {/* Controles de configuración */}
          <div className="flex items-center justify-end space-x-2">
            <Button 
              variant="outline" 
              onClick={handleDetectPrinters}
              disabled={isDetecting}
            >
              <Search className={`w-4 h-4 mr-2 ${isDetecting ? 'animate-spin' : ''}`} />
              {isDetecting ? 'Detectando...' : 'Detectar Automáticamente'}
            </Button>
            <Dialog open={isAddingPrinter} onOpenChange={setIsAddingPrinter}>
              <DialogTrigger asChild>
                <Button>
                  <Plus className="w-4 h-4 mr-2" />
                  Agregar Impresora
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-2xl">
                <DialogHeader>
                  <DialogTitle>Agregar Nueva Impresora</DialogTitle>
                  <DialogDescription>
                    Configura manualmente una nueva impresora térmica
                  </DialogDescription>
                </DialogHeader>
                <PrinterForm 
                  onSave={(printer) => {
                    thermalPrinterService.addPrinter(printer);
                    loadPrinters();
                    setIsAddingPrinter(false);
                    toast({
                      title: "Impresora agregada",
                      description: "La impresora se ha configurado correctamente"
                    });
                  }}
                  onCancel={() => setIsAddingPrinter(false)}
                />
              </DialogContent>
            </Dialog>
          </div>

          {/* Impresora Activa */}
          {activePrinter && (
            <Card className="border-green-200 bg-green-50">
              <CardHeader>
                <CardTitle className="flex items-center text-green-800">
                  <CheckCircle className="w-5 h-5 mr-2" />
                  Impresora Activa
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="flex items-center justify-between">
                  <div className="flex items-center space-x-3">
                    {getConnectionIcon(activePrinter.type)}
                    <div>
                      <div className="font-medium">{activePrinter.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {activePrinter.type.toUpperCase()} • {activePrinter.paperWidth}mm
                      </div>
                    </div>
                  </div>
                  <Button 
                    variant="outline" 
                    size="sm"
                    onClick={() => handleTestPrinter(activePrinter.id)}
                    disabled={testingPrinter === activePrinter.id}
                  >
                    <Play className="w-4 h-4 mr-2" />
                    {testingPrinter === activePrinter.id ? 'Probando...' : 'Probar'}
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Lista de Impresoras */}
          <Card>
            <CardHeader>
              <CardTitle>Impresoras Configuradas</CardTitle>
              <CardDescription>
                Gestiona todas las impresoras térmicas disponibles
              </CardDescription>
            </CardHeader>
            <CardContent>
              {printers.length === 0 ? (
                <div className="text-center py-8">
                  <Printer className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
                  <h3 className="text-lg font-medium mb-2">No hay impresoras configuradas</h3>
                  <p className="text-muted-foreground mb-4">
                    Agrega una impresora manualmente o usa la detección automática
                  </p>
                  <Button onClick={handleDetectPrinters} disabled={isDetecting}>
                    <Search className="w-4 h-4 mr-2" />
                    Detectar Impresoras
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {printers.map((printer) => (
                    <div
                      key={printer.id}
                      className={`flex items-center justify-between p-4 border rounded-lg ${
                        activePrinter?.id === printer.id 
                          ? 'border-green-200 bg-green-50' 
                          : 'border-gray-200'
                      }`}
                    >
                      <div className="flex items-center space-x-3">
                        {getConnectionIcon(printer.type)}
                        <div>
                          <div className="flex items-center space-x-2">
                            <span className="font-medium">{printer.name}</span>
                            {activePrinter?.id === printer.id && (
                              <Badge variant="secondary" className="bg-green-100 text-green-800">
                                Activa
                              </Badge>
                            )}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {printer.type.toUpperCase()} • {printer.paperWidth}mm
                            {printer.connection.host && ` • ${printer.connection.host}:${printer.connection.port}`}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {activePrinter?.id !== printer.id && (
                          <Button 
                            variant="outline" 
                            size="sm"
                            onClick={() => handleActivatePrinter(printer.id)}
                          >
                            Activar
                          </Button>
                        )}
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleTestPrinter(printer.id)}
                          disabled={testingPrinter === printer.id}
                        >
                          <Play className="w-4 h-4 mr-2" />
                          {testingPrinter === printer.id ? 'Probando...' : 'Probar'}
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => setEditingPrinter(printer)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => handleDeletePrinter(printer.id)}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pestaña de Diagnósticos */}
        <TabsContent value="diagnostics">
          <PrinterDiagnostics />
        </TabsContent>
      </Tabs>

      {/* Dialog para editar impresora */}
      <Dialog open={!!editingPrinter} onOpenChange={() => setEditingPrinter(null)}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Editar Impresora</DialogTitle>
            <DialogDescription>
              Modifica la configuración de la impresora
            </DialogDescription>
          </DialogHeader>
          {editingPrinter && (
            <PrinterForm 
              printer={editingPrinter}
              onSave={(updatedPrinter) => {
                // Actualizar la impresora existente
                thermalPrinterService.updatePrinter(updatedPrinter);
                
                // Si es la impresora activa, actualizar la referencia
                if (activePrinter?.id === updatedPrinter.id) {
                  setActivePrinter(updatedPrinter);
                }
                
                loadPrinters();
                setEditingPrinter(null);
                toast({
                  title: "Impresora actualizada",
                  description: `La configuración de "${updatedPrinter.name}" se ha guardado correctamente`
                });
              }}
              onCancel={() => setEditingPrinter(null)}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Formulario para agregar/editar impresora
interface PrinterFormProps {
  printer?: PrinterConfig;
  onSave: (printer: PrinterConfig) => void;
  onCancel: () => void;
}

function PrinterForm({ printer, onSave, onCancel }: PrinterFormProps) {
  const [formData, setFormData] = useState<Partial<PrinterConfig>>(
    printer || {
      name: '',
      type: 'usb',
      connection: {},
      paperWidth: 80,
      active: false
    }
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    
    const newPrinter: PrinterConfig = {
      id: printer?.id || `${formData.type}-${Date.now()}`,
      name: formData.name || '',
      type: formData.type as any,
      connection: formData.connection || {},
      paperWidth: formData.paperWidth || 80,
      active: formData.active || false
    };

    onSave(newPrinter);
  };

  const updateFormData = (path: string, value: any) => {
    const keys = path.split('.');
    const updated = { ...formData };
    let current: any = updated;
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) current[keys[i]] = {};
      current = current[keys[i]];
    }
    
    current[keys[keys.length - 1]] = value;
    setFormData(updated);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <Label htmlFor="printer-name">Nombre de la Impresora</Label>
        <Input
          id="printer-name"
          value={formData.name || ''}
          onChange={(e) => updateFormData('name', e.target.value)}
          placeholder="Ej: Impresora Principal"
          required
        />
      </div>

      <div>
        <Label htmlFor="printer-type">Tipo de Conexión</Label>
        <Select
          value={formData.type}
          onValueChange={(value) => updateFormData('type', value)}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="usb">USB</SelectItem>
            <SelectItem value="network">Red (TCP/IP)</SelectItem>
            <SelectItem value="bluetooth">Bluetooth</SelectItem>
            <SelectItem value="serial">Puerto Serie</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Configuración específica por tipo */}
      {formData.type === 'network' && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="printer-host">Dirección IP</Label>
            <Input
              id="printer-host"
              value={formData.connection?.host || ''}
              onChange={(e) => updateFormData('connection.host', e.target.value)}
              placeholder="192.168.1.100"
              required
            />
          </div>
          <div>
            <Label htmlFor="printer-port">Puerto</Label>
            <Input
              id="printer-port"
              type="number"
              value={formData.connection?.port || 9100}
              onChange={(e) => updateFormData('connection.port', parseInt(e.target.value))}
              placeholder="9100"
              required
            />
          </div>
        </div>
      )}

      {formData.type === 'usb' && (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            Para impresoras USB, usa la detección automática para obtener los IDs del dispositivo.
          </AlertDescription>
        </Alert>
      )}

      {formData.type === 'serial' && (
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="printer-path">Puerto Serie</Label>
            <Input
              id="printer-path"
              value={formData.connection?.path || ''}
              onChange={(e) => updateFormData('connection.path', e.target.value)}
              placeholder="COM1 o /dev/ttyUSB0"
              required
            />
          </div>
          <div>
            <Label htmlFor="printer-baudrate">Velocidad (Baud Rate)</Label>
            <Select
              value={formData.connection?.baudRate?.toString() || '9600'}
              onValueChange={(value) => updateFormData('connection.baudRate', parseInt(value))}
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

      <div>
        <Label htmlFor="paper-width">Ancho del Papel</Label>
        <Select
          value={formData.paperWidth?.toString() || '80'}
          onValueChange={(value) => updateFormData('paperWidth', parseInt(value))}
        >
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="58">58mm</SelectItem>
            <SelectItem value="80">80mm</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <div className="flex justify-end space-x-2 pt-4">
        <Button type="button" variant="outline" onClick={onCancel}>
          Cancelar
        </Button>
        <Button type="submit">
          {printer ? 'Actualizar' : 'Agregar'} Impresora
        </Button>
      </div>
    </form>
  );
}
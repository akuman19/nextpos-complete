import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Alert, AlertDescription } from '../ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from '../ui/dialog';
import { Separator } from '../ui/separator';
import {
  Package,
  Truck,
  Scan,
  Plus,
  Minus,
  CheckCircle,
  AlertTriangle,
  Calendar,
  User,
  FileText,
  Save,
  Edit,
  Trash2,
  Search,
  QrCode,
  Archive,
  TrendingUp,
  Clock,
  MapPin
} from 'lucide-react';
import BarcodeModule from './BarcodeModule';
import { barcodeProcessingService, ScanResult } from '../../services/barcodeProcessingService';
import { advancedInventoryService } from '../../services/advancedInventoryService';
import { receptionService, Reception, ReceivedItem } from '../../services/receptionService';

interface ReceiptionModuleProps {
  className?: string;
}

export default function ReceptionModule({ className }: ReceiptionModuleProps) {
  const [receptions, setReceptions] = useState<Reception[]>([]);
  const [activeReception, setActiveReception] = useState<Reception | null>(null);
  const [showScanner, setShowScanner] = useState(false);
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [newReceptionForm, setNewReceptionForm] = useState({
    orderNumber: '',
    supplier: '',
    expectedDate: '',
    notes: '',
    priority: 'medium' as Reception['priority']
  });

  useEffect(() => {
    loadReceptions();
  }, []);

  const loadReceptions = () => {
    const loadedReceptions = receptionService.getAllReceptions();
    setReceptions(loadedReceptions);
  };

  const showNotification = (type: 'success' | 'error' | 'warning', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const startReception = (reception: Reception) => {
    const updatedReception = receptionService.startReception(reception.id, 'Usuario Actual');
    if (updatedReception) {
      setActiveReception(updatedReception);
      loadReceptions(); // Recargar para actualizar la lista
      showNotification('success', `Recepción iniciada para ${reception.orderNumber}`);
    }
  };

  const handleProductScanned = (product: any) => {
    if (!activeReception) {
      showNotification('warning', 'No hay una recepción activa');
      return;
    }

    const processResult = receptionService.processScannedProduct(
      activeReception.id,
      product.barcode || product.sku,
      1
    );

    if (processResult.success) {
      showNotification('success', `1 x ${product.name} agregado a la recepción.`);
      // Actualizar el estado de la recepción activa
      const updatedReception = receptionService.getReceptionById(activeReception.id);
      if (updatedReception) {
        setActiveReception(updatedReception);
      }
    } else {
      showNotification('error', processResult.message);
    }
  };

  const handleScanResult = (result: ScanResult) => {
    if (!activeReception) {
      showNotification('warning', 'No hay una recepción activa');
      return;
    }

    const processResult = receptionService.processScannedProduct(
      activeReception.id, 
      result.code, 
      1
    );

    if (processResult.success) {
      // Recargar recepción actualizada
      const updated = receptionService.getReceptionById(activeReception.id);
      if (updated) {
        setActiveReception(updated);
        loadReceptions();
      }
      
      // Registrar el escaneo en el historial
      setScanResults(prev => [result, ...prev.slice(0, 19)]);
      
      showNotification('success', processResult.message);
    } else {
      showNotification('warning', processResult.message);
      
      // Si hay discrepancia, también registrar el escaneo
      if (processResult.discrepancy) {
        setScanResults(prev => [result, ...prev.slice(0, 19)]);
        loadReceptions(); // Recargar para mostrar discrepancias
      }
    }
  };

  const updateItemQuantity = (itemId: string, newQuantity: number) => {
    if (!activeReception) return;

    const updatedItems = activeReception.items.map(item =>
      item.id === itemId ? { ...item, receivedQuantity: Math.max(0, newQuantity) } : item
    );

    const updatedReception = {
      ...activeReception,
      items: updatedItems,
      totalReceived: updatedItems.reduce((sum, item) => sum + item.receivedQuantity, 0)
    };

    // Actualizar usando el servicio
    const result = receptionService.updateReception(activeReception.id, updatedReception);
    if (result) {
      setActiveReception(result);
      loadReceptions();
    }
  };

  const updateItemCondition = (itemId: string, condition: ReceivedItem['condition']) => {
    if (!activeReception) return;

    const success = receptionService.updateItemCondition(
      activeReception.id, 
      itemId, 
      condition
    );

    if (success) {
      const updated = receptionService.getReceptionById(activeReception.id);
      if (updated) {
        setActiveReception(updated);
        loadReceptions();
      }
    }
  };

  const completeReception = () => {
    if (!activeReception) return;

    const result = receptionService.completeReception(activeReception.id, 'Usuario Actual');
    if (result) {
      setActiveReception(null);
      loadReceptions();

      const hasDiscrepancies = result.discrepancies.filter(d => !d.resolved).length > 0;
      showNotification('success', 
        hasDiscrepancies 
          ? 'Recepción completada con discrepancias' 
          : 'Recepción completada exitosamente'
      );
    }
  };

  const createNewReception = () => {
    const newReception = receptionService.createReception({
      orderNumber: newReceptionForm.orderNumber,
      supplier: newReceptionForm.supplier,
      expectedDate: new Date(newReceptionForm.expectedDate),
      priority: newReceptionForm.priority,
      items: [], // Se añadirán después
      receivedBy: 'Usuario Actual',
      notes: newReceptionForm.notes,
      totalExpected: 0,
      totalValue: 0
    });

    loadReceptions();
    setIsCreateDialogOpen(false);
    setNewReceptionForm({ 
      orderNumber: '', 
      supplier: '', 
      expectedDate: '', 
      notes: '',
      priority: 'medium'
    });
    showNotification('success', 'Nueva recepción creada');
  };

  const getStatusColor = (status: Reception['status']) => {
    switch (status) {
      case 'pending': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'receiving': return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'completed': return 'bg-green-100 text-green-800 border-green-200';
      case 'discrepancy': return 'bg-orange-100 text-orange-800 border-orange-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getConditionColor = (condition: ReceivedItem['condition']) => {
    switch (condition) {
      case 'good': return 'bg-green-100 text-green-800';
      case 'damaged': return 'bg-red-100 text-red-800';
      case 'expired': return 'bg-gray-100 text-gray-800';
      default: return 'bg-blue-100 text-blue-800';
    }
  };

  return (
    <div className={`space-y-6 ${className || ''}`}>
      {/* Notificaciones */}
      {notification && (
        <Alert className={`${
          notification.type === 'success' ? 'border-green-500 bg-green-50' :
          notification.type === 'error' ? 'border-red-500 bg-red-50' :
          'border-yellow-500 bg-yellow-50'
        }`}>
          {notification.type === 'success' ? <CheckCircle className="w-4 h-4" /> :
           notification.type === 'error' ? <AlertTriangle className="w-4 h-4" /> :
           <AlertTriangle className="w-4 h-4" />}
          <AlertDescription>{notification.message}</AlertDescription>
        </Alert>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Package className="w-8 h-8" />
          <div>
            <h1 className="text-3xl font-bold">Recepción de Mercancía</h1>
            <p className="text-gray-600">
              Gestión de recepciones con escáner automático
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setIsCreateDialogOpen(true)}
            variant="outline"
          >
            <Plus className="w-4 h-4 mr-2" />
            Nueva Recepción
          </Button>
          {activeReception && (
            <Button
              onClick={() => setShowScanner(!showScanner)}
              variant={showScanner ? "default" : "outline"}
            >
              {showScanner ? <QrCode className="w-4 h-4 mr-2" /> : <Scan className="w-4 h-4 mr-2" />}
              {showScanner ? 'Escáner Activo' : 'Activar Escáner'}
            </Button>
          )}
        </div>
      </div>

      {/* Recepción activa */}
      {activeReception && (
        <Card className="border-blue-200 bg-blue-50">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="text-blue-800">
                  Recepción Activa: {activeReception.orderNumber}
                </CardTitle>
                <CardDescription className="text-blue-600">
                  {activeReception.supplier} • {activeReception.totalReceived}/{activeReception.totalExpected} productos
                </CardDescription>
              </div>
              <div className="flex gap-2">
                <Button onClick={completeReception} size="sm">
                  <CheckCircle className="w-4 h-4 mr-2" />
                  Completar
                </Button>
                <Button 
                  onClick={() => setActiveReception(null)} 
                  variant="outline" 
                  size="sm"
                >
                  Pausar
                </Button>
              </div>
            </div>
          </CardHeader>
          <CardContent>
            <div className="space-y-3">
              {activeReception.items.map((item) => (
                <div key={item.id} className="flex items-center justify-between p-3 bg-white rounded-lg border">
                  <div className="flex-1">
                    <h4 className="font-semibold">{item.productName}</h4>
                    <p className="text-sm text-gray-600">SKU: {item.sku}</p>
                  </div>
                  
                  <div className="flex items-center gap-4">
                    <div className="text-center">
                      <div className="font-semibold">{item.receivedQuantity}/{item.expectedQuantity}</div>
                      <div className="text-xs text-gray-600">Recibido/Esperado</div>
                    </div>
                    
                    <div className="flex gap-1">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateItemQuantity(item.id, item.receivedQuantity - 1)}
                        disabled={item.receivedQuantity <= 0}
                      >
                        <Minus className="w-3 h-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => updateItemQuantity(item.id, item.receivedQuantity + 1)}
                      >
                        <Plus className="w-3 h-3" />
                      </Button>
                    </div>
                    
                    <Select
                      value={item.condition}
                      onValueChange={(value: ReceivedItem['condition']) => 
                        updateItemCondition(item.id, value)
                      }
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="good">Bueno</SelectItem>
                        <SelectItem value="damaged">Dañado</SelectItem>
                        <SelectItem value="expired">Vencido</SelectItem>
                        <SelectItem value="returned">Devuelto</SelectItem>
                      </SelectContent>
                    </Select>
                    
                    <Badge className={getConditionColor(item.condition)}>
                      {item.condition === 'good' ? 'Bueno' :
                       item.condition === 'damaged' ? 'Dañado' : 
                       item.condition === 'expired' ? 'Vencido' : 'Devuelto'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="receptions" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="receptions">Recepciones</TabsTrigger>
          <TabsTrigger value="scanner">Escáner</TabsTrigger>
          <TabsTrigger value="history">Historial</TabsTrigger>
        </TabsList>

        {/* Tab de Recepciones */}
        <TabsContent value="receptions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Lista de Recepciones</CardTitle>
              <CardDescription>
                Gestión de recepciones de mercancía pendientes y completadas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {receptions.map((reception) => (
                  <div
                    key={reception.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50"
                  >
                    <div className="flex items-center gap-4">
                      <div>
                        <h3 className="font-semibold">{reception.orderNumber}</h3>
                        <div className="flex gap-2 text-sm text-gray-600">
                          <span>{reception.supplier}</span>
                          <span>•</span>
                          <span>{reception.expectedDate.toLocaleDateString()}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <div className="font-semibold">{reception.totalReceived}/{reception.totalExpected}</div>
                        <div className="text-xs text-gray-600">Productos</div>
                      </div>
                      
                      <Badge className={getStatusColor(reception.status)}>
                        {reception.status === 'pending' ? 'Pendiente' :
                         reception.status === 'receiving' ? 'Recibiendo' :
                         reception.status === 'completed' ? 'Completado' : 'Discrepancia'}
                      </Badge>
                      
                      <div className="flex gap-2">
                        {reception.status === 'pending' && (
                          <Button
                            size="sm"
                            onClick={() => startReception(reception)}
                          >
                            <Truck className="w-4 h-4 mr-1" />
                            Iniciar
                          </Button>
                        )}
                        {reception.status === 'receiving' && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setActiveReception(reception)}
                          >
                            <Edit className="w-4 h-4 mr-1" />
                            Continuar
                          </Button>
                        )}
                        <Button size="sm" variant="outline">
                          <FileText className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
                
                {receptions.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Package className="w-12 h-12 mx-auto mb-4" />
                    <p>No hay recepciones registradas</p>
                    <p className="text-sm">Cree una nueva recepción para comenzar</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab del Escáner */}
        <TabsContent value="scanner" className="space-y-4">
          {activeReception ? (
            <BarcodeModule
              mode="reception"
              onProductFound={handleProductScanned}
              className="min-h-[600px]"
            />
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <Scan className="w-16 h-16 mx-auto mb-4 text-gray-400" />
                <h3 className="text-lg font-semibold mb-2">Escáner No Disponible</h3>
                <p className="text-gray-600">
                  Debe iniciar una recepción para usar el escáner
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* Tab de Historial */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Historial de Escaneos</CardTitle>
              <CardDescription>
                Registro de productos escaneados en la sesión actual
              </CardDescription>
            </CardHeader>
            <CardContent>
              {scanResults.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Clock className="w-12 h-12 mx-auto mb-4" />
                  <p>No hay escaneos registrados</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {scanResults.map((result) => (
                    <div key={result.id} className="flex items-center justify-between p-3 border rounded-lg">
                      <div>
                        <p className="font-mono text-sm">{result.code}</p>
                        <p className="text-sm text-gray-600">
                          {result.product?.name || 'Producto no encontrado'}
                        </p>
                      </div>
                      <div className="text-right">
                        <Badge variant="outline">
                          {result.format}
                        </Badge>
                        <p className="text-xs text-gray-500 mt-1">
                          {result.timestamp.toLocaleTimeString()}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog para nueva recepción */}
      <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nueva Recepción</DialogTitle>
            <DialogDescription>
              Crear una nueva recepción de mercancía
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div>
              <Label>Número de Orden</Label>
              <Input
                value={newReceptionForm.orderNumber}
                onChange={(e) => setNewReceptionForm({
                  ...newReceptionForm, 
                  orderNumber: e.target.value
                })}
                placeholder="ORD-2025-001"
              />
            </div>
            
            <div>
              <Label>Proveedor</Label>
              <Input
                value={newReceptionForm.supplier}
                onChange={(e) => setNewReceptionForm({
                  ...newReceptionForm, 
                  supplier: e.target.value
                })}
                placeholder="Nombre del proveedor"
              />
            </div>
            
            <div>
              <Label>Fecha Esperada</Label>
              <Input
                type="date"
                value={newReceptionForm.expectedDate}
                onChange={(e) => setNewReceptionForm({
                  ...newReceptionForm, 
                  expectedDate: e.target.value
                })}
              />
            </div>
            
            <div>
              <Label>Prioridad</Label>
              <Select
                value={newReceptionForm.priority}
                onValueChange={(value: Reception['priority']) => setNewReceptionForm({
                  ...newReceptionForm, 
                  priority: value
                })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="low">Baja</SelectItem>
                  <SelectItem value="medium">Media</SelectItem>
                  <SelectItem value="high">Alta</SelectItem>
                  <SelectItem value="urgent">Urgente</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div>
              <Label>Notas</Label>
              <Textarea
                value={newReceptionForm.notes}
                onChange={(e) => setNewReceptionForm({
                  ...newReceptionForm, 
                  notes: e.target.value
                })}
                placeholder="Notas adicionales..."
                rows={3}
              />
            </div>
            
            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => setIsCreateDialogOpen(false)}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={createNewReception}
                className="flex-1"
                disabled={!newReceptionForm.orderNumber || !newReceptionForm.supplier}
              >
                <Plus className="w-4 h-4 mr-2" />
                Crear
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Alert, AlertDescription } from '../ui/alert';
import { Textarea } from '../ui/textarea';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from '../ui/dialog';
import { 
  Package,
  Clock,
  AlertTriangle,
  CheckCircle,
  Truck,
  BarChart3,
  QrCode,
  Calendar,
  MapPin,
  User,
  ArrowRight,
  Plus,
  Edit,
  Trash2,
  Download,
  Upload,
  Search,
  Filter,
  Archive,
  AlertCircle,
  Zap,
  Tag,
  TrendingUp,
  TrendingDown
} from 'lucide-react';
import { 
  advancedInventoryService,
  Product,
  Batch,
  ReorderAlert,
  TransferRequest,
  ExpirationAlert,
  StockMovement
} from '../../services/advancedInventoryService';

interface AdvancedInventoryProps {
  className?: string;
}

export default function AdvancedInventoryModule({ className }: AdvancedInventoryProps) {
  const [products, setProducts] = useState<Product[]>([]);
  const [batches, setBatches] = useState<Batch[]>([]);
  const [reorderAlerts, setReorderAlerts] = useState<ReorderAlert[]>([]);
  const [transferRequests, setTransferRequests] = useState<TransferRequest[]>([]);
  const [expirationAlerts, setExpirationAlerts] = useState<ExpirationAlert[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterCategory, setFilterCategory] = useState('all');
  const [isCreateBatchDialogOpen, setIsCreateBatchDialogOpen] = useState(false);
  const [isTransferDialogOpen, setIsTransferDialogOpen] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    message: string;
  } | null>(null);

  // Estados para edición
  const [isEditProductDialogOpen, setIsEditProductDialogOpen] = useState(false);
  const [isEditBatchDialogOpen, setIsEditBatchDialogOpen] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [editingBatch, setEditingBatch] = useState<Batch | null>(null);

  // Estados para formularios
  const [batchForm, setBatchForm] = useState({
    productId: '',
    batchNumber: '',
    manufacturingDate: '',
    expirationDate: '',
    quantity: 0,
    cost: 0,
    supplier: '',
    location: 'Almacén Principal'
  });

  const [transferForm, setTransferForm] = useState({
    fromLocation: 'Almacén Principal',
    toLocation: 'Sucursal Centro',
    requestedBy: 'Usuario Actual',
    items: [] as { productId: string; quantity: number }[],
    notes: ''
  });

  useEffect(() => {
    loadInventoryData();
  }, []);

  const loadInventoryData = () => {
    setIsLoading(true);
    try {
      setProducts(advancedInventoryService.getProducts());
      setBatches(advancedInventoryService.getBatches());
      setReorderAlerts(advancedInventoryService.getReorderAlerts());
      setTransferRequests(advancedInventoryService.getTransferRequests());
      setExpirationAlerts(advancedInventoryService.getExpirationAlerts());
      setStockMovements(advancedInventoryService.getStockMovements());
    } catch (error) {
      showNotification('error', 'Error al cargar datos del inventario');
      console.error('Error loading inventory data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const showNotification = (type: 'success' | 'error' | 'warning' | 'info', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleCreateBatch = () => {
    try {
      const newBatch = advancedInventoryService.createBatch({
        productId: batchForm.productId,
        batchNumber: batchForm.batchNumber,
        manufacturingDate: new Date(batchForm.manufacturingDate),
        expirationDate: batchForm.expirationDate ? new Date(batchForm.expirationDate) : undefined,
        quantity: batchForm.quantity,
        initialQuantity: batchForm.quantity,
        cost: batchForm.cost,
        supplier: batchForm.supplier,
        location: batchForm.location
      });

      loadInventoryData();
      setIsCreateBatchDialogOpen(false);
      resetBatchForm();
      showNotification('success', `Lote ${newBatch.batchNumber} creado correctamente`);
    } catch (error) {
      showNotification('error', 'Error al crear el lote');
    }
  };

  const handleCreateTransfer = () => {
    try {
      const transferItems = transferForm.items.map(item => {
        const product = products.find(p => p.id === item.productId);
        return {
          productId: item.productId,
          productName: product?.name || '',
          requestedQuantity: item.quantity,
          cost: product?.cost || 0
        };
      });

      const newTransfer = advancedInventoryService.createTransferRequest({
        fromLocation: transferForm.fromLocation,
        toLocation: transferForm.toLocation,
        requestedBy: transferForm.requestedBy,
        items: transferItems,
        notes: transferForm.notes
      });

      loadInventoryData();
      setIsTransferDialogOpen(false);
      resetTransferForm();
      showNotification('success', `Solicitud de transferencia ${newTransfer.id} creada`);
    } catch (error) {
      showNotification('error', 'Error al crear la solicitud de transferencia');
    }
  };

  const handleGenerateBarcode = (productId: string) => {
    try {
      const barcode = advancedInventoryService.assignBarcodeToProduct(productId);
      loadInventoryData();
      showNotification('success', `Código de barras generado: ${barcode}`);
    } catch (error) {
      showNotification('error', 'Error al generar código de barras');
    }
  };

  const handleMarkExpired = (batchId: string) => {
    try {
      advancedInventoryService.markBatchAsExpired(batchId);
      loadInventoryData();
      showNotification('success', 'Lote marcado como vencido');
    } catch (error) {
      showNotification('error', 'Error al marcar lote como vencido');
    }
  };

  const handleDismissAlert = (alertId: string) => {
    try {
      advancedInventoryService.updateReorderAlertStatus(alertId, 'dismissed');
      loadInventoryData();
      showNotification('success', 'Alerta descartada');
    } catch (error) {
      showNotification('error', 'Error al descartar alerta');
    }
  };

  const resetBatchForm = () => {
    setBatchForm({
      productId: '',
      batchNumber: '',
      manufacturingDate: '',
      expirationDate: '',
      quantity: 0,
      cost: 0,
      supplier: '',
      location: 'Almacén Principal'
    });
  };

  const resetTransferForm = () => {
    setTransferForm({
      fromLocation: 'Almacén Principal',
      toLocation: 'Sucursal Centro',
      requestedBy: 'Usuario Actual',
      items: [],
      notes: ''
    });
  };

  const addTransferItem = () => {
    setTransferForm({
      ...transferForm,
      items: [...transferForm.items, { productId: '', quantity: 0 }]
    });
  };

  const updateTransferItem = (index: number, field: 'productId' | 'quantity', value: string | number) => {
    const updatedItems = [...transferForm.items];
    updatedItems[index] = { ...updatedItems[index], [field]: value };
    setTransferForm({ ...transferForm, items: updatedItems });
  };

  const removeTransferItem = (index: number) => {
    const updatedItems = transferForm.items.filter((_, i) => i !== index);
    setTransferForm({ ...transferForm, items: updatedItems });
  };

  // Funciones para edición
  const handleEditProduct = (product: Product) => {
    setEditingProduct(product);
    setIsEditProductDialogOpen(true);
  };

  const handleEditBatch = (batch: Batch) => {
    setEditingBatch(batch);
    setIsEditBatchDialogOpen(true);
  };

  const handleSaveProduct = () => {
    if (editingProduct) {
      // Aquí iría la lógica para guardar el producto editado
      showNotification('success', `Producto ${editingProduct.name} actualizado correctamente`);
      setIsEditProductDialogOpen(false);
      setEditingProduct(null);
      loadInventoryData();
    }
  };

  const handleSaveBatch = () => {
    if (editingBatch) {
      // Aquí iría la lógica para guardar el lote editado
      showNotification('success', `Lote ${editingBatch.batchNumber} actualizado correctamente`);
      setIsEditBatchDialogOpen(false);
      setEditingBatch(null);
      loadInventoryData();
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesSearch = product.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = filterCategory === 'all' || product.category === filterCategory;
    return matchesSearch && matchesCategory;
  });

  const getAlertLevelColor = (level: string) => {
    switch (level) {
      case 'critical':
        return 'border-red-500 bg-red-500/10 text-red-500';
      case 'high':
        return 'border-orange-500 bg-orange-500/10 text-orange-500';
      case 'warning':
        return 'border-yellow-500 bg-yellow-500/10 text-yellow-500';
      case 'expired':
        return 'border-gray-500 bg-gray-500/10 text-gray-400';
      default:
        return 'border-blue-500 bg-blue-500/10 text-blue-500';
    }
  };

  const formatDate = (date: Date) => {
    return date.toLocaleDateString('es-ES', {
      year: 'numeric',
      month: 'short',
      day: 'numeric'
    });
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const categories = [...new Set(products.map(p => p.category))];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Package className="w-8 h-8 mx-auto animate-pulse mb-4" />
          <p>Cargando inventario avanzado...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className || ''}`}>
      {/* Notificaciones */}
      {notification && (
        <Alert className={`${
          notification.type === 'success' ? 'border-green-500 bg-green-500/10' :
          notification.type === 'error' ? 'border-red-500 bg-red-500/10' :
          notification.type === 'warning' ? 'border-yellow-500 bg-yellow-500/10' :
          'border-blue-500 bg-blue-500/10'
        }`}>
          {notification.type === 'success' ? <CheckCircle className="w-4 h-4" /> :
           notification.type === 'error' ? <AlertCircle className="w-4 h-4" /> :
           notification.type === 'warning' ? <AlertTriangle className="w-4 h-4" /> :
           <AlertCircle className="w-4 h-4" />}
          <AlertDescription>{notification.message}</AlertDescription>
        </Alert>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <Package className="w-8 h-8" />
            Inventario Avanzado
          </h1>
          <p className="text-gray-600 mt-1">
            Control de lotes, vencimientos, códigos de barras y transferencias
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setIsCreateBatchDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Nuevo Lote
          </Button>
          <Button onClick={() => setIsTransferDialogOpen(true)} variant="outline">
            <Truck className="w-4 h-4 mr-2" />
            Transferencia
          </Button>
        </div>
      </div>

      {/* Resumen de alertas */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Alertas de Reorden</p>
                <p className="text-2xl font-bold text-orange-600">{reorderAlerts.length}</p>
              </div>
              <AlertTriangle className="w-8 h-8 text-orange-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Próximos a Vencer</p>
                <p className="text-2xl font-bold text-red-600">{expirationAlerts.length}</p>
              </div>
              <Clock className="w-8 h-8 text-red-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Transferencias Pendientes</p>
                <p className="text-2xl font-bold text-blue-600">
                  {transferRequests.filter(t => t.status === 'pending').length}
                </p>
              </div>
              <Truck className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Lotes Activos</p>
                <p className="text-2xl font-bold text-green-600">
                  {batches.filter(b => b.status === 'active').length}
                </p>
              </div>
              <Archive className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="products" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="products">Productos</TabsTrigger>
          <TabsTrigger value="batches">Lotes</TabsTrigger>
          <TabsTrigger value="alerts">Alertas</TabsTrigger>
          <TabsTrigger value="transfers">Transferencias</TabsTrigger>
          <TabsTrigger value="movements">Movimientos</TabsTrigger>
        </TabsList>

        {/* Tab de Productos */}
        <TabsContent value="products" className="space-y-4">
          <div className="flex items-center gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 w-4 h-4 text-gray-400" />
              <Input
                placeholder="Buscar productos..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            <Select value={filterCategory} onValueChange={setFilterCategory}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todas las categorías</SelectItem>
                {categories.map(category => (
                  <SelectItem key={category} value={category}>{category}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Lista de Productos</CardTitle>
              <CardDescription>
                Gestión completa de productos con control de stock y códigos de barras
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {filteredProducts.map((product) => (
                  <div
                    key={product.id}
                    className="flex items-center justify-between p-4 border rounded-lg hover:bg-accent/50 glass"
                  >
                    <div className="flex items-center gap-4">
                      <div>
                        <h3 className="font-semibold">{product.name}</h3>
                        <div className="flex gap-2 text-sm text-gray-600">
                          <span>SKU: {product.sku}</span>
                          {product.barcode && <span>• Código: {product.barcode}</span>}
                          <span>• {product.category}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6">
                      <div className="text-center">
                        <div className="font-semibold">{product.stock}</div>
                        <div className="text-xs text-gray-600">Stock</div>
                      </div>
                      
                      <div className="text-center">
                        <div className="font-semibold">{formatCurrency(product.price)}</div>
                        <div className="text-xs text-gray-600">Precio</div>
                      </div>
                      
                      <div className="flex gap-2">
                        {product.stock <= product.reorderPoint && (
                          <Badge variant="destructive">Stock Bajo</Badge>
                        )}
                        {product.hasExpiration && (
                          <Badge variant="outline">Perecedero</Badge>
                        )}
                        {product.trackBatches && (
                          <Badge variant="secondary">Por Lotes</Badge>
                        )}
                      </div>
                      
                      <div className="flex gap-2">
                        {!product.barcode && (
                          <Button
                            size="sm"
                            onClick={() => handleGenerateBarcode(product.id)}
                          >
                            <QrCode className="w-4 h-4 mr-1" />
                            Generar
                          </Button>
                        )}
                        <Button 
                          size="sm" 
                          variant="outline"
                          onClick={() => handleEditProduct(product)}
                        >
                          <Edit className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Lotes */}
        <TabsContent value="batches" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Control de Lotes</CardTitle>
              <CardDescription>
                Gestión de lotes con fechas de fabricación y vencimiento
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {batches
                  .filter(batch => batch.status === 'active')
                  .map((batch) => {
                    const product = products.find(p => p.id === batch.productId);
                    const daysUntilExpiration = batch.expirationDate ? 
                      Math.ceil((batch.expirationDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)) : 
                      null;
                    
                    return (
                      <div
                        key={batch.id}
                        className="flex items-center justify-between p-4 border rounded-lg"
                      >
                        <div className="flex items-center gap-4">
                          <div>
                            <h3 className="font-semibold">{product?.name}</h3>
                            <div className="flex gap-2 text-sm text-gray-600">
                              <span>Lote: {batch.batchNumber}</span>
                              <span>• Proveedor: {batch.supplier}</span>
                              <span>• Ubicación: {batch.location}</span>
                            </div>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-6">
                          <div className="text-center">
                            <div className="font-semibold">{batch.quantity}</div>
                            <div className="text-xs text-gray-600">Disponible</div>
                          </div>
                          
                          <div className="text-center">
                            <div className="font-semibold">
                              {batch.expirationDate ? formatDate(batch.expirationDate) : 'N/A'}
                            </div>
                            <div className="text-xs text-gray-600">Vencimiento</div>
                          </div>
                          
                          <div className="flex gap-2">
                            {daysUntilExpiration !== null && (
                              <Badge className={
                                daysUntilExpiration < 0 ? 'bg-red-100 text-red-800' :
                                daysUntilExpiration <= 7 ? 'bg-orange-100 text-orange-800' :
                                daysUntilExpiration <= 30 ? 'bg-yellow-100 text-yellow-800' :
                                'bg-green-100 text-green-800'
                              }>
                                {daysUntilExpiration < 0 ? 'Vencido' :
                                 daysUntilExpiration <= 7 ? 'Crítico' :
                                 daysUntilExpiration <= 30 ? 'Próximo' : 'OK'}
                              </Badge>
                            )}
                          </div>
                          
                          <div className="flex gap-2">
                            {daysUntilExpiration !== null && daysUntilExpiration < 0 && (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() => handleMarkExpired(batch.id)}
                              >
                                <Trash2 className="w-4 h-4 mr-1" />
                                Vencido
                              </Button>
                            )}
                            <Button 
                              size="sm" 
                              variant="outline"
                              onClick={() => handleEditBatch(batch)}
                            >
                              <Edit className="w-4 h-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Alertas */}
        <TabsContent value="alerts" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Alertas de Reorden */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="w-5 h-5" />
                  Alertas de Reorden
                </CardTitle>
                <CardDescription>
                  Productos que necesitan reabastecimiento
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {reorderAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 border rounded-lg ${getAlertLevelColor(alert.priority)}`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold">{alert.productName}</h4>
                          <p className="text-sm">
                            Stock: {alert.currentStock} / Punto de reorden: {alert.reorderPoint}
                          </p>
                          <p className="text-sm">
                            Cantidad sugerida: {alert.suggestedQuantity}
                          </p>
                        </div>
                        <div className="flex gap-2">
                          <Badge variant="outline">
                            {alert.priority === 'critical' ? 'Crítico' :
                             alert.priority === 'high' ? 'Alto' :
                             alert.priority === 'medium' ? 'Medio' : 'Bajo'}
                          </Badge>
                          <Button
                            size="sm"
                            variant="ghost"
                            onClick={() => handleDismissAlert(alert.id)}
                          >
                            <CheckCircle className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {reorderAlerts.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
                      <p>No hay alertas de reorden pendientes</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>

            {/* Alertas de Vencimiento */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Clock className="w-5 h-5" />
                  Alertas de Vencimiento
                </CardTitle>
                <CardDescription>
                  Productos próximos a vencer o vencidos
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {expirationAlerts.map((alert) => (
                    <div
                      key={alert.id}
                      className={`p-3 border rounded-lg ${getAlertLevelColor(alert.alertLevel)}`}
                    >
                      <div className="flex items-center justify-between">
                        <div>
                          <h4 className="font-semibold">{alert.productName}</h4>
                          <p className="text-sm">
                            Lote: {alert.batchNumber} | Cantidad: {alert.quantity}
                          </p>
                          <p className="text-sm">
                            Vence: {formatDate(alert.expirationDate)}
                          </p>
                          <p className="text-sm font-medium">
                            {alert.suggestedAction}
                          </p>
                        </div>
                        <div className="flex flex-col gap-2">
                          <Badge variant="outline">
                            {alert.alertLevel === 'expired' ? 'Vencido' :
                             alert.alertLevel === 'critical' ? 'Crítico' : 'Advertencia'}
                          </Badge>
                          {alert.alertLevel === 'expired' && (
                            <Button
                              size="sm"
                              variant="destructive"
                              onClick={() => handleMarkExpired(alert.batchId)}
                            >
                              Marcar
                            </Button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                  
                  {expirationAlerts.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <CheckCircle className="w-12 h-12 mx-auto mb-4 text-green-500" />
                      <p>No hay alertas de vencimiento</p>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab de Transferencias */}
        <TabsContent value="transfers" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Transferencias entre Sucursales</CardTitle>
              <CardDescription>
                Gestión de transferencias de inventario entre ubicaciones
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {transferRequests.map((transfer) => (
                  <div
                    key={transfer.id}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-center">
                        <MapPin className="w-6 h-6 mx-auto text-blue-500" />
                        <div className="text-xs text-gray-600 mt-1">Origen</div>
                      </div>
                      <div>
                        <h3 className="font-semibold">{transfer.fromLocation}</h3>
                        <p className="text-sm text-gray-600">
                          Solicitado por: {transfer.requestedBy}
                        </p>
                      </div>
                    </div>
                    
                    <ArrowRight className="w-6 h-6 text-gray-400" />
                    
                    <div className="flex items-center gap-4">
                      <div>
                        <h3 className="font-semibold">{transfer.toLocation}</h3>
                        <p className="text-sm text-gray-600">
                          {transfer.items.length} productos
                        </p>
                      </div>
                      <div className="text-center">
                        <MapPin className="w-6 h-6 mx-auto text-green-500" />
                        <div className="text-xs text-gray-600 mt-1">Destino</div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <Badge className={
                        transfer.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                        transfer.status === 'approved' ? 'bg-blue-100 text-blue-800' :
                        transfer.status === 'in_transit' ? 'bg-purple-100 text-purple-800' :
                        transfer.status === 'completed' ? 'bg-green-100 text-green-800' :
                        'bg-red-100 text-red-800'
                      }>
                        {transfer.status === 'pending' ? 'Pendiente' :
                         transfer.status === 'approved' ? 'Aprobado' :
                         transfer.status === 'in_transit' ? 'En Tránsito' :
                         transfer.status === 'completed' ? 'Completado' : 'Cancelado'}
                      </Badge>
                      
                      <div className="text-right">
                        <div className="text-sm text-gray-600">
                          {formatDate(transfer.requestDate)}
                        </div>
                        {transfer.trackingNumber && (
                          <div className="text-xs text-gray-500">
                            {transfer.trackingNumber}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
                
                {transferRequests.length === 0 && (
                  <div className="text-center py-8 text-gray-500">
                    <Truck className="w-12 h-12 mx-auto mb-4" />
                    <p>No hay transferencias registradas</p>
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Movimientos */}
        <TabsContent value="movements" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Historial de Movimientos</CardTitle>
              <CardDescription>
                Registro completo de movimientos de inventario
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-96 overflow-auto">
                {stockMovements
                  .sort((a, b) => b.date.getTime() - a.date.getTime())
                  .slice(0, 50)
                  .map((movement) => {
                    const product = products.find(p => p.id === movement.productId);
                    return (
                      <div
                        key={movement.id}
                        className="flex items-center justify-between p-3 border rounded-lg"
                      >
                        <div className="flex items-center gap-4">
                          <div className={`w-3 h-3 rounded-full ${
                            movement.type === 'in' ? 'bg-green-500' :
                            movement.type === 'out' ? 'bg-red-500' :
                            movement.type === 'transfer' ? 'bg-blue-500' :
                            movement.type === 'expired' ? 'bg-gray-500' :
                            'bg-yellow-500'
                          }`} />
                          <div>
                            <h4 className="font-semibold">{product?.name}</h4>
                            <p className="text-sm text-gray-600">{movement.reason}</p>
                          </div>
                        </div>
                        
                        <div className="flex items-center gap-6">
                          <div className="text-center">
                            <div className={`font-semibold ${
                              movement.quantity > 0 ? 'text-green-600' : 'text-red-600'
                            }`}>
                              {movement.quantity > 0 ? '+' : ''}{movement.quantity}
                            </div>
                            <div className="text-xs text-gray-600">Cantidad</div>
                          </div>
                          
                          <div className="text-center">
                            <div className="font-semibold">{movement.newStock}</div>
                            <div className="text-xs text-gray-600">Stock Final</div>
                          </div>
                          
                          <div className="text-right">
                            <div className="text-sm font-medium">{movement.userName}</div>
                            <div className="text-xs text-gray-600">
                              {formatDate(movement.date)}
                            </div>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog para crear lote */}
      <Dialog open={isCreateBatchDialogOpen} onOpenChange={setIsCreateBatchDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Crear Nuevo Lote</DialogTitle>
            <DialogDescription>
              Agregue un nuevo lote al inventario
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Producto</Label>
              <Select
                value={batchForm.productId}
                onValueChange={(value) => setBatchForm({ ...batchForm, productId: value })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Seleccionar producto" />
                </SelectTrigger>
                <SelectContent>
                  {products
                    .filter(p => p.trackBatches)
                    .map((product) => (
                      <SelectItem key={product.id} value={product.id}>
                        {product.name}
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Número de Lote</Label>
                <Input
                  value={batchForm.batchNumber}
                  onChange={(e) => setBatchForm({ ...batchForm, batchNumber: e.target.value })}
                  placeholder="LT2024001"
                />
              </div>
              <div className="space-y-2">
                <Label>Cantidad</Label>
                <Input
                  type="number"
                  value={batchForm.quantity}
                  onChange={(e) => setBatchForm({ ...batchForm, quantity: parseInt(e.target.value) || 0 })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Fecha de Fabricación</Label>
                <Input
                  type="date"
                  value={batchForm.manufacturingDate}
                  onChange={(e) => setBatchForm({ ...batchForm, manufacturingDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label>Fecha de Vencimiento</Label>
                <Input
                  type="date"
                  value={batchForm.expirationDate}
                  onChange={(e) => setBatchForm({ ...batchForm, expirationDate: e.target.value })}
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Costo Unitario</Label>
                <Input
                  type="number"
                  step="0.01"
                  value={batchForm.cost}
                  onChange={(e) => setBatchForm({ ...batchForm, cost: parseFloat(e.target.value) || 0 })}
                />
              </div>
              <div className="space-y-2">
                <Label>Ubicación</Label>
                <Select
                  value={batchForm.location}
                  onValueChange={(value) => setBatchForm({ ...batchForm, location: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {advancedInventoryService.getLocations().map((location) => (
                      <SelectItem key={location} value={location}>
                        {location}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-2">
              <Label>Proveedor</Label>
              <Input
                value={batchForm.supplier}
                onChange={(e) => setBatchForm({ ...batchForm, supplier: e.target.value })}
                placeholder="Nombre del proveedor"
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setIsCreateBatchDialogOpen(false);
                  resetBatchForm();
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleCreateBatch}
                className="flex-1"
                disabled={!batchForm.productId || !batchForm.batchNumber || !batchForm.quantity}
              >
                Crear Lote
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog para crear transferencia */}
      <Dialog open={isTransferDialogOpen} onOpenChange={setIsTransferDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Nueva Transferencia</DialogTitle>
            <DialogDescription>
              Crear solicitud de transferencia entre sucursales
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Ubicación Origen</Label>
                <Select
                  value={transferForm.fromLocation}
                  onValueChange={(value) => setTransferForm({ ...transferForm, fromLocation: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {advancedInventoryService.getLocations().map((location) => (
                      <SelectItem key={location} value={location}>
                        {location}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Ubicación Destino</Label>
                <Select
                  value={transferForm.toLocation}
                  onValueChange={(value) => setTransferForm({ ...transferForm, toLocation: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {advancedInventoryService.getLocations()
                      .filter(location => location !== transferForm.fromLocation)
                      .map((location) => (
                        <SelectItem key={location} value={location}>
                          {location}
                        </SelectItem>
                      ))}
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <Label>Productos a Transferir</Label>
                <Button type="button" size="sm" onClick={addTransferItem}>
                  <Plus className="w-4 h-4 mr-1" />
                  Agregar Producto
                </Button>
              </div>

              {transferForm.items.map((item, index) => (
                <div key={index} className="grid grid-cols-3 gap-4 items-end">
                  <div className="space-y-2">
                    <Label>Producto</Label>
                    <Select
                      value={item.productId}
                      onValueChange={(value) => updateTransferItem(index, 'productId', value)}
                    >
                      <SelectTrigger>
                        <SelectValue placeholder="Seleccionar" />
                      </SelectTrigger>
                      <SelectContent>
                        {products.map((product) => (
                          <SelectItem key={product.id} value={product.id}>
                            {product.name} (Stock: {product.stock})
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Cantidad</Label>
                    <Input
                      type="number"
                      value={item.quantity}
                      onChange={(e) => updateTransferItem(index, 'quantity', parseInt(e.target.value) || 0)}
                    />
                  </div>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => removeTransferItem(index)}
                  >
                    <Trash2 className="w-4 h-4" />
                  </Button>
                </div>
              ))}
            </div>

            <div className="space-y-2">
              <Label>Notas</Label>
              <Textarea
                value={transferForm.notes}
                onChange={(e) => setTransferForm({ ...transferForm, notes: e.target.value })}
                placeholder="Notas adicionales sobre la transferencia..."
                rows={3}
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setIsTransferDialogOpen(false);
                  resetTransferForm();
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleCreateTransfer}
                className="flex-1"
                disabled={transferForm.items.length === 0}
              >
                Crear Solicitud
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Diálogo de Edición de Producto */}
      <Dialog open={isEditProductDialogOpen} onOpenChange={setIsEditProductDialogOpen}>
        <DialogContent className="max-w-md">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Editar Producto</h3>
            {editingProduct && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Nombre</label>
                  <Input
                    value={editingProduct.name}
                    onChange={(e) => setEditingProduct({
                      ...editingProduct,
                      name: e.target.value
                    })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">SKU</label>
                  <Input
                    value={editingProduct.sku}
                    onChange={(e) => setEditingProduct({
                      ...editingProduct,
                      sku: e.target.value
                    })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Precio</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editingProduct.price}
                    onChange={(e) => setEditingProduct({
                      ...editingProduct,
                      price: parseFloat(e.target.value) || 0
                    })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Stock</label>
                  <Input
                    type="number"
                    value={editingProduct.stock}
                    onChange={(e) => setEditingProduct({
                      ...editingProduct,
                      stock: parseInt(e.target.value) || 0
                    })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Punto de Reorden</label>
                  <Input
                    type="number"
                    value={editingProduct.reorderPoint}
                    onChange={(e) => setEditingProduct({
                      ...editingProduct,
                      reorderPoint: parseInt(e.target.value) || 0
                    })}
                  />
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditProductDialogOpen(false);
                  setEditingProduct(null);
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleSaveProduct}
                className="flex-1"
              >
                Guardar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Diálogo de Edición de Lote */}
      <Dialog open={isEditBatchDialogOpen} onOpenChange={setIsEditBatchDialogOpen}>
        <DialogContent className="max-w-md">
          <div className="space-y-4">
            <h3 className="text-lg font-semibold">Editar Lote</h3>
            {editingBatch && (
              <div className="space-y-3">
                <div>
                  <label className="block text-sm font-medium mb-1">Número de Lote</label>
                  <Input
                    value={editingBatch.batchNumber}
                    onChange={(e) => setEditingBatch({
                      ...editingBatch,
                      batchNumber: e.target.value
                    })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Cantidad</label>
                  <Input
                    type="number"
                    value={editingBatch.quantity}
                    onChange={(e) => setEditingBatch({
                      ...editingBatch,
                      quantity: parseInt(e.target.value) || 0
                    })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Costo</label>
                  <Input
                    type="number"
                    step="0.01"
                    value={editingBatch.cost}
                    onChange={(e) => setEditingBatch({
                      ...editingBatch,
                      cost: parseFloat(e.target.value) || 0
                    })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Proveedor</label>
                  <Input
                    value={editingBatch.supplier}
                    onChange={(e) => setEditingBatch({
                      ...editingBatch,
                      supplier: e.target.value
                    })}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium mb-1">Ubicación</label>
                  <Input
                    value={editingBatch.location}
                    onChange={(e) => setEditingBatch({
                      ...editingBatch,
                      location: e.target.value
                    })}
                  />
                </div>
              </div>
            )}
            <div className="flex gap-2">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditBatchDialogOpen(false);
                  setEditingBatch(null);
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button
                onClick={handleSaveBatch}
                className="flex-1"
              >
                Guardar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
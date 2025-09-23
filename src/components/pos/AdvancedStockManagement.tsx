import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  AlertTriangle,
  Package,
  TrendingUp,
  TrendingDown,
  Clock,
  RefreshCw,
  Bell,
  CheckCircle,
  XCircle,
  Calendar,
  BarChart3,
  Settings,
  Plus,
  Edit,
  Eye,
  Archive
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { 
  Product, 
  InventoryAlert, 
  StockMovement, 
  StockAdjustment, 
  StockReservation,
  ProductBatch
} from "@/types/inventory";

interface StockManagementProps {
  products: Product[];
  onUpdateProduct: (productId: string, updates: Partial<Product>) => void;
  onCreateAlert: (alert: Omit<InventoryAlert, 'id' | 'createdAt'>) => void;
}

export function AdvancedStockManagement({ 
  products, 
  onUpdateProduct, 
  onCreateAlert 
}: StockManagementProps) {
  const [alerts, setAlerts] = useState<InventoryAlert[]>([]);
  const [stockMovements, setStockMovements] = useState<StockMovement[]>([]);
  const [adjustments, setAdjustments] = useState<StockAdjustment[]>([]);
  const [reservations, setReservations] = useState<StockReservation[]>([]);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [adjustmentDialog, setAdjustmentDialog] = useState(false);
  const [reservationDialog, setReservationDialog] = useState(false);
  const { toast } = useToast();

  // Generar alertas automáticamente
  useEffect(() => {
    const newAlerts: InventoryAlert[] = [];
    
    products.forEach(product => {
      // Stock bajo
      if (product.stock <= product.minStock && product.trackStock) {
        newAlerts.push({
          id: `low-stock-${product.id}`,
          type: 'low_stock',
          productId: product.id,
          message: `${product.name} tiene stock bajo (${product.stock} unidades)`,
          priority: product.stock === 0 ? 'critical' : 'high',
          isRead: false,
          isResolved: false,
          createdAt: new Date()
        });
      }

      // Stock negativo
      if (product.stock < 0) {
        newAlerts.push({
          id: `negative-stock-${product.id}`,
          type: 'negative_stock',
          productId: product.id,
          message: `${product.name} tiene stock negativo (${product.stock} unidades)`,
          priority: 'critical',
          isRead: false,
          isResolved: false,
          createdAt: new Date()
        });
      }

      // Sobrestock
      if (product.maxStock && product.stock > product.maxStock) {
        newAlerts.push({
          id: `overstock-${product.id}`,
          type: 'overstock',
          productId: product.id,
          message: `${product.name} tiene sobrestock (${product.stock}/${product.maxStock})`,
          priority: 'medium',
          isRead: false,
          isResolved: false,
          createdAt: new Date()
        });
      }

      // Productos próximos a vencer
      if (product.trackBatches) {
        product.batches.forEach(batch => {
          if (batch.expirationDate) {
            const daysToExpire = Math.floor(
              (batch.expirationDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
            );
            
            if (daysToExpire <= 7 && daysToExpire >= 0) {
              newAlerts.push({
                id: `expiring-${batch.id}`,
                type: 'expiring_soon',
                productId: product.id,
                batchId: batch.id,
                message: `Lote ${batch.batchNumber} de ${product.name} vence en ${daysToExpire} días`,
                priority: daysToExpire <= 3 ? 'high' : 'medium',
                isRead: false,
                isResolved: false,
                createdAt: new Date()
              });
            }
          }
        });
      }
    });

    setAlerts(newAlerts);
  }, [products]);

  const handleStockAdjustment = (adjustment: Omit<StockAdjustment, 'id' | 'createdAt'>) => {
    const newAdjustment: StockAdjustment = {
      ...adjustment,
      id: `adj-${Date.now()}`,
      createdAt: new Date()
    };

    setAdjustments([newAdjustment, ...adjustments]);
    
    // Actualizar stock del producto
    if (selectedProduct) {
      const newStock = adjustment.quantityAfter;
      onUpdateProduct(selectedProduct.id, { 
        stock: newStock,
        availableStock: newStock - (selectedProduct.reservedStock || 0)
      });

      // Crear movimiento de inventario
      const movement: StockMovement = {
        id: `mov-${Date.now()}`,
        productId: selectedProduct.id,
        type: 'adjustment',
        quantity: adjustment.adjustmentQuantity,
        reason: adjustment.reason,
        userId: 'current-user',
        notes: adjustment.notes,
        createdAt: new Date()
      };
      
      setStockMovements([movement, ...stockMovements]);
    }

    toast({
      title: "Ajuste realizado",
      description: "El stock ha sido ajustado correctamente"
    });
  };

  const handleCreateReservation = (reservation: Omit<StockReservation, 'id' | 'createdAt' | 'updatedAt'>) => {
    const newReservation: StockReservation = {
      ...reservation,
      id: `res-${Date.now()}`,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    setReservations([newReservation, ...reservations]);

    // Actualizar stock reservado del producto
    if (selectedProduct) {
      const newReservedStock = (selectedProduct.reservedStock || 0) + reservation.quantity;
      const newAvailableStock = selectedProduct.stock - newReservedStock;
      
      onUpdateProduct(selectedProduct.id, {
        reservedStock: newReservedStock,
        availableStock: newAvailableStock
      });
    }

    toast({
      title: "Reserva creada",
      description: "El stock ha sido reservado correctamente"
    });
  };

  const StockAdjustmentForm = () => {
    const [formData, setFormData] = useState({
      adjustmentType: 'count' as StockAdjustment['adjustmentType'],
      quantityAfter: selectedProduct?.stock || 0,
      reason: '',
      notes: ''
    });

    const quantityBefore = selectedProduct?.stock || 0;
    const adjustmentQuantity = formData.quantityAfter - quantityBefore;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Stock Actual</Label>
            <Input value={quantityBefore} disabled />
          </div>
          <div>
            <Label>Nuevo Stock</Label>
            <Input
              type="number"
              value={formData.quantityAfter}
              onChange={(e) => setFormData({
                ...formData,
                quantityAfter: parseInt(e.target.value) || 0
              })}
            />
          </div>
        </div>

        <div>
          <Label>Tipo de Ajuste</Label>
          <Select
            value={formData.adjustmentType}
            onValueChange={(value: StockAdjustment['adjustmentType']) => 
              setFormData({ ...formData, adjustmentType: value })
            }
          >
            <SelectTrigger>
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="count">Conteo Físico</SelectItem>
              <SelectItem value="damage">Producto Dañado</SelectItem>
              <SelectItem value="theft">Robo/Pérdida</SelectItem>
              <SelectItem value="return">Devolución</SelectItem>
              <SelectItem value="promotion">Promoción/Regalo</SelectItem>
              <SelectItem value="other">Otro</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div>
          <Label>Razón</Label>
          <Input
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            placeholder="Describe la razón del ajuste"
            required
          />
        </div>

        <div>
          <Label>Notas Adicionales</Label>
          <Textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Información adicional sobre el ajuste"
          />
        </div>

        <div className="p-4 bg-muted rounded-lg">
          <div className="flex items-center justify-between">
            <span>Diferencia:</span>
            <Badge variant={adjustmentQuantity >= 0 ? "default" : "destructive"}>
              {adjustmentQuantity >= 0 ? '+' : ''}{adjustmentQuantity} unidades
            </Badge>
          </div>
        </div>

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={() => setAdjustmentDialog(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              if (!formData.reason.trim()) {
                toast({
                  title: "Error",
                  description: "La razón del ajuste es requerida",
                  variant: "destructive"
                });
                return;
              }

              handleStockAdjustment({
                productId: selectedProduct!.id,
                adjustmentType: formData.adjustmentType,
                quantityBefore,
                quantityAfter: formData.quantityAfter,
                adjustmentQuantity,
                reason: formData.reason,
                notes: formData.notes,
                userId: 'current-user'
              });
              
              setAdjustmentDialog(false);
            }}
            className="gradient-primary"
          >
            Confirmar Ajuste
          </Button>
        </div>
      </div>
    );
  };

  const StockReservationForm = () => {
    const [formData, setFormData] = useState({
      quantity: 1,
      reason: '',
      orderId: '',
      customerId: '',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000) // 24 horas por defecto
    });

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Cantidad a Reservar</Label>
            <Input
              type="number"
              min="1"
              max={selectedProduct?.availableStock || 0}
              value={formData.quantity}
              onChange={(e) => setFormData({
                ...formData,
                quantity: parseInt(e.target.value) || 1
              })}
            />
            <div className="text-sm text-muted-foreground">
              Disponible: {selectedProduct?.availableStock || 0} unidades
            </div>
          </div>
          <div>
            <Label>Vence el</Label>
            <Input
              type="datetime-local"
              value={formData.expiresAt.toISOString().slice(0, 16)}
              onChange={(e) => setFormData({
                ...formData,
                expiresAt: new Date(e.target.value)
              })}
            />
          </div>
        </div>

        <div>
          <Label>Razón de la Reserva</Label>
          <Input
            value={formData.reason}
            onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
            placeholder="Ej: Pedido especial, evento, etc."
            required
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>ID de Orden (Opcional)</Label>
            <Input
              value={formData.orderId}
              onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
              placeholder="ORD-12345"
            />
          </div>
          <div>
            <Label>ID de Cliente (Opcional)</Label>
            <Input
              value={formData.customerId}
              onChange={(e) => setFormData({ ...formData, customerId: e.target.value })}
              placeholder="CUST-12345"
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2">
          <Button variant="outline" onClick={() => setReservationDialog(false)}>
            Cancelar
          </Button>
          <Button
            onClick={() => {
              if (!formData.reason.trim()) {
                toast({
                  title: "Error",
                  description: "La razón de la reserva es requerida",
                  variant: "destructive"
                });
                return;
              }

              if (formData.quantity > (selectedProduct?.availableStock || 0)) {
                toast({
                  title: "Error",
                  description: "No hay suficiente stock disponible",
                  variant: "destructive"
                });
                return;
              }

              handleCreateReservation({
                productId: selectedProduct!.id,
                quantity: formData.quantity,
                reason: formData.reason,
                orderId: formData.orderId || undefined,
                customerId: formData.customerId || undefined,
                expiresAt: formData.expiresAt,
                status: 'active',
                createdBy: 'current-user'
              });
              
              setReservationDialog(false);
            }}
            className="gradient-primary"
          >
            Crear Reserva
          </Button>
        </div>
      </div>
    );
  };

  // Estadísticas de alertas
  const alertStats = {
    total: alerts.length,
    critical: alerts.filter(a => a.priority === 'critical').length,
    high: alerts.filter(a => a.priority === 'high').length,
    unread: alerts.filter(a => !a.isRead).length
  };

  return (
    <div className="space-y-6">
      {/* Estadísticas de Alertas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <Bell className="w-4 h-4" />
              </div>
              <div>
                <div className="font-bold text-lg">{alertStats.total}</div>
                <div className="text-sm text-muted-foreground">Total Alertas</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <AlertTriangle className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <div className="font-bold text-lg text-red-500">{alertStats.critical}</div>
                <div className="text-sm text-muted-foreground">Críticas</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <TrendingUp className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <div className="font-bold text-lg text-orange-500">{alertStats.high}</div>
                <div className="text-sm text-muted-foreground">Alta Prioridad</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <Eye className="w-4 h-4 text-blue-500" />
              </div>
              <div>
                <div className="font-bold text-lg text-blue-500">{alertStats.unread}</div>
                <div className="text-sm text-muted-foreground">Sin Leer</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Tabs principales */}
      <Tabs defaultValue="alerts" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="alerts">Alertas</TabsTrigger>
          <TabsTrigger value="adjustments">Ajustes</TabsTrigger>
          <TabsTrigger value="reservations">Reservas</TabsTrigger>
          <TabsTrigger value="movements">Movimientos</TabsTrigger>
        </TabsList>

        <TabsContent value="alerts" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center">
                <AlertTriangle className="w-5 h-5 mr-2" />
                Alertas de Inventario
              </CardTitle>
              <CardDescription>
                Monitoreo automático de stock, vencimientos y anomalías
              </CardDescription>
            </CardHeader>
            <CardContent>
              {alerts.length === 0 ? (
                <div className="text-center py-8">
                  <CheckCircle className="w-16 h-16 mx-auto mb-4 text-green-500" />
                  <h3 className="text-lg font-semibold mb-2">¡Todo en orden!</h3>
                  <p className="text-muted-foreground">
                    No hay alertas de inventario activas
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {alerts.map((alert) => {
                    const product = products.find(p => p.id === alert.productId);
                    const priorityColors = {
                      low: 'border-blue-500/20 bg-blue-500/5',
                      medium: 'border-yellow-500/20 bg-yellow-500/5',
                      high: 'border-orange-500/20 bg-orange-500/5',
                      critical: 'border-red-500/20 bg-red-500/5'
                    };

                    return (
                      <Alert key={alert.id} className={`${priorityColors[alert.priority]} glass`}>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{alert.message}</div>
                            <div className="text-sm text-muted-foreground">
                              {product?.name} • {alert.createdAt.toLocaleString('es-MX')}
                            </div>
                          </div>
                          <div className="flex items-center space-x-2">
                            <Badge 
                              variant={alert.priority === 'critical' ? 'destructive' : 'default'}
                            >
                              {alert.priority}
                            </Badge>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => {
                                setSelectedProduct(product || null);
                                setAdjustmentDialog(true);
                              }}
                            >
                              Resolver
                            </Button>
                          </div>
                        </AlertDescription>
                      </Alert>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="adjustments" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <Edit className="w-5 h-5 mr-2" />
                  Ajustes de Stock
                </div>
                <Dialog open={adjustmentDialog} onOpenChange={setAdjustmentDialog}>
                  <DialogTrigger asChild>
                    <Button className="gradient-primary">
                      <Plus className="w-4 h-4 mr-2" />
                      Nuevo Ajuste
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl glass">
                    <DialogHeader>
                      <DialogTitle>Ajustar Stock</DialogTitle>
                      <DialogDescription>
                        {selectedProduct ? `Ajustando stock de: ${selectedProduct.name}` : 'Selecciona un producto primero'}
                      </DialogDescription>
                    </DialogHeader>
                    {selectedProduct && <StockAdjustmentForm />}
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {adjustments.length === 0 ? (
                <div className="text-center py-8">
                  <Edit className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No hay ajustes registrados</h3>
                  <p className="text-muted-foreground">
                    Los ajustes de stock aparecerán aquí
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {adjustments.map((adjustment) => {
                    const product = products.find(p => p.id === adjustment.productId);
                    return (
                      <div key={adjustment.id} className="flex items-center justify-between p-4 border rounded-lg glass">
                        <div>
                          <div className="font-medium">{product?.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {adjustment.reason} • {adjustment.createdAt.toLocaleString('es-MX')}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-medium">
                            {adjustment.quantityBefore} → {adjustment.quantityAfter}
                          </div>
                          <Badge variant={adjustment.adjustmentQuantity >= 0 ? "default" : "destructive"}>
                            {adjustment.adjustmentQuantity >= 0 ? '+' : ''}{adjustment.adjustmentQuantity}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reservations" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <div className="flex items-center">
                  <Clock className="w-5 h-5 mr-2" />
                  Reservas de Stock
                </div>
                <Dialog open={reservationDialog} onOpenChange={setReservationDialog}>
                  <DialogTrigger asChild>
                    <Button className="gradient-primary">
                      <Plus className="w-4 h-4 mr-2" />
                      Nueva Reserva
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl glass">
                    <DialogHeader>
                      <DialogTitle>Crear Reserva de Stock</DialogTitle>
                      <DialogDescription>
                        {selectedProduct ? `Reservando stock de: ${selectedProduct.name}` : 'Selecciona un producto primero'}
                      </DialogDescription>
                    </DialogHeader>
                    {selectedProduct && <StockReservationForm />}
                  </DialogContent>
                </Dialog>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {reservations.length === 0 ? (
                <div className="text-center py-8">
                  <Clock className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No hay reservas activas</h3>
                  <p className="text-muted-foreground">
                    Las reservas de stock aparecerán aquí
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {reservations.map((reservation) => {
                    const product = products.find(p => p.id === reservation.productId);
                    const isExpired = reservation.expiresAt < new Date();
                    
                    return (
                      <div key={reservation.id} className="flex items-center justify-between p-4 border rounded-lg glass">
                        <div>
                          <div className="font-medium">{product?.name}</div>
                          <div className="text-sm text-muted-foreground">
                            {reservation.reason} • Expira: {reservation.expiresAt.toLocaleString('es-MX')}
                          </div>
                          {reservation.orderId && (
                            <div className="text-sm text-blue-500">
                              Orden: {reservation.orderId}
                            </div>
                          )}
                        </div>
                        <div className="text-right">
                          <div className="font-medium">{reservation.quantity} unidades</div>
                          <Badge variant={isExpired ? "destructive" : "default"}>
                            {reservation.status}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="movements" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center">
                <BarChart3 className="w-5 h-5 mr-2" />
                Movimientos de Inventario
              </CardTitle>
              <CardDescription>
                Historial completo de entradas y salidas de stock
              </CardDescription>
            </CardHeader>
            <CardContent>
              {stockMovements.length === 0 ? (
                <div className="text-center py-8">
                  <BarChart3 className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No hay movimientos registrados</h3>
                  <p className="text-muted-foreground">
                    Los movimientos de inventario aparecerán aquí
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {stockMovements.map((movement) => {
                    const product = products.find(p => p.id === movement.productId);
                    const isInbound = ['in', 'return'].includes(movement.type);
                    
                    return (
                      <div key={movement.id} className="flex items-center justify-between p-4 border rounded-lg glass">
                        <div className="flex items-center">
                          <div className={`p-2 rounded-lg mr-3 ${
                            isInbound ? 'bg-green-500/20' : 'bg-red-500/20'
                          }`}>
                            {isInbound ? (
                              <TrendingUp className="w-4 h-4 text-green-500" />
                            ) : (
                              <TrendingDown className="w-4 h-4 text-red-500" />
                            )}
                          </div>
                          <div>
                            <div className="font-medium">{product?.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {movement.reason} • {movement.createdAt.toLocaleString('es-MX')}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <div className={`font-medium ${
                            isInbound ? 'text-green-500' : 'text-red-500'
                          }`}>
                            {isInbound ? '+' : '-'}{Math.abs(movement.quantity)}
                          </div>
                          <Badge variant="outline">
                            {movement.type}
                          </Badge>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Selector de producto para ajustes/reservas */}
      {!selectedProduct && (adjustmentDialog || reservationDialog) && (
        <Card className="glass">
          <CardHeader>
            <CardTitle>Seleccionar Producto</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid gap-3">
              {products.map(product => (
                <Button
                  key={product.id}
                  variant="outline"
                  className="justify-start h-auto p-4 glass"
                  onClick={() => setSelectedProduct(product)}
                >
                  <div className="text-left">
                    <div className="font-medium">{product.name}</div>
                    <div className="text-sm text-muted-foreground">
                      Stock: {product.stock} • Disponible: {product.availableStock || product.stock}
                    </div>
                  </div>
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
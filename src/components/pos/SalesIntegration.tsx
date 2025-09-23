import React, { useState, useEffect, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Progress } from "@/components/ui/progress";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  RotateCcw,
  AlertTriangle,
  CheckCircle,
  ShoppingCart,
  Package,
  TrendingUp,
  TrendingDown,
  Clock,
  DollarSign,
  Settings,
  RefreshCw,
  BarChart3
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { 
  Product, 
  StockMovement, 
  InventoryAlert
} from "@/types/inventory";

// Interfaces adicionales
interface StockReservation {
  id: string;
  productId: string;
  quantity: number;
  orderId: string;
  reason: string;
  expiresAt: Date;
  status: 'active' | 'expired' | 'cancelled';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

interface SalesIntegrationProps {
  products: Product[];
  onProductUpdate: (productId: string, updates: Partial<Product>) => void;
  onStockMovement: (movement: Omit<StockMovement, 'id' | 'createdAt'>) => void;
  onCreateAlert: (alert: Omit<InventoryAlert, 'id' | 'createdAt'>) => void;
}

interface SaleItem {
  id: string;
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  price: number;
  total: number;
  saleId: string;
  saleDate: Date;
  customerId?: string;
  customerName?: string;
}

interface StockSyncSettings {
  autoSync: boolean;
  syncOnSale: boolean;
  syncOnReturn: boolean;
  reserveStockOnQuote: boolean;
  releaseReservationAfter: number; // minutos
  preventOverselling: boolean;
  showLowStockWarnings: boolean;
  updateCostOnPurchase: boolean;
}

export function SalesIntegration({
  products,
  onProductUpdate,
  onStockMovement,
  onCreateAlert
}: SalesIntegrationProps) {
  const [syncSettings, setSyncSettings] = useState<StockSyncSettings>({
    autoSync: true,
    syncOnSale: true,
    syncOnReturn: true,
    reserveStockOnQuote: true,
    releaseReservationAfter: 30,
    preventOverselling: true,
    showLowStockWarnings: true,
    updateCostOnPurchase: false
  });

  const [recentSales, setRecentSales] = useState<SaleItem[]>([]);
  const [pendingSync, setPendingSync] = useState<SaleItem[]>([]);
  const [syncStatus, setSyncStatus] = useState<'idle' | 'syncing' | 'error'>('idle');
  const [syncProgress, setSyncProgress] = useState(0);
  const [settingsDialog, setSettingsDialog] = useState(false);
  const [reservations, setReservations] = useState<StockReservation[]>([]);
  
  const { toast } = useToast();

  // Simular datos de ventas recientes
  useEffect(() => {
    const mockSales: SaleItem[] = [
      {
        id: "sale-001",
        productId: "prod-001",
        productName: "Coca Cola 500ml",
        sku: "COCA-500",
        quantity: 5,
        price: 2.50,
        total: 12.50,
        saleId: "S-2024-001",
        saleDate: new Date(),
        customerId: "cust-001",
        customerName: "Juan Pérez"
      },
      {
        id: "sale-002",
        productId: "prod-002",
        productName: "Pan Integral",
        sku: "PAN-INT",
        quantity: 2,
        price: 3.75,
        total: 7.50,
        saleId: "S-2024-002",
        saleDate: new Date(Date.now() - 30 * 60 * 1000),
        customerId: "cust-002",
        customerName: "María González"
      },
      {
        id: "sale-003",
        productId: "prod-003",
        productName: "Aceite de Oliva 1L",
        sku: "ACEITE-1L",
        quantity: 1,
        price: 15.99,
        total: 15.99,
        saleId: "S-2024-003",
        saleDate: new Date(Date.now() - 60 * 60 * 1000),
        customerId: "cust-003",
        customerName: "Carlos Rodríguez"
      }
    ];

    setRecentSales(mockSales);
    setPendingSync(mockSales.filter(sale => Math.random() > 0.7)); // Simular algunos pendientes
  }, []);

  // Procesar venta y actualizar inventario
  const processSale = useCallback(async (saleItem: SaleItem) => {
    const product = products.find(p => p.id === saleItem.productId);
    if (!product) {
      toast({
        title: "Error",
        description: `Producto no encontrado: ${saleItem.productName}`,
        variant: "destructive"
      });
      return false;
    }

    // Verificar stock disponible
    if (syncSettings.preventOverselling && product.availableStock < saleItem.quantity) {
      onCreateAlert({
        productId: product.id,
        type: 'out_of_stock',
        message: `Venta de ${saleItem.quantity} unidades rechazada por falta de stock (disponible: ${product.availableStock})`,
        priority: 'high',
        isRead: false,
        isResolved: false
      });
      
      toast({
        title: "Stock insuficiente",
        description: `No hay suficiente stock para ${product.name}`,
        variant: "destructive"
      });
      return false;
    }

    // Actualizar stock
    const newStock = product.stock - saleItem.quantity;
    const newAvailableStock = product.availableStock - saleItem.quantity;

    onProductUpdate(product.id, {
      stock: newStock,
      availableStock: newAvailableStock,
      salesCount: (product.salesCount || 0) + saleItem.quantity,
      updatedAt: new Date()
    });

    // Registrar movimiento de stock
    onStockMovement({
      productId: product.id,
      type: 'out',
      quantity: -saleItem.quantity,
      reason: `Venta ${saleItem.saleId}`,
      userId: 'system'
    });

    // Verificar alertas de stock bajo
    if (syncSettings.showLowStockWarnings && newStock <= product.minStock) {
      onCreateAlert({
        productId: product.id,
        type: newStock === 0 ? 'out_of_stock' : 'low_stock',
        message: newStock === 0 
          ? `Producto agotado: ${product.name}`
          : `Stock bajo para ${product.name}: ${newStock} unidades (mínimo: ${product.minStock})`,
        priority: newStock === 0 ? 'critical' : 'medium',
        isRead: false,
        isResolved: false
      });
    }

    return true;
  }, [products, syncSettings, onProductUpdate, onStockMovement, onCreateAlert, toast]);

  // Procesar devolución
  const processReturn = useCallback(async (saleItem: SaleItem, returnQuantity: number) => {
    const product = products.find(p => p.id === saleItem.productId);
    if (!product) return false;

    // Actualizar stock
    const newStock = product.stock + returnQuantity;
    const newAvailableStock = product.availableStock + returnQuantity;

    onProductUpdate(product.id, {
      stock: newStock,
      availableStock: newAvailableStock,
      salesCount: Math.max(0, (product.salesCount || 0) - returnQuantity),
      updatedAt: new Date()
    });

    // Registrar movimiento de stock
    onStockMovement({
      productId: product.id,
      type: 'return',
      quantity: returnQuantity,
      reason: `Devolución de venta ${saleItem.saleId}`,
      userId: 'system'
    });

    return true;
  }, [products, onProductUpdate, onStockMovement]);

  // Sincronizar ventas pendientes
  const syncPendingSales = async () => {
    if (pendingSync.length === 0) return;

    setSyncStatus('syncing');
    setSyncProgress(0);

    for (let i = 0; i < pendingSync.length; i++) {
      const saleItem = pendingSync[i];
      
      if (syncSettings.syncOnSale) {
        await processSale(saleItem);
      }
      
      setSyncProgress(((i + 1) / pendingSync.length) * 100);
      
      // Simular delay
      await new Promise(resolve => setTimeout(resolve, 100));
    }

    setPendingSync([]);
    setSyncStatus('idle');
    setSyncProgress(0);

    toast({
      title: "Sincronización completada",
      description: `${pendingSync.length} ventas sincronizadas exitosamente`
    });
  };

  // Reservar stock para cotización
  const reserveStock = useCallback((productId: string, quantity: number, orderId: string) => {
    const product = products.find(p => p.id === productId);
    if (!product || !syncSettings.reserveStockOnQuote) return;

    if (product.availableStock < quantity) {
      toast({
        title: "Stock insuficiente",
        description: "No hay suficiente stock disponible para reservar",
        variant: "destructive"
      });
      return;
    }

    const reservation: StockReservation = {
      id: `res-${Date.now()}`,
      productId,
      quantity,
      orderId,
      reason: 'Cotización pendiente',
      expiresAt: new Date(Date.now() + syncSettings.releaseReservationAfter * 60 * 1000),
      status: 'active',
      createdBy: 'system',
      createdAt: new Date(),
      updatedAt: new Date()
    };

    setReservations(prev => [...prev, reservation]);

    // Actualizar stock disponible
    onProductUpdate(productId, {
      reservedStock: product.reservedStock + quantity,
      availableStock: product.availableStock - quantity,
      updatedAt: new Date()
    });

    toast({
      title: "Stock reservado",
      description: `${quantity} unidades reservadas para la cotización`
    });
  }, [products, syncSettings, onProductUpdate, toast]);

  // Liberar reservaciones expiradas
  useEffect(() => {
    const interval = setInterval(() => {
      const now = new Date();
      const expiredReservations = reservations.filter(r => r.status === 'active' && r.expiresAt < now);
      
      expiredReservations.forEach(reservation => {
        const product = products.find(p => p.id === reservation.productId);
        if (product) {
          onProductUpdate(reservation.productId, {
            reservedStock: Math.max(0, product.reservedStock - reservation.quantity),
            availableStock: product.availableStock + reservation.quantity,
            updatedAt: new Date()
          });
        }
      });

      if (expiredReservations.length > 0) {
        setReservations(prev => 
          prev.map(r => 
            expiredReservations.some(er => er.id === r.id) 
              ? { ...r, status: 'expired' as const }
              : r
          )
        );
      }
    }, 60000); // Verificar cada minuto

    return () => clearInterval(interval);
  }, [reservations, products, onProductUpdate]);

  // Estadísticas de integración
  const stats = {
    totalSales: recentSales.length,
    pendingSyncCount: pendingSync.length,
    activeReservations: reservations.filter(r => r.status === 'active').length,
    lowStockProducts: products.filter(p => p.stock <= p.minStock).length,
    outOfStockProducts: products.filter(p => p.stock === 0).length,
    totalRevenueToday: recentSales.reduce((sum, sale) => sum + sale.total, 0)
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Integración con Ventas</h2>
          <p className="text-muted-foreground">
            Sincronización automática de inventario con el sistema de ventas
          </p>
        </div>
        <div className="flex space-x-2">
          <Dialog open={settingsDialog} onOpenChange={setSettingsDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="glass">
                <Settings className="w-4 h-4 mr-2" />
                Configuración
              </Button>
            </DialogTrigger>
          </Dialog>
          <Button 
            onClick={syncPendingSales}
            disabled={syncStatus === 'syncing' || pendingSync.length === 0}
            className="gradient-primary"
          >
            <RotateCcw className="w-4 h-4 mr-2" />
            {syncStatus === 'syncing' ? 'Sincronizando...' : `Sincronizar (${pendingSync.length})`}
          </Button>
        </div>
      </div>

      {/* Estado de sincronización */}
      {syncStatus === 'syncing' && (
        <Card className="glass border-blue-500/20">
          <CardContent className="p-4">
            <div className="flex items-center space-x-3">
              <RefreshCw className="w-5 h-5 animate-spin text-blue-500" />
              <div className="flex-1">
                <div className="flex justify-between items-center mb-2">
                  <span className="font-medium">Sincronizando ventas...</span>
                  <span className="text-sm text-muted-foreground">{Math.round(syncProgress)}%</span>
                </div>
                <Progress value={syncProgress} className="h-2" />
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Estadísticas principales */}
      <div className="grid gap-4 md:grid-cols-3 lg:grid-cols-6">
        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <ShoppingCart className="w-4 h-4 text-blue-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{stats.totalSales}</div>
                <div className="text-sm text-muted-foreground">Ventas Hoy</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <DollarSign className="w-4 h-4 text-green-500" />
              </div>
              <div>
                <div className="font-bold text-lg">${stats.totalRevenueToday.toFixed(2)}</div>
                <div className="text-sm text-muted-foreground">Ingresos</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <Clock className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{stats.pendingSyncCount}</div>
                <div className="text-sm text-muted-foreground">Pendientes</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <Package className="w-4 h-4 text-purple-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{stats.activeReservations}</div>
                <div className="text-sm text-muted-foreground">Reservas</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <AlertTriangle className="w-4 h-4 text-yellow-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{stats.lowStockProducts}</div>
                <div className="text-sm text-muted-foreground">Stock Bajo</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <TrendingDown className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{stats.outOfStockProducts}</div>
                <div className="text-sm text-muted-foreground">Agotados</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Contenido principal */}
      <Tabs defaultValue="sales" className="space-y-4">
        <TabsList>
          <TabsTrigger value="sales">Ventas Recientes</TabsTrigger>
          <TabsTrigger value="reservations">Reservaciones</TabsTrigger>
          <TabsTrigger value="alerts">Alertas de Stock</TabsTrigger>
        </TabsList>

        <TabsContent value="sales">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Ventas Recientes</CardTitle>
              <CardDescription>
                Últimas transacciones y su impacto en el inventario
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Cantidad</TableHead>
                    <TableHead>Precio</TableHead>
                    <TableHead>Total</TableHead>
                    <TableHead>Cliente</TableHead>
                    <TableHead>Fecha</TableHead>
                    <TableHead>Estado</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {recentSales.map((sale) => (
                    <TableRow key={sale.id}>
                      <TableCell className="font-medium">{sale.productName}</TableCell>
                      <TableCell>{sale.sku}</TableCell>
                      <TableCell>{sale.quantity}</TableCell>
                      <TableCell>${sale.price}</TableCell>
                      <TableCell>${sale.total}</TableCell>
                      <TableCell>{sale.customerName}</TableCell>
                      <TableCell>{sale.saleDate.toLocaleTimeString()}</TableCell>
                      <TableCell>
                        <Badge variant={pendingSync.some(p => p.id === sale.id) ? "secondary" : "default"}>
                          {pendingSync.some(p => p.id === sale.id) ? 'Pendiente' : 'Sincronizado'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reservations">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Reservaciones de Stock</CardTitle>
              <CardDescription>
                Stock reservado para cotizaciones y pedidos pendientes
              </CardDescription>
            </CardHeader>
            <CardContent>
              {reservations.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  No hay reservaciones activas
                </div>
              ) : (
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead>Producto</TableHead>
                      <TableHead>Cantidad</TableHead>
                      <TableHead>Orden</TableHead>
                      <TableHead>Expira</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {reservations.map((reservation) => {
                      const product = products.find(p => p.id === reservation.productId);
                      return (
                        <TableRow key={reservation.id}>
                          <TableCell className="font-medium">
                            {product?.name || 'Producto no encontrado'}
                          </TableCell>
                          <TableCell>{reservation.quantity}</TableCell>
                          <TableCell>{reservation.orderId}</TableCell>
                          <TableCell>
                            {reservation.expiresAt.toLocaleString()}
                          </TableCell>
                          <TableCell>
                            <Badge variant={
                              reservation.status === 'active' ? 'default' :
                              reservation.status === 'expired' ? 'destructive' : 'secondary'
                            }>
                              {reservation.status === 'active' ? 'Activa' :
                               reservation.status === 'expired' ? 'Expirada' : 'Cancelada'}
                            </Badge>
                          </TableCell>
                          <TableCell>
                            {reservation.status === 'active' && (
                              <Button 
                                size="sm" 
                                variant="outline"
                                onClick={() => {
                                  // Liberar reservación manualmente
                                  const product = products.find(p => p.id === reservation.productId);
                                  if (product) {
                                    onProductUpdate(reservation.productId, {
                                      reservedStock: Math.max(0, product.reservedStock - reservation.quantity),
                                      availableStock: product.availableStock + reservation.quantity,
                                      updatedAt: new Date()
                                    });
                                    setReservations(prev => 
                                      prev.map(r => 
                                        r.id === reservation.id 
                                          ? { ...r, status: 'cancelled' as const }
                                          : r
                                      )
                                    );
                                  }
                                }}
                              >
                                Liberar
                              </Button>
                            )}
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Alertas de Stock</CardTitle>
              <CardDescription>
                Productos que requieren atención inmediata
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {stats.outOfStockProducts > 0 && (
                  <Alert className="border-red-500/20">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>{stats.outOfStockProducts} productos agotados</strong> - 
                      Revise su inventario para evitar pérdidas de ventas.
                    </AlertDescription>
                  </Alert>
                )}
                
                {stats.lowStockProducts > 0 && (
                  <Alert className="border-yellow-500/20">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>
                      <strong>{stats.lowStockProducts} productos con stock bajo</strong> - 
                      Considere realizar un pedido de reposición.
                    </AlertDescription>
                  </Alert>
                )}

                {stats.outOfStockProducts === 0 && stats.lowStockProducts === 0 && (
                  <Alert className="border-green-500/20">
                    <CheckCircle className="h-4 w-4" />
                    <AlertDescription>
                      ✅ <strong>Stock en buen estado</strong> - 
                      Todos los productos tienen niveles adecuados de inventario.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog de Configuración */}
      <DialogContent className="max-w-2xl glass">
        <DialogHeader>
          <DialogTitle>Configuración de Integración</DialogTitle>
          <DialogDescription>
            Configure cómo se sincroniza el inventario con las ventas
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6">
          <div className="space-y-4">
            <h3 className="font-medium">Sincronización Automática</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="autoSync" className="text-sm">Activar sincronización automática</Label>
                <Switch
                  id="autoSync"
                  checked={syncSettings.autoSync}
                  onCheckedChange={(checked) => setSyncSettings({...syncSettings, autoSync: checked})}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="syncOnSale" className="text-sm">Sincronizar al realizar venta</Label>
                <Switch
                  id="syncOnSale"
                  checked={syncSettings.syncOnSale}
                  onCheckedChange={(checked) => setSyncSettings({...syncSettings, syncOnSale: checked})}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="syncOnReturn" className="text-sm">Sincronizar en devoluciones</Label>
                <Switch
                  id="syncOnReturn"
                  checked={syncSettings.syncOnReturn}
                  onCheckedChange={(checked) => setSyncSettings({...syncSettings, syncOnReturn: checked})}
                />
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <h3 className="font-medium">Gestión de Stock</h3>
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label htmlFor="preventOverselling" className="text-sm">Prevenir sobreventa</Label>
                <Switch
                  id="preventOverselling"
                  checked={syncSettings.preventOverselling}
                  onCheckedChange={(checked) => setSyncSettings({...syncSettings, preventOverselling: checked})}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="showLowStockWarnings" className="text-sm">Mostrar alertas de stock bajo</Label>
                <Switch
                  id="showLowStockWarnings"
                  checked={syncSettings.showLowStockWarnings}
                  onCheckedChange={(checked) => setSyncSettings({...syncSettings, showLowStockWarnings: checked})}
                />
              </div>
              <div className="flex items-center justify-between">
                <Label htmlFor="reserveStockOnQuote" className="text-sm">Reservar stock en cotizaciones</Label>
                <Switch
                  id="reserveStockOnQuote"
                  checked={syncSettings.reserveStockOnQuote}
                  onCheckedChange={(checked) => setSyncSettings({...syncSettings, reserveStockOnQuote: checked})}
                />
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setSettingsDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={() => setSettingsDialog(false)} className="gradient-primary">
              Guardar Configuración
            </Button>
          </div>
        </div>
      </DialogContent>
    </div>
  );
}
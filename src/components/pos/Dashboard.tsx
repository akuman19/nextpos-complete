import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import { useToast } from "@/hooks/use-toast";
import { useNotifications } from "@/hooks/useNotifications";
import { productsService } from "@/services/productsService";
import { customersService, type Customer } from "@/services/customersService";
import { salesService, type Sale } from "@/services/salesService";
import { inventoryService, type StockAlert } from "@/services/inventoryService";
import { type Product } from "@/types/inventory";
import SalesGoalsWidget from "@/components/pos/SalesGoalsWidget";
import { eventBus, SystemEvents } from "@/services/eventBus";
import { currencyService } from "@/services/currencyService";
import { useCountryConfig } from "@/hooks/useCountryConfig";
import {
  TrendingUp,
  TrendingDown,
  DollarSign,
  Users,
  Package,
  ShoppingCart,
  ArrowUpRight,
  Clock,
  Star,
  AlertTriangle,
  Bell,
  X
} from "lucide-react";

interface TopProduct {
  id: string;
  name: string;
  sales: number;
  revenue: number;
}

interface DashboardAlert {
  type: 'warning' | 'success' | 'info';
  title: string;
  message: string;
  action: string;
  icon: any;
}

interface DashboardData {
  todaySales: number;
  salesChange: number;
  totalTransactions: number;
  transactionsChange: number;
  totalCustomers: number;
  totalProducts: number;
  lowStockProducts: number;
  monthlySales: number; // Agregar ventas mensuales
}

const Dashboard: React.FC = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const { notifications, unreadCount, markAsRead, dismissNotification, triggerEvent } = useNotifications();
  const { config: countryConfig } = useCountryConfig();
  
  // Estado para datos reales
  const [loading, setLoading] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const [dashboardData, setDashboardData] = useState<DashboardData>({
    todaySales: 0,
    salesChange: 0,
    totalTransactions: 0,
    transactionsChange: 0,
    totalCustomers: 0,
    totalProducts: 0,
    lowStockProducts: 0,
    monthlySales: 0,
  });
  const [recentSales, setRecentSales] = useState<Sale[]>([]);
  const [topProducts, setTopProducts] = useState<TopProduct[]>([]);
  const [alerts, setAlerts] = useState<DashboardAlert[]>([]);

  // Cargar datos al montar el componente
  useEffect(() => {
    loadDashboardData();
    
    // Escuchar evento de venta completada para actualizar en tiempo real
    const unsubscribe = eventBus.on(SystemEvents.SALE_COMPLETED, (data) => {
      // Recargar datos cuando se complete una venta
      loadDashboardData();
      
      // Mostrar notificaciÃ³n de actualizaciÃ³n
      toast({
        title: "âœ… Venta registrada",
        description: `Meta actualizada. Total: ${currencyService.formatCurrency(data.total)}`,
        duration: 3000,
      });
    });

    // Escuchar cambios de configuraciÃ³n de paÃ­s
    const unsubscribeCountry = eventBus.on(SystemEvents.COUNTRY_CHANGED, () => {
      // Recargar datos cuando cambie el paÃ­s
      loadDashboardData();
    });

    return () => {
      unsubscribe();
      unsubscribeCountry();
    };
  }, []);

  const loadDashboardData = async () => {
    try {
      setLoading(true);
      
      // Cargar datos paralelos
      const [products, customers, sales] = await Promise.all([
        productsService.getProducts(),
        customersService.getCustomers(),
        salesService.getSales()
      ]);

      // Calcular estadÃ­sticas
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const todaySales = sales.filter(sale => {
        const saleDate = new Date(sale.createdAt);
        return saleDate >= today;
      });

      // Calcular ventas del mes
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      const monthlySales = sales.filter(sale => {
        const saleDate = new Date(sale.createdAt);
        return saleDate >= startOfMonth;
      });

      const totalSalesToday = todaySales.reduce((sum, sale) => sum + sale.total, 0);
      const totalSalesMonth = monthlySales.reduce((sum, sale) => sum + sale.total, 0);
      const lowStockProducts = products.filter(p => p.stock <= p.minStock).length;

      setDashboardData({
        todaySales: totalSalesToday,
        monthlySales: totalSalesMonth,
        salesChange: 12.5, // Placeholder - would need yesterday's data to calculate
        transactionsChange: 8.3, // Placeholder
        totalTransactions: sales.length,
        totalCustomers: customers.length,
        totalProducts: products.length,
        lowStockProducts,
      });

      // Set recent sales (Ãºltimas 5)
      setRecentSales(sales.slice(0, 5));

      // Calculate top products by sales volume
      const productSalesMap = new Map<string, { product: Product; sales: number; revenue: number }>();
      
      sales.forEach(sale => {
        sale.items.forEach(item => {
          const existing = productSalesMap.get(item.productId);
          if (existing) {
            existing.sales += item.quantity;
            existing.revenue += item.totalPrice;
          } else {
            const product = products.find(p => p.id === item.productId);
            if (product) {
              productSalesMap.set(item.productId, {
                product,
                sales: item.quantity,
                revenue: item.totalPrice
              });
            }
          }
        });
      });

      // Convert to TopProduct array and sort by sales
      const topProductsData: TopProduct[] = Array.from(productSalesMap.values())
        .sort((a, b) => b.sales - a.sales)
        .slice(0, 5)
        .map(item => ({
          id: item.product.id,
          name: item.product.name,
          sales: item.sales,
          revenue: item.revenue
        }));

      setTopProducts(topProductsData);
      
      // Alertas dinÃ¡micas
      const alertsList: DashboardAlert[] = [];
      if (lowStockProducts > 0) {
        alertsList.push({
          type: "warning",
          title: "Stock Bajo",
          message: `${lowStockProducts} productos con stock bajo`,
          action: "Ver Inventario",
          icon: AlertTriangle
        });
      }
      
      setAlerts(alertsList);

      // Disparar eventos de notificaciÃ³n para alertas automÃ¡ticas
      if (lowStockProducts > 0) {
        triggerEvent('inventory', 'low-stock', { 
          productCount: lowStockProducts,
          threshold: 10
        });
      }

      // Verificar ventas del dÃ­a para posibles alertas
      if (totalSalesToday > 1000) {
        triggerEvent('sales', 'high-amount', { 
          amount: totalSalesToday,
          date: new Date().toISOString().split('T')[0]
        });
      }

    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos del dashboard",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleNewSale = () => {
    navigate('/ventas');
  };

  const handleAlertAction = (alertType: string) => {
    switch (alertType) {
      case 'warning':
        navigate('/productos');
        break;
      case 'info':
        // Simular actualizaciÃ³n disponible
        alert('FunciÃ³n de actualizaciÃ³n no implementada');
        break;
      default:
        break;
    }
  };


const stats = [
  {
    title: "Ventas de Hoy",
    value: "$12,435.50",
    change: "+12.5%",
    trend: "up",
    icon: DollarSign,
    color: "pos-success",
  },
  {
    title: "Transacciones",
    value: "156",
    change: "+8.2%",
    trend: "up",
    icon: ShoppingCart,
    color: "pos-primary",
  },
  {
    title: "Clientes Activos",
    value: "2,847",
    change: "+3.1%",
    trend: "up",
    icon: Users,
    color: "pos-info",
  },
  {
    title: "Productos",
    value: "1,245",
    change: "-2 sin stock",
    trend: "down",
    icon: Package,
    color: "pos-warning",
  },
];

const recentSales = [
  { id: "001", customer: "Ana GarcÃ­a", amount: 245.50, time: "10:30 AM", status: "completed" },
  { id: "002", customer: "Carlos LÃ³pez", amount: 89.99, time: "10:15 AM", status: "completed" },
  { id: "003", customer: "MarÃ­a RodrÃ­guez", amount: 156.75, time: "09:45 AM", status: "pending" },
  { id: "004", customer: "Juan MartÃ­nez", amount: 67.20, time: "09:30 AM", status: "completed" },
];

const topProducts = [
  { name: "CafÃ© Americano", sales: 45, revenue: 180.00 },
  { name: "Croissant", sales: 32, revenue: 96.00 },
  { name: "Sandwich Club", sales: 28, revenue: 210.00 },
  { name: "Jugo Natural", sales: 24, revenue: 72.00 },
];

const alerts = [
  { type: "warning", message: "2 productos con stock bajo", icon: AlertTriangle },
  { type: "info", message: "ActualizaciÃ³n disponible", icon: ArrowUpRight },
];

export function Dashboard() {
  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Resumen de actividad del dÃ­a de hoy
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="glass">
            <Clock className="w-4 h-4 mr-1" />
            Turno: 08:00 - 20:00
          </Badge>
          
          {/* BotÃ³n de notificaciones */}
          <Button
            variant="outline"
            size="sm"
            className="relative glass"
            onClick={() => setShowNotifications(!showNotifications)}
          >
            <Bell className="w-4 h-4" />
            {unreadCount > 0 && (
              <Badge 
                variant="destructive" 
                className="absolute -top-2 -right-2 h-5 w-5 p-0 flex items-center justify-center text-xs"
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </Badge>
            )}
          </Button>
          
          <ThemeToggle />
          <Button className="gradient-primary" onClick={handleNewSale}>
          <Button className="gradient-primary">
            <ShoppingCart className="w-4 h-4 mr-2" />
            Nueva Venta
          </Button>
        </div>
      </div>

      {/* Panel de Notificaciones */}
      {showNotifications && (
        <Card className="glass animate-slide-down">
          <CardHeader className="pb-3">
            <div className="flex items-center justify-between">
              <CardTitle className="flex items-center gap-2">
                Notificaciones
                {unreadCount > 0 && (
                  <Badge variant="destructive">{unreadCount}</Badge>
                )}
              </CardTitle>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setShowNotifications(false)}
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          </CardHeader>
          <CardContent className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <p className="text-center text-muted-foreground py-4">
                No hay notificaciones
              </p>
            ) : (
              <div className="space-y-2">
                {notifications.slice(0, 5).map((notification) => (
                  <div
                    key={notification.id}
                    className={`p-3 rounded-lg border ${
                      notification.read ? 'opacity-60' : 'bg-muted/50'
                    }`}
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <h5 className="font-medium text-sm">{notification.title}</h5>
                        <p className="text-xs text-muted-foreground">{notification.message}</p>
                        <p className="text-xs text-muted-foreground mt-1">
                          {new Date(notification.timestamp).toLocaleString()}
                        </p>
                      </div>
                      <div className="flex items-center gap-1">
                        {!notification.read && (
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => markAsRead(notification.id)}
                            className="h-6 w-6 p-0"
                          >
                            <span className="sr-only">Marcar como leÃ­do</span>
                            âœ“
                          </Button>
                        )}
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => dismissNotification(notification.id)}
                          className="h-6 w-6 p-0"
                        >
                          <X className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {/* Ventas de Hoy */}
        <Card className="glass hover:shadow-elevated transition-all duration-300 animate-slide-up">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Ventas de Hoy
            </CardTitle>
            <DollarSign className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${dashboardData.todaySales.toFixed(2)}</div>
            <div className="flex items-center space-x-1 text-xs">
              <TrendingUp className="h-3 w-3 text-pos-success" />
              <span className="text-pos-success">
                +{dashboardData.salesChange}%
              </span>
              <span className="text-muted-foreground">vs ayer</span>
            </div>
          </CardContent>
        </Card>

        {/* Transacciones */}
        <Card className="glass hover:shadow-elevated transition-all duration-300 animate-slide-up" style={{ animationDelay: '0.1s' }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Transacciones
            </CardTitle>
            <ShoppingCart className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.totalTransactions}</div>
            <div className="flex items-center space-x-1 text-xs">
              <TrendingUp className="h-3 w-3 text-pos-success" />
              <span className="text-pos-success">
                +{dashboardData.transactionsChange}%
              </span>
              <span className="text-muted-foreground">vs ayer</span>
            </div>
          </CardContent>
        </Card>

        {/* Clientes Activos */}
        <Card className="glass hover:shadow-elevated transition-all duration-300 animate-slide-up" style={{ animationDelay: '0.2s' }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Clientes Activos
            </CardTitle>
            <Users className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.totalCustomers}</div>
            <div className="flex items-center space-x-1 text-xs">
              <TrendingUp className="h-3 w-3 text-pos-success" />
              <span className="text-pos-success">
                +3.1%
              </span>
              <span className="text-muted-foreground">vs ayer</span>
            </div>
          </CardContent>
        </Card>

        {/* Productos */}
        <Card className="glass hover:shadow-elevated transition-all duration-300 animate-slide-up" style={{ animationDelay: '0.3s' }}>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">
              Productos
            </CardTitle>
            <Package className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboardData.totalProducts}</div>
            <div className="flex items-center space-x-1 text-xs">
              <TrendingDown className="h-3 w-3 text-pos-warning" />
              <span className="text-pos-warning">
                {dashboardData.lowStockProducts} sin stock
              </span>
              <span className="text-muted-foreground">productos</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Widget de Metas de Ventas */}
      <SalesGoalsWidget 
        dailySales={dashboardData.todaySales}
        monthlySales={dashboardData.monthlySales}
        className="animate-slide-up"
      />

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="grid gap-4 md:grid-cols-3">
          {alerts.map((alert, index) => (
            <Card key={index} className={`glass ${alert.type === 'warning' ? 'border-pos-warning/20' : alert.type === 'success' ? 'border-pos-success/20' : 'border-pos-info/20'}`}>
              <CardContent className="flex items-center p-4">
                <alert.icon className={`h-5 w-5 mr-3 ${alert.type === 'warning' ? 'text-pos-warning' : alert.type === 'success' ? 'text-pos-success' : 'text-pos-info'}`} />
                <span className="text-sm">{alert.message}</span>
                <Button variant="ghost" size="sm" className="ml-auto" onClick={() => handleAlertAction(alert.type)}>
                  {alert.type === 'success' ? 'Probar' : 'Ver'}
      {/* Stats Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat, index) => {
          const Icon = stat.icon;
          const TrendIcon = stat.trend === "up" ? TrendingUp : TrendingDown;
          
          return (
            <Card key={index} className="glass hover:shadow-elevated transition-all duration-300 animate-slide-up" style={{ animationDelay: `${index * 0.1}s` }}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">
                  {stat.title}
                </CardTitle>
                <Icon className={`h-4 w-4 text-${stat.color}`} />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{stat.value}</div>
                <div className="flex items-center space-x-1 text-xs">
                  <TrendIcon className={`h-3 w-3 ${stat.trend === "up" ? "text-pos-success" : "text-pos-danger"}`} />
                  <span className={stat.trend === "up" ? "text-pos-success" : "text-pos-danger"}>
                    {stat.change}
                  </span>
                  <span className="text-muted-foreground">vs ayer</span>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Alerts */}
      {alerts.length > 0 && (
        <div className="grid gap-4 md:grid-cols-2">
          {alerts.map((alert, index) => (
            <Card key={index} className="glass border-pos-warning/20">
              <CardContent className="flex items-center p-4">
                <alert.icon className="h-5 w-5 text-pos-warning mr-3" />
                <span className="text-sm">{alert.message}</span>
                <Button variant="ghost" size="sm" className="ml-auto">
                  Ver
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Main Content Grid */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {/* Recent Sales */}
        <Card className="glass lg:col-span-2">
          <CardHeader>
            <CardTitle>Ventas Recientes</CardTitle>
            <CardDescription>
              Ãšltimas transacciones del dÃ­a
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentSales.map((sale) => (
                <div key={sale.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 rounded-full bg-pos-success" />
                    <div>
                      <p className="font-medium">{sale.customer?.name || 'Cliente General'}</p>
                      <p className="text-sm text-muted-foreground">#{sale.receiptNumber || sale.id.slice(0, 8)} - {sale.date.toLocaleTimeString()}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">${sale.total.toFixed(2)}</p>
                      <p className="font-medium">{sale.customer}</p>
                      <p className="text-sm text-muted-foreground">#{sale.id} - {sale.time}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold">${sale.amount}</p>
                    <Badge 
                      variant={sale.status === "completed" ? "default" : "secondary"}
                      className="text-xs"
                    >
                      {sale.status === "completed" ? "Completada" : sale.status === "pending" ? "Pendiente" : sale.status}
                      {sale.status === "completed" ? "Completada" : "Pendiente"}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top Products */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center">
              <Star className="w-5 h-5 mr-2 text-pos-warning" />
              Top Productos
            </CardTitle>
            <CardDescription>
              MÃ¡s vendidos hoy
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {topProducts.map((product, index) => (
                <div key={index} className="flex items-center justify-between">
                  <div>
                    <p className="font-medium text-sm">{product.name}</p>
                    <p className="text-xs text-muted-foreground">{product.sales} vendidos</p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-sm">${product.revenue}</p>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export { Dashboard };
export default Dashboard;
}

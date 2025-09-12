import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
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
} from "lucide-react";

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
  { id: "001", customer: "Ana García", amount: 245.50, time: "10:30 AM", status: "completed" },
  { id: "002", customer: "Carlos López", amount: 89.99, time: "10:15 AM", status: "completed" },
  { id: "003", customer: "María Rodríguez", amount: 156.75, time: "09:45 AM", status: "pending" },
  { id: "004", customer: "Juan Martínez", amount: 67.20, time: "09:30 AM", status: "completed" },
];

const topProducts = [
  { name: "Café Americano", sales: 45, revenue: 180.00 },
  { name: "Croissant", sales: 32, revenue: 96.00 },
  { name: "Sandwich Club", sales: 28, revenue: 210.00 },
  { name: "Jugo Natural", sales: 24, revenue: 72.00 },
];

const alerts = [
  { type: "warning", message: "2 productos con stock bajo", icon: AlertTriangle },
  { type: "info", message: "Actualización disponible", icon: ArrowUpRight },
];

export function Dashboard() {
  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Resumen de actividad del día de hoy
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="glass">
            <Clock className="w-4 h-4 mr-1" />
            Turno: 08:00 - 20:00
          </Badge>
          <Button className="gradient-primary">
            <ShoppingCart className="w-4 h-4 mr-2" />
            Nueva Venta
          </Button>
        </div>
      </div>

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
              Últimas transacciones del día
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {recentSales.map((sale) => (
                <div key={sale.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/50 transition-colors">
                  <div className="flex items-center space-x-3">
                    <div className="w-2 h-2 rounded-full bg-pos-success" />
                    <div>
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
              Más vendidos hoy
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
}
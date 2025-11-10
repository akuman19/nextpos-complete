import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Calendar } from "@/components/ui/calendar";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { cn } from "@/lib/utils";
import { format } from "date-fns";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  Download,
  Calendar as CalendarIcon,
  DollarSign,
  ShoppingCart,
  Users,
  Package,
  Clock,
  Star,
  FileText,
  PieChart,
  Activity,
  Brain,
  Target,
  Zap
} from "lucide-react";
import SalesAnalyticsModule from "./SalesAnalyticsModule";
interface SalesData {
  date: string;
  sales: number;
  transactions: number;
  avgTicket: number;
}

interface ProductAnalytics {
  id: string;
  name: string;
  category: string;
  unitsSold: number;
  revenue: number;
  profit: number;
  margin: number;
}

const mockSalesData: SalesData[] = [
  { date: "2024-01-01", sales: 1250.50, transactions: 45, avgTicket: 27.79 },
  { date: "2024-01-02", sales: 1450.25, transactions: 52, avgTicket: 27.89 },
  { date: "2024-01-03", sales: 1320.75, transactions: 48, avgTicket: 27.52 },
  { date: "2024-01-04", sales: 1680.90, transactions: 62, avgTicket: 27.11 },
  { date: "2024-01-05", sales: 1890.45, transactions: 68, avgTicket: 27.80 },
  { date: "2024-01-06", sales: 2150.20, transactions: 75, avgTicket: 28.67 },
  { date: "2024-01-07", sales: 2050.15, transactions: 72, avgTicket: 28.47 },
];

const mockProductAnalytics: ProductAnalytics[] = [
  { id: "1", name: "CafÃ© Americano", category: "Bebidas", unitsSold: 450, revenue: 2025.00, profit: 1485.00, margin: 73.3 },
  { id: "2", name: "Croissant", category: "PanaderÃ­a", unitsSold: 320, revenue: 960.00, profit: 704.00, margin: 73.3 },
  { id: "3", name: "Sandwich Club", category: "Comida", unitsSold: 280, revenue: 2100.00, profit: 1204.00, margin: 57.3 },
  { id: "4", name: "Jugo Natural", category: "Bebidas", unitsSold: 240, revenue: 840.00, profit: 480.00, margin: 57.1 },
];

export function ReportsModule() {
  const [dateRange, setDateRange] = useState<{ from?: Date; to?: Date } | undefined>({
    from: new Date(2024, 0, 1),
    to: new Date()
  });
  const [reportPeriod, setReportPeriod] = useState("7days");

  const totalSales = mockSalesData.reduce((sum, day) => sum + day.sales, 0);
  const totalTransactions = mockSalesData.reduce((sum, day) => sum + day.transactions, 0);
  const avgTicket = totalSales / totalTransactions;
  const todaySales = mockSalesData[mockSalesData.length - 1]?.sales || 0;
  const yesterdaySales = mockSalesData[mockSalesData.length - 2]?.sales || 0;
  const salesGrowth = ((todaySales - yesterdaySales) / yesterdaySales * 100);

  const totalProfit = mockProductAnalytics.reduce((sum, product) => sum + product.profit, 0);
  const totalRevenue = mockProductAnalytics.reduce((sum, product) => sum + product.revenue, 0);
  const overallMargin = (totalProfit / totalRevenue * 100);

  // Funciones de exportaciÃ³n
  const exportSalesReport = () => {
    try {
      const reportData = {
        titulo: "Reporte de Ventas",
        periodo: `${dateRange?.from?.toLocaleDateString()} - ${dateRange?.to?.toLocaleDateString()}`,
        generado: new Date().toLocaleString(),
        resumen: {
          ventasTotales: totalSales,
          transaccionesTotales: totalTransactions,
          ticketPromedio: avgTicket,
          crecimiento: salesGrowth
        },
        ventasDiarias: mockSalesData,
        productos: mockProductAnalytics
      };

      const dataStr = JSON.stringify(reportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `reporte-ventas-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exportando reporte de ventas:', error);
    }
  };

  const exportProductReport = () => {
    try {
      const csvContent = [
        ['Producto', 'CategorÃ­a', 'Unidades Vendidas', 'Ingresos', 'Ganancia', 'Margen %'],
        ...mockProductAnalytics.map(product => [
          product.name,
          product.category,
          product.unitsSold,
          product.revenue.toFixed(2),
          product.profit.toFixed(2),
          product.margin.toFixed(1)
        ])
      ].map(row => row.join(',')).join('\n');

      const dataBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `analisis-productos-${new Date().toISOString().split('T')[0]}.csv`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exportando anÃ¡lisis de productos:', error);
    }
  };

  const exportCompleteReport = () => {
    try {
      const completeReport = {
        metadata: {
          titulo: "Reporte Completo POS",
          generado: new Date().toLocaleString(),
          periodo: `${dateRange?.from?.toLocaleDateString()} - ${dateRange?.to?.toLocaleDateString()}`,
          version: "1.0"
        },
        resumenGeneral: {
          ventasTotales: totalSales,
          transaccionesTotales: totalTransactions,
          ticketPromedio: avgTicket,
          crecimientoVentas: salesGrowth,
          gananciasTotal: totalProfit,
          margenPromedio: overallMargin
        },
        ventasDiarias: mockSalesData,
        analisisProductos: mockProductAnalytics,
        metricas: {
          productosVendidos: mockProductAnalytics.reduce((sum, p) => sum + p.unitsSold, 0),
          categorias: [...new Set(mockProductAnalytics.map(p => p.category))],
          productoTopVentas: mockProductAnalytics.reduce((top, product) => 
            product.unitsSold > top.unitsSold ? product : top
          ),
          productoTopGanancias: mockProductAnalytics.reduce((top, product) => 
            product.profit > top.profit ? product : top
          )
        }
      };

      const dataStr = JSON.stringify(completeReport, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `reporte-completo-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      URL.revokeObjectURL(url);
    } catch (error) {
      console.error('Error exportando reporte completo:', error);
    }
  };

  const DateRangePicker = () => (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="outline"
          className={cn(
            "w-[280px] justify-start text-left font-normal glass",
            !dateRange && "text-muted-foreground"
          )}
        >
          <CalendarIcon className="mr-2 h-4 w-4" />
          {dateRange?.from ? (
            dateRange.to ? (
              <>
                {format(dateRange.from, "LLL dd, y")} -{" "}
                {format(dateRange.to, "LLL dd, y")}
              </>
            ) : (
              format(dateRange.from, "LLL dd, y")
            )
          ) : (
            <span>Seleccionar fechas</span>
          )}
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-auto p-0 glass" align="start">
        <Calendar
          initialFocus
          mode="range"
          defaultMonth={dateRange?.from}
          selected={dateRange as any}
          onSelect={setDateRange}
          numberOfMonths={2}
          className={cn("p-3 pointer-events-auto")}
        />
      </PopoverContent>
    </Popover>
  );

  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Reportes y Analytics</h1>
          <p className="text-muted-foreground">
            AnÃ¡lisis detallado de ventas, productos y rendimiento
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <DateRangePicker />
          <Select value={reportPeriod} onValueChange={setReportPeriod}>
            <SelectTrigger className="w-32 glass">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7days">7 dÃ­as</SelectItem>
              <SelectItem value="30days">30 dÃ­as</SelectItem>
              <SelectItem value="90days">90 dÃ­as</SelectItem>
              <SelectItem value="1year">1 aÃ±o</SelectItem>
            </SelectContent>
          </Select>
          
          {/* Dropdown de exportaciÃ³n */}
          <Popover>
            <PopoverTrigger asChild>
              <Button className="gradient-primary">
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-56">
              <div className="space-y-2">
                <Button 
                  onClick={exportSalesReport} 
                  variant="ghost" 
                  className="w-full justify-start"
                >
                  <BarChart3 className="w-4 h-4 mr-2" />
                  Reporte de Ventas (JSON)
                </Button>
                <Button 
                  onClick={exportProductReport} 
                  variant="ghost" 
                  className="w-full justify-start"
                >
                  <Package className="w-4 h-4 mr-2" />
                  AnÃ¡lisis de Productos (CSV)
                </Button>
                <Button 
                  onClick={exportCompleteReport} 
                  variant="ghost" 
                  className="w-full justify-start"
                >
                  <FileText className="w-4 h-4 mr-2" />
                  Reporte Completo (JSON)
                </Button>
              </div>
            </PopoverContent>
          </Popover>
          <Button className="gradient-primary">
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* KPIs Overview */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ventas Totales</CardTitle>
            <DollarSign className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalSales.toLocaleString()}</div>
            <div className="flex items-center text-xs">
              {salesGrowth >= 0 ? (
                <TrendingUp className="h-3 w-3 text-pos-success mr-1" />
              ) : (
                <TrendingDown className="h-3 w-3 text-pos-danger mr-1" />
              )}
              <span className={salesGrowth >= 0 ? "text-pos-success" : "text-pos-danger"}>
                {Math.abs(salesGrowth).toFixed(1)}% vs ayer
              </span>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transacciones</CardTitle>
            <ShoppingCart className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalTransactions}</div>
            <p className="text-xs text-muted-foreground">
              Promedio: {(totalTransactions / 7).toFixed(1)} por dÃ­a
            </p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Promedio</CardTitle>
            <Activity className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${avgTicket.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Por transacciÃ³n
            </p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Margen de Ganancia</CardTitle>
            <TrendingUp className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{overallMargin.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Ganancia: ${totalProfit.toLocaleString()}
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="sales" className="space-y-6">
        <TabsList className="grid w-full grid-cols-5">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="sales">Ventas</TabsTrigger>
          <TabsTrigger value="products">Productos</TabsTrigger>
          <TabsTrigger value="customers">Clientes</TabsTrigger>
          <TabsTrigger value="performance">Rendimiento</TabsTrigger>
          <TabsTrigger value="analytics" className="flex items-center gap-2">
            <Brain className="w-4 h-4" />
            AnÃ¡lisis IA
          </TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Sales Chart */}
            <Card className="glass lg:col-span-2">
              <CardHeader>
                <CardTitle>Tendencia de Ventas</CardTitle>
                <CardDescription>Ventas diarias durante los Ãºltimos 7 dÃ­as</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {mockSalesData.map((day, index) => (
                    <div key={day.date} className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/50">
                      <div className="flex items-center space-x-3">
                        <div className={`w-2 h-2 rounded-full ${
                          index === mockSalesData.length - 1 ? 'bg-pos-primary' : 'bg-pos-success'
                        }`} />
                        <div>
                          <div className="font-medium">
                            {new Date(day.date).toLocaleDateString('es-ES', { 
                              weekday: 'long', 
                              month: 'short', 
                              day: 'numeric' 
                            })}
                          </div>
                          <div className="text-sm text-muted-foreground">
                            {day.transactions} transacciones
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-bold">${day.sales.toFixed(2)}</div>
                        <div className="text-sm text-muted-foreground">
                          ${day.avgTicket.toFixed(2)} promedio
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Sales by Hour */}
            <Card className="glass">
              <CardHeader>
                <CardTitle>Ventas por Hora</CardTitle>
                <CardDescription>DistribuciÃ³n durante el dÃ­a</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {[
                    { hour: "08:00", sales: 120.50, percentage: 15 },
                    { hour: "10:00", sales: 280.75, percentage: 35 },
                    { hour: "12:00", sales: 450.25, percentage: 56 },
                    { hour: "14:00", sales: 380.90, percentage: 48 },
                    { hour: "16:00", sales: 320.15, percentage: 40 },
                    { hour: "18:00", sales: 180.30, percentage: 22 },
                  ].map((hour) => (
                    <div key={hour.hour} className="space-y-1">
                      <div className="flex justify-between text-sm">
                        <span>{hour.hour}</span>
                        <span className="font-medium">${hour.sales}</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className="bg-gradient-primary h-2 rounded-full transition-all"
                          style={{ width: `${hour.percentage}%` }}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="products" className="space-y-6">
          <Card className="glass">
            <CardHeader>
              <CardTitle>AnÃ¡lisis de Productos</CardTitle>
              <CardDescription>Rendimiento por producto y categorÃ­a</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border/50">
                      <th className="text-left p-4 font-medium">Producto</th>
                      <th className="text-left p-4 font-medium">CategorÃ­a</th>
                      <th className="text-right p-4 font-medium">Vendidos</th>
                      <th className="text-right p-4 font-medium">Ingresos</th>
                      <th className="text-right p-4 font-medium">Ganancia</th>
                      <th className="text-right p-4 font-medium">Margen</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mockProductAnalytics.map((product) => (
                      <tr key={product.id} className="border-b border-border/25 hover:bg-accent/50">
                        <td className="p-4">
                          <div className="font-medium">{product.name}</div>
                        </td>
                        <td className="p-4">
                          <Badge variant="outline">{product.category}</Badge>
                        </td>
                        <td className="p-4 text-right font-medium">{product.unitsSold}</td>
                        <td className="p-4 text-right font-medium">${product.revenue.toFixed(2)}</td>
                        <td className="p-4 text-right font-medium text-pos-success">
                          ${product.profit.toFixed(2)}
                        </td>
                        <td className="p-4 text-right">
                          <Badge variant={product.margin > 60 ? "default" : "secondary"}>
                            {product.margin.toFixed(1)}%
                          </Badge>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
            <Card className="glass">
              <CardHeader>
                <CardTitle className="text-base">Clientes Nuevos</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">47</div>
                <p className="text-xs text-muted-foreground">Este mes</p>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle className="text-base">Clientes Recurrentes</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">68%</div>
                <p className="text-xs text-muted-foreground">De las ventas</p>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle className="text-base">Valor Promedio</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">$156</div>
                <p className="text-xs text-muted-foreground">Por cliente</p>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle className="text-base">SatisfacciÃ³n</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold flex items-center">
                  4.8 <Star className="w-4 h-4 text-pos-warning ml-1" />
                </div>
                <p className="text-xs text-muted-foreground">CalificaciÃ³n promedio</p>
              </CardContent>
            </Card>
          </div>

          <Card className="glass">
            <CardHeader>
              <CardTitle>SegmentaciÃ³n de Clientes</CardTitle>
              <CardDescription>DistribuciÃ³n por tipo de cliente</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                {[
                  { type: "Regular", count: 245, percentage: 65, color: "pos-info" },
                  { type: "VIP", count: 89, percentage: 23, color: "pos-warning" },
                  { type: "Mayorista", count: 45, percentage: 12, color: "pos-primary" },
                ].map((segment) => (
                  <div key={segment.type} className="p-4 rounded-lg glass">
                    <div className="flex justify-between items-center mb-2">
                      <span className="font-medium">{segment.type}</span>
                      <Badge variant="outline">{segment.count}</Badge>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{segment.percentage}% del total</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div 
                          className={`bg-pos-primary h-2 rounded-full`}
                          style={{ width: `${segment.percentage}%` }}
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="performance" className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="glass">
              <CardHeader>
                <CardTitle>MÃ©tricas de Rendimiento</CardTitle>
                <CardDescription>Indicadores clave de operaciÃ³n</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { metric: "Tiempo promedio de transacciÃ³n", value: "2.5 min", trend: "down", good: true },
                    { metric: "Items por transacciÃ³n", value: "3.2", trend: "up", good: true },
                    { metric: "Tasa de conversiÃ³n", value: "78%", trend: "up", good: true },
                    { metric: "Tiempo de espera", value: "1.2 min", trend: "down", good: true },
                    { metric: "Productos devueltos", value: "0.8%", trend: "down", good: true },
                  ].map((item, index) => (
                    <div key={index} className="flex justify-between items-center p-3 rounded-lg hover:bg-accent/50">
                      <div>
                        <div className="font-medium">{item.metric}</div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <span className="font-bold">{item.value}</span>
                        {item.trend === "up" ? (
                          <TrendingUp className={`w-4 h-4 ${item.good ? 'text-pos-success' : 'text-pos-danger'}`} />
                        ) : (
                          <TrendingDown className={`w-4 h-4 ${item.good ? 'text-pos-success' : 'text-pos-danger'}`} />
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle>Objetivos del Mes</CardTitle>
                <CardDescription>Progreso hacia metas establecidas</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { goal: "Ventas mensuales", current: 45000, target: 50000, unit: "$" },
                    { goal: "Nuevos clientes", current: 47, target: 60, unit: "" },
                    { goal: "Ticket promedio", current: 27.8, target: 30, unit: "$" },
                    { goal: "SatisfacciÃ³n", current: 4.8, target: 4.5, unit: "", completed: true },
                  ].map((goal, index) => {
                    const progress = Math.min((goal.current / goal.target) * 100, 100);
                    const isCompleted = goal.completed || progress >= 100;
                    
                    return (
                      <div key={index} className="space-y-2">
                        <div className="flex justify-between">
                          <span className="font-medium">{goal.goal}</span>
                          <span className={isCompleted ? "text-pos-success font-bold" : ""}>
                            {goal.unit}{goal.current} / {goal.unit}{goal.target}
                          </span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-3">
                          <div 
                            className={`h-3 rounded-full transition-all ${
                              isCompleted ? "bg-pos-success" : "bg-gradient-primary"
                            }`}
                            style={{ width: `${progress}%` }}
                          />
                        </div>
                        <div className="text-sm text-muted-foreground">
                          {progress.toFixed(1)}% completado
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-6">
          <SalesAnalyticsModule />
        </TabsContent>
      </Tabs>
    </div>
  );
}
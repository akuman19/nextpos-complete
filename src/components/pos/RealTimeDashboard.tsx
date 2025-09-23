import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Progress } from '@/components/ui/progress';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  ShoppingCart, 
  Users, 
  Package, 
  AlertTriangle, 
  BarChart3,
  PieChart,
  Activity,
  RefreshCw,
  Download,
  Calendar,
  Clock,
  Target,
  Zap,
  Eye,
  ArrowUp,
  ArrowDown,
  Minus
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart as RechartsPieChart,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend
} from 'recharts';
import { analyticsService, SalesMetrics, ProductMetrics, CustomerMetrics, PaymentMethodMetrics, TimeSeriesData, KPIAlert, TrendAnalysis } from '@/services/analyticsService';
import { reportExportService } from '@/services/reportExportService';

// Colores para gráficos
const CHART_COLORS = [
  '#8884d8', '#82ca9d', '#ffc658', '#ff7300', '#a4de6c', 
  '#0088fe', '#00c49f', '#ffbb28', '#ff8042', '#8dd1e1'
];

export default function RealTimeDashboard() {
  const [isLoading, setIsLoading] = useState(true);
  const [lastUpdate, setLastUpdate] = useState<Date>(new Date());
  const [autoRefresh, setAutoRefresh] = useState(true);
  const [refreshInterval, setRefreshInterval] = useState(30); // segundos
  
  // Estados de datos
  const [salesMetrics, setSalesMetrics] = useState<SalesMetrics | null>(null);
  const [productMetrics, setProductMetrics] = useState<ProductMetrics[]>([]);
  const [customerMetrics, setCustomerMetrics] = useState<CustomerMetrics[]>([]);
  const [paymentMetrics, setPaymentMetrics] = useState<PaymentMethodMetrics[]>([]);
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([]);
  const [kpiAlerts, setKpiAlerts] = useState<KPIAlert[]>([]);
  const [trends, setTrends] = useState<TrendAnalysis[]>([]);

  // Filtros
  const [dateRange, setDateRange] = useState(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 30); // Últimos 30 días
    return { start, end };
  });

  // Cargar datos iniciales
  useEffect(() => {
    loadDashboardData();
  }, [dateRange]);

  // Auto-refresh
  useEffect(() => {
    if (!autoRefresh) return;

    const interval = setInterval(() => {
      loadDashboardData();
    }, refreshInterval * 1000);

    return () => clearInterval(interval);
  }, [autoRefresh, refreshInterval, dateRange]);

  const loadDashboardData = async () => {
    setIsLoading(true);
    
    try {
      const filter = { dateRange };
      
      // Cargar todas las métricas en paralelo
      const [
        sales,
        products,
        customers,
        payments,
        timeSeries,
        alerts
      ] = await Promise.all([
        Promise.resolve(analyticsService.getSalesMetrics(filter)),
        Promise.resolve(analyticsService.getProductMetrics(filter)),
        Promise.resolve(analyticsService.getCustomerMetrics(filter)),
        Promise.resolve(analyticsService.getPaymentMethodMetrics(filter)),
        Promise.resolve(analyticsService.getTimeSeriesData(filter, 'day')),
        Promise.resolve(analyticsService.generateKPIAlerts(filter))
      ]);

      // Generar análisis de tendencias
      const trendAnalysis = [
        analyticsService.getTrendAnalysis('totalSales', filter),
        analyticsService.getTrendAnalysis('totalTransactions', filter),
        analyticsService.getTrendAnalysis('averageTicket', filter),
        analyticsService.getTrendAnalysis('grossProfit', filter)
      ];

      setSalesMetrics(sales);
      setProductMetrics(products);
      setCustomerMetrics(customers);
      setPaymentMetrics(payments);
      setTimeSeriesData(timeSeries);
      setKpiAlerts(alerts);
      setTrends(trendAnalysis);
      setLastUpdate(new Date());
      
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const exportDashboard = async (format: 'pdf' | 'excel' | 'csv') => {
    if (!salesMetrics) return;

    const exportData = {
      metrics: salesMetrics,
      products: productMetrics.slice(0, 20),
      customers: customerMetrics.slice(0, 20),
      paymentMethods: paymentMetrics,
      timeSeries: timeSeriesData
    };

    const options = {
      format,
      title: 'Dashboard de Ventas',
      subtitle: `Período: ${dateRange.start.toLocaleDateString()} - ${dateRange.end.toLocaleDateString()}`,
      includeCharts: true,
      templateType: 'comprehensive' as const
    };

    try {
      switch (format) {
        case 'pdf':
          await reportExportService.exportToPDF(exportData, options);
          break;
        case 'excel':
          await reportExportService.exportToExcel(exportData, options);
          break;
        case 'csv':
          await reportExportService.exportToCSV(exportData, options);
          break;
      }
    } catch (error) {
      console.error('Error exporting dashboard:', error);
      alert('Error al exportar el dashboard');
    }
  };

  const getTrendIcon = (trend: string, size: number = 16) => {
    switch (trend) {
      case 'up':
        return <ArrowUp className={`h-${size/4} w-${size/4} text-green-500`} />;
      case 'down':
        return <ArrowDown className={`h-${size/4} w-${size/4} text-red-500`} />;
      default:
        return <Minus className={`h-${size/4} w-${size/4} text-gray-500`} />;
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const formatNumber = (num: number) => {
    return new Intl.NumberFormat('es-ES').format(num);
  };

  if (isLoading && !salesMetrics) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Cargando dashboard...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Dashboard en Tiempo Real</h1>
          <p className="text-muted-foreground">
            Últimos datos actualizados: {lastUpdate.toLocaleTimeString()}
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => loadDashboardData()}
            disabled={isLoading}
          >
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => setAutoRefresh(!autoRefresh)}
          >
            <Activity className="h-4 w-4 mr-2" />
            {autoRefresh ? 'Pausar' : 'Reanudar'}
          </Button>
          <Button
            variant="outline"
            size="sm"
            onClick={() => exportDashboard('excel')}
          >
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Alertas KPI */}
      {kpiAlerts.length > 0 && (
        <div className="grid gap-4">
          {kpiAlerts.slice(0, 3).map((alert) => (
            <Alert key={alert.id} variant={alert.type === 'critical' ? 'destructive' : 'default'}>
              <AlertTriangle className="h-4 w-4" />
              <AlertDescription>
                <strong>{alert.title}:</strong> {alert.description}
              </AlertDescription>
            </Alert>
          ))}
        </div>
      )}

      {/* KPIs Principales */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ventas Totales</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <div className="text-2xl font-bold">
                {salesMetrics ? formatCurrency(salesMetrics.totalSales) : '$0'}
              </div>
              {trends[0] && (
                <div className="flex items-center space-x-1">
                  {getTrendIcon(trends[0].trend)}
                  <span className={`text-sm ${
                    trends[0].trend === 'up' ? 'text-green-600' :
                    trends[0].trend === 'down' ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {Math.abs(trends[0].percentageChange).toFixed(1)}%
                  </span>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              vs período anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Transacciones</CardTitle>
            <ShoppingCart className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <div className="text-2xl font-bold">
                {salesMetrics ? formatNumber(salesMetrics.totalTransactions) : '0'}
              </div>
              {trends[1] && (
                <div className="flex items-center space-x-1">
                  {getTrendIcon(trends[1].trend)}
                  <span className={`text-sm ${
                    trends[1].trend === 'up' ? 'text-green-600' :
                    trends[1].trend === 'down' ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {Math.abs(trends[1].percentageChange).toFixed(1)}%
                  </span>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              vs período anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ticket Promedio</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <div className="text-2xl font-bold">
                {salesMetrics ? formatCurrency(salesMetrics.averageTicket) : '$0'}
              </div>
              {trends[2] && (
                <div className="flex items-center space-x-1">
                  {getTrendIcon(trends[2].trend)}
                  <span className={`text-sm ${
                    trends[2].trend === 'up' ? 'text-green-600' :
                    trends[2].trend === 'down' ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {Math.abs(trends[2].percentageChange).toFixed(1)}%
                  </span>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              vs período anterior
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Margen de Ganancia</CardTitle>
            <TrendingUp className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center space-x-2">
              <div className="text-2xl font-bold">
                {salesMetrics ? `${salesMetrics.profitMargin.toFixed(1)}%` : '0%'}
              </div>
              {trends[3] && (
                <div className="flex items-center space-x-1">
                  {getTrendIcon(trends[3].trend)}
                  <span className={`text-sm ${
                    trends[3].trend === 'up' ? 'text-green-600' :
                    trends[3].trend === 'down' ? 'text-red-600' : 'text-gray-600'
                  }`}>
                    {Math.abs(trends[3].percentageChange).toFixed(1)}%
                  </span>
                </div>
              )}
            </div>
            <p className="text-xs text-muted-foreground">
              vs período anterior
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Gráficos Principales */}
      <Tabs defaultValue="sales" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="sales">Ventas</TabsTrigger>
          <TabsTrigger value="products">Productos</TabsTrigger>
          <TabsTrigger value="customers">Clientes</TabsTrigger>
          <TabsTrigger value="payments">Pagos</TabsTrigger>
        </TabsList>

        <TabsContent value="sales" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="h-5 w-5" />
                  Ventas por Día
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <AreaChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="timestamp" 
                      tickFormatter={(value) => new Date(value).toLocaleDateString()}
                    />
                    <YAxis tickFormatter={(value) => `$${value.toLocaleString()}`} />
                    <Tooltip 
                      labelFormatter={(value) => new Date(value).toLocaleDateString()}
                      formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Ventas']}
                    />
                    <Area 
                      type="monotone" 
                      dataKey="sales" 
                      stroke="#8884d8" 
                      fill="#8884d8" 
                      fillOpacity={0.6}
                    />
                  </AreaChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Activity className="h-5 w-5" />
                  Transacciones por Día
                </CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={timeSeriesData}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="timestamp" 
                      tickFormatter={(value) => new Date(value).toLocaleDateString()}
                    />
                    <YAxis />
                    <Tooltip 
                      labelFormatter={(value) => new Date(value).toLocaleDateString()}
                      formatter={(value) => [Number(value).toLocaleString(), 'Transacciones']}
                    />
                    <Line 
                      type="monotone" 
                      dataKey="transactions" 
                      stroke="#82ca9d" 
                      strokeWidth={2}
                      dot={{ r: 4 }}
                    />
                  </LineChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Resumen de Rendimiento</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-3">
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Objetivo de Ventas</span>
                    <span className="text-sm text-muted-foreground">$50,000</span>
                  </div>
                  <Progress 
                    value={salesMetrics ? Math.min(100, (salesMetrics.totalSales / 50000) * 100) : 0} 
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground">
                    {salesMetrics ? 
                      `${((salesMetrics.totalSales / 50000) * 100).toFixed(1)}% del objetivo` : 
                      '0% del objetivo'
                    }
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Objetivo de Transacciones</span>
                    <span className="text-sm text-muted-foreground">1,000</span>
                  </div>
                  <Progress 
                    value={salesMetrics ? Math.min(100, (salesMetrics.totalTransactions / 1000) * 100) : 0} 
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground">
                    {salesMetrics ? 
                      `${((salesMetrics.totalTransactions / 1000) * 100).toFixed(1)}% del objetivo` : 
                      '0% del objetivo'
                    }
                  </p>
                </div>

                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium">Objetivo de Margen</span>
                    <span className="text-sm text-muted-foreground">25%</span>
                  </div>
                  <Progress 
                    value={salesMetrics ? Math.min(100, (salesMetrics.profitMargin / 25) * 100) : 0} 
                    className="h-2"
                  />
                  <p className="text-xs text-muted-foreground">
                    {salesMetrics ? 
                      `${((salesMetrics.profitMargin / 25) * 100).toFixed(1)}% del objetivo` : 
                      '0% del objetivo'
                    }
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="products" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Top 10 Productos por Ventas</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={productMetrics.slice(0, 10)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="name" 
                      angle={-45}
                      textAnchor="end"
                      height={100}
                      fontSize={12}
                    />
                    <YAxis tickFormatter={(value) => `$${value.toLocaleString()}`} />
                    <Tooltip formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Ingresos']} />
                    <Bar dataKey="revenue" fill="#8884d8" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Distribución por Categorías</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={productMetrics.slice(0, 8)}
                      dataKey="revenue"
                      nameKey="category"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={(entry) => `${entry.category}: $${entry.revenue.toLocaleString()}`}
                    >
                      {productMetrics.slice(0, 8).map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Ingresos']} />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Productos Destacados</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {productMetrics.slice(0, 5).map((product) => (
                  <div key={product.id} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{product.name}</h4>
                      <p className="text-sm text-muted-foreground">{product.category}</p>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="text-sm font-medium">
                        {formatCurrency(product.revenue)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {product.quantitySold} vendidos
                      </div>
                    </div>
                    <Badge variant={product.stockLevel <= product.reorderPoint ? "destructive" : "default"}>
                      Stock: {product.stockLevel}
                    </Badge>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="customers" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Segmentación de Clientes</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={Object.entries(
                        customerMetrics.reduce((acc, customer) => {
                          acc[customer.segment] = (acc[customer.segment] || 0) + 1;
                          return acc;
                        }, {} as Record<string, number>)
                      ).map(([segment, count]) => ({ segment, count }))}
                      dataKey="count"
                      nameKey="segment"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={(entry) => `${entry.segment}: ${entry.count}`}
                    >
                      {Object.keys(customerMetrics.reduce((acc, customer) => {
                        acc[customer.segment] = true;
                        return acc;
                      }, {} as Record<string, boolean>)).map((segment, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip />
                    <Legend />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Top Clientes por Valor</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={customerMetrics.slice(0, 8)}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis 
                      dataKey="name" 
                      angle={-45}
                      textAnchor="end"
                      height={100}
                      fontSize={12}
                    />
                    <YAxis tickFormatter={(value) => `$${value.toLocaleString()}`} />
                    <Tooltip formatter={(value) => [`$${Number(value).toLocaleString()}`, 'Total Gastado']} />
                    <Bar dataKey="totalSpent" fill="#82ca9d" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Métodos de Pago por Volumen</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <RechartsPieChart>
                    <Pie
                      data={paymentMetrics}
                      dataKey="percentage"
                      nameKey="method"
                      cx="50%"
                      cy="50%"
                      outerRadius={80}
                      label={(entry) => `${entry.method}: ${entry.percentage.toFixed(1)}%`}
                    >
                      {paymentMetrics.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={CHART_COLORS[index % CHART_COLORS.length]} />
                      ))}
                    </Pie>
                    <Tooltip formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Porcentaje']} />
                  </RechartsPieChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Eficiencia de Métodos de Pago</CardTitle>
              </CardHeader>
              <CardContent>
                <ResponsiveContainer width="100%" height={300}>
                  <BarChart data={paymentMetrics}>
                    <CartesianGrid strokeDasharray="3 3" />
                    <XAxis dataKey="method" />
                    <YAxis />
                    <Tooltip formatter={(value) => [`${Number(value).toFixed(1)}%`, 'Tasa de Éxito']} />
                    <Bar dataKey="successRate" fill="#ffc658" />
                  </BarChart>
                </ResponsiveContainer>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Análisis de Comisiones</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {paymentMetrics.map((method) => (
                  <div key={method.method} className="flex items-center justify-between p-3 border rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium">{method.method}</h4>
                      <p className="text-sm text-muted-foreground">
                        {method.transactionCount} transacciones
                      </p>
                    </div>
                    <div className="text-right space-y-1">
                      <div className="text-sm font-medium">
                        Total: {formatCurrency(method.totalAmount)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        Comisiones: {formatCurrency(method.fees)}
                      </div>
                      <div className="text-xs font-medium text-green-600">
                        Neto: {formatCurrency(method.netAmount)}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Alert, AlertDescription } from '../ui/alert';
import { Progress } from '../ui/progress';
import { 
  TrendingUp, 
  TrendingDown, 
  BarChart3, 
  Users, 
  Calendar, 
  Target, 
  Award, 
  AlertTriangle, 
  CheckCircle,
  Star,
  Activity,
  DollarSign,
  Package,
  Clock,
  Zap,
  Brain,
  Gauge,
  ArrowUp,
  ArrowDown,
  Minus
} from 'lucide-react';
import { 
  salesAnalyticsService, 
  ForecastData, 
  ProductABC, 
  EmployeeMetrics, 
  TemporalComparison 
} from '../../services/salesAnalyticsService';

interface SalesAnalyticsProps {
  className?: string;
}

export default function SalesAnalyticsModule({ className }: SalesAnalyticsProps) {
  const [forecastData, setForecastData] = useState<ForecastData[]>([]);
  const [forecastMethod, setForecastMethod] = useState<'movingAverage' | 'linearRegression' | 'seasonal'>('movingAverage');
  const [abcAnalysis, setAbcAnalysis] = useState<ProductABC[]>([]);
  const [employeeMetrics, setEmployeeMetrics] = useState<EmployeeMetrics[]>([]);
  const [temporalComparisons, setTemporalComparisons] = useState<{
    daily: TemporalComparison[];
    weekly: TemporalComparison[];
    monthly: TemporalComparison[];
    yearly: TemporalComparison[];
  }>({ daily: [], weekly: [], monthly: [], yearly: [] });
  const [isLoading, setIsLoading] = useState(true);
  const [syncStatus, setSyncStatus] = useState<{
    lastSync: Date | null;
    salesCount: number;
    isLoading: boolean;
  }>({ lastSync: null, salesCount: 0, isLoading: false });

  useEffect(() => {
    loadAnalyticsData();
    
    // Actualizar estado de sincronización
    const status = salesAnalyticsService.getSyncStatus();
    setSyncStatus(status);
  }, []);

  const loadAnalyticsData = async () => {
    setIsLoading(true);
    try {
      // Cargar datos de forecasting
      setForecastData(salesAnalyticsService.forecastMovingAverage(30, 7));
      
      // Cargar análisis ABC
      const abc = salesAnalyticsService.getProductABCAnalysis();
      setAbcAnalysis(abc);
      
      // Guardar análisis ABC en Firebase
      await salesAnalyticsService.saveABCAnalysisToFirebase(abc);
      
      // Cargar métricas de empleados
      setEmployeeMetrics(salesAnalyticsService.getEmployeeMetrics());
      
      // Cargar comparaciones temporales
      setTemporalComparisons(salesAnalyticsService.getTemporalComparisons());
      
      // Actualizar estado de sincronización
      const status = salesAnalyticsService.getSyncStatus();
      setSyncStatus(status);
      
    } catch (error) {
      console.error('Error loading analytics data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleRefreshData = async () => {
    setIsLoading(true);
    try {
      // Refrescar datos desde Firebase
      await salesAnalyticsService.refreshData();
      
      // Recargar análisis
      await loadAnalyticsData();
      
      console.log('✅ Datos actualizados desde Firebase');
    } catch (error) {
      console.error('Error al refrescar datos:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleForecastMethodChange = async (method: 'movingAverage' | 'linearRegression' | 'seasonal') => {
    setForecastMethod(method);
    
    let forecast: ForecastData[] = [];
    
    switch (method) {
      case 'movingAverage':
        forecast = salesAnalyticsService.forecastMovingAverage(30, 7);
        break;
      case 'linearRegression':
        forecast = salesAnalyticsService.forecastLinearRegression(7);
        break;
      case 'seasonal':
        forecast = salesAnalyticsService.forecastSeasonal(30);
        break;
    }
    
    setForecastData(forecast);
    
    // Guardar forecast en Firebase
    await salesAnalyticsService.saveForecastToFirebase(forecast, method);
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'EUR'
    }).format(amount);
  };

  const formatPercentage = (percentage: number) => {
    return `${percentage.toFixed(1)}%`;
  };

  const getTrendIcon = (trend: 'up' | 'down' | 'stable') => {
    switch (trend) {
      case 'up':
        return <ArrowUp className="w-4 h-4 text-green-500" />;
      case 'down':
        return <ArrowDown className="w-4 h-4 text-red-500" />;
      default:
        return <Minus className="w-4 h-4 text-gray-500" />;
    }
  };

  const getConfidenceColor = (confidence: number) => {
    if (confidence >= 0.8) return 'text-green-600';
    if (confidence >= 0.6) return 'text-yellow-600';
    return 'text-red-600';
  };

  const getCategoryColor = (category: 'A' | 'B' | 'C') => {
    switch (category) {
      case 'A':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'B':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'C':
        return 'bg-red-100 text-red-800 border-red-200';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Activity className="w-8 h-8 mx-auto animate-spin mb-4" />
          <p>Cargando análisis de ventas...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className || ''}`}>
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <BarChart3 className="w-8 h-8" />
            Análisis de Ventas Avanzado
          </h1>
          <p className="text-gray-600 mt-1">
            Forecasting, análisis ABC, métricas de empleados y comparativas temporales
          </p>
          {syncStatus.lastSync && (
            <p className="text-sm text-gray-500 mt-1">
              📊 {syncStatus.salesCount} ventas analizadas • 
              Última actualización: {syncStatus.lastSync.toLocaleString('es-ES')}
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={handleRefreshData} 
            variant="outline"
            disabled={syncStatus.isLoading || isLoading}
          >
            <Activity className={`w-4 h-4 mr-2 ${syncStatus.isLoading ? 'animate-spin' : ''}`} />
            {syncStatus.isLoading ? 'Sincronizando...' : 'Actualizar desde Firebase'}
          </Button>
          <Button onClick={loadAnalyticsData} variant="outline" disabled={isLoading}>
            <Activity className="w-4 h-4 mr-2" />
            Recalcular
          </Button>
        </div>
      </div>

      <Tabs defaultValue="forecasting" className="space-y-6">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="forecasting" className="flex items-center gap-2">
            <Brain className="w-4 h-4" />
            Forecasting
          </TabsTrigger>
          <TabsTrigger value="abc-analysis" className="flex items-center gap-2">
            <Target className="w-4 h-4" />
            Análisis ABC
          </TabsTrigger>
          <TabsTrigger value="employees" className="flex items-center gap-2">
            <Users className="w-4 h-4" />
            Empleados
          </TabsTrigger>
          <TabsTrigger value="temporal" className="flex items-center gap-2">
            <Calendar className="w-4 h-4" />
            Comparativas
          </TabsTrigger>
        </TabsList>

        {/* Tab de Forecasting */}
        <TabsContent value="forecasting" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Predicción de Ventas</h2>
            <Select value={forecastMethod} onValueChange={handleForecastMethodChange}>
              <SelectTrigger className="w-48">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="movingAverage">Promedio Móvil</SelectItem>
                <SelectItem value="linearRegression">Regresión Lineal</SelectItem>
                <SelectItem value="seasonal">Estacional</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {/* Resumen de Forecast */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Brain className="w-5 h-5" />
                  Resumen de Predicción
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Método:</span>
                    <Badge variant="outline">
                      {forecastMethod === 'movingAverage' ? 'Promedio Móvil' :
                       forecastMethod === 'linearRegression' ? 'Regresión Lineal' : 'Estacional'}
                    </Badge>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Períodos:</span>
                    <span className="font-medium">{forecastData.length} días</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-gray-600">Confianza promedio:</span>
                    <span className={`font-medium ${getConfidenceColor(
                      forecastData.reduce((sum, f) => sum + f.confidence, 0) / forecastData.length
                    )}`}>
                      {formatPercentage(
                        (forecastData.reduce((sum, f) => sum + f.confidence, 0) / forecastData.length) * 100
                      )}
                    </span>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Predicción Total */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Ventas Proyectadas
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center">
                  <div className="text-3xl font-bold text-green-600">
                    {formatCurrency(forecastData.reduce((sum, f) => sum + f.predicted, 0))}
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    Próximos {forecastData.length} días
                  </p>
                </div>
              </CardContent>
            </Card>

            {/* Tendencia */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Gauge className="w-5 h-5" />
                  Análisis de Tendencia
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const trendAnalysis = salesAnalyticsService.getTrendAnalysis(30);
                  return (
                    <div className="space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Tendencia:</span>
                        <Badge variant={
                          trendAnalysis.trend === 'growing' ? 'default' :
                          trendAnalysis.trend === 'declining' ? 'destructive' : 'secondary'
                        }>
                          {trendAnalysis.trend === 'growing' ? 'Creciente' :
                           trendAnalysis.trend === 'declining' ? 'Decreciente' : 'Estable'}
                        </Badge>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Crecimiento:</span>
                        <span className={`font-medium ${
                          trendAnalysis.growth > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {formatPercentage(trendAnalysis.growth)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-sm text-gray-600">Volatilidad:</span>
                        <span className="font-medium">
                          {formatPercentage(trendAnalysis.volatility)}
                        </span>
                      </div>
                    </div>
                  );
                })()}
              </CardContent>
            </Card>
          </div>

          {/* Tabla de Predicciones */}
          <Card>
            <CardHeader>
              <CardTitle>Predicciones Detalladas</CardTitle>
              <CardDescription>
                Predicciones diarias con niveles de confianza
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-2 max-h-96 overflow-auto">
                {forecastData.map((forecast, index) => (
                  <div
                    key={index}
                    className="flex items-center justify-between p-3 border rounded-lg"
                  >
                    <div className="flex items-center gap-3">
                      <div className="text-sm font-medium">
                        {forecast.date.toLocaleDateString('es-ES', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {forecast.method}
                      </Badge>
                    </div>
                    
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <div className="font-semibold">
                          {formatCurrency(forecast.predicted)}
                        </div>
                        <div className="flex items-center gap-1">
                          <span className="text-xs text-gray-500">Confianza:</span>
                          <span className={`text-xs font-medium ${getConfidenceColor(forecast.confidence)}`}>
                            {formatPercentage(forecast.confidence * 100)}
                          </span>
                        </div>
                      </div>
                      
                      <div className="w-20">
                        <Progress 
                          value={forecast.confidence * 100} 
                          className="h-2"
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Análisis ABC */}
        <TabsContent value="abc-analysis" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Análisis ABC de Productos</h2>
            <div className="flex gap-2">
              <Badge className="bg-green-100 text-green-800">A: Alta prioridad</Badge>
              <Badge className="bg-yellow-100 text-yellow-800">B: Media prioridad</Badge>
              <Badge className="bg-red-100 text-red-800">C: Baja prioridad</Badge>
            </div>
          </div>

          {/* Resumen ABC */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {['A', 'B', 'C'].map(category => {
              const products = abcAnalysis.filter(p => p.category === category);
              const totalRevenue = products.reduce((sum, p) => sum + p.totalRevenue, 0);
              
              return (
                <Card key={category}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      <Package className="w-5 h-5" />
                      Categoría {category}
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="text-center">
                      <div className="text-2xl font-bold">{products.length}</div>
                      <p className="text-sm text-gray-600">Productos</p>
                    </div>
                    <div className="text-center">
                      <div className="text-xl font-semibold text-green-600">
                        {formatCurrency(totalRevenue)}
                      </div>
                      <p className="text-sm text-gray-600">Ingresos totales</p>
                    </div>
                    <div className="text-center">
                      <div className="text-lg font-medium">
                        {formatPercentage(
                          (totalRevenue / abcAnalysis.reduce((sum, p) => sum + p.totalRevenue, 0)) * 100
                        )}
                      </div>
                      <p className="text-sm text-gray-600">del total</p>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Tabla de Productos ABC */}
          <Card>
            <CardHeader>
              <CardTitle>Análisis Detallado por Producto</CardTitle>
              <CardDescription>
                Clasificación ABC basada en ingresos, volumen y rentabilidad
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3 max-h-96 overflow-auto">
                {abcAnalysis.map((product, index) => (
                  <div
                    key={product.productId}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-lg font-bold text-gray-400">
                        #{index + 1}
                      </div>
                      <div>
                        <h3 className="font-semibold">{product.productName}</h3>
                        <p className="text-sm text-gray-600">{product.recommendation}</p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-6">
                      <div className="text-right">
                        <div className="font-semibold">
                          {formatCurrency(product.totalRevenue)}
                        </div>
                        <div className="text-sm text-gray-600">
                          {formatPercentage(product.revenuePercentage)} del total
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="font-medium">
                          {product.totalQuantity} unidades
                        </div>
                        <div className="text-sm text-gray-600">
                          Margen: {formatPercentage(product.marginPercentage)}
                        </div>
                      </div>
                      
                      <Badge className={getCategoryColor(product.category)}>
                        Categoría {product.category}
                      </Badge>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Empleados */}
        <TabsContent value="employees" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Métricas de Rendimiento por Empleado</h2>
            <Badge variant="outline">
              {employeeMetrics.length} empleados activos
            </Badge>
          </div>

          {/* Resumen de empleados */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Award className="w-5 h-5" />
                  Top Performer
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const topEmployee = employeeMetrics[0];
                  return topEmployee ? (
                    <div className="text-center">
                      <div className="font-bold text-lg">{topEmployee.employeeName}</div>
                      <div className="text-green-600 font-semibold">
                        {formatCurrency(topEmployee.totalRevenue)}
                      </div>
                      <Badge className="mt-2">🥇 #1</Badge>
                    </div>
                  ) : (
                    <p className="text-gray-500">No hay datos</p>
                  );
                })()}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  Mayor Eficiencia
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const mostEfficient = [...employeeMetrics].sort((a, b) => b.efficiency - a.efficiency)[0];
                  return mostEfficient ? (
                    <div className="text-center">
                      <div className="font-bold text-lg">{mostEfficient.employeeName}</div>
                      <div className="text-blue-600 font-semibold">
                        {mostEfficient.efficiency.toFixed(1)}
                      </div>
                      <Badge variant="secondary" className="mt-2">⚡ Eficiente</Badge>
                    </div>
                  ) : (
                    <p className="text-gray-500">No hay datos</p>
                  );
                })()}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Users className="w-5 h-5" />
                  Mejor Conversión
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const bestConversion = [...employeeMetrics].sort((a, b) => b.conversionRate - a.conversionRate)[0];
                  return bestConversion ? (
                    <div className="text-center">
                      <div className="font-bold text-lg">{bestConversion.employeeName}</div>
                      <div className="text-purple-600 font-semibold">
                        {formatPercentage(bestConversion.conversionRate)}
                      </div>
                      <Badge variant="outline" className="mt-2">🎯 Conversión</Badge>
                    </div>
                  ) : (
                    <p className="text-gray-500">No hay datos</p>
                  );
                })()}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Mayor Crecimiento
                </CardTitle>
              </CardHeader>
              <CardContent>
                {(() => {
                  const fastestGrowth = [...employeeMetrics].sort((a, b) => b.growth - a.growth)[0];
                  return fastestGrowth ? (
                    <div className="text-center">
                      <div className="font-bold text-lg">{fastestGrowth.employeeName}</div>
                      <div className="text-green-600 font-semibold">
                        {fastestGrowth.growth > 0 ? '+' : ''}{formatPercentage(fastestGrowth.growth)}
                      </div>
                      <Badge variant="default" className="mt-2">📈 Crecimiento</Badge>
                    </div>
                  ) : (
                    <p className="text-gray-500">No hay datos</p>
                  );
                })()}
              </CardContent>
            </Card>
          </div>

          {/* Tabla detallada de empleados */}
          <Card>
            <CardHeader>
              <CardTitle>Análisis Detallado de Empleados</CardTitle>
              <CardDescription>
                Métricas completas de rendimiento y productividad
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {employeeMetrics.map((employee) => (
                  <div
                    key={employee.employeeId}
                    className="p-4 border rounded-lg space-y-3"
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className="text-lg font-bold">#{employee.ranking}</div>
                        <div>
                          <h3 className="font-semibold text-lg">{employee.employeeName}</h3>
                          <div className="flex gap-2 mt-1">
                            {employee.ranking === 1 && <Badge>🥇 Top Performer</Badge>}
                            {employee.efficiency > 2 && <Badge variant="secondary">⚡ Alta Eficiencia</Badge>}
                            {employee.growth > 10 && <Badge variant="outline">📈 Crecimiento</Badge>}
                          </div>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className="text-2xl font-bold text-green-600">
                          {formatCurrency(employee.totalRevenue)}
                        </div>
                        <div className="text-sm text-gray-600">Ingresos totales</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                      <div className="text-center p-2 bg-gray-50 rounded">
                        <div className="font-semibold">{employee.totalSales}</div>
                        <div className="text-xs text-gray-600">Ventas</div>
                      </div>
                      <div className="text-center p-2 bg-gray-50 rounded">
                        <div className="font-semibold">{formatCurrency(employee.averageTicket)}</div>
                        <div className="text-xs text-gray-600">Ticket Promedio</div>
                      </div>
                      <div className="text-center p-2 bg-gray-50 rounded">
                        <div className="font-semibold">{employee.salesPerDay.toFixed(1)}</div>
                        <div className="text-xs text-gray-600">Ventas/Día</div>
                      </div>
                      <div className="text-center p-2 bg-gray-50 rounded">
                        <div className="font-semibold">{formatPercentage(employee.conversionRate)}</div>
                        <div className="text-xs text-gray-600">Conversión</div>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <h4 className="font-medium text-sm mb-2">🎯 Fortalezas:</h4>
                        <ul className="text-sm space-y-1">
                          {employee.strengths.map((strength, index) => (
                            <li key={index} className="flex items-center gap-2">
                              <CheckCircle className="w-3 h-3 text-green-500" />
                              {strength}
                            </li>
                          ))}
                        </ul>
                      </div>
                      
                      <div>
                        <h4 className="font-medium text-sm mb-2">📈 Áreas de Mejora:</h4>
                        <ul className="text-sm space-y-1">
                          {employee.improvements.map((improvement, index) => (
                            <li key={index} className="flex items-center gap-2">
                              <AlertTriangle className="w-3 h-3 text-orange-500" />
                              {improvement}
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium text-sm mb-2">🏆 Productos Top:</h4>
                      <div className="flex gap-2">
                        {employee.topProducts.map((product, index) => (
                          <Badge key={index} variant="outline" className="text-xs">
                            {product}
                          </Badge>
                        ))}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Comparativas Temporales */}
        <TabsContent value="temporal" className="space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-semibold">Comparativas Temporales</h2>
            <Badge variant="outline">
              Análisis período sobre período
            </Badge>
          </div>

          {/* Comparaciones Diarias */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Comparación Diaria
              </CardTitle>
              <CardDescription>
                Comparación de ventas del día actual vs día anterior
              </CardDescription>
            </CardHeader>
            <CardContent>
              {temporalComparisons.daily.length > 0 ? (
                <div className="space-y-3">
                  {temporalComparisons.daily.map((comparison, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="flex items-center gap-3">
                        {getTrendIcon(comparison.trend)}
                        <div>
                          <h3 className="font-semibold">{comparison.period}</h3>
                          <p className="text-sm text-gray-600">
                            Actual: {formatCurrency(comparison.current)} | 
                            Anterior: {formatCurrency(comparison.previous)}
                          </p>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <div className={`text-lg font-bold ${
                          comparison.change > 0 ? 'text-green-600' : 
                          comparison.change < 0 ? 'text-red-600' : 'text-gray-600'
                        }`}>
                          {comparison.change > 0 ? '+' : ''}{formatCurrency(comparison.change)}
                        </div>
                        <div className={`text-sm ${
                          comparison.changePercentage > 0 ? 'text-green-600' : 
                          comparison.changePercentage < 0 ? 'text-red-600' : 'text-gray-600'
                        }`}>
                          {comparison.changePercentage > 0 ? '+' : ''}{formatPercentage(comparison.changePercentage)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <Alert>
                  <AlertTriangle className="w-4 h-4" />
                  <AlertDescription>
                    No hay suficientes datos para realizar comparaciones diarias.
                    Se necesitan al menos 2 días de datos de ventas.
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>

          {/* Placeholder para otras comparaciones */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="w-5 h-5" />
                  Comparación Semanal
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <Calendar className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600">Próximamente</p>
                  <Badge variant="outline" className="mt-2">En desarrollo</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Comparación Mensual
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <BarChart3 className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600">Próximamente</p>
                  <Badge variant="outline" className="mt-2">En desarrollo</Badge>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="w-5 h-5" />
                  Comparación Anual
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="text-center py-8">
                  <TrendingUp className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600">Próximamente</p>
                  <Badge variant="outline" className="mt-2">En desarrollo</Badge>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import {
  TrendingUp,
  TrendingDown,
  BarChart3,
  PieChart,
  Calculator,
  Target,
  Zap,
  BrainCircuit,
  Activity,
  AlertTriangle,
  CheckCircle,
  Eye,
  Download,
  RefreshCw,
  Calendar,
  Users,
  Package,
  DollarSign
} from 'lucide-react';
import {
  LineChart,
  Line,
  AreaChart,
  Area,
  BarChart,
  Bar,
  ScatterChart,
  Scatter,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  ReferenceLine
} from 'recharts';
import { analyticsService, SalesMetrics, ProductMetrics, CustomerMetrics, TimeSeriesData, TrendAnalysis } from '@/services/analyticsService';

// Tipos para análisis avanzados
interface PredictionData {
  date: Date;
  actualSales?: number;
  predictedSales: number;
  confidence: number;
  trend: 'up' | 'down' | 'stable';
}

interface SeasonalPattern {
  period: string;
  factor: number;
  confidence: number;
  description: string;
}

interface AnomalyDetection {
  date: Date;
  value: number;
  expectedValue: number;
  severity: 'low' | 'medium' | 'high';
  type: 'spike' | 'drop' | 'unusual_pattern';
  description: string;
}

interface CorrelationAnalysis {
  metric1: string;
  metric2: string;
  correlation: number;
  strength: 'weak' | 'moderate' | 'strong';
  direction: 'positive' | 'negative';
  significance: number;
}

interface ForecastScenario {
  name: string;
  description: string;
  assumptions: string[];
  salesGrowth: number;
  confidence: number;
  riskLevel: 'low' | 'medium' | 'high';
}

export default function AdvancedAnalyticsModule() {
  const [isLoading, setIsLoading] = useState(false);
  const [selectedMetric, setSelectedMetric] = useState('sales');
  const [timeHorizon, setTimeHorizon] = useState('30'); // días
  const [analysisType, setAnalysisType] = useState('trends');
  
  // Estados de análisis
  const [predictions, setPredictions] = useState<PredictionData[]>([]);
  const [seasonalPatterns, setSeasonalPatterns] = useState<SeasonalPattern[]>([]);
  const [anomalies, setAnomalies] = useState<AnomalyDetection[]>([]);
  const [correlations, setCorrelations] = useState<CorrelationAnalysis[]>([]);
  const [scenarios, setScenarios] = useState<ForecastScenario[]>([]);
  const [trendAnalysis, setTrendAnalysis] = useState<TrendAnalysis[]>([]);
  
  // Datos base
  const [timeSeriesData, setTimeSeriesData] = useState<TimeSeriesData[]>([]);
  const [salesMetrics, setSalesMetrics] = useState<SalesMetrics | null>(null);
  const [productMetrics, setProductMetrics] = useState<ProductMetrics[]>([]);

  // Filtros
  const [dateRange, setDateRange] = useState(() => {
    const end = new Date();
    const start = new Date();
    start.setDate(end.getDate() - 90); // Últimos 90 días por defecto
    return { start, end };
  });

  useEffect(() => {
    loadAnalyticsData();
  }, [dateRange, selectedMetric]);

  const loadAnalyticsData = async () => {
    setIsLoading(true);
    
    try {
      const filter = { dateRange };
      
      // Cargar datos base
      const [sales, timeSeries, products] = await Promise.all([
        Promise.resolve(analyticsService.getSalesMetrics(filter)),
        Promise.resolve(analyticsService.getTimeSeriesData(filter, 'day')),
        Promise.resolve(analyticsService.getProductMetrics(filter))
      ]);

      setSalesMetrics(sales);
      setTimeSeriesData(timeSeries);
      setProductMetrics(products);

      // Ejecutar análisis avanzados
      await runAdvancedAnalysis(timeSeries, sales);
      
    } catch (error) {
      console.error('Error loading analytics data:', error);
    } finally {
      setIsLoading(false);
    }
  };

  const runAdvancedAnalysis = async (timeSeries: TimeSeriesData[], sales: SalesMetrics) => {
    // Análisis de tendencias
    const trends = [
      analyticsService.getTrendAnalysis('totalSales', { dateRange }),
      analyticsService.getTrendAnalysis('totalTransactions', { dateRange }),
      analyticsService.getTrendAnalysis('averageTicket', { dateRange }),
      analyticsService.getTrendAnalysis('grossProfit', { dateRange })
    ];
    setTrendAnalysis(trends);

    // Predicciones (algoritmo simple de regresión lineal)
    const predictions = generatePredictions(timeSeries);
    setPredictions(predictions);

    // Detección de anomalías
    const anomalies = detectAnomalies(timeSeries);
    setAnomalies(anomalies);

    // Análisis de patrones estacionales
    const patterns = analyzeSeasonalPatterns(timeSeries);
    setSeasonalPatterns(patterns);

    // Análisis de correlaciones
    const correlations = analyzeCorrelations(timeSeries);
    setCorrelations(correlations);

    // Escenarios de forecast
    const scenarios = generateForecastScenarios(sales, trends);
    setScenarios(scenarios);
  };

  // Algoritmo simple de predicción usando regresión lineal
  const generatePredictions = (data: TimeSeriesData[]): PredictionData[] => {
    if (data.length < 7) return [];

    const salesData = data.map((d, i) => ({ x: i, y: d.sales }));
    
    // Calcular regresión lineal simple
    const n = salesData.length;
    const sumX = salesData.reduce((sum, point) => sum + point.x, 0);
    const sumY = salesData.reduce((sum, point) => sum + point.y, 0);
    const sumXY = salesData.reduce((sum, point) => sum + point.x * point.y, 0);
    const sumXX = salesData.reduce((sum, point) => sum + point.x * point.x, 0);

    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;

    // Calcular R²
    const meanY = sumY / n;
    const ssTotal = salesData.reduce((sum, point) => sum + Math.pow(point.y - meanY, 2), 0);
    const ssRes = salesData.reduce((sum, point) => {
      const predicted = slope * point.x + intercept;
      return sum + Math.pow(point.y - predicted, 2);
    }, 0);
    const rSquared = 1 - (ssRes / ssTotal);

    // Generar predicciones
    const predictions: PredictionData[] = [];
    const daysToPredict = parseInt(timeHorizon);
    
    for (let i = 0; i < daysToPredict; i++) {
      const futureX = n + i;
      const predictedSales = Math.max(0, slope * futureX + intercept);
      const futureDate = new Date(data[data.length - 1].timestamp);
      futureDate.setDate(futureDate.getDate() + i + 1);
      
      // Agregar variabilidad estacional simulada
      const seasonalFactor = 1 + 0.1 * Math.sin((futureX * 2 * Math.PI) / 7); // Patrón semanal
      const adjustedPrediction = predictedSales * seasonalFactor;
      
      predictions.push({
        date: futureDate,
        predictedSales: adjustedPrediction,
        confidence: Math.min(0.95, rSquared * 0.8), // Confianza basada en R²
        trend: slope > 0 ? 'up' : slope < 0 ? 'down' : 'stable'
      });
    }

    return predictions;
  };

  // Detección de anomalías usando Z-score
  const detectAnomalies = (data: TimeSeriesData[]): AnomalyDetection[] => {
    if (data.length < 7) return [];

    const values = data.map(d => d.sales);
    const mean = values.reduce((sum, val) => sum + val, 0) / values.length;
    const std = Math.sqrt(values.reduce((sum, val) => sum + Math.pow(val - mean, 2), 0) / values.length);

    const anomalies: AnomalyDetection[] = [];
    const threshold = 2; // Z-score threshold

    data.forEach((point, index) => {
      const zScore = Math.abs(point.sales - mean) / std;
      
      if (zScore > threshold) {
        const severity: AnomalyDetection['severity'] = 
          zScore > 3 ? 'high' : 
          zScore > 2.5 ? 'medium' : 'low';
        
        const type: AnomalyDetection['type'] = 
          point.sales > mean ? 'spike' : 'drop';

        anomalies.push({
          date: point.timestamp,
          value: point.sales,
          expectedValue: mean,
          severity,
          type,
          description: `${type === 'spike' ? 'Pico' : 'Caída'} anómalo de ventas (${(zScore * 100).toFixed(0)}% sobre el promedio)`
        });
      }
    });

    return anomalies.slice(-10); // Últimas 10 anomalías
  };

  // Análisis de patrones estacionales
  const analyzeSeasonalPatterns = (data: TimeSeriesData[]): SeasonalPattern[] => {
    if (data.length < 14) return [];

    const patterns: SeasonalPattern[] = [];

    // Análisis por día de la semana
    const dayOfWeekSales = new Array(7).fill(0);
    const dayOfWeekCounts = new Array(7).fill(0);

    data.forEach(point => {
      const dayOfWeek = point.timestamp.getDay();
      dayOfWeekSales[dayOfWeek] += point.sales;
      dayOfWeekCounts[dayOfWeek]++;
    });

    const avgDailySales = dayOfWeekSales.map((total, i) => 
      dayOfWeekCounts[i] > 0 ? total / dayOfWeekCounts[i] : 0
    );

    const totalAvg = avgDailySales.reduce((sum, val) => sum + val, 0) / 7;

    const dayNames = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

    avgDailySales.forEach((avgSales, dayIndex) => {
      if (avgSales > 0) {
        const factor = avgSales / totalAvg;
        if (Math.abs(factor - 1) > 0.1) { // Solo patrones significativos
          patterns.push({
            period: dayNames[dayIndex],
            factor,
            confidence: Math.min(0.9, dayOfWeekCounts[dayIndex] / 10),
            description: `${dayNames[dayIndex]}s tienen ${factor > 1 ? 'mayores' : 'menores'} ventas (${(factor * 100).toFixed(0)}% del promedio)`
          });
        }
      }
    });

    return patterns;
  };

  // Análisis de correlaciones
  const analyzeCorrelations = (data: TimeSeriesData[]): CorrelationAnalysis[] => {
    if (data.length < 10) return [];

    const correlations: CorrelationAnalysis[] = [];

    // Función para calcular correlación de Pearson
    const calculateCorrelation = (x: number[], y: number[]): number => {
      const n = x.length;
      const sumX = x.reduce((sum, val) => sum + val, 0);
      const sumY = y.reduce((sum, val) => sum + val, 0);
      const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
      const sumXX = x.reduce((sum, val) => sum + val * val, 0);
      const sumYY = y.reduce((sum, val) => sum + val * val, 0);

      const numerator = n * sumXY - sumX * sumY;
      const denominator = Math.sqrt((n * sumXX - sumX * sumX) * (n * sumYY - sumY * sumY));

      return denominator === 0 ? 0 : numerator / denominator;
    };

    // Extraer métricas
    const sales = data.map(d => d.sales);
    const transactions = data.map(d => d.transactions);
    const customers = data.map(d => d.customers);
    const avgTicket = data.map(d => d.averageTicket);

    // Analizar correlaciones importantes
    const correlationPairs = [
      { x: sales, y: transactions, names: ['Ventas', 'Transacciones'] },
      { x: sales, y: customers, names: ['Ventas', 'Clientes Únicos'] },
      { x: transactions, y: customers, names: ['Transacciones', 'Clientes Únicos'] },
      { x: avgTicket, y: sales, names: ['Ticket Promedio', 'Ventas'] }
    ];

    correlationPairs.forEach(({ x, y, names }) => {
      const correlation = calculateCorrelation(x, y);
      const absCorr = Math.abs(correlation);
      
      if (absCorr > 0.3) { // Solo correlaciones significativas
        correlations.push({
          metric1: names[0],
          metric2: names[1],
          correlation,
          strength: absCorr > 0.7 ? 'strong' : absCorr > 0.5 ? 'moderate' : 'weak',
          direction: correlation > 0 ? 'positive' : 'negative',
          significance: absCorr
        });
      }
    });

    return correlations;
  };

  // Generar escenarios de forecast
  const generateForecastScenarios = (sales: SalesMetrics, trends: TrendAnalysis[]): ForecastScenario[] => {
    const salesTrend = trends.find(t => t.metric === 'totalSales');
    const currentGrowthRate = salesTrend ? salesTrend.percentageChange / 100 : 0;

    return [
      {
        name: 'Conservador',
        description: 'Crecimiento estable con factores de riesgo considerados',
        assumptions: [
          'Mantiene tendencia actual con ligera desaceleración',
          'Sin eventos extraordinarios',
          'Competencia estable'
        ],
        salesGrowth: Math.max(-0.05, currentGrowthRate * 0.7),
        confidence: 0.85,
        riskLevel: 'low'
      },
      {
        name: 'Realista',
        description: 'Proyección basada en tendencias actuales',
        assumptions: [
          'Continúa la tendencia actual',
          'Factores estacionales normales',
          'Sin cambios significativos en el mercado'
        ],
        salesGrowth: currentGrowthRate,
        confidence: 0.75,
        riskLevel: 'medium'
      },
      {
        name: 'Optimista',
        description: 'Crecimiento acelerado con factores positivos',
        assumptions: [
          'Mejoras en marketing y ventas',
          'Expansión de productos',
          'Condiciones de mercado favorables'
        ],
        salesGrowth: currentGrowthRate + 0.15,
        confidence: 0.60,
        riskLevel: 'high'
      }
    ];
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'USD'
    }).format(amount);
  };

  const getTrendColor = (trend: string) => {
    switch (trend) {
      case 'up': return 'text-green-600';
      case 'down': return 'text-red-600';
      default: return 'text-gray-600';
    }
  };

  const getAnomalySeverityColor = (severity: string) => {
    switch (severity) {
      case 'high': return 'destructive';
      case 'medium': return 'secondary';
      default: return 'outline';
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4" />
          <p>Procesando análisis avanzado...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Análisis Avanzado</h1>
          <p className="text-muted-foreground">
            Machine Learning, predicciones y análisis profundo de datos
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Select value={selectedMetric} onValueChange={setSelectedMetric}>
            <SelectTrigger className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="sales">Ventas</SelectItem>
              <SelectItem value="transactions">Transacciones</SelectItem>
              <SelectItem value="customers">Clientes</SelectItem>
              <SelectItem value="profit">Ganancia</SelectItem>
            </SelectContent>
          </Select>
          <Select value={timeHorizon} onValueChange={setTimeHorizon}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="7">7 días</SelectItem>
              <SelectItem value="14">14 días</SelectItem>
              <SelectItem value="30">30 días</SelectItem>
              <SelectItem value="60">60 días</SelectItem>
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={loadAnalyticsData} disabled={isLoading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${isLoading ? 'animate-spin' : ''}`} />
            Actualizar
          </Button>
        </div>
      </div>

      {/* Resumen de Análisis */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Predicción IA</CardTitle>
            <BrainCircuit className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {predictions.length > 0 ? 
                formatCurrency(predictions.reduce((sum, p) => sum + p.predictedSales, 0)) : 
                '$0'
              }
            </div>
            <p className="text-xs text-muted-foreground">
              Próximos {timeHorizon} días
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Confianza</CardTitle>
            <Target className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {predictions.length > 0 ? 
                `${(predictions[0].confidence * 100).toFixed(0)}%` : 
                '0%'
              }
            </div>
            <p className="text-xs text-muted-foreground">
              Precisión del modelo
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Anomalías</CardTitle>
            <AlertTriangle className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {anomalies.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Detectadas en el período
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Patrones</CardTitle>
            <Activity className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              {seasonalPatterns.length}
            </div>
            <p className="text-xs text-muted-foreground">
              Estacionales identificados
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Tabs de Análisis */}
      <Tabs defaultValue="predictions" className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="predictions">Predicciones</TabsTrigger>
          <TabsTrigger value="trends">Tendencias</TabsTrigger>
          <TabsTrigger value="anomalies">Anomalías</TabsTrigger>
          <TabsTrigger value="patterns">Patrones</TabsTrigger>
          <TabsTrigger value="scenarios">Escenarios</TabsTrigger>
        </TabsList>

        <TabsContent value="predictions" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <BrainCircuit className="h-5 w-5" />
                Predicciones de Ventas
              </CardTitle>
              <CardDescription>
                Predicciones generadas usando algoritmos de machine learning
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ResponsiveContainer width="100%" height={400}>
                <LineChart data={[
                  ...timeSeriesData.slice(-30).map(d => ({
                    date: d.timestamp.toISOString().split('T')[0],
                    actual: d.sales,
                    type: 'Histórico'
                  })),
                  ...predictions.slice(0, 30).map(p => ({
                    date: p.date.toISOString().split('T')[0],
                    predicted: p.predictedSales,
                    confidence: p.confidence * 100,
                    type: 'Predicción'
                  }))
                ]}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis 
                    dataKey="date" 
                    tickFormatter={(date) => new Date(date).toLocaleDateString()}
                  />
                  <YAxis tickFormatter={(value) => `$${value.toLocaleString()}`} />
                  <Tooltip 
                    labelFormatter={(date) => new Date(date).toLocaleDateString()}
                    formatter={(value, name) => [
                      `$${Number(value).toLocaleString()}`, 
                      name === 'actual' ? 'Ventas Reales' : 
                      name === 'predicted' ? 'Predicción' : 'Confianza (%)'
                    ]}
                  />
                  <Legend />
                  <Line 
                    type="monotone" 
                    dataKey="actual" 
                    stroke="#8884d8" 
                    strokeWidth={2}
                    name="Ventas Reales"
                  />
                  <Line 
                    type="monotone" 
                    dataKey="predicted" 
                    stroke="#82ca9d" 
                    strokeWidth={2}
                    strokeDasharray="5 5"
                    name="Predicción"
                  />
                </LineChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>

          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Métricas del Modelo</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Confianza Promedio</span>
                  <span className="text-sm">
                    {predictions.length > 0 ? 
                      `${((predictions.reduce((sum, p) => sum + p.confidence, 0) / predictions.length) * 100).toFixed(1)}%` : 
                      '0%'
                    }
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Tendencia Dominante</span>
                  <Badge variant={
                    predictions.length > 0 && predictions[0].trend === 'up' ? 'default' :
                    predictions.length > 0 && predictions[0].trend === 'down' ? 'destructive' : 'secondary'
                  }>
                    {predictions.length > 0 ? 
                      predictions[0].trend === 'up' ? 'Crecimiento' :
                      predictions[0].trend === 'down' ? 'Declive' : 'Estable' :
                      'Sin datos'
                    }
                  </Badge>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm font-medium">Período de Análisis</span>
                  <span className="text-sm">{timeSeriesData.length} días</span>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Resumen de Predicciones</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {predictions.slice(0, 5).map((prediction, index) => (
                  <div key={index} className="flex justify-between items-center">
                    <span className="text-sm">
                      {prediction.date.toLocaleDateString()}
                    </span>
                    <div className="text-right">
                      <div className="text-sm font-medium">
                        {formatCurrency(prediction.predictedSales)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {(prediction.confidence * 100).toFixed(0)}% confianza
                      </div>
                    </div>
                  </div>
                ))}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="trends" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {trendAnalysis.map((trend, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>{trend.metric.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}</span>
                    <Badge variant={trend.isSignificant ? "default" : "secondary"}>
                      {trend.isSignificant ? 'Significativo' : 'Normal'}
                    </Badge>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-4">
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Valor Actual</span>
                      <span className="text-sm">
                        {typeof trend.currentValue === 'number' && trend.currentValue > 1000 ? 
                          formatCurrency(trend.currentValue) : 
                          trend.currentValue.toFixed(2)
                        }
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Valor Anterior</span>
                      <span className="text-sm">
                        {typeof trend.previousValue === 'number' && trend.previousValue > 1000 ? 
                          formatCurrency(trend.previousValue) : 
                          trend.previousValue.toFixed(2)
                        }
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Cambio</span>
                      <span className={`text-sm font-medium ${getTrendColor(trend.trend)}`}>
                        {trend.percentageChange > 0 ? '+' : ''}{trend.percentageChange.toFixed(1)}%
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-sm font-medium">Confianza</span>
                      <span className="text-sm">
                        {(trend.confidence * 100).toFixed(0)}%
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="anomalies" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <AlertTriangle className="h-5 w-5" />
                Detección de Anomalías
              </CardTitle>
              <CardDescription>
                Eventos inusuales detectados en los datos de ventas
              </CardDescription>
            </CardHeader>
            <CardContent>
              {anomalies.length > 0 ? (
                <div className="space-y-4">
                  {anomalies.map((anomaly, index) => (
                    <div key={index} className="flex items-center justify-between p-4 border rounded-lg">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <Badge variant={getAnomalySeverityColor(anomaly.severity)}>
                            {anomaly.severity === 'high' ? 'Alta' : 
                             anomaly.severity === 'medium' ? 'Media' : 'Baja'}
                          </Badge>
                          <span className="text-sm font-medium">
                            {anomaly.date.toLocaleDateString()}
                          </span>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {anomaly.description}
                        </p>
                      </div>
                      <div className="text-right">
                        <div className="text-sm font-medium">
                          {formatCurrency(anomaly.value)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Esperado: {formatCurrency(anomaly.expectedValue)}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <CheckCircle className="h-12 w-12 text-green-500 mx-auto mb-4" />
                  <p className="text-muted-foreground">No se detectaron anomalías significativas</p>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="patterns" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle>Patrones Estacionales</CardTitle>
              </CardHeader>
              <CardContent>
                {seasonalPatterns.length > 0 ? (
                  <div className="space-y-4">
                    {seasonalPatterns.map((pattern, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <h4 className="font-medium">{pattern.period}</h4>
                          <p className="text-sm text-muted-foreground">
                            {pattern.description}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-medium ${
                            pattern.factor > 1 ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {(pattern.factor * 100).toFixed(0)}%
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {(pattern.confidence * 100).toFixed(0)}% confianza
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No se encontraron patrones estacionales significativos
                  </p>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Análisis de Correlaciones</CardTitle>
              </CardHeader>
              <CardContent>
                {correlations.length > 0 ? (
                  <div className="space-y-4">
                    {correlations.map((correlation, index) => (
                      <div key={index} className="flex items-center justify-between p-3 border rounded-lg">
                        <div>
                          <h4 className="font-medium">
                            {correlation.metric1} vs {correlation.metric2}
                          </h4>
                          <p className="text-sm text-muted-foreground">
                            Correlación {correlation.strength} {correlation.direction}
                          </p>
                        </div>
                        <div className="text-right">
                          <div className={`text-sm font-medium ${
                            correlation.direction === 'positive' ? 'text-green-600' : 'text-red-600'
                          }`}>
                            {correlation.correlation.toFixed(3)}
                          </div>
                          <div className="text-xs text-muted-foreground">
                            {(correlation.significance * 100).toFixed(0)}% significancia
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No se encontraron correlaciones significativas
                  </p>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="scenarios" className="space-y-4">
          <div className="grid gap-4">
            {scenarios.map((scenario, index) => (
              <Card key={index}>
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <span>Escenario {scenario.name}</span>
                    <Badge variant={
                      scenario.riskLevel === 'low' ? 'default' :
                      scenario.riskLevel === 'medium' ? 'secondary' : 'destructive'
                    }>
                      Riesgo {scenario.riskLevel === 'low' ? 'Bajo' : 
                                scenario.riskLevel === 'medium' ? 'Medio' : 'Alto'}
                    </Badge>
                  </CardTitle>
                  <CardDescription>{scenario.description}</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <h4 className="font-medium mb-2">Supuestos</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {scenario.assumptions.map((assumption, i) => (
                          <li key={i} className="flex items-start gap-2">
                            <span className="text-xs mt-1">•</span>
                            {assumption}
                          </li>
                        ))}
                      </ul>
                    </div>
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Crecimiento Esperado</span>
                        <span className={`text-sm font-medium ${
                          scenario.salesGrowth > 0 ? 'text-green-600' : 'text-red-600'
                        }`}>
                          {scenario.salesGrowth > 0 ? '+' : ''}{(scenario.salesGrowth * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm font-medium">Confianza</span>
                        <span className="text-sm">
                          {(scenario.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                      {salesMetrics && (
                        <div className="flex justify-between">
                          <span className="text-sm font-medium">Proyección Mensual</span>
                          <span className="text-sm font-medium">
                            {formatCurrency(salesMetrics.totalSales * (1 + scenario.salesGrowth))}
                          </span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
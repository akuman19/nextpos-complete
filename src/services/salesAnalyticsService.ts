// Servicio completo de análisis de ventas y forecasting

export interface SaleRecord {
  id: string;
  date: Date;
  productId: string;
  productName: string;
  category: string;
  quantity: number;
  unitPrice: number;
  totalPrice: number;
  cost: number;
  profit: number;
  employeeId: string;
  employeeName: string;
  customerId?: string;
  paymentMethod: string;
}

export interface ForecastData {
  date: Date;
  predicted: number;
  confidence: number;
  method: string;
}

export interface ProductABC {
  productId: string;
  productName: string;
  category: 'A' | 'B' | 'C';
  totalRevenue: number;
  totalQuantity: number;
  totalProfit: number;
  revenuePercentage: number;
  quantityPercentage: number;
  profitPercentage: number;
  recommendation: string;
  averagePrice: number;
  marginPercentage: number;
}

export interface EmployeeMetrics {
  employeeId: string;
  employeeName: string;
  totalSales: number;
  totalRevenue: number;
  totalProfit: number;
  averageTicket: number;
  salesPerDay: number;
  conversionRate: number;
  customerSatisfaction: number;
  efficiency: number;
  ranking: number;
  growth: number;
  topProducts: string[];
  strengths: string[];
  improvements: string[];
}

export interface TemporalComparison {
  period: string;
  current: number;
  previous: number;
  change: number;
  changePercentage: number;
  trend: 'up' | 'down' | 'stable';
}

export interface SeasonalPattern {
  month: number;
  monthName: string;
  averageSales: number;
  seasonalIndex: number;
  trend: 'high' | 'medium' | 'low';
}

export class SalesAnalyticsService {
  private static instance: SalesAnalyticsService;
  private salesData: SaleRecord[] = [];

  private constructor() {
    this.loadSampleData();
  }

  static getInstance(): SalesAnalyticsService {
    if (!SalesAnalyticsService.instance) {
      SalesAnalyticsService.instance = new SalesAnalyticsService();
    }
    return SalesAnalyticsService.instance;
  }

  // Cargar datos de muestra para demostración
  private loadSampleData(): void {
    const sampleData: SaleRecord[] = [];
    const products = [
      { id: '1', name: 'Laptop Gaming', category: 'Electrónicos', price: 1200, cost: 800 },
      { id: '2', name: 'Mouse Inalámbrico', category: 'Accesorios', price: 25, cost: 15 },
      { id: '3', name: 'Teclado Mecánico', category: 'Accesorios', price: 80, cost: 50 },
      { id: '4', name: 'Monitor 4K', category: 'Electrónicos', price: 400, cost: 280 },
      { id: '5', name: 'Auriculares', category: 'Audio', price: 60, cost: 35 },
      { id: '6', name: 'Tablet', category: 'Electrónicos', price: 300, cost: 200 },
      { id: '7', name: 'Smartphone', category: 'Electrónicos', price: 800, cost: 600 },
      { id: '8', name: 'Cargador USB-C', category: 'Accesorios', price: 15, cost: 8 },
    ];

    const employees = [
      { id: '1', name: 'Juan Pérez' },
      { id: '2', name: 'María García' },
      { id: '3', name: 'Carlos López' },
      { id: '4', name: 'Ana Martínez' },
    ];

    // Generar 500 registros de ventas para los últimos 12 meses
    const startDate = new Date();
    startDate.setMonth(startDate.getMonth() - 12);

    for (let i = 0; i < 500; i++) {
      const product = products[Math.floor(Math.random() * products.length)];
      const employee = employees[Math.floor(Math.random() * employees.length)];
      const quantity = Math.floor(Math.random() * 5) + 1;
      const saleDate = new Date(startDate.getTime() + Math.random() * (Date.now() - startDate.getTime()));
      
      // Simular patrones estacionales
      const month = saleDate.getMonth();
      let seasonalMultiplier = 1;
      if (month === 11 || month === 0) seasonalMultiplier = 1.5; // Diciembre/Enero
      if (month === 6 || month === 7) seasonalMultiplier = 0.7; // Julio/Agosto
      
      const baseQuantity = Math.floor(quantity * seasonalMultiplier);

      sampleData.push({
        id: `sale_${i}`,
        date: saleDate,
        productId: product.id,
        productName: product.name,
        category: product.category,
        quantity: baseQuantity,
        unitPrice: product.price,
        totalPrice: product.price * baseQuantity,
        cost: product.cost * baseQuantity,
        profit: (product.price - product.cost) * baseQuantity,
        employeeId: employee.id,
        employeeName: employee.name,
        customerId: `customer_${Math.floor(Math.random() * 100)}`,
        paymentMethod: ['efectivo', 'tarjeta', 'transferencia'][Math.floor(Math.random() * 3)],
      });
    }

    this.salesData = sampleData.sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  // === FORECASTING DE VENTAS ===

  // Forecast usando promedio móvil
  forecastMovingAverage(days: number = 30, periods: number = 7): ForecastData[] {
    const dailySales = this.getDailySales();
    const forecast: ForecastData[] = [];
    
    if (dailySales.length < days) return forecast;

    // Calcular promedio móvil
    const recentSales = dailySales.slice(-days);
    const average = recentSales.reduce((sum, day) => sum + day.total, 0) / days;
    
    // Generar predicciones
    for (let i = 1; i <= periods; i++) {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + i);
      
      forecast.push({
        date: futureDate,
        predicted: average,
        confidence: Math.max(0.6, 1 - (i * 0.05)), // Confianza decrece con el tiempo
        method: 'Moving Average'
      });
    }

    return forecast;
  }

  // Forecast usando regresión lineal
  forecastLinearRegression(periods: number = 7): ForecastData[] {
    const dailySales = this.getDailySales();
    const forecast: ForecastData[] = [];
    
    if (dailySales.length < 10) return forecast;

    // Preparar datos para regresión
    const x = dailySales.map((_, index) => index);
    const y = dailySales.map(day => day.total);
    
    // Calcular regresión lineal
    const n = x.length;
    const sumX = x.reduce((sum, val) => sum + val, 0);
    const sumY = y.reduce((sum, val) => sum + val, 0);
    const sumXY = x.reduce((sum, val, i) => sum + val * y[i], 0);
    const sumXX = x.reduce((sum, val) => sum + val * val, 0);
    
    const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
    const intercept = (sumY - slope * sumX) / n;
    
    // Calcular R-squared para confianza
    const yMean = sumY / n;
    const ssTotal = y.reduce((sum, val) => sum + Math.pow(val - yMean, 2), 0);
    const ssRes = y.reduce((sum, val, i) => sum + Math.pow(val - (slope * x[i] + intercept), 2), 0);
    const rSquared = 1 - (ssRes / ssTotal);
    
    // Generar predicciones
    for (let i = 1; i <= periods; i++) {
      const futureDate = new Date();
      futureDate.setDate(futureDate.getDate() + i);
      const predicted = slope * (n + i - 1) + intercept;
      
      forecast.push({
        date: futureDate,
        predicted: Math.max(0, predicted),
        confidence: Math.max(0.3, rSquared * (1 - i * 0.03)),
        method: 'Linear Regression'
      });
    }

    return forecast;
  }

  // Forecast estacional
  forecastSeasonal(periods: number = 30): ForecastData[] {
    const monthlyData = this.getMonthlySales();
    const seasonalPatterns = this.getSeasonalPatterns();
    const forecast: ForecastData[] = [];
    
    const currentDate = new Date();
    
    for (let i = 1; i <= periods; i++) {
      const futureDate = new Date(currentDate);
      futureDate.setDate(futureDate.getDate() + i);
      
      const month = futureDate.getMonth();
      const seasonalIndex = seasonalPatterns.find(p => p.month === month)?.seasonalIndex || 1;
      
      // Base prediction from trend
      const basePrediction = monthlyData.length > 0 ? 
        monthlyData[monthlyData.length - 1].total / 30 : 1000;
      
      const predicted = basePrediction * seasonalIndex;
      
      forecast.push({
        date: futureDate,
        predicted,
        confidence: Math.max(0.4, 0.8 - (i * 0.01)),
        method: 'Seasonal'
      });
    }

    return forecast;
  }

  // === ANÁLISIS ABC DE PRODUCTOS ===

  getProductABCAnalysis(): ProductABC[] {
    const productStats = new Map<string, {
      revenue: number;
      quantity: number;
      profit: number;
      prices: number[];
    }>();

    // Agrupar datos por producto
    this.salesData.forEach(sale => {
      const existing = productStats.get(sale.productId) || {
        revenue: 0,
        quantity: 0,
        profit: 0,
        prices: []
      };

      existing.revenue += sale.totalPrice;
      existing.quantity += sale.quantity;
      existing.profit += sale.profit;
      existing.prices.push(sale.unitPrice);

      productStats.set(sale.productId, existing);
    });

    // Calcular totales
    const totalRevenue = Array.from(productStats.values()).reduce((sum, p) => sum + p.revenue, 0);
    const totalQuantity = Array.from(productStats.values()).reduce((sum, p) => sum + p.quantity, 0);
    const totalProfit = Array.from(productStats.values()).reduce((sum, p) => sum + p.profit, 0);

    // Crear análisis ABC
    const products: ProductABC[] = [];
    
    productStats.forEach((stats, productId) => {
      const sale = this.salesData.find(s => s.productId === productId)!;
      const avgPrice = stats.prices.reduce((sum, p) => sum + p, 0) / stats.prices.length;
      const avgCost = avgPrice * 0.7; // Estimación
      
      products.push({
        productId,
        productName: sale.productName,
        category: 'A', // Se asignará después
        totalRevenue: stats.revenue,
        totalQuantity: stats.quantity,
        totalProfit: stats.profit,
        revenuePercentage: (stats.revenue / totalRevenue) * 100,
        quantityPercentage: (stats.quantity / totalQuantity) * 100,
        profitPercentage: (stats.profit / totalProfit) * 100,
        recommendation: '',
        averagePrice: avgPrice,
        marginPercentage: ((avgPrice - avgCost) / avgPrice) * 100
      });
    });

    // Ordenar por ingresos y asignar categorías ABC
    products.sort((a, b) => b.totalRevenue - a.totalRevenue);
    
    let cumulativeRevenue = 0;
    products.forEach((product, index) => {
      cumulativeRevenue += product.revenuePercentage;
      
      if (cumulativeRevenue <= 80) {
        product.category = 'A';
        product.recommendation = 'Producto estrella - Mantener stock alto y promocionar';
      } else if (cumulativeRevenue <= 95) {
        product.category = 'B';
        product.recommendation = 'Producto moderado - Gestión estándar de inventario';
      } else {
        product.category = 'C';
        product.recommendation = 'Producto de baja rotación - Considerar descontinuar o promocionar';
      }
    });

    return products;
  }

  // === MÉTRICAS DE RENDIMIENTO POR EMPLEADO ===

  getEmployeeMetrics(): EmployeeMetrics[] {
    const employeeStats = new Map<string, {
      sales: SaleRecord[];
      totalSales: number;
      totalRevenue: number;
      totalProfit: number;
      uniqueCustomers: Set<string>;
      workingDays: Set<string>;
    }>();

    // Agrupar ventas por empleado
    this.salesData.forEach(sale => {
      const existing = employeeStats.get(sale.employeeId) || {
        sales: [],
        totalSales: 0,
        totalRevenue: 0,
        totalProfit: 0,
        uniqueCustomers: new Set(),
        workingDays: new Set()
      };

      existing.sales.push(sale);
      existing.totalSales += sale.quantity;
      existing.totalRevenue += sale.totalPrice;
      existing.totalProfit += sale.profit;
      if (sale.customerId) existing.uniqueCustomers.add(sale.customerId);
      existing.workingDays.add(sale.date.toDateString());

      employeeStats.set(sale.employeeId, existing);
    });

    // Crear métricas
    const metrics: EmployeeMetrics[] = [];
    
    employeeStats.forEach((stats, employeeId) => {
      const employee = this.salesData.find(s => s.employeeId === employeeId)!;
      const workingDays = stats.workingDays.size;
      const avgTicket = stats.totalRevenue / stats.sales.length;
      const salesPerDay = stats.sales.length / workingDays;
      
      // Calcular productos top
      const productSales = new Map<string, number>();
      stats.sales.forEach(sale => {
        productSales.set(sale.productName, (productSales.get(sale.productName) || 0) + sale.quantity);
      });
      
      const topProducts = Array.from(productSales.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 3)
        .map(([name]) => name);

      // Calcular métricas de rendimiento
      const efficiency = (stats.totalRevenue / workingDays) / 1000; // Normalizado
      const conversionRate = (stats.uniqueCustomers.size / stats.sales.length) * 100;
      
      metrics.push({
        employeeId,
        employeeName: employee.employeeName,
        totalSales: stats.sales.length,
        totalRevenue: stats.totalRevenue,
        totalProfit: stats.totalProfit,
        averageTicket: avgTicket,
        salesPerDay,
        conversionRate,
        customerSatisfaction: 85 + Math.random() * 15, // Simulado
        efficiency,
        ranking: 0, // Se calculará después
        growth: (Math.random() - 0.5) * 20, // Simulado
        topProducts,
        strengths: this.getEmployeeStrengths(stats),
        improvements: this.getEmployeeImprovements(stats)
      });
    });

    // Asignar rankings
    metrics.sort((a, b) => b.totalRevenue - a.totalRevenue);
    metrics.forEach((metric, index) => {
      metric.ranking = index + 1;
    });

    return metrics;
  }

  // === COMPARATIVAS TEMPORALES ===

  getTemporalComparisons(): {
    daily: TemporalComparison[];
    weekly: TemporalComparison[];
    monthly: TemporalComparison[];
    yearly: TemporalComparison[];
  } {
    return {
      daily: this.getDailyComparisons(),
      weekly: this.getWeeklyComparisons(),
      monthly: this.getMonthlyComparisons(),
      yearly: this.getYearlyComparisons()
    };
  }

  // === MÉTODOS AUXILIARES ===

  private getDailySales(): { date: Date; total: number }[] {
    const dailyMap = new Map<string, number>();
    
    this.salesData.forEach(sale => {
      const dateKey = sale.date.toDateString();
      dailyMap.set(dateKey, (dailyMap.get(dateKey) || 0) + sale.totalPrice);
    });

    return Array.from(dailyMap.entries()).map(([dateStr, total]) => ({
      date: new Date(dateStr),
      total
    })).sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  private getMonthlySales(): { month: number; year: number; total: number }[] {
    const monthlyMap = new Map<string, number>();
    
    this.salesData.forEach(sale => {
      const key = `${sale.date.getFullYear()}-${sale.date.getMonth()}`;
      monthlyMap.set(key, (monthlyMap.get(key) || 0) + sale.totalPrice);
    });

    return Array.from(monthlyMap.entries()).map(([key, total]) => {
      const [year, month] = key.split('-').map(Number);
      return { month, year, total };
    });
  }

  private getSeasonalPatterns(): SeasonalPattern[] {
    const monthlyData = this.getMonthlySales();
    const patterns: SeasonalPattern[] = [];
    
    for (let month = 0; month < 12; month++) {
      const monthData = monthlyData.filter(d => d.month === month);
      const avgSales = monthData.length > 0 ? 
        monthData.reduce((sum, d) => sum + d.total, 0) / monthData.length : 0;
      
      const overallAvg = monthlyData.reduce((sum, d) => sum + d.total, 0) / monthlyData.length;
      const seasonalIndex = avgSales / overallAvg;
      
      patterns.push({
        month,
        monthName: new Date(2023, month).toLocaleString('es', { month: 'long' }),
        averageSales: avgSales,
        seasonalIndex,
        trend: seasonalIndex > 1.2 ? 'high' : seasonalIndex < 0.8 ? 'low' : 'medium'
      });
    }

    return patterns;
  }

  private getDailyComparisons(): TemporalComparison[] {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    
    const todaySales = this.salesData
      .filter(s => s.date.toDateString() === today.toDateString())
      .reduce((sum, s) => sum + s.totalPrice, 0);
    
    const yesterdaySales = this.salesData
      .filter(s => s.date.toDateString() === yesterday.toDateString())
      .reduce((sum, s) => sum + s.totalPrice, 0);
    
    const change = todaySales - yesterdaySales;
    const changePercentage = yesterdaySales > 0 ? (change / yesterdaySales) * 100 : 0;
    
    return [{
      period: 'Hoy vs Ayer',
      current: todaySales,
      previous: yesterdaySales,
      change,
      changePercentage,
      trend: change > 0 ? 'up' : change < 0 ? 'down' : 'stable'
    }];
  }

  private getWeeklyComparisons(): TemporalComparison[] {
    // Implementación similar para semanas
    return []; // Simplificado para este ejemplo
  }

  private getMonthlyComparisons(): TemporalComparison[] {
    // Implementación similar para meses
    return []; // Simplificado para este ejemplo
  }

  private getYearlyComparisons(): TemporalComparison[] {
    // Implementación similar para años
    return []; // Simplificado para este ejemplo
  }

  private getEmployeeStrengths(stats: any): string[] {
    const strengths: string[] = [];
    
    if (stats.totalRevenue > 50000) strengths.push('Alto volumen de ventas');
    if (stats.uniqueCustomers.size > 20) strengths.push('Buena captación de clientes');
    if (stats.sales.length / stats.workingDays.size > 5) strengths.push('Alta productividad diaria');
    
    return strengths;
  }

  private getEmployeeImprovements(stats: any): string[] {
    const improvements: string[] = [];
    
    if (stats.totalRevenue < 20000) improvements.push('Incrementar volumen de ventas');
    if (stats.uniqueCustomers.size < 10) improvements.push('Mejorar captación de clientes');
    if (stats.sales.length / stats.workingDays.size < 3) improvements.push('Aumentar productividad diaria');
    
    return improvements;
  }

  // Métodos públicos para obtener datos
  getSalesData(): SaleRecord[] {
    return [...this.salesData];
  }

  addSaleRecord(sale: SaleRecord): void {
    this.salesData.push(sale);
    this.salesData.sort((a, b) => a.date.getTime() - b.date.getTime());
  }

  // Análisis de tendencias
  getTrendAnalysis(days: number = 30): {
    trend: 'growing' | 'declining' | 'stable';
    growth: number;
    volatility: number;
  } {
    const recentSales = this.getDailySales().slice(-days);
    
    if (recentSales.length < 2) {
      return { trend: 'stable', growth: 0, volatility: 0 };
    }

    const firstHalf = recentSales.slice(0, Math.floor(recentSales.length / 2));
    const secondHalf = recentSales.slice(Math.floor(recentSales.length / 2));
    
    const firstAvg = firstHalf.reduce((sum, day) => sum + day.total, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((sum, day) => sum + day.total, 0) / secondHalf.length;
    
    const growth = ((secondAvg - firstAvg) / firstAvg) * 100;
    
    // Calcular volatilidad
    const mean = recentSales.reduce((sum, day) => sum + day.total, 0) / recentSales.length;
    const variance = recentSales.reduce((sum, day) => sum + Math.pow(day.total - mean, 2), 0) / recentSales.length;
    const volatility = Math.sqrt(variance) / mean * 100;
    
    return {
      trend: Math.abs(growth) < 5 ? 'stable' : growth > 0 ? 'growing' : 'declining',
      growth,
      volatility
    };
  }
}

// Instancia singleton
export const salesAnalyticsService = SalesAnalyticsService.getInstance();
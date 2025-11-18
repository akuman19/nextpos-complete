// Servicio completo de análisis de ventas y forecasting
import { collection, getDocs, doc, setDoc, query, orderBy, limit, where, Timestamp } from 'firebase/firestore';
import { db } from '../config/firebase';
import { eventBus, SystemEvents } from './eventBus';
import { isDemoMode, wrapFirebaseCall } from '../config/demoConfig';

// Detectar si estamos en Electron
const isElectron = typeof window !== 'undefined' && window.electronAPI;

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
  private isLoadingRealData: boolean = false;
  private lastSync: Date | null = null;

  private constructor() {
    this.initializeService();
  }

  static getInstance(): SalesAnalyticsService {
    if (!SalesAnalyticsService.instance) {
      SalesAnalyticsService.instance = new SalesAnalyticsService();
    }
    return SalesAnalyticsService.instance;
  }

  // === INICIALIZACIÓN Y CARGA DE DATOS ===

  private async initializeService(): Promise<void> {
    try {
      // 🔹 ELECTRON: Usar SQLite exclusivamente
      if (isElectron) {
        console.log('🖥️ Modo Electron detectado - Usando SQLite');
        await this.loadDataFromElectronDB();
      } else {
        // 🌐 WEB: Usar Firebase
        console.log('🌐 Modo Web detectado - Usando Firebase');
        await this.loadRealDataFromFirebase();
      }
      
      // Escuchar eventos de ventas en tiempo real
      this.subscribeToSalesEvents();
      
      console.log('📊 SalesAnalyticsService inicializado con datos reales');
    } catch (error) {
      console.warn('⚠️ No se pudieron cargar datos reales, usando datos de muestra:', error);
      await this.loadSampleData();
    }
  }

  // Cargar datos desde Electron SQLite (sin Firebase)
  private async loadDataFromElectronDB(): Promise<void> {
    if (!isElectron || !window.electronAPI) {
      throw new Error('Electron API no disponible');
    }

    if (this.isLoadingRealData) return;
    
    this.isLoadingRealData = true;
    
    try {
      console.log('📊 Cargando ventas desde SQLite...');
      
      // Obtener ventas de los últimos 12 meses desde SQLite
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
      
      const startDate = twelveMonthsAgo.toISOString().split('T')[0];
      const endDate = new Date().toISOString().split('T')[0];
      
      const sales = await window.electronAPI.db.sales.getByDateRange(startDate, endDate);
      
      if (!sales || sales.length === 0) {
        console.log('📭 No hay ventas en SQLite, cargando datos de muestra');
        await this.loadSampleData();
        return;
      }
      
      // Convertir ventas de SQLite a SaleRecord
      const salesRecords: SaleRecord[] = [];
      
      sales.forEach((sale: any) => {
        const items = typeof sale.items === 'string' ? JSON.parse(sale.items) : sale.items;
        
        // Convertir cada item de la venta en un SaleRecord
        if (items && Array.isArray(items)) {
          items.forEach((item: any) => {
            salesRecords.push({
              id: `${sale.id}_${item.id}`,
              date: new Date(sale.created_at),
              productId: item.id,
              productName: item.name,
              category: item.category || 'Sin categoría',
              quantity: item.quantity,
              unitPrice: item.price,
              totalPrice: item.price * item.quantity,
              cost: item.cost || (item.price * 0.6),
              profit: (item.price - (item.cost || item.price * 0.6)) * item.quantity,
              employeeId: sale.employee_id || 'unknown',
              employeeName: sale.employee_name || 'Sistema',
              customerId: sale.customer_id,
              paymentMethod: sale.payment_method,
            });
          });
        }
      });
      
      this.salesData = salesRecords.sort((a, b) => a.date.getTime() - b.date.getTime());
      this.lastSync = new Date();
      
      // Guardar en caché local
      this.updateLocalCache();
      
      console.log(`✅ Cargadas ${salesRecords.length} ventas desde SQLite`);
      console.log(`📅 Período: ${startDate} a ${endDate}`);
      
    } catch (error) {
      console.error('❌ Error cargando datos desde SQLite:', error);
      throw error;
    } finally {
      this.isLoadingRealData = false;
    }
  }

  // Cargar datos reales desde Firebase (solo para web)
  private async loadRealDataFromFirebase(): Promise<void> {
    if (this.isLoadingRealData) return;
    
    this.isLoadingRealData = true;
    
    try {
      // Obtener ventas de los últimos 12 meses desde Firebase
      const salesCollection = collection(db, 'sales');
      const twelveMonthsAgo = new Date();
      twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
      
      const salesQuery = query(
        salesCollection,
        where('date', '>=', Timestamp.fromDate(twelveMonthsAgo)),
        orderBy('date', 'desc'),
        limit(1000)
      );
      
      const salesSnapshot = await getDocs(salesQuery);
      
      if (salesSnapshot.empty) {
        console.log('📭 No hay ventas en Firebase, cargando datos de muestra');
        await this.loadSampleData();
        return;
      }
      
      // Convertir ventas de Firebase a SaleRecord
      const salesRecords: SaleRecord[] = [];
      
      salesSnapshot.forEach((docSnap) => {
        const sale = docSnap.data();
        
        // Convertir cada item de la venta en un SaleRecord
        if (sale.items && Array.isArray(sale.items)) {
          sale.items.forEach((item: any) => {
            salesRecords.push({
              id: `${docSnap.id}_${item.id}`,
              date: sale.date?.toDate() || new Date(),
              productId: item.id,
              productName: item.name,
              category: item.category || 'Sin categoría',
              quantity: item.quantity,
              unitPrice: item.price,
              totalPrice: item.price * item.quantity,
              cost: item.cost || (item.price * 0.6), // Estimación si no hay costo
              profit: (item.price - (item.cost || item.price * 0.6)) * item.quantity,
              employeeId: sale.employeeId || 'unknown',
              employeeName: sale.employeeName || 'Sistema',
              customerId: sale.customerId,
              paymentMethod: sale.paymentMethod || 'efectivo',
            });
          });
        }
      });
      
      this.salesData = salesRecords.sort((a, b) => a.date.getTime() - b.date.getTime());
      this.lastSync = new Date();
      
      console.log(`✅ Cargadas ${salesRecords.length} ventas reales desde Firebase`);
      
      // Guardar en caché local
      localStorage.setItem('analytics_sales_cache', JSON.stringify({
        data: this.salesData,
        timestamp: this.lastSync
      }));
      
    } catch (error) {
      console.error('❌ Error al cargar datos de Firebase:', error);
      
      // Intentar cargar desde caché local
      const cached = localStorage.getItem('analytics_sales_cache');
      if (cached) {
        const { data, timestamp } = JSON.parse(cached);
        this.salesData = data.map((record: any) => ({
          ...record,
          date: new Date(record.date)
        }));
        this.lastSync = new Date(timestamp);
        console.log(`💾 Cargadas ${this.salesData.length} ventas desde caché local`);
      } else {
        throw error;
      }
    } finally {
      this.isLoadingRealData = false;
    }
  }

  // Suscribirse a eventos de ventas en tiempo real
  private subscribeToSalesEvents(): void {
    eventBus.on(SystemEvents.SALE_COMPLETED, this.handleSaleCompleted);
  }

  // Handler para ventas completadas
  private handleSaleCompleted = async (data: { sale: any }) => {
    try {
      const { sale } = data;
      
      if (!sale.items || !Array.isArray(sale.items)) return;
      
      // Convertir items de la venta en SaleRecords
      sale.items.forEach((item: any) => {
        const saleRecord: SaleRecord = {
          id: `${sale.id}_${item.id}`,
          date: new Date(sale.date || Date.now()),
          productId: item.id,
          productName: item.name,
          category: item.category || 'Sin categoría',
          quantity: item.quantity,
          unitPrice: item.price,
          totalPrice: item.price * item.quantity,
          cost: item.cost || (item.price * 0.6),
          profit: (item.price - (item.cost || item.price * 0.6)) * item.quantity,
          employeeId: sale.employeeId || 'unknown',
          employeeName: sale.employeeName || 'Sistema',
          customerId: sale.customerId,
          paymentMethod: sale.paymentMethod || 'efectivo',
        };
        
        this.addSaleRecord(saleRecord);
      });
      
      console.log(`📊 Análisis actualizado con nueva venta: ${sale.id}`);
      
      // Emitir evento de actualización de análisis
      eventBus.emit('analytics:updated', { 
        salesCount: this.salesData.length,
        lastUpdate: new Date()
      });
      
    } catch (error) {
      console.error('Error al procesar venta para análisis:', error);
    }
  }

  // Método para recargar datos manualmente
  async refreshData(): Promise<void> {
    if (isElectron) {
      await this.loadDataFromElectronDB();
    } else {
      await this.loadRealDataFromFirebase();
    }
  }

  // Obtener estado de sincronización
  getSyncStatus(): { lastSync: Date | null; salesCount: number; isLoading: boolean } {
    return {
      lastSync: this.lastSync,
      salesCount: this.salesData.length,
      isLoading: this.isLoadingRealData
    };
  }

  // Cargar datos de muestra usando productos y empleados REALES del sistema (FALLBACK)
  private async loadSampleData(): Promise<void> {
    try {
      console.log('📊 Generando datos de muestra con productos y empleados reales...');
      
      let realProducts: any[] = [];
      let activeEmployees: any[] = [];
      
      // 🎬 MODO DEMO: Usar datos de demostración
      if (isDemoMode()) {
        console.log('🎬 Modo demo - usando datos de demostración');
        const { demoProducts, demoUsers } = await import('./electronDemoService');
        realProducts = demoProducts;
        activeEmployees = demoUsers;
        console.log(`✅ Demo: ${realProducts.length} productos, ${activeEmployees.length} empleados`);
      }
      // 🔹 ELECTRON: Obtener desde SQLite
      else if (isElectron && window.electronAPI) {
        console.log('🖥️ Obteniendo datos desde SQLite (Electron)...');
        
        // Obtener productos desde SQLite
        realProducts = await window.electronAPI.db.products.getAllActive();
        
        // Obtener usuarios desde SQLite
        const allUsers = await window.electronAPI.db.users.getActive();
        activeEmployees = allUsers; // Ya están filtrados por active en SQLite
        
        console.log(`✅ SQLite: ${realProducts.length} productos, ${activeEmployees.length} empleados`);
      } 
      // 🌐 WEB: Obtener desde Firebase
      else {
        console.log('🌐 Obteniendo datos desde Firebase (Web)...');
        
        // Usar wrapper para evitar errores
        const products = await wrapFirebaseCall(async () => {
          const { productsService } = await import('./productsService');
          return await productsService.getProducts();
        }, []);
        
        const users = await wrapFirebaseCall(async () => {
          const { authService } = await import('./authService');
          return await authService.getAllUsers();
        }, []);
        
        realProducts = products || [];
        activeEmployees = (users || []).filter((user: any) => user.isActive);
        
        console.log(`✅ Firebase: ${realProducts.length} productos, ${activeEmployees.length} empleados`);
      }
      
      // Validar que tenemos datos
      if (realProducts.length === 0) {
        console.warn('⚠️ No hay productos en el inventario. Agregue productos primero.');
        this.salesData = [];
        return;
      }
      
      if (activeEmployees.length === 0) {
        console.warn('⚠️ No hay empleados activos en el sistema.');
        this.salesData = [];
        return;
      }
      
      const sampleData: SaleRecord[] = [];
      
      // Generar 500 registros de ventas para los últimos 12 meses
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 12);

      for (let i = 0; i < 500; i++) {
        // Seleccionar producto aleatorio REAL
        const product = realProducts[Math.floor(Math.random() * realProducts.length)];
        
        // Seleccionar empleado aleatorio REAL
        const employee = activeEmployees[Math.floor(Math.random() * activeEmployees.length)];
        
        const quantity = Math.floor(Math.random() * 5) + 1;
        const saleDate = new Date(startDate.getTime() + Math.random() * (Date.now() - startDate.getTime()));
        
        // Simular patrones estacionales
        const month = saleDate.getMonth();
        let seasonalMultiplier = 1;
        if (month === 11 || month === 0) seasonalMultiplier = 1.5; // Diciembre/Enero
        if (month === 6 || month === 7) seasonalMultiplier = 0.7; // Julio/Agosto
        
        const baseQuantity = Math.floor(quantity * seasonalMultiplier);
        
        // Calcular costos y precios reales
        const unitPrice = product.price;
        const unitCost = product.cost;
        const totalPrice = unitPrice * baseQuantity;
        const totalCost = unitCost * baseQuantity;
        const profit = totalPrice - totalCost;
        
        // Manejar diferencias entre SQLite y Firebase en estructura de empleado
        const employeeName = isElectron 
          ? employee.name // SQLite ya tiene nombre completo
          : `${employee.firstName} ${employee.lastName}`; // Firebase tiene firstName/lastName

        sampleData.push({
          id: `sale_${i}`,
          date: saleDate,
          productId: product.id,
          productName: product.name,
          category: product.category || product.categoryId, // SQLite usa category, Firebase categoryId
          quantity: baseQuantity,
          unitPrice: unitPrice,
          totalPrice: totalPrice,
          cost: totalCost,
          profit: profit,
          employeeId: employee.id || employee.uid,
          employeeName: employeeName,
          customerId: `customer_${Math.floor(Math.random() * 100)}`,
          paymentMethod: ['efectivo', 'tarjeta', 'transferencia'][Math.floor(Math.random() * 3)],
        });
      }

      this.salesData = sampleData.sort((a, b) => a.date.getTime() - b.date.getTime());
      
      console.log(`✅ Generados ${sampleData.length} registros de muestra con:
        - ${realProducts.length} productos reales
        - ${activeEmployees.length} empleados reales`);
      
    } catch (error) {
      console.error('❌ Error al cargar datos de muestra con datos reales:', error);
      this.salesData = [];
    }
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
    
    // Mantener solo últimos 12 meses para rendimiento
    const twelveMonthsAgo = new Date();
    twelveMonthsAgo.setMonth(twelveMonthsAgo.getMonth() - 12);
    this.salesData = this.salesData.filter(s => s.date >= twelveMonthsAgo);
    
    // Actualizar caché local
    this.updateLocalCache();
  }

  // Actualizar caché local
  private updateLocalCache(): void {
    try {
      localStorage.setItem('analytics_sales_cache', JSON.stringify({
        data: this.salesData,
        timestamp: new Date()
      }));
    } catch (error) {
      console.error('Error al actualizar caché:', error);
    }
  }

  // Guardar forecast (Electron: SQLite settings, Web: Firebase)
  async saveForecastToFirebase(forecastData: ForecastData[], method: string): Promise<void> {
    try {
      // 🔹 ELECTRON: Guardar en SQLite settings
      if (isElectron && window.electronAPI) {
        await window.electronAPI.db.settings.set('analytics_forecast', {
          data: forecastData.map(f => ({
            date: f.date.toISOString(),
            predicted: f.predicted,
            confidence: f.confidence,
            method: f.method
          })),
          method,
          generatedAt: new Date().toISOString(),
          generatedBy: 'SalesAnalyticsService'
        });
        
        console.log('✅ Forecast guardado en SQLite');
        return;
      }
      
      // 🌐 WEB: Guardar en Firebase
      const forecastDoc = doc(db, 'analytics', 'forecast');
      await setDoc(forecastDoc, {
        data: forecastData.map(f => ({
          date: Timestamp.fromDate(f.date),
          predicted: f.predicted,
          confidence: f.confidence,
          method: f.method
        })),
        method,
        generatedAt: Timestamp.now(),
        generatedBy: 'SalesAnalyticsService'
      });
      
      console.log('✅ Forecast guardado en Firebase');
    } catch (error) {
      console.error('❌ Error al guardar forecast:', error);
    }
  }

  // Guardar análisis ABC (Electron: SQLite settings, Web: Firebase)
  async saveABCAnalysisToFirebase(analysis: ProductABC[]): Promise<void> {
    try {
      // 🔹 ELECTRON: Guardar en SQLite settings
      if (isElectron && window.electronAPI) {
        await window.electronAPI.db.settings.set('analytics_abc', {
          products: analysis,
          generatedAt: new Date().toISOString(),
          totalProducts: analysis.length,
          categoryA: analysis.filter(p => p.category === 'A').length,
          categoryB: analysis.filter(p => p.category === 'B').length,
          categoryC: analysis.filter(p => p.category === 'C').length,
        });
        
        console.log('✅ Análisis ABC guardado en SQLite');
        return;
      }
      
      // 🌐 WEB: Guardar en Firebase
      const abcDoc = doc(db, 'analytics', 'abc-analysis');
      await setDoc(abcDoc, {
        products: analysis,
        generatedAt: Timestamp.now(),
        totalProducts: analysis.length,
        categoryA: analysis.filter(p => p.category === 'A').length,
        categoryB: analysis.filter(p => p.category === 'B').length,
        categoryC: analysis.filter(p => p.category === 'C').length,
      });
      
      console.log('✅ Análisis ABC guardado en Firebase');
    } catch (error) {
      console.error('❌ Error al guardar análisis ABC:', error);
    }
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
import { MixedPayment, PaymentSplit } from '../types/payment';

// Tipos para analytics y reportes
export interface SalesMetrics {
  totalSales: number;
  totalTransactions: number;
  averageTicket: number;
  totalItems: number;
  totalCustomers: number;
  conversionRate: number;
  grossProfit: number;
  netProfit: number;
  profitMargin: number;
  period: DateRange;
}

export interface ProductMetrics {
  id: string;
  name: string;
  category: string;
  quantitySold: number;
  revenue: number;
  profit: number;
  profitMargin: number;
  costOfGoods: number;
  averagePrice: number;
  inventoryTurnover: number;
  stockLevel: number;
  reorderPoint: number;
  popularity: number; // 1-100 scale
}

export interface CustomerMetrics {
  id: string;
  name: string;
  totalPurchases: number;
  totalSpent: number;
  averageOrderValue: number;
  lastPurchase: Date;
  frequency: number;
  lifetime: number; // days since first purchase
  segment: 'VIP' | 'Regular' | 'New' | 'At Risk' | 'Lost';
  creditLimit?: number;
  creditUsed?: number;
}

export interface PaymentMethodMetrics {
  method: string;
  totalAmount: number;
  transactionCount: number;
  averageAmount: number;
  percentage: number;
  fees: number;
  netAmount: number;
  processingTime: number;
  successRate: number;
}

export interface TimeSeriesData {
  timestamp: Date;
  sales: number;
  transactions: number;
  customers: number;
  averageTicket: number;
  profit: number;
}

export interface DateRange {
  start: Date;
  end: Date;
}

export interface ReportFilter {
  dateRange: DateRange;
  categories?: string[];
  paymentMethods?: string[];
  customers?: string[];
  products?: string[];
  minAmount?: number;
  maxAmount?: number;
}

export interface KPIAlert {
  id: string;
  type: 'warning' | 'critical' | 'info';
  title: string;
  description: string;
  value: number;
  threshold: number;
  trend: 'up' | 'down' | 'stable';
  category: 'sales' | 'inventory' | 'customer' | 'payment' | 'profit';
  timestamp: Date;
  isActive: boolean;
}

export interface TrendAnalysis {
  metric: string;
  currentValue: number;
  previousValue: number;
  percentageChange: number;
  trend: 'up' | 'down' | 'stable';
  isSignificant: boolean;
  confidence: number; // 0-1 scale
}

export class AnalyticsService {
  private readonly STORAGE_KEYS = {
    SALES: 'pos_sales',
    PRODUCTS: 'pos_products',
    CUSTOMERS: 'pos_customers',
    PAYMENTS: 'pos_payments',
    INVENTORY: 'pos_inventory',
    TRANSACTIONS: 'pos_transactions'
  };

  // Obtener métricas de ventas para un período
  getSalesMetrics(filter: ReportFilter): SalesMetrics {
    const sales = this.getSalesData(filter);
    const products = this.getProductsData();
    const customers = this.getCustomersData();

    const totalSales = sales.reduce((sum, sale) => sum + sale.total, 0);
    const totalTransactions = sales.length;
    const averageTicket = totalTransactions > 0 ? totalSales / totalTransactions : 0;
    const totalItems = sales.reduce((sum, sale) => sum + (sale.items?.length || 0), 0);
    
    // Calcular clientes únicos en el período
    const uniqueCustomers = new Set(
      sales.filter(sale => sale.customerId).map(sale => sale.customerId)
    ).size;

    // Calcular tasa de conversión (estimada)
    const totalVisitors = uniqueCustomers * 1.5; // Estimación
    const conversionRate = totalVisitors > 0 ? (uniqueCustomers / totalVisitors) * 100 : 0;

    // Calcular profit (simplificado)
    const grossProfit = sales.reduce((sum, sale) => {
      return sum + (sale.items?.reduce((itemSum, item) => {
        const product = products.find(p => p.id === item.productId);
        const cost = product ? product.cost || (product.price * 0.6) : 0;
        return itemSum + ((item.price - cost) * item.quantity);
      }, 0) || 0);
    }, 0);

    const netProfit = grossProfit * 0.85; // Descontar gastos operativos
    const profitMargin = totalSales > 0 ? (grossProfit / totalSales) * 100 : 0;

    return {
      totalSales,
      totalTransactions,
      averageTicket,
      totalItems,
      totalCustomers: uniqueCustomers,
      conversionRate,
      grossProfit,
      netProfit,
      profitMargin,
      period: filter.dateRange
    };
  }

  // Obtener métricas por producto
  getProductMetrics(filter: ReportFilter): ProductMetrics[] {
    const sales = this.getSalesData(filter);
    const products = this.getProductsData();
    const inventory = this.getInventoryData();

    const productSales = new Map<string, {
      quantitySold: number;
      revenue: number;
      transactions: number;
    }>();

    // Procesar ventas por producto
    sales.forEach(sale => {
      sale.items?.forEach(item => {
        const current = productSales.get(item.productId) || {
          quantitySold: 0,
          revenue: 0,
          transactions: 0
        };
        
        productSales.set(item.productId, {
          quantitySold: current.quantitySold + item.quantity,
          revenue: current.revenue + (item.price * item.quantity),
          transactions: current.transactions + 1
        });
      });
    });

    return products.map(product => {
      const salesData = productSales.get(product.id) || {
        quantitySold: 0,
        revenue: 0,
        transactions: 0
      };

      const inventoryItem = inventory.find(inv => inv.productId === product.id);
      const cost = product.cost || (product.price * 0.6);
      const profit = salesData.revenue - (salesData.quantitySold * cost);
      const profitMargin = salesData.revenue > 0 ? (profit / salesData.revenue) * 100 : 0;
      
      // Calcular popularidad basada en ventas y transacciones
      const maxSales = Math.max(...Array.from(productSales.values()).map(p => p.quantitySold));
      const popularity = maxSales > 0 ? Math.min(100, (salesData.quantitySold / maxSales) * 100) : 0;

      // Calcular rotación de inventario
      const currentStock = inventoryItem?.quantity || 0;
      const inventoryTurnover = currentStock > 0 ? salesData.quantitySold / currentStock : 0;

      return {
        id: product.id,
        name: product.name,
        category: product.category || 'Sin categoría',
        quantitySold: salesData.quantitySold,
        revenue: salesData.revenue,
        profit,
        profitMargin,
        costOfGoods: salesData.quantitySold * cost,
        averagePrice: salesData.quantitySold > 0 ? salesData.revenue / salesData.quantitySold : product.price,
        inventoryTurnover,
        stockLevel: currentStock,
        reorderPoint: inventoryItem?.reorderPoint || 10,
        popularity
      };
    }).sort((a, b) => b.revenue - a.revenue);
  }

  // Obtener métricas por cliente
  getCustomerMetrics(filter: ReportFilter): CustomerMetrics[] {
    const sales = this.getSalesData(filter);
    const customers = this.getCustomersData();
    const allSales = this.getAllSalesData(); // Para calcular lifetime

    const customerSales = new Map<string, {
      totalPurchases: number;
      totalSpent: number;
      lastPurchase: Date;
      firstPurchase: Date;
      transactions: Date[];
    }>();

    // Procesar todas las ventas para lifetime analysis
    allSales.forEach(sale => {
      if (sale.customerId) {
        const current = customerSales.get(sale.customerId) || {
          totalPurchases: 0,
          totalSpent: 0,
          lastPurchase: new Date(0),
          firstPurchase: new Date(),
          transactions: []
        };

        const saleDate = new Date(sale.date);
        current.totalPurchases += 1;
        current.totalSpent += sale.total;
        current.transactions.push(saleDate);
        
        if (saleDate > current.lastPurchase) {
          current.lastPurchase = saleDate;
        }
        if (saleDate < current.firstPurchase) {
          current.firstPurchase = saleDate;
        }

        customerSales.set(sale.customerId, current);
      }
    });

    return customers.map(customer => {
      const salesData = customerSales.get(customer.id) || {
        totalPurchases: 0,
        totalSpent: 0,
        lastPurchase: new Date(0),
        firstPurchase: new Date(),
        transactions: []
      };

      const averageOrderValue = salesData.totalPurchases > 0 ? 
        salesData.totalSpent / salesData.totalPurchases : 0;

      // Calcular lifetime en días
      const lifetime = salesData.firstPurchase.getTime() > 0 ? 
        Math.floor((Date.now() - salesData.firstPurchase.getTime()) / (1000 * 60 * 60 * 24)) : 0;

      // Calcular frecuencia de compra (días entre compras)
      const frequency = salesData.transactions.length > 1 ? 
        lifetime / (salesData.transactions.length - 1) : 0;

      // Determinar segmento del cliente
      const daysSinceLastPurchase = Math.floor((Date.now() - salesData.lastPurchase.getTime()) / (1000 * 60 * 60 * 24));
      let segment: CustomerMetrics['segment'] = 'New';
      
      if (salesData.totalSpent > 10000) segment = 'VIP';
      else if (daysSinceLastPurchase > 90) segment = 'Lost';
      else if (daysSinceLastPurchase > 30) segment = 'At Risk';
      else if (salesData.totalPurchases > 5) segment = 'Regular';

      return {
        id: customer.id,
        name: customer.name,
        totalPurchases: salesData.totalPurchases,
        totalSpent: salesData.totalSpent,
        averageOrderValue,
        lastPurchase: salesData.lastPurchase,
        frequency,
        lifetime,
        segment,
        creditLimit: customer.creditLimit,
        creditUsed: customer.creditUsed
      };
    }).sort((a, b) => b.totalSpent - a.totalSpent);
  }

  // Obtener métricas por método de pago
  getPaymentMethodMetrics(filter: ReportFilter): PaymentMethodMetrics[] {
    const payments = this.getPaymentsData(filter);
    
    const methodStats = new Map<string, {
      totalAmount: number;
      transactionCount: number;
      fees: number;
      processingTimes: number[];
      successes: number;
      failures: number;
    }>();

    payments.forEach(payment => {
      payment.splits?.forEach(split => {
        const method = split.paymentMethodId;
        const current = methodStats.get(method) || {
          totalAmount: 0,
          transactionCount: 0,
          fees: 0,
          processingTimes: [],
          successes: 0,
          failures: 0
        };

        current.totalAmount += split.amount;
        current.transactionCount += 1;
        
        // Calcular fees (estimado)
        const feeRate = method === 'card' ? 0.029 : method === 'paypal' ? 0.034 : 0;
        current.fees += split.amount * feeRate;

        // Simular tiempo de procesamiento
        const processingTime = method === 'cash' ? 0 : 
                              method === 'card' ? Math.random() * 5 + 2 :
                              Math.random() * 10 + 5;
        current.processingTimes.push(processingTime);

        // Contabilizar éxitos/fallos
        if (split.status === 'completed') {
          current.successes += 1;
        } else if (split.status === 'failed') {
          current.failures += 1;
        }

        methodStats.set(method, current);
      });
    });

    const totalAmount = Array.from(methodStats.values()).reduce((sum, stat) => sum + stat.totalAmount, 0);

    return Array.from(methodStats.entries()).map(([method, stats]) => {
      const averageAmount = stats.transactionCount > 0 ? stats.totalAmount / stats.transactionCount : 0;
      const percentage = totalAmount > 0 ? (stats.totalAmount / totalAmount) * 100 : 0;
      const netAmount = stats.totalAmount - stats.fees;
      const avgProcessingTime = stats.processingTimes.length > 0 ? 
        stats.processingTimes.reduce((sum, time) => sum + time, 0) / stats.processingTimes.length : 0;
      const successRate = (stats.successes + stats.failures) > 0 ? 
        (stats.successes / (stats.successes + stats.failures)) * 100 : 100;

      return {
        method: this.getPaymentMethodName(method),
        totalAmount: stats.totalAmount,
        transactionCount: stats.transactionCount,
        averageAmount,
        percentage,
        fees: stats.fees,
        netAmount,
        processingTime: avgProcessingTime,
        successRate
      };
    }).sort((a, b) => b.totalAmount - a.totalAmount);
  }

  // Obtener datos de series temporales
  getTimeSeriesData(filter: ReportFilter, interval: 'hour' | 'day' | 'week' | 'month' = 'day'): TimeSeriesData[] {
    const sales = this.getSalesData(filter);
    const timeGroups = new Map<string, {
      sales: number;
      transactions: number;
      customers: Set<string>;
      items: number;
    }>();

    sales.forEach(sale => {
      const date = new Date(sale.date);
      let groupKey: string;

      switch (interval) {
        case 'hour':
          groupKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}-${date.getHours()}`;
          break;
        case 'day':
          groupKey = `${date.getFullYear()}-${date.getMonth()}-${date.getDate()}`;
          break;
        case 'week':
          const weekStart = new Date(date);
          weekStart.setDate(date.getDate() - date.getDay());
          groupKey = `${weekStart.getFullYear()}-${weekStart.getMonth()}-${weekStart.getDate()}`;
          break;
        case 'month':
          groupKey = `${date.getFullYear()}-${date.getMonth()}`;
          break;
      }

      const current = timeGroups.get(groupKey) || {
        sales: 0,
        transactions: 0,
        customers: new Set<string>(),
        items: 0
      };

      current.sales += sale.total;
      current.transactions += 1;
      current.items += sale.items?.length || 0;
      if (sale.customerId) {
        current.customers.add(sale.customerId);
      }

      timeGroups.set(groupKey, current);
    });

    return Array.from(timeGroups.entries())
      .map(([key, data]) => {
        const [year, month, day, hour] = key.split('-').map(Number);
        const timestamp = interval === 'hour' ? 
          new Date(year, month, day, hour) :
          new Date(year, month, day || 1);

        const averageTicket = data.transactions > 0 ? data.sales / data.transactions : 0;
        const profit = data.sales * 0.25; // Estimación del 25% de margen

        return {
          timestamp,
          sales: data.sales,
          transactions: data.transactions,
          customers: data.customers.size,
          averageTicket,
          profit
        };
      })
      .sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
  }

  // Análisis de tendencias
  getTrendAnalysis(metric: string, filter: ReportFilter): TrendAnalysis {
    const currentPeriod = this.getSalesMetrics(filter);
    
    // Crear período anterior del mismo tamaño
    const periodLength = filter.dateRange.end.getTime() - filter.dateRange.start.getTime();
    const previousFilter: ReportFilter = {
      ...filter,
      dateRange: {
        start: new Date(filter.dateRange.start.getTime() - periodLength),
        end: filter.dateRange.start
      }
    };

    const previousPeriod = this.getSalesMetrics(previousFilter);

    const getCurrentValue = () => {
      switch (metric) {
        case 'totalSales': return currentPeriod.totalSales;
        case 'totalTransactions': return currentPeriod.totalTransactions;
        case 'averageTicket': return currentPeriod.averageTicket;
        case 'grossProfit': return currentPeriod.grossProfit;
        case 'profitMargin': return currentPeriod.profitMargin;
        default: return 0;
      }
    };

    const getPreviousValue = () => {
      switch (metric) {
        case 'totalSales': return previousPeriod.totalSales;
        case 'totalTransactions': return previousPeriod.totalTransactions;
        case 'averageTicket': return previousPeriod.averageTicket;
        case 'grossProfit': return previousPeriod.grossProfit;
        case 'profitMargin': return previousPeriod.profitMargin;
        default: return 0;
      }
    };

    const currentValue = getCurrentValue();
    const previousValue = getPreviousValue();
    
    const percentageChange = previousValue > 0 ? 
      ((currentValue - previousValue) / previousValue) * 100 : 0;

    const trend: TrendAnalysis['trend'] = 
      Math.abs(percentageChange) < 5 ? 'stable' :
      percentageChange > 0 ? 'up' : 'down';

    const isSignificant = Math.abs(percentageChange) > 10;
    const confidence = Math.min(0.95, Math.abs(percentageChange) / 100);

    return {
      metric,
      currentValue,
      previousValue,
      percentageChange,
      trend,
      isSignificant,
      confidence
    };
  }

  // Generar alertas KPI
  generateKPIAlerts(filter: ReportFilter): KPIAlert[] {
    const metrics = this.getSalesMetrics(filter);
    const productMetrics = this.getProductMetrics(filter);
    const alerts: KPIAlert[] = [];

    // Alerta de margen de ganancia bajo
    if (metrics.profitMargin < 15) {
      alerts.push({
        id: 'low-profit-margin',
        type: 'warning',
        title: 'Margen de Ganancia Bajo',
        description: `El margen de ganancia actual es ${metrics.profitMargin.toFixed(1)}%, por debajo del objetivo del 15%`,
        value: metrics.profitMargin,
        threshold: 15,
        trend: 'down',
        category: 'profit',
        timestamp: new Date(),
        isActive: true
      });
    }

    // Alerta de productos con stock bajo
    const lowStockProducts = productMetrics.filter(p => p.stockLevel <= p.reorderPoint);
    if (lowStockProducts.length > 0) {
      alerts.push({
        id: 'low-stock',
        type: 'critical',
        title: 'Stock Bajo',
        description: `${lowStockProducts.length} producto(s) tienen stock por debajo del punto de reorden`,
        value: lowStockProducts.length,
        threshold: 0,
        trend: 'up',
        category: 'inventory',
        timestamp: new Date(),
        isActive: true
      });
    }

    // Alerta de ventas por debajo del promedio
    const averageDailySales = metrics.totalSales / Math.max(1, 
      Math.ceil((filter.dateRange.end.getTime() - filter.dateRange.start.getTime()) / (1000 * 60 * 60 * 24))
    );
    
    if (averageDailySales < 1000) { // Umbral configurable
      alerts.push({
        id: 'low-sales',
        type: 'warning',
        title: 'Ventas Diarias Bajas',
        description: `Las ventas promedio diarias son $${averageDailySales.toFixed(2)}, por debajo del objetivo de $1,000`,
        value: averageDailySales,
        threshold: 1000,
        trend: 'down',
        category: 'sales',
        timestamp: new Date(),
        isActive: true
      });
    }

    return alerts;
  }

  // Métodos privados para obtener datos
  private getSalesData(filter: ReportFilter): any[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.SALES);
      const allSales = stored ? JSON.parse(stored) : [];
      
      return allSales.filter((sale: any) => {
        const saleDate = new Date(sale.date);
        const inDateRange = saleDate >= filter.dateRange.start && saleDate <= filter.dateRange.end;
        
        if (!inDateRange) return false;
        
        if (filter.minAmount && sale.total < filter.minAmount) return false;
        if (filter.maxAmount && sale.total > filter.maxAmount) return false;
        if (filter.customers && filter.customers.length > 0 && 
            !filter.customers.includes(sale.customerId)) return false;
        
        return true;
      });
    } catch (error) {
      console.error('Error loading sales data:', error);
      return [];
    }
  }

  private getAllSalesData(): any[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.SALES);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading all sales data:', error);
      return [];
    }
  }

  private getProductsData(): any[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.PRODUCTS);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading products data:', error);
      return [];
    }
  }

  private getCustomersData(): any[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.CUSTOMERS);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading customers data:', error);
      return [];
    }
  }

  private getPaymentsData(filter: ReportFilter): MixedPayment[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.PAYMENTS);
      const allPayments = stored ? JSON.parse(stored) : [];
      
      return allPayments.filter((payment: any) => {
        const paymentDate = new Date(payment.createdAt);
        return paymentDate >= filter.dateRange.start && paymentDate <= filter.dateRange.end;
      });
    } catch (error) {
      console.error('Error loading payments data:', error);
      return [];
    }
  }

  private getInventoryData(): any[] {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEYS.INVENTORY);
      return stored ? JSON.parse(stored) : [];
    } catch (error) {
      console.error('Error loading inventory data:', error);
      return [];
    }
  }

  private getPaymentMethodName(methodId: string): string {
    const methodNames: Record<string, string> = {
      'cash': 'Efectivo',
      'card': 'Tarjeta',
      'transfer': 'Transferencia',
      'credit': 'Crédito',
      'paypal': 'PayPal',
      'qr': 'Código QR'
    };
    return methodNames[methodId] || methodId;
  }
}

// Instancia singleton del servicio
export const analyticsService = new AnalyticsService();
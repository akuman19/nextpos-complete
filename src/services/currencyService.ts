// Sistema de gestión de monedas múltiples con conversión automática
import { eventBus, SystemEvents } from './eventBus';

export interface Currency {
  code: string; // ISO 4217 currency code (USD, EUR, MXN, etc.)
  name: string;
  symbol: string;
  symbolPosition: 'before' | 'after';
  decimalPlaces: number;
  thousandsSeparator: string;
  decimalSeparator: string;
  isActive: boolean;
  exchangeRate: number; // Tasa de cambio respecto a la moneda base
  lastUpdated?: Date;
  country: string;
  flag?: string; // Emoji o URL de bandera
}

export interface SalesGoals {
  daily: number; // Meta de ventas diaria
  monthly: number; // Meta de ventas mensual
  currency: string; // Moneda de las metas
  enabled: boolean; // Si las metas están habilitadas
  notifyOnAchievement: boolean; // Notificar cuando se alcance la meta
  notifyOnMilestone: boolean; // Notificar en hitos (50%, 75%, 90%)
  lastUpdated?: Date;
}

export interface CurrencyConfiguration {
  baseCurrency: string; // Moneda base para conversiones
  defaultCurrency: string; // Moneda por defecto para mostrar precios
  autoUpdateRates: boolean;
  updateInterval: number; // En minutos
  showCurrencySelector: boolean;
  roundingMethod: 'round' | 'floor' | 'ceil';
  lastRateUpdate?: Date;
  salesGoals?: SalesGoals; // Metas de ventas
}

export interface ExchangeRateProvider {
  name: string;
  url: string;
  apiKey?: string;
  updateRates(currencies: string[]): Promise<Record<string, number>>;
}

export class CurrencyService {
  private static instance: CurrencyService;
  private currencies: Currency[] = [];
  private configuration: CurrencyConfiguration;
  private exchangeRateProviders: ExchangeRateProvider[] = [];

  private constructor() {
    this.configuration = this.getDefaultConfiguration();
    this.loadCurrencies();
    this.initializeDefaultCurrencies();
    this.initializeExchangeRateProviders();
  }

  static getInstance(): CurrencyService {
    if (!CurrencyService.instance) {
      CurrencyService.instance = new CurrencyService();
    }
    return CurrencyService.instance;
  }

  // Configuración por defecto
  private getDefaultConfiguration(): CurrencyConfiguration {
    return {
      baseCurrency: 'COP', // Cambiar a COP por defecto para Colombia
      defaultCurrency: 'COP',
      autoUpdateRates: false,
      updateInterval: 60, // 1 hora
      showCurrencySelector: true,
      roundingMethod: 'round',
      salesGoals: {
        daily: 1000000, // 1 millón COP por día
        monthly: 30000000, // 30 millones COP por mes
        currency: 'COP',
        enabled: false, // Deshabilitado por defecto
        notifyOnAchievement: true,
        notifyOnMilestone: true,
        lastUpdated: new Date()
      }
    };
  }

  // Inicializar monedas por defecto
  private initializeDefaultCurrencies(): void {
    const defaultCurrencies: Currency[] = [
      {
        code: 'USD',
        name: 'Dólar Estadounidense',
        symbol: '$',
        symbolPosition: 'before',
        decimalPlaces: 2,
        thousandsSeparator: ',',
        decimalSeparator: '.',
        isActive: true,
        exchangeRate: 0.00025, // 1 COP = 0.00025 USD aprox
        country: 'US',
        flag: '🇺🇸'
      },
      {
        code: 'EUR',
        name: 'Euro',
        symbol: '€',
        symbolPosition: 'after',
        decimalPlaces: 2,
        thousandsSeparator: '.',
        decimalSeparator: ',',
        isActive: true,
        exchangeRate: 0.85,
        country: 'EU',
        flag: '🇪🇺'
      },
      {
        code: 'MXN',
        name: 'Peso Mexicano',
        symbol: '$',
        symbolPosition: 'before',
        decimalPlaces: 2,
        thousandsSeparator: ',',
        decimalSeparator: '.',
        isActive: true,
        exchangeRate: 0.0042, // 1 COP = 0.0042 MXN aprox
        country: 'MX',
        flag: '🇲🇽'
      },
      {
        code: 'GBP',
        name: 'Libra Esterlina',
        symbol: '£',
        symbolPosition: 'before',
        decimalPlaces: 2,
        thousandsSeparator: ',',
        decimalSeparator: '.',
        isActive: false,
        exchangeRate: 0.73,
        country: 'GB',
        flag: '🇬🇧'
      },
      {
        code: 'CAD',
        name: 'Dólar Canadiense',
        symbol: 'C$',
        symbolPosition: 'before',
        decimalPlaces: 2,
        thousandsSeparator: ',',
        decimalSeparator: '.',
        isActive: false,
        exchangeRate: 1.25,
        country: 'CA',
        flag: '🇨🇦'
      },
      {
        code: 'JPY',
        name: 'Yen Japonés',
        symbol: '¥',
        symbolPosition: 'before',
        decimalPlaces: 0,
        thousandsSeparator: ',',
        decimalSeparator: '.',
        isActive: false,
        exchangeRate: 110.0,
        country: 'JP',
        flag: '🇯🇵'
      },
      {
        code: 'ARS',
        name: 'Peso Argentino',
        symbol: '$',
        symbolPosition: 'before',
        decimalPlaces: 2,
        thousandsSeparator: '.',
        decimalSeparator: ',',
        isActive: false,
        exchangeRate: 350.0,
        country: 'AR',
        flag: '🇦🇷'
      },
      {
        code: 'COP',
        name: 'Peso Colombiano',
        symbol: '$',
        symbolPosition: 'before',
        decimalPlaces: 0,
        thousandsSeparator: '.',
        decimalSeparator: ',',
        isActive: true, // Activar COP por defecto
        exchangeRate: 1.0, // Hacer COP la moneda base
        country: 'CO',
        flag: '🇨🇴'
      },
      {
        code: 'BRL',
        name: 'Real Brasileño',
        symbol: 'R$',
        symbolPosition: 'before',
        decimalPlaces: 2,
        thousandsSeparator: '.',
        decimalSeparator: ',',
        isActive: false,
        exchangeRate: 5.2,
        country: 'BR',
        flag: '🇧🇷'
      },
      {
        code: 'CLP',
        name: 'Peso Chileno',
        symbol: '$',
        symbolPosition: 'before',
        decimalPlaces: 0,
        thousandsSeparator: '.',
        decimalSeparator: ',',
        isActive: false,
        exchangeRate: 800.0,
        country: 'CL',
        flag: '🇨🇱'
      }
    ];

    // Solo agregar si no existen ya
    defaultCurrencies.forEach(currency => {
      if (!this.currencies.find(c => c.code === currency.code)) {
        this.currencies.push(currency);
      }
    });

    this.saveCurrencies();
  }

  // Inicializar proveedores de tasas de cambio
  private initializeExchangeRateProviders(): void {
    this.exchangeRateProviders = [
      {
        name: 'ExchangeRate-API',
        url: 'https://api.exchangerate-api.com/v4/latest/',
        updateRates: async (currencies: string[]) => {
          // Simulación de API - en producción usar API real
          const rates: Record<string, number> = {};
          currencies.forEach(currency => {
            // Generar tasas simuladas con pequeñas variaciones
            const baseCurrency = this.getCurrency(currency);
            if (baseCurrency) {
              const variation = (Math.random() - 0.5) * 0.02; // ±1% variación
              rates[currency] = baseCurrency.exchangeRate * (1 + variation);
            }
          });
          return rates;
        }
      }
    ];
  }

  // Obtener todas las monedas
  getCurrencies(): Currency[] {
    return this.currencies;
  }

  // Obtener monedas activas
  getActiveCurrencies(): Currency[] {
    return this.currencies.filter(currency => currency.isActive);
  }

  // Obtener moneda específica
  getCurrency(code: string): Currency | undefined {
    return this.currencies.find(currency => currency.code === code);
  }

  // Obtener moneda por defecto
  getDefaultCurrency(): Currency {
    const defaultCurrency = this.getCurrency(this.configuration.defaultCurrency);
    return defaultCurrency || this.currencies[0];
  }

  // Obtener moneda base
  getBaseCurrency(): Currency {
    const baseCurrency = this.getCurrency(this.configuration.baseCurrency);
    return baseCurrency || this.currencies[0];
  }

  // Agregar nueva moneda
  addCurrency(currency: Currency): void {
    // Verificar que no existe ya
    if (!this.getCurrency(currency.code)) {
      this.currencies.push(currency);
      this.saveCurrencies();
      // 🔔 Emitir evento de cambio
      eventBus.emit(SystemEvents.CURRENCY_ADDED, { currency });
    }
  }

  // Actualizar moneda
  updateCurrency(currency: Currency): void {
    const index = this.currencies.findIndex(c => c.code === currency.code);
    if (index !== -1) {
      this.currencies[index] = currency;
      this.saveCurrencies();
      // 🔔 Emitir evento de cambio
      eventBus.emit(SystemEvents.CURRENCY_UPDATED, { currency });
    }
  }

  // Eliminar moneda
  deleteCurrency(currencyCode: string): void {
    // No permitir eliminar moneda base o por defecto
    if (currencyCode === this.configuration.baseCurrency || 
        currencyCode === this.configuration.defaultCurrency) {
      throw new Error('No se puede eliminar la moneda base o por defecto');
    }

    this.currencies = this.currencies.filter(c => c.code !== currencyCode);
    this.saveCurrencies();
    // 🔔 Emitir evento de cambio
    eventBus.emit(SystemEvents.CURRENCY_DELETED, { currencyCode });
  }

  // Activar/desactivar moneda
  toggleCurrency(currencyCode: string, isActive: boolean): void {
    const currency = this.getCurrency(currencyCode);
    if (currency) {
      currency.isActive = isActive;
      this.saveCurrencies();
    }
  }

  // Convertir entre monedas
  convertCurrency(
    amount: number, 
    fromCurrency: string, 
    toCurrency: string
  ): number {
    if (fromCurrency === toCurrency) return amount;

    const fromCurr = this.getCurrency(fromCurrency);
    const toCurr = this.getCurrency(toCurrency);

    if (!fromCurr || !toCurr) {
      throw new Error('Moneda no encontrada');
    }

    // Convertir a moneda base primero
    const baseAmount = amount / fromCurr.exchangeRate;
    
    // Convertir de moneda base a moneda destino
    const convertedAmount = baseAmount * toCurr.exchangeRate;

    return this.roundAmount(convertedAmount, toCurr.decimalPlaces);
  }

  // Formatear cantidad con moneda
  formatCurrency(amount: number, currencyCode?: string): string {
    const currency = currencyCode ? 
      this.getCurrency(currencyCode) : 
      this.getDefaultCurrency();

    if (!currency) return amount.toString();

    // Redondear según decimales de la moneda
    const roundedAmount = this.roundAmount(amount, currency.decimalPlaces);

    // Formatear número con separadores
    const parts = roundedAmount.toFixed(currency.decimalPlaces).split('.');
    const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, currency.thousandsSeparator);
    const decimalPart = parts[1];

    let formattedNumber = integerPart;
    if (currency.decimalPlaces > 0 && decimalPart) {
      formattedNumber += currency.decimalSeparator + decimalPart;
    }

    // Agregar símbolo de moneda
    return currency.symbolPosition === 'before' ?
      `${currency.symbol}${formattedNumber}` :
      `${formattedNumber} ${currency.symbol}`;
  }

  // Redondear cantidad según método configurado
  private roundAmount(amount: number, decimalPlaces: number): number {
    const factor = Math.pow(10, decimalPlaces);
    
    switch (this.configuration.roundingMethod) {
      case 'floor':
        return Math.floor(amount * factor) / factor;
      case 'ceil':
        return Math.ceil(amount * factor) / factor;
      default:
        return Math.round(amount * factor) / factor;
    }
  }

  // Actualizar tasas de cambio
  async updateExchangeRates(): Promise<boolean> {
    if (this.exchangeRateProviders.length === 0) return false;

    try {
      const activeCurrencies = this.getActiveCurrencies().map(c => c.code);
      const provider = this.exchangeRateProviders[0]; // Usar primer proveedor

      const rates = await provider.updateRates(activeCurrencies);

      // Actualizar tasas
      Object.entries(rates).forEach(([currencyCode, rate]) => {
        const currency = this.getCurrency(currencyCode);
        if (currency) {
          currency.exchangeRate = rate;
          currency.lastUpdated = new Date();
        }
      });

      this.configuration.lastRateUpdate = new Date();
      this.saveCurrencies();
      this.saveConfiguration();
      
      // 🔔 Emitir evento de actualización de tasas
      eventBus.emit(SystemEvents.CURRENCY_RATES_UPDATED, { rates });

      return true;
    } catch (error) {
      console.error('Error updating exchange rates:', error);
      return false;
    }
  }

  // Configuración
  getConfiguration(): CurrencyConfiguration {
    return this.configuration;
  }

  updateConfiguration(config: Partial<CurrencyConfiguration>): void {
    this.configuration = { ...this.configuration, ...config };
    this.saveConfiguration();
    // 🔔 Emitir evento de cambio de configuración
    eventBus.emit(SystemEvents.CONFIG_UPDATED, { 
      type: 'currency', 
      configuration: this.configuration 
    });
  }

  // Establecer moneda por defecto
  setDefaultCurrency(currencyCode: string): void {
    const currency = this.getCurrency(currencyCode);
    if (currency && currency.isActive) {
      this.configuration.defaultCurrency = currencyCode;
      this.saveConfiguration();
      // 🔔 Emitir evento de cambio de moneda
      eventBus.emit(SystemEvents.CURRENCY_CHANGED, { 
        currencyCode, 
        type: 'default',
        currency 
      });
    }
  }

  // Establecer moneda base
  setBaseCurrency(currencyCode: string): void {
    const currency = this.getCurrency(currencyCode);
    if (currency) {
      // Recalcular todas las tasas de cambio
      const oldBaseCurrency = this.getBaseCurrency();
      
      this.currencies.forEach(curr => {
        if (curr.code !== currencyCode) {
          // Convertir tasa de cambio a nueva moneda base
          curr.exchangeRate = (curr.exchangeRate / oldBaseCurrency.exchangeRate) * currency.exchangeRate;
        }
      });

      // La nueva moneda base tiene tasa 1.0
      currency.exchangeRate = 1.0;
      
      this.configuration.baseCurrency = currencyCode;
      this.saveCurrencies();
      this.saveConfiguration();
      // 🔔 Emitir evento de cambio de moneda base
      eventBus.emit(SystemEvents.CURRENCY_CHANGED, { 
        currencyCode, 
        type: 'base',
        currency 
      });
    }
  }

  // Validar moneda
  validateCurrency(currency: Partial<Currency>): string[] {
    const errors: string[] = [];

    if (!currency.code || currency.code.length !== 3) {
      errors.push('El código de moneda debe tener 3 caracteres (ISO 4217)');
    }

    if (!currency.name || currency.name.trim() === '') {
      errors.push('El nombre de la moneda es requerido');
    }

    if (!currency.symbol || currency.symbol.trim() === '') {
      errors.push('El símbolo de la moneda es requerido');
    }

    if (currency.exchangeRate === undefined || currency.exchangeRate <= 0) {
      errors.push('La tasa de cambio debe ser mayor a 0');
    }

    if (currency.decimalPlaces === undefined || currency.decimalPlaces < 0 || currency.decimalPlaces > 6) {
      errors.push('Los decimales deben estar entre 0 y 6');
    }

    return errors;
  }

  // Obtener resumen de monedas
  getCurrencySummary(): {
    totalCurrencies: number;
    activeCurrencies: number;
    baseCurrency: string;
    defaultCurrency: string;
    lastUpdate?: Date;
  } {
    return {
      totalCurrencies: this.currencies.length,
      activeCurrencies: this.getActiveCurrencies().length,
      baseCurrency: this.configuration.baseCurrency,
      defaultCurrency: this.configuration.defaultCurrency,
      lastUpdate: this.configuration.lastRateUpdate
    };
  }

  // ==================== GESTIÓN DE METAS DE VENTAS ====================

  // Obtener metas de ventas
  getSalesGoals(): SalesGoals {
    return this.configuration.salesGoals || {
      daily: 0,
      monthly: 0,
      currency: this.configuration.defaultCurrency,
      enabled: false,
      notifyOnAchievement: true,
      notifyOnMilestone: true
    };
  }

  // Actualizar metas de ventas
  updateSalesGoals(goals: Partial<SalesGoals>): void {
    const currentGoals = this.getSalesGoals();
    this.configuration.salesGoals = {
      ...currentGoals,
      ...goals,
      lastUpdated: new Date()
    };
    
    this.saveConfiguration();
    
    // 🔔 Emitir evento de cambio de metas
    eventBus.emit(SystemEvents.CONFIG_UPDATED, { 
      type: 'sales_goals', 
      goals: this.configuration.salesGoals 
    });
  }

  // Habilitar/deshabilitar metas
  toggleSalesGoals(enabled: boolean): void {
    const currentGoals = this.getSalesGoals();
    this.configuration.salesGoals = {
      ...currentGoals,
      enabled,
      lastUpdated: new Date()
    };
    
    this.saveConfiguration();
    
    // 🔔 Emitir evento de cambio de metas
    eventBus.emit(SystemEvents.CONFIG_UPDATED, { 
      type: 'sales_goals_toggle', 
      enabled,
      goals: this.configuration.salesGoals 
    });
  }

  // Calcular progreso hacia la meta diaria
  calculateDailyGoalProgress(totalSalesToday: number): {
    current: number;
    goal: number;
    percentage: number;
    remaining: number;
    achieved: boolean;
    milestone?: string; // '50%', '75%', '90%', '100%'
  } {
    const goals = this.getSalesGoals();
    
    if (!goals.enabled || goals.daily <= 0) {
      return {
        current: totalSalesToday,
        goal: goals.daily,
        percentage: 0,
        remaining: goals.daily,
        achieved: false
      };
    }

    const percentage = (totalSalesToday / goals.daily) * 100;
    const remaining = Math.max(0, goals.daily - totalSalesToday);
    const achieved = totalSalesToday >= goals.daily;

    // Determinar hito alcanzado
    let milestone: string | undefined;
    if (percentage >= 100) milestone = '100%';
    else if (percentage >= 90) milestone = '90%';
    else if (percentage >= 75) milestone = '75%';
    else if (percentage >= 50) milestone = '50%';

    return {
      current: totalSalesToday,
      goal: goals.daily,
      percentage: Math.min(100, percentage),
      remaining,
      achieved,
      milestone
    };
  }

  // Calcular progreso hacia la meta mensual
  calculateMonthlyGoalProgress(totalSalesThisMonth: number): {
    current: number;
    goal: number;
    percentage: number;
    remaining: number;
    achieved: boolean;
    milestone?: string;
    daysInMonth: number;
    daysElapsed: number;
    averagePerDay: number;
    requiredPerDay: number;
    projectedTotal: number;
    onTrack: boolean;
  } {
    const goals = this.getSalesGoals();
    
    const now = new Date();
    const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
    const daysElapsed = now.getDate();
    const daysRemaining = daysInMonth - daysElapsed;
    
    if (!goals.enabled || goals.monthly <= 0) {
      return {
        current: totalSalesThisMonth,
        goal: goals.monthly,
        percentage: 0,
        remaining: goals.monthly,
        achieved: false,
        daysInMonth,
        daysElapsed,
        averagePerDay: 0,
        requiredPerDay: 0,
        projectedTotal: 0,
        onTrack: false
      };
    }

    const percentage = (totalSalesThisMonth / goals.monthly) * 100;
    const remaining = Math.max(0, goals.monthly - totalSalesThisMonth);
    const achieved = totalSalesThisMonth >= goals.monthly;

    // Calcular métricas
    const averagePerDay = daysElapsed > 0 ? totalSalesThisMonth / daysElapsed : 0;
    const requiredPerDay = daysRemaining > 0 ? remaining / daysRemaining : 0;
    const projectedTotal = averagePerDay * daysInMonth;
    const onTrack = projectedTotal >= goals.monthly;

    // Determinar hito alcanzado
    let milestone: string | undefined;
    if (percentage >= 100) milestone = '100%';
    else if (percentage >= 90) milestone = '90%';
    else if (percentage >= 75) milestone = '75%';
    else if (percentage >= 50) milestone = '50%';

    return {
      current: totalSalesThisMonth,
      goal: goals.monthly,
      percentage: Math.min(100, percentage),
      remaining,
      achieved,
      milestone,
      daysInMonth,
      daysElapsed,
      averagePerDay,
      requiredPerDay,
      projectedTotal,
      onTrack
    };
  }

  // Validar metas
  validateSalesGoals(goals: Partial<SalesGoals>): string[] {
    const errors: string[] = [];

    if (goals.daily !== undefined && goals.daily < 0) {
      errors.push('La meta diaria debe ser mayor o igual a 0');
    }

    if (goals.monthly !== undefined && goals.monthly < 0) {
      errors.push('La meta mensual debe ser mayor o igual a 0');
    }

    if (goals.currency && !this.getCurrency(goals.currency)) {
      errors.push('La moneda especificada no existe');
    }

    if (goals.daily !== undefined && goals.monthly !== undefined) {
      // Validar que la meta mensual sea razonable respecto a la diaria
      const estimatedMonthly = goals.daily * 30;
      if (goals.monthly > 0 && goals.monthly < estimatedMonthly * 0.5) {
        errors.push('La meta mensual parece inconsistente con la meta diaria (debería ser al menos 15 veces la meta diaria)');
      }
    }

    return errors;
  }

  // Exportar configuración
  exportConfiguration(): string {
    return JSON.stringify({
      currencies: this.currencies,
      configuration: this.configuration
    }, null, 2);
  }

  // Importar configuración
  importConfiguration(configJson: string): boolean {
    try {
      const config = JSON.parse(configJson);
      
      if (config.currencies && Array.isArray(config.currencies)) {
        this.currencies = config.currencies;
      }
      
      if (config.configuration) {
        this.configuration = { ...this.configuration, ...config.configuration };
      }
      
      this.saveCurrencies();
      this.saveConfiguration();
      
      return true;
    } catch (error) {
      console.error('Error importing currency configuration:', error);
      return false;
    }
  }

  // Persistencia
  private loadCurrencies(): void {
    try {
      const saved = localStorage.getItem('currencies');
      if (saved) {
        this.currencies = JSON.parse(saved);
        // Convertir fechas de string a Date
        this.currencies.forEach(currency => {
          if (currency.lastUpdated && typeof currency.lastUpdated === 'string') {
            currency.lastUpdated = new Date(currency.lastUpdated);
          }
        });
      }

      const configSaved = localStorage.getItem('currencyConfiguration');
      if (configSaved) {
        const parsedConfig = JSON.parse(configSaved);
        // Convertir fecha de string a Date
        if (parsedConfig.lastRateUpdate && typeof parsedConfig.lastRateUpdate === 'string') {
          parsedConfig.lastRateUpdate = new Date(parsedConfig.lastRateUpdate);
        }
        this.configuration = { ...this.configuration, ...parsedConfig };
      }
    } catch (error) {
      console.error('Error loading currency configuration:', error);
    }
  }

  private saveCurrencies(): void {
    try {
      localStorage.setItem('currencies', JSON.stringify(this.currencies));
    } catch (error) {
      console.error('Error saving currencies:', error);
    }
  }

  private saveConfiguration(): void {
    try {
      localStorage.setItem('currencyConfiguration', JSON.stringify(this.configuration));
    } catch (error) {
      console.error('Error saving currency configuration:', error);
    }
  }
}

// Instancia singleton del servicio
export const currencyService = CurrencyService.getInstance();
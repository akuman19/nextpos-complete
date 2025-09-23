// Sistema de gestión de monedas múltiples con conversión automática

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

export interface CurrencyConfiguration {
  baseCurrency: string; // Moneda base para conversiones
  defaultCurrency: string; // Moneda por defecto para mostrar precios
  autoUpdateRates: boolean;
  updateInterval: number; // En minutos
  showCurrencySelector: boolean;
  roundingMethod: 'round' | 'floor' | 'ceil';
  lastRateUpdate?: Date;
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
      baseCurrency: 'USD',
      defaultCurrency: 'USD',
      autoUpdateRates: false,
      updateInterval: 60, // 1 hora
      showCurrencySelector: true,
      roundingMethod: 'round'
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
        exchangeRate: 1.0, // Moneda base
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
        exchangeRate: 17.5,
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
        isActive: false,
        exchangeRate: 4200.0,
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
    }
  }

  // Actualizar moneda
  updateCurrency(currency: Currency): void {
    const index = this.currencies.findIndex(c => c.code === currency.code);
    if (index !== -1) {
      this.currencies[index] = currency;
      this.saveCurrencies();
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
  }

  // Establecer moneda por defecto
  setDefaultCurrency(currencyCode: string): void {
    const currency = this.getCurrency(currencyCode);
    if (currency && currency.isActive) {
      this.configuration.defaultCurrency = currencyCode;
      this.saveConfiguration();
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
      }

      const configSaved = localStorage.getItem('currencyConfiguration');
      if (configSaved) {
        this.configuration = { ...this.configuration, ...JSON.parse(configSaved) };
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
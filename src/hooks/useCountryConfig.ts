/**
 * Hook useCountryConfig - Configuración Global por País
 * Este hook centraliza toda la configuración del sistema según el país seleccionado
 */

import { useState, useEffect } from 'react';
import { getCountryPreset, type CountryPreset } from '@/config/countryPresets';
import { currencyService } from '@/services/currencyService';
import { eventBus, SystemEvents } from '@/services/eventBus';

interface CountryConfig {
  countryCode: string;
  preset: CountryPreset | undefined;
  currency: string;
  taxRate: number;
  dateFormat: string;
  numberFormat: Intl.NumberFormatOptions;
}

export const useCountryConfig = () => {
  const [config, setConfig] = useState<CountryConfig>(() => {
    // Inicializar con configuración actual
    const currencyConfig = currencyService.getConfiguration();
    const currentCurrency = currencyConfig.defaultCurrency;
    
    // Determinar país basado en moneda
    let countryCode = 'CO';
    if (currentCurrency === 'MXN') countryCode = 'MX';
    else if (currentCurrency === 'ARS') countryCode = 'AR';
    else if (currentCurrency === 'COP') countryCode = 'CO';
    
    const preset = getCountryPreset(countryCode);
    
    return {
      countryCode,
      preset,
      currency: currentCurrency,
      taxRate: preset?.taxConfig.generalRate || 0,
      dateFormat: getDateFormat(countryCode),
      numberFormat: getNumberFormat(countryCode),
    };
  });

  useEffect(() => {
    // Escuchar cambios de país
    const unsubscribe = eventBus.on(SystemEvents.COUNTRY_CHANGED, (data: any) => {
      const { countryCode, preset, currency } = data;
      
      setConfig({
        countryCode,
        preset,
        currency,
        taxRate: preset.taxConfig.generalRate,
        dateFormat: getDateFormat(countryCode),
        numberFormat: getNumberFormat(countryCode),
      });

      // Guardar en localStorage para persistencia
      if (typeof window !== 'undefined') {
        localStorage.setItem('country_config', JSON.stringify({
          countryCode,
          currency,
          timestamp: new Date().toISOString()
        }));
      }
    });

    // Cargar de localStorage si existe
    if (typeof window !== 'undefined') {
      const stored = localStorage.getItem('country_config');
      if (stored) {
        try {
          const { countryCode } = JSON.parse(stored);
          const preset = getCountryPreset(countryCode);
          if (preset) {
            setConfig({
              countryCode,
              preset,
              currency: preset.currency,
              taxRate: preset.taxConfig.generalRate,
              dateFormat: getDateFormat(countryCode),
              numberFormat: getNumberFormat(countryCode),
            });
          }
        } catch (error) {
          console.error('Error loading country config:', error);
        }
      }
    }

    return unsubscribe;
  }, []);

  /**
   * Formatear número según configuración del país
   */
  const formatNumber = (value: number, decimals: number = 2): string => {
    const currency = currencyService.getCurrency(config.currency);
    if (!currency) return value.toFixed(decimals);

    const parts = value.toFixed(decimals).split('.');
    const integerPart = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, currency.thousandsSeparator);
    const decimalPart = parts[1] || '';

    if (decimals > 0 && decimalPart) {
      return `${integerPart}${currency.decimalSeparator}${decimalPart}`;
    }
    return integerPart;
  };

  /**
   * Formatear precio con símbolo de moneda
   */
  const formatPrice = (value: number): string => {
    const currency = currencyService.getCurrency(config.currency);
    if (!currency) return value.toString();

    const formatted = formatNumber(value, currency.decimalPlaces);
    
    // Posicionar símbolo según configuración
    if (currency.symbolPosition === 'before') {
      return `${currency.symbol}${currency.symbolSpacing ? ' ' : ''}${formatted}`;
    }
    return `${formatted}${currency.symbolSpacing ? ' ' : ''}${currency.symbol}`;
  };

  /**
   * Formatear fecha según configuración del país
   */
  const formatDate = (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat(config.preset?.language || 'es-CO', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit'
    }).format(dateObj);
  };

  /**
   * Formatear fecha y hora
   */
  const formatDateTime = (date: Date | string): string => {
    const dateObj = typeof date === 'string' ? new Date(date) : date;
    return new Intl.DateTimeFormat(config.preset?.language || 'es-CO', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit'
    }).format(dateObj);
  };

  /**
   * Calcular impuesto según categoría del producto
   */
  const calculateTax = (amount: number, category?: string): number => {
    if (!config.preset) return 0;

    const taxConfig = config.preset.taxConfig;

    // Verificar si la categoría está exenta
    if (category && taxConfig.exemptCategories.includes(category)) {
      return 0;
    }

    // Verificar tasas especiales
    const specialRate = taxConfig.specialRates.find(rate => rate.category === category);
    if (specialRate) {
      return (amount * specialRate.rate) / 100;
    }

    // Aplicar tasa general
    return (amount * taxConfig.generalRate) / 100;
  };

  /**
   * Obtener tasa de impuesto para una categoría
   */
  const getTaxRate = (category?: string): number => {
    if (!config.preset) return 0;

    const taxConfig = config.preset.taxConfig;

    if (category && taxConfig.exemptCategories.includes(category)) {
      return 0;
    }

    const specialRate = taxConfig.specialRates.find(rate => rate.category === category);
    if (specialRate) {
      return specialRate.rate;
    }

    return taxConfig.generalRate;
  };

  /**
   * Obtener formato de teléfono según país
   */
  const getPhoneFormat = (): { prefix: string; format: string; example: string } => {
    const formats: Record<string, any> = {
      CO: { prefix: '+57', format: 'XXX XXX XXXX', example: '300 123 4567' },
      MX: { prefix: '+52', format: 'XX XXXX XXXX', example: '55 1234 5678' },
      AR: { prefix: '+54', format: 'XX XXXX XXXX', example: '11 1234 5678' }
    };
    return formats[config.countryCode] || formats.CO;
  };

  return {
    // Configuración actual
    config,
    countryCode: config.countryCode,
    preset: config.preset,
    currency: config.currency,
    taxRate: config.taxRate,

    // Funciones de formato
    formatNumber,
    formatPrice,
    formatDate,
    formatDateTime,

    // Impuestos
    calculateTax,
    getTaxRate,

    // Utilidades
    getPhoneFormat,
  };
};

/**
 * Obtener formato de fecha según país
 */
const getDateFormat = (countryCode: string): string => {
  const formats: Record<string, string> = {
    CO: 'dd/MM/yyyy',
    MX: 'dd/MM/yyyy',
    AR: 'dd/MM/yyyy'
  };
  return formats[countryCode] || 'dd/MM/yyyy';
};

/**
 * Obtener opciones de formato numérico según país
 */
const getNumberFormat = (countryCode: string): Intl.NumberFormatOptions => {
  const formats: Record<string, Intl.NumberFormatOptions> = {
    CO: { minimumFractionDigits: 0, maximumFractionDigits: 0 },
    MX: { minimumFractionDigits: 2, maximumFractionDigits: 2 },
    AR: { minimumFractionDigits: 2, maximumFractionDigits: 2 }
  };
  return formats[countryCode] || { minimumFractionDigits: 2, maximumFractionDigits: 2 };
};

export default useCountryConfig;

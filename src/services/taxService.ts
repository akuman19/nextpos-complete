// Sistema de configuración y cálculo de impuestos

export interface TaxRule {
  id: string;
  name: string;
  description: string;
  rate: number; // Porcentaje (ej: 16 para 16%)
  type: 'percentage' | 'fixed';
  isInclusive: boolean; // Si el impuesto está incluido en el precio
  isActive: boolean;
  applicableToCategories: string[]; // Categorías de productos a las que aplica
  startDate?: Date;
  endDate?: Date;
  country: string;
  region?: string;
}

export interface TaxCalculation {
  subtotal: number;
  taxDetails: Array<{
    taxRuleId: string;
    taxName: string;
    taxRate: number;
    taxAmount: number;
    isInclusive: boolean;
  }>;
  totalTax: number;
  totalWithTax: number;
}

export interface TaxConfiguration {
  defaultTaxRules: string[]; // IDs de reglas por defecto
  roundingMethod: 'round' | 'floor' | 'ceil';
  decimalPlaces: number;
  showTaxBreakdown: boolean;
  showInclusiveTaxes: boolean;
  taxExemptCategories: string[];
}

export class TaxService {
  private static instance: TaxService;
  private taxRules: TaxRule[] = [];
  private taxConfiguration: TaxConfiguration;

  private constructor() {
    this.taxConfiguration = this.getDefaultConfiguration();
    this.loadTaxRules();
    this.initializeDefaultTaxRules();
  }

  static getInstance(): TaxService {
    if (!TaxService.instance) {
      TaxService.instance = new TaxService();
    }
    return TaxService.instance;
  }

  // Configuración por defecto
  private getDefaultConfiguration(): TaxConfiguration {
    return {
      defaultTaxRules: [],
      roundingMethod: 'round',
      decimalPlaces: 2,
      showTaxBreakdown: true,
      showInclusiveTaxes: false,
      taxExemptCategories: []
    };
  }

  // Inicializar reglas de impuestos por defecto según países comunes
  private initializeDefaultTaxRules(): void {
    const defaultRules: TaxRule[] = [
      // México
      {
        id: 'mx-iva',
        name: 'IVA',
        description: 'Impuesto al Valor Agregado (México)',
        rate: 16,
        type: 'percentage',
        isInclusive: false,
        isActive: true,
        applicableToCategories: [],
        country: 'MX'
      },
      {
        id: 'mx-ieps',
        name: 'IEPS',
        description: 'Impuesto Especial sobre Producción y Servicios',
        rate: 8,
        type: 'percentage',
        isInclusive: false,
        isActive: false,
        applicableToCategories: ['Bebidas'],
        country: 'MX'
      },
      // Estados Unidos
      {
        id: 'us-sales-tax',
        name: 'Sales Tax',
        description: 'Impuesto a las Ventas (Estados Unidos)',
        rate: 8.25,
        type: 'percentage',
        isInclusive: false,
        isActive: false,
        applicableToCategories: [],
        country: 'US'
      },
      // España
      {
        id: 'es-iva-general',
        name: 'IVA General',
        description: 'IVA Tipo General (España)',
        rate: 21,
        type: 'percentage',
        isInclusive: true,
        isActive: false,
        applicableToCategories: [],
        country: 'ES'
      },
      {
        id: 'es-iva-reducido',
        name: 'IVA Reducido',
        description: 'IVA Tipo Reducido (España)',
        rate: 10,
        type: 'percentage',
        isInclusive: true,
        isActive: false,
        applicableToCategories: ['Frutas y Verduras', 'Lácteos y Huevos', 'Carnes y Embutidos', 'Panadería y Pastelería'],
        country: 'ES'
      },
      // Colombia
      {
        id: 'co-iva',
        name: 'IVA',
        description: 'Impuesto al Valor Agregado (Colombia)',
        rate: 19,
        type: 'percentage',
        isInclusive: false,
        isActive: false,
        applicableToCategories: [],
        country: 'CO'
      },
      // Argentina
      {
        id: 'ar-iva',
        name: 'IVA',
        description: 'Impuesto al Valor Agregado (Argentina)',
        rate: 21,
        type: 'percentage',
        isInclusive: true,
        isActive: false,
        applicableToCategories: [],
        country: 'AR'
      }
    ];

    // Solo agregar si no existen ya
    defaultRules.forEach(rule => {
      if (!this.taxRules.find(r => r.id === rule.id)) {
        this.taxRules.push(rule);
      }
    });

    this.saveTaxRules();
  }

  // Obtener todas las reglas de impuestos
  getTaxRules(): TaxRule[] {
    return this.taxRules;
  }

  // Obtener reglas activas
  getActiveTaxRules(): TaxRule[] {
    return this.taxRules.filter(rule => rule.isActive);
  }

  // Obtener reglas por país
  getTaxRulesByCountry(country: string): TaxRule[] {
    return this.taxRules.filter(rule => rule.country === country);
  }

  // Agregar nueva regla de impuesto
  addTaxRule(taxRule: TaxRule): void {
    this.taxRules.push(taxRule);
    this.saveTaxRules();
  }

  // Actualizar regla de impuesto
  updateTaxRule(taxRule: TaxRule): void {
    const index = this.taxRules.findIndex(r => r.id === taxRule.id);
    if (index !== -1) {
      this.taxRules[index] = taxRule;
      this.saveTaxRules();
    }
  }

  // Eliminar regla de impuesto
  deleteTaxRule(taxRuleId: string): void {
    this.taxRules = this.taxRules.filter(r => r.id !== taxRuleId);
    this.saveTaxRules();
  }

  // Activar/desactivar regla de impuesto
  toggleTaxRule(taxRuleId: string, isActive: boolean): void {
    const rule = this.taxRules.find(r => r.id === taxRuleId);
    if (rule) {
      rule.isActive = isActive;
      this.saveTaxRules();
    }
  }

  // Calcular impuestos para un producto
  calculateTaxesForProduct(
    price: number, 
    quantity: number = 1, 
    productCategories: string[] = []
  ): TaxCalculation {
    const subtotal = price * quantity;
    const applicableRules = this.getApplicableTaxRules(productCategories);
    
    let totalTax = 0;
    const taxDetails: any[] = [];

    applicableRules.forEach(rule => {
      let taxAmount = 0;
      
      if (rule.type === 'percentage') {
        if (rule.isInclusive) {
          // Impuesto incluido en el precio
          taxAmount = (subtotal * rule.rate) / (100 + rule.rate);
        } else {
          // Impuesto adicional al precio
          taxAmount = (subtotal * rule.rate) / 100;
        }
      } else {
        // Impuesto fijo
        taxAmount = rule.rate * quantity;
      }

      taxAmount = this.roundAmount(taxAmount);
      totalTax += taxAmount;

      taxDetails.push({
        taxRuleId: rule.id,
        taxName: rule.name,
        taxRate: rule.rate,
        taxAmount,
        isInclusive: rule.isInclusive
      });
    });

    // Calcular total con impuestos considerando si son inclusivos o no
    let totalWithTax = subtotal;
    const hasInclusiveTaxes = taxDetails.some(detail => detail.isInclusive);
    
    if (!hasInclusiveTaxes) {
      // Si no hay impuestos inclusivos, agregar al subtotal
      totalWithTax = subtotal + totalTax;
    }
    // Si hay impuestos inclusivos, el total ya está incluido en el subtotal

    return {
      subtotal,
      taxDetails,
      totalTax: this.roundAmount(totalTax),
      totalWithTax: this.roundAmount(totalWithTax)
    };
  }

  // Obtener reglas aplicables según categorías
  private getApplicableTaxRules(productCategories: string[]): TaxRule[] {
    return this.getActiveTaxRules().filter(rule => {
      // Si no hay categorías específicas, aplica a todo
      if (rule.applicableToCategories.length === 0) {
        return true;
      }
      
      // Verificar si alguna categoría del producto coincide
      return productCategories.some(category => 
        rule.applicableToCategories.includes(category.toLowerCase())
      );
    });
  }

  // Redondear montos según configuración
  private roundAmount(amount: number): number {
    const factor = Math.pow(10, this.taxConfiguration.decimalPlaces);
    
    switch (this.taxConfiguration.roundingMethod) {
      case 'floor':
        return Math.floor(amount * factor) / factor;
      case 'ceil':
        return Math.ceil(amount * factor) / factor;
      default:
        return Math.round(amount * factor) / factor;
    }
  }

  // Configuración de impuestos
  getTaxConfiguration(): TaxConfiguration {
    return this.taxConfiguration;
  }

  updateTaxConfiguration(config: Partial<TaxConfiguration>): void {
    this.taxConfiguration = { ...this.taxConfiguration, ...config };
    this.saveTaxConfiguration();
  }

  // Establecer reglas por defecto para un país
  setDefaultTaxRulesForCountry(country: string): void {
    // Desactivar todas las reglas
    this.taxRules.forEach(rule => rule.isActive = false);
    
    // Activar reglas del país seleccionado
    const countryRules = this.getTaxRulesByCountry(country);
    countryRules.forEach(rule => rule.isActive = true);
    
    this.saveTaxRules();
  }

  // Validar regla de impuesto
  validateTaxRule(taxRule: Partial<TaxRule>): string[] {
    const errors: string[] = [];

    if (!taxRule.name || taxRule.name.trim() === '') {
      errors.push('El nombre del impuesto es requerido');
    }

    if (taxRule.rate === undefined || taxRule.rate < 0) {
      errors.push('La tasa del impuesto debe ser mayor o igual a 0');
    }

    if (taxRule.type === 'percentage' && taxRule.rate > 100) {
      errors.push('La tasa porcentual no puede ser mayor al 100%');
    }

    if (!taxRule.country || taxRule.country.trim() === '') {
      errors.push('El país es requerido');
    }

    return errors;
  }

  // Obtener resumen de impuestos configurados
  getTaxSummary(): {
    totalRules: number;
    activeRules: number;
    countriesConfigured: string[];
    defaultRules: string[];
  } {
    const countries = [...new Set(this.taxRules.map(rule => rule.country))];
    const activeRules = this.getActiveTaxRules();
    
    return {
      totalRules: this.taxRules.length,
      activeRules: activeRules.length,
      countriesConfigured: countries,
      defaultRules: activeRules.map(rule => rule.name)
    };
  }

  // Exportar configuración de impuestos
  exportTaxConfiguration(): string {
    return JSON.stringify({
      taxRules: this.taxRules,
      taxConfiguration: this.taxConfiguration
    }, null, 2);
  }

  // Importar configuración de impuestos
  importTaxConfiguration(configJson: string): boolean {
    try {
      const config = JSON.parse(configJson);
      
      if (config.taxRules && Array.isArray(config.taxRules)) {
        this.taxRules = config.taxRules;
      }
      
      if (config.taxConfiguration) {
        this.taxConfiguration = { ...this.taxConfiguration, ...config.taxConfiguration };
      }
      
      this.saveTaxRules();
      this.saveTaxConfiguration();
      
      return true;
    } catch (error) {
      console.error('Error importing tax configuration:', error);
      return false;
    }
  }

  // Persistencia
  private loadTaxRules(): void {
    try {
      const saved = localStorage.getItem('taxRules');
      if (saved) {
        this.taxRules = JSON.parse(saved);
      }

      const configSaved = localStorage.getItem('taxConfiguration');
      if (configSaved) {
        this.taxConfiguration = { ...this.taxConfiguration, ...JSON.parse(configSaved) };
      }
    } catch (error) {
      console.error('Error loading tax configuration:', error);
    }
  }

  private saveTaxRules(): void {
    try {
      localStorage.setItem('taxRules', JSON.stringify(this.taxRules));
    } catch (error) {
      console.error('Error saving tax rules:', error);
    }
  }

  private saveTaxConfiguration(): void {
    try {
      localStorage.setItem('taxConfiguration', JSON.stringify(this.taxConfiguration));
    } catch (error) {
      console.error('Error saving tax configuration:', error);
    }
  }
}

// Instancia singleton del servicio
export const taxService = TaxService.getInstance();
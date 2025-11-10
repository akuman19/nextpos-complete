/**
 * Servicio de Propinas - Quantum POS
 * Maneja el cálculo, configuración y distribución de propinas
 */

import { db } from '@/config/firebase';
import { collection, doc, setDoc, getDoc, getDocs, query, where } from 'firebase/firestore';

// Tipos de propina
export type TipType = 'percentage' | 'fixed' | 'custom' | 'none';

// Configuración de propinas
export interface TipConfiguration {
  id: string;
  enabled: boolean;
  defaultType: TipType;
  suggestedPercentages: number[]; // ej: [10, 15, 20]
  allowCustom: boolean;
  minimumAmount: number;
  maximumAmount: number;
  defaultPercentage: number;
  includeTaxInBase: boolean; // Calcular propina sobre subtotal + impuestos
  distributionEnabled: boolean; // Distribuir entre empleados
  autoAdd: boolean; // Agregar propina automáticamente
  createdAt: Date;
  updatedAt: Date;
}

// Propina calculada
export interface TipCalculation {
  type: TipType;
  amount: number;
  percentage?: number;
  baseAmount: number; // Monto base sobre el que se calculó
  total: number; // Base + propina
  suggestedAmounts?: { percentage: number; amount: number }[];
}

// Distribución de propina
export interface TipDistribution {
  employeeId: string;
  employeeName: string;
  amount: number;
  percentage: number; // % del total de propina
  timestamp: Date;
}

// Registro de propinas
export interface TipRecord {
  id: string;
  saleId: string;
  amount: number;
  type: TipType;
  percentage?: number;
  customerId?: string;
  employeeId?: string;
  paymentMethod: string;
  distribution?: TipDistribution[];
  timestamp: Date;
  notes?: string;
}

export class TipService {
  private static instance: TipService;
  private config: TipConfiguration | null = null;
  private readonly CONFIG_DOC_ID = 'default';

  private constructor() {
    this.loadConfiguration();
  }

  static getInstance(): TipService {
    if (!TipService.instance) {
      TipService.instance = new TipService();
    }
    return TipService.instance;
  }

  /**
   * Cargar configuración de propinas
   */
  async loadConfiguration(): Promise<TipConfiguration> {
    try {
      const docRef = doc(db, 'tipsConfiguration', this.CONFIG_DOC_ID);
      const docSnap = await getDoc(docRef);

      if (docSnap.exists()) {
        this.config = {
          ...docSnap.data(),
          createdAt: docSnap.data().createdAt?.toDate(),
          updatedAt: docSnap.data().updatedAt?.toDate()
        } as TipConfiguration;
      } else {
        // Crear configuración por defecto
        this.config = this.getDefaultConfiguration();
        await this.saveConfiguration(this.config);
      }

      return this.config;
    } catch (error) {
      console.error('Error cargando configuración de propinas:', error);
      return this.getDefaultConfiguration();
    }
  }

  /**
   * Obtener configuración por defecto
   */
  private getDefaultConfiguration(): TipConfiguration {
    return {
      id: this.CONFIG_DOC_ID,
      enabled: true,
      defaultType: 'percentage',
      suggestedPercentages: [10, 15, 20],
      allowCustom: true,
      minimumAmount: 0,
      maximumAmount: 1000000,
      defaultPercentage: 10,
      includeTaxInBase: true,
      distributionEnabled: false,
      autoAdd: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };
  }

  /**
   * Guardar configuración
   */
  async saveConfiguration(config: Partial<TipConfiguration>): Promise<void> {
    try {
      const docRef = doc(db, 'tipsConfiguration', this.CONFIG_DOC_ID);
      const updatedConfig = {
        ...this.config,
        ...config,
        updatedAt: new Date()
      };

      await setDoc(docRef, updatedConfig);
      this.config = updatedConfig as TipConfiguration;
      console.log('✅ Configuración de propinas guardada');
    } catch (error) {
      console.error('Error guardando configuración de propinas:', error);
      throw error;
    }
  }

  /**
   * Obtener configuración actual
   */
  async getConfiguration(): Promise<TipConfiguration> {
    if (!this.config) {
      return await this.loadConfiguration();
    }
    return this.config;
  }

  /**
   * Calcular propina
   */
  calculateTip(
    baseAmount: number,
    tipType: TipType,
    value?: number // Porcentaje o monto fijo
  ): TipCalculation {
    const config = this.config || this.getDefaultConfiguration();
    
    let tipAmount = 0;
    let percentage: number | undefined;

    switch (tipType) {
      case 'percentage':
        percentage = value || config.defaultPercentage;
        tipAmount = (baseAmount * percentage) / 100;
        break;

      case 'fixed':
        tipAmount = value || 0;
        percentage = (tipAmount / baseAmount) * 100;
        break;

      case 'custom':
        tipAmount = value || 0;
        percentage = baseAmount > 0 ? (tipAmount / baseAmount) * 100 : 0;
        break;

      case 'none':
        tipAmount = 0;
        break;
    }

    // Aplicar límites
    if (tipAmount < config.minimumAmount) {
      tipAmount = config.minimumAmount;
    }
    if (tipAmount > config.maximumAmount) {
      tipAmount = config.maximumAmount;
    }

    // Calcular sugerencias
    const suggestedAmounts = config.suggestedPercentages.map(pct => ({
      percentage: pct,
      amount: Math.round((baseAmount * pct) / 100 * 100) / 100
    }));

    return {
      type: tipType,
      amount: Math.round(tipAmount * 100) / 100,
      percentage,
      baseAmount,
      total: Math.round((baseAmount + tipAmount) * 100) / 100,
      suggestedAmounts
    };
  }

  /**
   * Calcular propina automática
   */
  calculateAutoTip(baseAmount: number): TipCalculation {
    const config = this.config || this.getDefaultConfiguration();
    
    if (!config.autoAdd || !config.enabled) {
      return this.calculateTip(baseAmount, 'none');
    }

    return this.calculateTip(baseAmount, config.defaultType, config.defaultPercentage);
  }

  /**
   * Obtener sugerencias de propina
   */
  getTipSuggestions(baseAmount: number): { percentage: number; amount: number; label: string }[] {
    const config = this.config || this.getDefaultConfiguration();
    
    return config.suggestedPercentages.map(pct => ({
      percentage: pct,
      amount: Math.round((baseAmount * pct) / 100 * 100) / 100,
      label: `${pct}%`
    }));
  }

  /**
   * Distribuir propina entre empleados
   */
  distributeTip(
    totalTip: number,
    employees: { id: string; name: string; weight?: number }[]
  ): TipDistribution[] {
    if (employees.length === 0) {
      return [];
    }

    // Calcular peso total
    const totalWeight = employees.reduce((sum, emp) => sum + (emp.weight || 1), 0);

    // Distribuir según peso
    return employees.map(emp => {
      const weight = emp.weight || 1;
      const percentage = (weight / totalWeight) * 100;
      const amount = (totalTip * percentage) / 100;

      return {
        employeeId: emp.id,
        employeeName: emp.name,
        amount: Math.round(amount * 100) / 100,
        percentage: Math.round(percentage * 100) / 100,
        timestamp: new Date()
      };
    });
  }

  /**
   * Registrar propina
   */
  async recordTip(tipRecord: Omit<TipRecord, 'id' | 'timestamp'>): Promise<string> {
    try {
      const tipRef = doc(collection(db, 'tips'));
      const record: TipRecord = {
        ...tipRecord,
        id: tipRef.id,
        timestamp: new Date()
      };

      await setDoc(tipRef, record);
      console.log(`✅ Propina registrada: $${record.amount}`);
      return tipRef.id;
    } catch (error) {
      console.error('Error registrando propina:', error);
      throw error;
    }
  }

  /**
   * Obtener propinas de una venta
   */
  async getTipsBySale(saleId: string): Promise<TipRecord[]> {
    try {
      const q = query(collection(db, 'tips'), where('saleId', '==', saleId));
      const snapshot = await getDocs(q);

      return snapshot.docs.map(doc => ({
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate()
      } as TipRecord));
    } catch (error) {
      console.error('Error obteniendo propinas de venta:', error);
      return [];
    }
  }

  /**
   * Obtener propinas de un empleado
   */
  async getTipsByEmployee(
    employeeId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<TipRecord[]> {
    try {
      let q = query(collection(db, 'tips'), where('employeeId', '==', employeeId));

      if (startDate) {
        q = query(q, where('timestamp', '>=', startDate));
      }
      if (endDate) {
        q = query(q, where('timestamp', '<=', endDate));
      }

      const snapshot = await getDocs(q);

      return snapshot.docs.map(doc => ({
        ...doc.data(),
        timestamp: doc.data().timestamp?.toDate()
      } as TipRecord));
    } catch (error) {
      console.error('Error obteniendo propinas de empleado:', error);
      return [];
    }
  }

  /**
   * Calcular total de propinas de un empleado
   */
  async getEmployeeTipsTotal(
    employeeId: string,
    startDate?: Date,
    endDate?: Date
  ): Promise<{
    total: number;
    count: number;
    byType: Record<string, number>;
    byPaymentMethod: Record<string, number>;
  }> {
    const tips = await this.getTipsByEmployee(employeeId, startDate, endDate);

    const result = {
      total: 0,
      count: tips.length,
      byType: {} as Record<string, number>,
      byPaymentMethod: {} as Record<string, number>
    };

    for (const tip of tips) {
      result.total += tip.amount;
      
      // Por tipo
      const type = tip.type || 'unknown';
      result.byType[type] = (result.byType[type] || 0) + tip.amount;
      
      // Por método de pago
      const method = tip.paymentMethod || 'unknown';
      result.byPaymentMethod[method] = (result.byPaymentMethod[method] || 0) + tip.amount;
    }

    result.total = Math.round(result.total * 100) / 100;

    return result;
  }

  /**
   * Validar monto de propina
   */
  validateTipAmount(amount: number): { valid: boolean; error?: string } {
    const config = this.config || this.getDefaultConfiguration();

    if (!config.enabled) {
      return { valid: false, error: 'Las propinas están deshabilitadas' };
    }

    if (amount < 0) {
      return { valid: false, error: 'El monto de propina no puede ser negativo' };
    }

    if (amount < config.minimumAmount) {
      return { 
        valid: false, 
        error: `El monto mínimo de propina es $${config.minimumAmount}` 
      };
    }

    if (amount > config.maximumAmount) {
      return { 
        valid: false, 
        error: `El monto máximo de propina es $${config.maximumAmount}` 
      };
    }

    return { valid: true };
  }

  /**
   * Obtener estadísticas de propinas del día
   */
  async getDailyTipStats(date: Date = new Date()): Promise<{
    total: number;
    count: number;
    average: number;
    byType: Record<string, { count: number; total: number }>;
  }> {
    try {
      const startOfDay = new Date(date);
      startOfDay.setHours(0, 0, 0, 0);
      
      const endOfDay = new Date(date);
      endOfDay.setHours(23, 59, 59, 999);

      const q = query(
        collection(db, 'tips'),
        where('timestamp', '>=', startOfDay),
        where('timestamp', '<=', endOfDay)
      );

      const snapshot = await getDocs(q);
      const tips = snapshot.docs.map(doc => doc.data() as TipRecord);

      const stats = {
        total: 0,
        count: tips.length,
        average: 0,
        byType: {} as Record<string, { count: number; total: number }>
      };

      for (const tip of tips) {
        stats.total += tip.amount;
        
        const type = tip.type || 'unknown';
        if (!stats.byType[type]) {
          stats.byType[type] = { count: 0, total: 0 };
        }
        stats.byType[type].count++;
        stats.byType[type].total += tip.amount;
      }

      stats.average = stats.count > 0 ? stats.total / stats.count : 0;
      stats.total = Math.round(stats.total * 100) / 100;
      stats.average = Math.round(stats.average * 100) / 100;

      return stats;
    } catch (error) {
      console.error('Error obteniendo estadísticas de propinas:', error);
      return { total: 0, count: 0, average: 0, byType: {} };
    }
  }
}

// Exportar instancia singleton
export const tipService = TipService.getInstance();

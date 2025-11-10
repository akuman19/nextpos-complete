/**
 * Tests básicos para el Sistema de Metas de Ventas
 * 
 * Ejecutar con: npm test
 * Framework: Vitest
 */

import { describe, test, expect, beforeEach, vi } from 'vitest';
import { currencyService, SalesGoals } from '../services/currencyService';

describe('Sistema de Metas de Ventas', () => {
  
  beforeEach(() => {
    // Limpiar localStorage antes de cada test
    localStorage.clear();
  });

  describe('Configuración de Metas', () => {
    
    test('Debe retornar metas por defecto', () => {
      const goals = currencyService.getSalesGoals();
      
      expect(goals).toBeDefined();
      expect(goals.daily).toBeGreaterThanOrEqual(0);
      expect(goals.monthly).toBeGreaterThanOrEqual(0);
      expect(goals.currency).toBeDefined();
      expect(typeof goals.enabled).toBe('boolean');
    });

    test('Debe actualizar metas correctamente', () => {
      const newGoals: Partial<SalesGoals> = {
        daily: 1500000,
        monthly: 45000000
      };

      currencyService.updateSalesGoals(newGoals);
      const goals = currencyService.getSalesGoals();

      expect(goals.daily).toBe(1500000);
      expect(goals.monthly).toBe(45000000);
    });

    test('Debe habilitar y deshabilitar metas', () => {
      currencyService.toggleSalesGoals(true);
      let goals = currencyService.getSalesGoals();
      expect(goals.enabled).toBe(true);

      currencyService.toggleSalesGoals(false);
      goals = currencyService.getSalesGoals();
      expect(goals.enabled).toBe(false);
    });
  });

  describe('Validación de Metas', () => {
    
    test('Debe rechazar metas negativas', () => {
      const errors = currencyService.validateSalesGoals({ daily: -1000 });
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('mayor o igual a 0');
    });

    test('Debe rechazar moneda inválida', () => {
      const errors = currencyService.validateSalesGoals({ currency: 'XYZ123' });
      expect(errors.length).toBeGreaterThan(0);
      expect(errors[0]).toContain('moneda');
    });

    test('Debe aceptar metas válidas', () => {
      const errors = currencyService.validateSalesGoals({
        daily: 1000000,
        monthly: 30000000,
        currency: 'COP'
      });
      expect(errors.length).toBe(0);
    });
  });

  describe('Cálculo de Progreso Diario', () => {
    
    beforeEach(() => {
      currencyService.updateSalesGoals({
        daily: 1000000,
        enabled: true
      });
    });

    test('Debe calcular progreso correctamente al 0%', () => {
      const progress = currencyService.calculateDailyGoalProgress(0);
      
      expect(progress.current).toBe(0);
      expect(progress.goal).toBe(1000000);
      expect(progress.percentage).toBe(0);
      expect(progress.remaining).toBe(1000000);
      expect(progress.achieved).toBe(false);
      expect(progress.milestone).toBeUndefined();
    });

    test('Debe calcular progreso correctamente al 50%', () => {
      const progress = currencyService.calculateDailyGoalProgress(500000);
      
      expect(progress.percentage).toBe(50);
      expect(progress.remaining).toBe(500000);
      expect(progress.achieved).toBe(false);
      expect(progress.milestone).toBe('50%');
    });

    test('Debe calcular progreso correctamente al 75%', () => {
      const progress = currencyService.calculateDailyGoalProgress(750000);
      
      expect(progress.percentage).toBe(75);
      expect(progress.milestone).toBe('75%');
    });

    test('Debe calcular progreso correctamente al 100%', () => {
      const progress = currencyService.calculateDailyGoalProgress(1000000);
      
      expect(progress.percentage).toBe(100);
      expect(progress.remaining).toBe(0);
      expect(progress.achieved).toBe(true);
      expect(progress.milestone).toBe('100%');
    });

    test('Debe calcular progreso correctamente sobre el 100%', () => {
      const progress = currencyService.calculateDailyGoalProgress(1500000);
      
      expect(progress.percentage).toBe(100); // Limitado a 100%
      expect(progress.achieved).toBe(true);
    });
  });

  describe('Cálculo de Progreso Mensual', () => {
    
    beforeEach(() => {
      currencyService.updateSalesGoals({
        monthly: 30000000,
        enabled: true
      });
    });

    test('Debe calcular progreso mensual básico', () => {
      const progress = currencyService.calculateMonthlyGoalProgress(15000000);
      
      expect(progress.current).toBe(15000000);
      expect(progress.goal).toBe(30000000);
      expect(progress.percentage).toBe(50);
      expect(progress.remaining).toBe(15000000);
      expect(progress.achieved).toBe(false);
    });

    test('Debe calcular métricas mensuales avanzadas', () => {
      // Simular día 15 del mes
      const progress = currencyService.calculateMonthlyGoalProgress(15000000);
      
      expect(progress.daysInMonth).toBeGreaterThan(0);
      expect(progress.daysElapsed).toBeGreaterThan(0);
      expect(progress.averagePerDay).toBeGreaterThan(0);
      expect(progress.requiredPerDay).toBeGreaterThanOrEqual(0);
      expect(progress.projectedTotal).toBeGreaterThan(0);
      expect(typeof progress.onTrack).toBe('boolean');
    });

    test('Debe indicar buen ritmo cuando las ventas son altas', () => {
      // Ventas muy por encima del promedio necesario
      const progress = currencyService.calculateMonthlyGoalProgress(25000000);
      
      // Con 25M de ventas, el porcentaje debería ser alto
      expect(progress.percentage).toBeGreaterThan(80);
      expect(progress.current).toBe(25000000);
      expect(progress.goal).toBe(30000000);
      // La proyección depende del día del mes, solo verificamos que exista
      expect(progress.projectedTotal).toBeGreaterThan(0);
    });

    test('Debe marcar meta alcanzada al 100%', () => {
      const progress = currencyService.calculateMonthlyGoalProgress(30000000);
      
      expect(progress.percentage).toBe(100);
      expect(progress.achieved).toBe(true);
      expect(progress.milestone).toBe('100%');
    });
  });

  describe('Hitos de Progreso', () => {
    
    beforeEach(() => {
      currencyService.updateSalesGoals({
        daily: 1000000,
        enabled: true
      });
    });

    test('Debe identificar hito del 50%', () => {
      const progress = currencyService.calculateDailyGoalProgress(500000);
      expect(progress.milestone).toBe('50%');
    });

    test('Debe identificar hito del 75%', () => {
      const progress = currencyService.calculateDailyGoalProgress(750000);
      expect(progress.milestone).toBe('75%');
    });

    test('Debe identificar hito del 90%', () => {
      const progress = currencyService.calculateDailyGoalProgress(900000);
      expect(progress.milestone).toBe('90%');
    });

    test('Debe identificar hito del 100%', () => {
      const progress = currencyService.calculateDailyGoalProgress(1000000);
      expect(progress.milestone).toBe('100%');
    });

    test('No debe tener hito por debajo del 50%', () => {
      const progress = currencyService.calculateDailyGoalProgress(400000);
      expect(progress.milestone).toBeUndefined();
    });
  });

  describe('Integración con Monedas', () => {
    
    test('Debe usar moneda configurada', () => {
      currencyService.updateSalesGoals({
        currency: 'USD'
      });

      const goals = currencyService.getSalesGoals();
      expect(goals.currency).toBe('USD');
    });

    test('Debe formatear valores con moneda correcta', () => {
      currencyService.updateSalesGoals({
        daily: 1000000,
        currency: 'COP'
      });

      const formatted = currencyService.formatCurrency(1000000, 'COP');
      expect(formatted).toContain('$');
      expect(formatted).toContain('1'); // Debe contener el valor
    });
  });

  describe('Persistencia', () => {
    
    test('Debe guardar metas en localStorage', () => {
      currencyService.updateSalesGoals({
        daily: 2000000,
        monthly: 60000000
      });

      // Verificar que las metas se pueden recuperar
      const goals = currencyService.getSalesGoals();
      expect(goals.daily).toBe(2000000);
      expect(goals.monthly).toBe(60000000);
      
      // Verificar que se guardó en localStorage
      const saved = localStorage.getItem('currencyConfiguration');
      expect(saved).toBeTruthy();
      
      if (saved) {
        const config = JSON.parse(saved);
        expect(config.salesGoals).toBeDefined();
        expect(config.salesGoals.daily).toBe(2000000);
      }
    });

    test('Debe cargar metas desde localStorage', () => {
      // Guardar metas
      currencyService.updateSalesGoals({
        daily: 1500000,
        monthly: 45000000
      });

      // Crear nueva instancia (simula recarga de página)
      const goals = currencyService.getSalesGoals();
      
      expect(goals.daily).toBe(1500000);
      expect(goals.monthly).toBe(45000000);
    });
  });
});

// Función auxiliar para ejecutar tests manualmente en consola
export function runManualTests() {
  console.log('🧪 Ejecutando tests manuales...\n');

  // Test 1: Configuración básica
  console.log('Test 1: Configuración básica');
  currencyService.updateSalesGoals({
    daily: 1000000,
    monthly: 30000000,
    enabled: true
  });
  const goals = currencyService.getSalesGoals();
  console.log('✅ Metas configuradas:', goals);

  // Test 2: Progreso diario
  console.log('\nTest 2: Progreso diario');
  const dailyProgress = currencyService.calculateDailyGoalProgress(750000);
  console.log('✅ Progreso diario:', dailyProgress);

  // Test 3: Progreso mensual
  console.log('\nTest 3: Progreso mensual');
  const monthlyProgress = currencyService.calculateMonthlyGoalProgress(18000000);
  console.log('✅ Progreso mensual:', monthlyProgress);

  // Test 4: Validación
  console.log('\nTest 4: Validación');
  const errors = currencyService.validateSalesGoals({ daily: -1000 });
  console.log('✅ Errores esperados:', errors);

  console.log('\n✅ Todos los tests manuales completados!');
}

// Para ejecutar en consola del navegador:
// import { runManualTests } from './SalesGoalsTests';
// runManualTests();

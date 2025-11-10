/**
 * Ejemplo de integración del Sistema de Metas en el Dashboard
 * 
 * Este archivo muestra cómo integrar el widget de metas y el hook
 * en el dashboard principal o en cualquier componente.
 */

import React, { useState, useEffect } from 'react';
import { useSalesGoals } from '@/hooks/useSalesGoals';
import SalesGoalsWidget from '@/components/pos/SalesGoalsWidget';
import { eventBus, SystemEvents } from '@/services/eventBus';
import { currencyService } from '@/services/currencyService';
import { useToast } from '@/hooks/use-toast';

/**
 * EJEMPLO 1: Dashboard con Widget de Metas
 */
export function DashboardWithGoals() {
  const { toast } = useToast();
  
  // Estados para ventas (en producción, cargar de Firebase/base de datos)
  const [dailySales, setDailySales] = useState(750000);
  const [monthlySales, setMonthlySales] = useState(18500000);
  
  // Hook de metas
  const { 
    goals, 
    isEnabled, 
    dailyProgress, 
    monthlyProgress 
  } = useSalesGoals(dailySales, monthlySales);

  // Escuchar logros y mostrar notificaciones
  useEffect(() => {
    // Meta diaria alcanzada
    const unsubDaily = eventBus.on(SystemEvents.DAILY_GOAL_ACHIEVED, (data) => {
      toast({
        title: "🎉 ¡Meta Diaria Alcanzada!",
        description: `Has superado tu objetivo con ${currencyService.formatCurrency(data.achieved, goals.currency)}`,
        duration: 5000,
      });
    });

    // Meta mensual alcanzada
    const unsubMonthly = eventBus.on(SystemEvents.MONTHLY_GOAL_ACHIEVED, (data) => {
      toast({
        title: "🏆 ¡Meta Mensual Alcanzada!",
        description: `¡Felicitaciones! Has logrado ${currencyService.formatCurrency(data.achieved, goals.currency)}`,
        duration: 5000,
      });
    });

    // Hitos alcanzados
    const unsubMilestone = eventBus.on(SystemEvents.SALES_GOAL_MILESTONE, (data) => {
      if (goals.notifyOnMilestone) {
        toast({
          title: `🎯 Hito ${data.milestone} Alcanzado`,
          description: `${data.type === 'daily' ? 'Meta diaria' : 'Meta mensual'} al ${data.progress.toFixed(1)}%`,
          duration: 3000,
        });
      }
    });

    return () => {
      unsubDaily();
      unsubMonthly();
      unsubMilestone();
    };
  }, [goals, toast]);

  // Simular nueva venta (en producción, esto vendría del sistema de ventas)
  const simulateSale = (amount: number) => {
    const newDailySales = dailySales + amount;
    const newMonthlySales = monthlySales + amount;
    
    setDailySales(newDailySales);
    setMonthlySales(newMonthlySales);
    
    // Emitir evento de venta completada
    eventBus.emit(SystemEvents.SALE_COMPLETED, { total: amount });
  };

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">Dashboard de Ventas</h1>
      
      {/* Widget de Metas - Versión Completa */}
      <SalesGoalsWidget 
        dailySales={dailySales}
        monthlySales={monthlySales}
      />

      {/* Información adicional */}
      {isEnabled && (
        <div className="grid gap-4 md:grid-cols-3">
          <div className="p-4 bg-card rounded-lg border">
            <h3 className="font-semibold mb-2">Estado Diario</h3>
            <p className="text-2xl font-bold">
              {dailyProgress.percentage.toFixed(1)}%
            </p>
            <p className="text-sm text-muted-foreground">
              {dailyProgress.achieved ? '✅ Meta alcanzada' : `Restante: ${currencyService.formatCurrency(dailyProgress.remaining, goals.currency)}`}
            </p>
          </div>

          <div className="p-4 bg-card rounded-lg border">
            <h3 className="font-semibold mb-2">Estado Mensual</h3>
            <p className="text-2xl font-bold">
              {monthlyProgress.percentage.toFixed(1)}%
            </p>
            <p className="text-sm text-muted-foreground">
              {monthlyProgress.onTrack ? '📈 Buen ritmo' : '⚠️ Por debajo del objetivo'}
            </p>
          </div>

          <div className="p-4 bg-card rounded-lg border">
            <h3 className="font-semibold mb-2">Proyección Mensual</h3>
            <p className="text-2xl font-bold">
              {currencyService.formatCurrency(monthlyProgress.projectedTotal, goals.currency)}
            </p>
            <p className="text-sm text-muted-foreground">
              Promedio: {currencyService.formatCurrency(monthlyProgress.averagePerDay, goals.currency)}/día
            </p>
          </div>
        </div>
      )}

      {/* Botón para simular ventas (solo para pruebas) */}
      <div className="flex gap-2">
        <button 
          onClick={() => simulateSale(100000)}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          Simular Venta $100,000
        </button>
        <button 
          onClick={() => simulateSale(500000)}
          className="px-4 py-2 bg-green-500 text-white rounded hover:bg-green-600"
        >
          Simular Venta $500,000
        </button>
      </div>
    </div>
  );
}

/**
 * EJEMPLO 2: Sidebar con Widget Compacto
 */
export function SidebarWithGoals() {
  const [dailySales] = useState(750000);
  const [monthlySales] = useState(18500000);

  return (
    <aside className="w-64 p-4 bg-muted/50 border-r">
      <h2 className="text-lg font-bold mb-4">Resumen</h2>
      
      {/* Widget compacto */}
      <SalesGoalsWidget 
        dailySales={dailySales}
        monthlySales={monthlySales}
        compact={true}
      />
      
      {/* Otros elementos del sidebar */}
      <div className="mt-6">
        {/* ... */}
      </div>
    </aside>
  );
}

/**
 * EJEMPLO 3: Componente Simple con Solo Progreso
 */
export function SimpleGoalsProgress() {
  const [dailySales] = useState(750000);
  const [monthlySales] = useState(18500000);
  
  const { goals, dailyProgress, monthlyProgress } = useSalesGoals(dailySales, monthlySales);

  if (!goals.enabled) return null;

  return (
    <div className="p-4 bg-gradient-to-r from-blue-500 to-purple-500 text-white rounded-lg">
      <div className="grid grid-cols-2 gap-4">
        <div>
          <p className="text-sm opacity-80">Meta Diaria</p>
          <p className="text-2xl font-bold">{dailyProgress.percentage.toFixed(0)}%</p>
        </div>
        <div>
          <p className="text-sm opacity-80">Meta Mensual</p>
          <p className="text-2xl font-bold">{monthlyProgress.percentage.toFixed(0)}%</p>
        </div>
      </div>
    </div>
  );
}

/**
 * EJEMPLO 4: Integración con Firebase (Datos Reales)
 */
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';

export function DashboardWithRealData() {
  const [dailySales, setDailySales] = useState(0);
  const [monthlySales, setMonthlySales] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSalesData();
  }, []);

  async function loadSalesData() {
    try {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
      
      // Ventas del día
      const dailyQuery = query(
        collection(db, 'sales'),
        where('date', '>=', Timestamp.fromDate(today))
      );
      
      const dailySnapshot = await getDocs(dailyQuery);
      const dailyTotal = dailySnapshot.docs.reduce((sum, doc) => 
        sum + (doc.data().total || 0), 0
      );
      
      // Ventas del mes
      const monthlyQuery = query(
        collection(db, 'sales'),
        where('date', '>=', Timestamp.fromDate(startOfMonth))
      );
      
      const monthlySnapshot = await getDocs(monthlyQuery);
      const monthlyTotal = monthlySnapshot.docs.reduce((sum, doc) => 
        sum + (doc.data().total || 0), 0
      );
      
      setDailySales(dailyTotal);
      setMonthlySales(monthlyTotal);
      setLoading(false);
    } catch (error) {
      console.error('Error loading sales data:', error);
      setLoading(false);
    }
  }

  if (loading) {
    return <div>Cargando datos de ventas...</div>;
  }

  return (
    <div className="p-6">
      <h1 className="text-3xl font-bold mb-6">Dashboard - Datos Reales</h1>
      
      <SalesGoalsWidget 
        dailySales={dailySales}
        monthlySales={monthlySales}
      />
    </div>
  );
}

/**
 * EJEMPLO 5: Análisis Avanzado con Alertas
 */
export function AdvancedGoalsAnalysis() {
  const [dailySales] = useState(450000); // Solo 45% de la meta
  const [monthlySales] = useState(12000000); // 40% de la meta
  
  const { goals, dailyProgress, monthlyProgress } = useSalesGoals(dailySales, monthlySales);
  const { toast } = useToast();

  useEffect(() => {
    // Alertar si está muy por debajo del objetivo
    if (dailyProgress.percentage < 50 && new Date().getHours() > 18) {
      toast({
        title: "⚠️ Alerta de Meta Diaria",
        description: "Estás por debajo del 50% de tu meta diaria y ya son las 6 PM",
        variant: "destructive",
      });
    }

    // Alertar si el ritmo mensual no es bueno
    if (!monthlyProgress.onTrack && monthlyProgress.daysElapsed > 15) {
      toast({
        title: "⚠️ Alerta de Meta Mensual",
        description: `Necesitas vender ${currencyService.formatCurrency(monthlyProgress.requiredPerDay, goals.currency)} por día para alcanzar la meta`,
        variant: "destructive",
      });
    }
  }, [dailyProgress, monthlyProgress, goals, toast]);

  return (
    <div className="p-6 space-y-6">
      <h1 className="text-3xl font-bold">Análisis Avanzado</h1>
      
      <SalesGoalsWidget 
        dailySales={dailySales}
        monthlySales={monthlySales}
      />

      {/* Recomendaciones */}
      <div className="p-4 bg-yellow-50 border-l-4 border-yellow-500 rounded">
        <h3 className="font-bold mb-2">💡 Recomendaciones</h3>
        <ul className="space-y-1 text-sm">
          {dailyProgress.percentage < 50 && (
            <li>• Considera hacer promociones para impulsar las ventas de hoy</li>
          )}
          {!monthlyProgress.onTrack && (
            <li>• Necesitas aumentar las ventas diarias en {currencyService.formatCurrency(monthlyProgress.requiredPerDay - monthlyProgress.averagePerDay, goals.currency)}</li>
          )}
          {monthlyProgress.projectedTotal < monthlyProgress.goal && (
            <li>• Al ritmo actual, terminarás el mes con {currencyService.formatCurrency(monthlyProgress.projectedTotal, goals.currency)}</li>
          )}
        </ul>
      </div>
    </div>
  );
}

/**
 * EJEMPLO 6: Configuración Rápida desde el Dashboard
 */
export function DashboardWithQuickConfig() {
  const [dailySales] = useState(750000);
  const [monthlySales] = useState(18500000);
  const [showConfig, setShowConfig] = useState(false);
  
  const { goals, updateGoals } = useSalesGoals(dailySales, monthlySales);

  const quickSetGoals = (daily: number, monthly: number) => {
    updateGoals({ daily, monthly, enabled: true });
    setShowConfig(false);
  };

  return (
    <div className="p-6 space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold">Dashboard</h1>
        <button 
          onClick={() => setShowConfig(!showConfig)}
          className="px-4 py-2 bg-blue-500 text-white rounded hover:bg-blue-600"
        >
          {showConfig ? 'Ocultar' : 'Configuración Rápida'}
        </button>
      </div>

      {showConfig && (
        <div className="p-4 bg-card border rounded-lg">
          <h3 className="font-bold mb-3">Configuración Rápida de Metas</h3>
          <div className="grid grid-cols-3 gap-2">
            <button 
              onClick={() => quickSetGoals(500000, 15000000)}
              className="p-3 border rounded hover:bg-accent"
            >
              <div className="font-bold">Básico</div>
              <div className="text-sm text-muted-foreground">$500K / $15M</div>
            </button>
            <button 
              onClick={() => quickSetGoals(1000000, 30000000)}
              className="p-3 border rounded hover:bg-accent"
            >
              <div className="font-bold">Estándar</div>
              <div className="text-sm text-muted-foreground">$1M / $30M</div>
            </button>
            <button 
              onClick={() => quickSetGoals(2000000, 60000000)}
              className="p-3 border rounded hover:bg-accent"
            >
              <div className="font-bold">Avanzado</div>
              <div className="text-sm text-muted-foreground">$2M / $60M</div>
            </button>
          </div>
        </div>
      )}

      <SalesGoalsWidget 
        dailySales={dailySales}
        monthlySales={monthlySales}
      />
    </div>
  );
}

export default DashboardWithGoals;

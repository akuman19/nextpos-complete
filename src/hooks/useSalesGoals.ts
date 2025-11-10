import { useState, useEffect, useCallback } from 'react';
import { currencyService, SalesGoals } from '@/services/currencyService';
import { eventBus, SystemEvents } from '@/services/eventBus';
import { useCountryConfig } from './useCountryConfig';

interface UseSalesGoalsReturn {
  goals: SalesGoals;
  isEnabled: boolean;
  dailyProgress: ReturnType<typeof currencyService.calculateDailyGoalProgress>;
  monthlyProgress: ReturnType<typeof currencyService.calculateMonthlyGoalProgress>;
  updateGoals: (goals: Partial<SalesGoals>) => void;
  toggleGoals: (enabled: boolean) => void;
  refreshProgress: (dailySales: number, monthlySales: number) => void;
}

/**
 * Hook personalizado para gestionar metas de ventas
 * Se actualiza automáticamente con cada venta y respeta la configuración del país
 * 
 * @example
 * ```tsx
 * const { goals, dailyProgress, monthlyProgress, updateGoals } = useSalesGoals();
 * 
 * // Actualizar meta diaria
 * updateGoals({ daily: 1500000 });
 * 
 * // Verificar progreso
 * console.log(`Progreso diario: ${dailyProgress.percentage}%`);
 * ```
 */
export function useSalesGoals(
  currentDailySales: number = 0,
  currentMonthlySales: number = 0
): UseSalesGoalsReturn {
  const { config: countryConfig } = useCountryConfig();
  const [goals, setGoals] = useState<SalesGoals>(() => {
    const savedGoals = currencyService.getSalesGoals();
    // Actualizar moneda según país si es diferente
    if (countryConfig && savedGoals.currency !== countryConfig.currency) {
      return {
        ...savedGoals,
        currency: countryConfig.currency
      };
    }
    return savedGoals;
  });
  const [dailyProgress, setDailyProgress] = useState(() => 
    currencyService.calculateDailyGoalProgress(currentDailySales)
  );
  const [monthlyProgress, setMonthlyProgress] = useState(() => 
    currencyService.calculateMonthlyGoalProgress(currentMonthlySales)
  );

  // Actualizar progreso cuando cambien las ventas
  const refreshProgress = useCallback((dailySales: number, monthlySales: number) => {
    setDailyProgress(currencyService.calculateDailyGoalProgress(dailySales));
    setMonthlyProgress(currencyService.calculateMonthlyGoalProgress(monthlySales));
  }, []);

  useEffect(() => {
    refreshProgress(currentDailySales, currentMonthlySales);
  }, [currentDailySales, currentMonthlySales, refreshProgress]);

  // Escuchar cambios en la configuración
  useEffect(() => {
    const unsubscribe = eventBus.on(SystemEvents.CONFIG_UPDATED, (data) => {
      if (data?.type === 'sales_goals' || data?.type === 'sales_goals_toggle') {
        const updatedGoals = currencyService.getSalesGoals();
        setGoals(updatedGoals);
        
        // Recalcular progreso con las nuevas metas
        refreshProgress(currentDailySales, currentMonthlySales);
      }
    });

    return unsubscribe;
  }, [currentDailySales, currentMonthlySales, refreshProgress]);

  // Escuchar ventas completadas para actualizar progreso
  useEffect(() => {
    const unsubscribe = eventBus.on(SystemEvents.SALE_COMPLETED, (data) => {
      // En una implementación real, aquí se recalcularía con los datos reales de ventas
      // Por ahora, solo emitimos notificaciones si se alcanzan hitos
      
      const newDailyProgress = currencyService.calculateDailyGoalProgress(
        currentDailySales + (data?.total || 0)
      );
      const newMonthlyProgress = currencyService.calculateMonthlyGoalProgress(
        currentMonthlySales + (data?.total || 0)
      );

      setDailyProgress(newDailyProgress);
      setMonthlyProgress(newMonthlyProgress);

      // Emitir eventos de logros
      if (goals.enabled && goals.notifyOnAchievement) {
        if (newDailyProgress.achieved && !dailyProgress.achieved) {
          eventBus.emit(SystemEvents.DAILY_GOAL_ACHIEVED, {
            goal: goals.daily,
            achieved: newDailyProgress.current
          });
        }

        if (newMonthlyProgress.achieved && !monthlyProgress.achieved) {
          eventBus.emit(SystemEvents.MONTHLY_GOAL_ACHIEVED, {
            goal: goals.monthly,
            achieved: newMonthlyProgress.current
          });
        }
      }

      // Emitir eventos de hitos
      if (goals.enabled && goals.notifyOnMilestone) {
        if (newDailyProgress.milestone && newDailyProgress.milestone !== dailyProgress.milestone) {
          eventBus.emit(SystemEvents.SALES_GOAL_MILESTONE, {
            type: 'daily',
            milestone: newDailyProgress.milestone,
            progress: newDailyProgress.percentage
          });
        }

        if (newMonthlyProgress.milestone && newMonthlyProgress.milestone !== monthlyProgress.milestone) {
          eventBus.emit(SystemEvents.SALES_GOAL_MILESTONE, {
            type: 'monthly',
            milestone: newMonthlyProgress.milestone,
            progress: newMonthlyProgress.percentage
          });
        }
      }
    });

    return unsubscribe;
  }, [goals, dailyProgress, monthlyProgress, currentDailySales, currentMonthlySales]);

  // Función para actualizar metas
  const updateGoals = useCallback((updatedGoals: Partial<SalesGoals>) => {
    currencyService.updateSalesGoals(updatedGoals);
    const newGoals = currencyService.getSalesGoals();
    setGoals(newGoals);
    
    // Recalcular progreso con las nuevas metas
    refreshProgress(currentDailySales, currentMonthlySales);

    // Emitir evento
    eventBus.emit(SystemEvents.SALES_GOAL_UPDATED, { goals: newGoals });
  }, [currentDailySales, currentMonthlySales, refreshProgress]);

  // Función para habilitar/deshabilitar metas
  const toggleGoals = useCallback((enabled: boolean) => {
    currencyService.toggleSalesGoals(enabled);
    const newGoals = currencyService.getSalesGoals();
    setGoals(newGoals);
  }, []);

  // Escuchar cambios de país para actualizar moneda (después de definir updateGoals)
  useEffect(() => {
    const unsubscribe = eventBus.on(SystemEvents.COUNTRY_CHANGED, (data) => {
      if (data?.countryCode && countryConfig) {
        // Actualizar moneda de las metas según el nuevo país
        const newCurrency = countryConfig.currency;
        if (newCurrency && goals.currency !== newCurrency) {
          updateGoals({ currency: newCurrency });
        }
      }
    });

    return unsubscribe;
  }, [countryConfig, goals.currency, updateGoals]);

  return {
    goals,
    isEnabled: goals.enabled,
    dailyProgress,
    monthlyProgress,
    updateGoals,
    toggleGoals,
    refreshProgress
  };
}

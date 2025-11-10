import React from 'react';
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { useSalesGoals } from '@/hooks/useSalesGoals';
import { currencyService } from '@/services/currencyService';
import { 
  Target, 
  TrendingUp, 
  Award,
  AlertCircle,
  Calendar,
  BarChart3
} from 'lucide-react';

interface SalesGoalsWidgetProps {
  dailySales?: number;
  monthlySales?: number;
  compact?: boolean;
  className?: string;
}

/**
 * Widget compacto para mostrar el progreso de las metas de ventas
 * Se puede integrar en el dashboard o en cualquier vista
 */
export default function SalesGoalsWidget({ 
  dailySales = 0, 
  monthlySales = 0,
  compact = false,
  className = ''
}: SalesGoalsWidgetProps) {
  const { goals, isEnabled, dailyProgress, monthlyProgress } = useSalesGoals(dailySales, monthlySales);

  // No mostrar el widget si las metas no están habilitadas
  if (!isEnabled) {
    return null;
  }

  // Versión compacta (para sidebar o espacios reducidos)
  if (compact) {
    return (
      <div className={`space-y-3 ${className}`}>
        {/* Meta Diaria Compacta */}
        <div className="p-3 bg-gradient-to-br from-blue-50 to-blue-100 dark:from-blue-900/20 dark:to-blue-800/20 rounded-lg border border-blue-200 dark:border-blue-800">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-blue-600 dark:text-blue-400" />
              <span className="text-sm font-semibold text-blue-900 dark:text-blue-100">Hoy</span>
            </div>
            {dailyProgress.achieved && (
              <Badge variant="default" className="bg-green-500 text-xs">
                <Award className="h-3 w-3 mr-1" />
                ¡Logrado!
              </Badge>
            )}
          </div>
          <Progress value={dailyProgress.percentage} className="h-2 mb-2" />
          <div className="flex justify-between items-center text-xs">
            <span className="text-blue-700 dark:text-blue-300 font-medium">
              {dailyProgress.percentage.toFixed(0)}%
            </span>
            <span className="text-blue-600 dark:text-blue-400">
              {currencyService.formatCurrency(dailyProgress.current, goals.currency)}
            </span>
          </div>
        </div>

        {/* Meta Mensual Compacta */}
        <div className="p-3 bg-gradient-to-br from-green-50 to-green-100 dark:from-green-900/20 dark:to-green-800/20 rounded-lg border border-green-200 dark:border-green-800">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <TrendingUp className="h-4 w-4 text-green-600 dark:text-green-400" />
              <span className="text-sm font-semibold text-green-900 dark:text-green-100">Mes</span>
            </div>
            {monthlyProgress.achieved && (
              <Badge variant="default" className="bg-green-500 text-xs">
                <Award className="h-3 w-3 mr-1" />
                ¡Logrado!
              </Badge>
            )}
          </div>
          <Progress value={monthlyProgress.percentage} className="h-2 mb-2" />
          <div className="flex justify-between items-center text-xs">
            <span className="text-green-700 dark:text-green-300 font-medium">
              {monthlyProgress.percentage.toFixed(0)}%
            </span>
            <span className="text-green-600 dark:text-green-400">
              {currencyService.formatCurrency(monthlyProgress.current, goals.currency)}
            </span>
          </div>
          {monthlyProgress.onTrack ? (
            <div className="flex items-center gap-1 mt-2 text-xs text-green-700 dark:text-green-300">
              <BarChart3 className="h-3 w-3" />
              <span>Buen ritmo</span>
            </div>
          ) : (
            <div className="flex items-center gap-1 mt-2 text-xs text-orange-700 dark:text-orange-300">
              <AlertCircle className="h-3 w-3" />
              <span>Por debajo del objetivo</span>
            </div>
          )}
        </div>
      </div>
    );
  }

  // Versión completa (para dashboard principal)
  return (
    <div className={`grid gap-4 md:grid-cols-2 ${className}`}>
      {/* Meta Diaria */}
      <Card className="border-l-4 border-l-blue-500">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-lg">
            <span className="flex items-center gap-2">
              <Calendar className="h-5 w-5 text-blue-500" />
              Meta Diaria
            </span>
            {dailyProgress.achieved && (
              <Badge variant="default" className="bg-green-500">
                <Award className="h-3 w-3 mr-1" />
                ¡Logrado!
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progreso</span>
              <span className="font-semibold text-blue-600">
                {dailyProgress.percentage.toFixed(1)}%
              </span>
            </div>
            <Progress value={dailyProgress.percentage} className="h-2.5" />
          </div>

          <div className="flex justify-between items-end">
            <div>
              <p className="text-xs text-muted-foreground">Ventas de hoy</p>
              <p className="text-xl font-bold">
                {currencyService.formatCurrency(dailyProgress.current, goals.currency)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Meta</p>
              <p className="text-sm font-semibold text-muted-foreground">
                {currencyService.formatCurrency(dailyProgress.goal, goals.currency)}
              </p>
            </div>
          </div>

          {!dailyProgress.achieved && dailyProgress.remaining > 0 && (
            <div className="pt-2 border-t">
              <p className="text-xs text-muted-foreground">Restante</p>
              <p className="text-sm font-semibold text-orange-600">
                {currencyService.formatCurrency(dailyProgress.remaining, goals.currency)}
              </p>
            </div>
          )}

          {dailyProgress.milestone && (
            <Badge variant="outline" className="w-full justify-center">
              Hito {dailyProgress.milestone} alcanzado
            </Badge>
          )}
        </CardContent>
      </Card>

      {/* Meta Mensual */}
      <Card className="border-l-4 border-l-green-500">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center justify-between text-lg">
            <span className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5 text-green-500" />
              Meta Mensual
            </span>
            {monthlyProgress.achieved && (
              <Badge variant="default" className="bg-green-500">
                <Award className="h-3 w-3 mr-1" />
                ¡Logrado!
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-muted-foreground">Progreso</span>
              <span className="font-semibold text-green-600">
                {monthlyProgress.percentage.toFixed(1)}%
              </span>
            </div>
            <Progress value={monthlyProgress.percentage} className="h-2.5" />
          </div>

          <div className="flex justify-between items-end">
            <div>
              <p className="text-xs text-muted-foreground">Ventas del mes</p>
              <p className="text-xl font-bold">
                {currencyService.formatCurrency(monthlyProgress.current, goals.currency)}
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Meta</p>
              <p className="text-sm font-semibold text-muted-foreground">
                {currencyService.formatCurrency(monthlyProgress.goal, goals.currency)}
              </p>
            </div>
          </div>

          {/* Estadísticas adicionales */}
          <div className="grid grid-cols-2 gap-2 pt-2 border-t">
            <div>
              <p className="text-xs text-muted-foreground">Día {monthlyProgress.daysElapsed}/{monthlyProgress.daysInMonth}</p>
              <p className="text-sm font-semibold">
                {currencyService.formatCurrency(monthlyProgress.averagePerDay, goals.currency)}/día
              </p>
            </div>
            <div className="text-right">
              <p className="text-xs text-muted-foreground">Requerido/día</p>
              <p className="text-sm font-semibold">
                {currencyService.formatCurrency(monthlyProgress.requiredPerDay, goals.currency)}
              </p>
            </div>
          </div>

          {/* Indicador de ritmo */}
          <div className="flex items-center gap-2">
            {monthlyProgress.onTrack ? (
              <>
                <BarChart3 className="h-4 w-4 text-green-600" />
                <span className="text-sm text-green-600 font-medium">Buen ritmo de ventas</span>
              </>
            ) : (
              <>
                <AlertCircle className="h-4 w-4 text-orange-600" />
                <span className="text-sm text-orange-600 font-medium">Por debajo del objetivo</span>
              </>
            )}
          </div>

          {monthlyProgress.milestone && (
            <Badge variant="outline" className="w-full justify-center">
              Hito {monthlyProgress.milestone} alcanzado
            </Badge>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

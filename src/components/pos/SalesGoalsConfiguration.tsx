import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { currencyService, SalesGoals } from '@/services/currencyService';
import { 
  Target, 
  TrendingUp, 
  Calendar, 
  DollarSign,
  Save,
  AlertCircle,
  CheckCircle2,
  Bell,
  BarChart3,
  Award,
  Info
} from 'lucide-react';
import {
  Alert,
  AlertDescription,
  AlertTitle,
} from "@/components/ui/alert";

interface SalesGoalsConfigurationProps {
  className?: string;
  onSave?: (goals: SalesGoals) => void;
}

export default function SalesGoalsConfiguration({ className, onSave }: SalesGoalsConfigurationProps) {
  const { toast } = useToast();
  const [goals, setGoals] = useState<SalesGoals>(currencyService.getSalesGoals());
  const [errors, setErrors] = useState<string[]>([]);
  const [isSaving, setIsSaving] = useState(false);

  // Datos de ejemplo para demostración
  const [todaySales] = useState(750000); // COP
  const [monthSales] = useState(18500000); // COP

  useEffect(() => {
    // Cargar metas actuales
    const currentGoals = currencyService.getSalesGoals();
    setGoals(currentGoals);
  }, []);

  const handleUpdateGoals = (field: keyof SalesGoals, value: any) => {
    const updatedGoals = { ...goals, [field]: value };
    setGoals(updatedGoals);
    
    // Validar en tiempo real
    const validationErrors = currencyService.validateSalesGoals(updatedGoals);
    setErrors(validationErrors);
  };

  const handleSave = () => {
    // Validar antes de guardar
    const validationErrors = currencyService.validateSalesGoals(goals);
    
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      toast({
        title: "Error de validación",
        description: validationErrors[0],
        variant: "destructive"
      });
      return;
    }

    setIsSaving(true);
    
    try {
      currencyService.updateSalesGoals(goals);
      
      toast({
        title: "✅ Metas guardadas",
        description: "La configuración de metas se ha actualizado correctamente",
      });

      if (onSave) {
        onSave(goals);
      }

      setErrors([]);
    } catch (error) {
      toast({
        title: "Error al guardar",
        description: "No se pudieron guardar las metas",
        variant: "destructive"
      });
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggle = (enabled: boolean) => {
    const updatedGoals = { ...goals, enabled };
    setGoals(updatedGoals);
    currencyService.toggleSalesGoals(enabled);
    
    toast({
      title: enabled ? "✅ Metas habilitadas" : "⏸️ Metas deshabilitadas",
      description: enabled 
        ? "Las metas de ventas ahora están activas" 
        : "Las metas de ventas han sido deshabilitadas",
    });
  };

  // Calcular progreso
  const dailyProgress = currencyService.calculateDailyGoalProgress(todaySales);
  const monthlyProgress = currencyService.calculateMonthlyGoalProgress(monthSales);

  // Obtener moneda por defecto
  const defaultCurrency = currencyService.getDefaultCurrency();

  return (
    <div className={className}>
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-pink-500 rounded-lg">
                <Target className="h-6 w-6 text-white" />
              </div>
              <div>
                <CardTitle className="text-2xl">Metas de Ventas</CardTitle>
                <CardDescription>
                  Configura tus objetivos de ventas diarios y mensuales
                </CardDescription>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant={goals.enabled ? "default" : "secondary"}>
                {goals.enabled ? "Activo" : "Inactivo"}
              </Badge>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-6">
          {/* Switch para habilitar/deshabilitar */}
          <div className="flex items-center justify-between p-4 bg-muted/50 rounded-lg">
            <div className="space-y-0.5">
              <Label className="text-base font-semibold">Habilitar Metas</Label>
              <p className="text-sm text-muted-foreground">
                Activa el seguimiento de metas de ventas
              </p>
            </div>
            <Switch
              checked={goals.enabled}
              onCheckedChange={handleToggle}
            />
          </div>

          {/* Errores de validación */}
          {errors.length > 0 && (
            <Alert variant="destructive">
              <AlertCircle className="h-4 w-4" />
              <AlertTitle>Errores de validación</AlertTitle>
              <AlertDescription>
                <ul className="list-disc list-inside space-y-1 mt-2">
                  {errors.map((error, index) => (
                    <li key={index}>{error}</li>
                  ))}
                </ul>
              </AlertDescription>
            </Alert>
          )}

          <Tabs defaultValue="configure" className="w-full">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="configure">
                <Target className="h-4 w-4 mr-2" />
                Configurar
              </TabsTrigger>
              <TabsTrigger value="progress">
                <BarChart3 className="h-4 w-4 mr-2" />
                Progreso
              </TabsTrigger>
            </TabsList>

            {/* Pestaña de Configuración */}
            <TabsContent value="configure" className="space-y-4 mt-4">
              <div className="grid gap-6 md:grid-cols-2">
                {/* Meta Diaria */}
                <Card className="border-2">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Calendar className="h-5 w-5 text-blue-500" />
                      Meta Diaria
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="daily-goal">Objetivo diario ({defaultCurrency.code})</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="daily-goal"
                          type="number"
                          min="0"
                          step="1000"
                          value={goals.daily}
                          onChange={(e) => handleUpdateGoals('daily', parseFloat(e.target.value) || 0)}
                          className="pl-10"
                          disabled={!goals.enabled}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {currencyService.formatCurrency(goals.daily, goals.currency)}
                      </p>
                    </div>
                  </CardContent>
                </Card>

                {/* Meta Mensual */}
                <Card className="border-2">
                  <CardHeader className="pb-3">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <TrendingUp className="h-5 w-5 text-green-500" />
                      Meta Mensual
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="monthly-goal">Objetivo mensual ({defaultCurrency.code})</Label>
                      <div className="relative">
                        <DollarSign className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                        <Input
                          id="monthly-goal"
                          type="number"
                          min="0"
                          step="10000"
                          value={goals.monthly}
                          onChange={(e) => handleUpdateGoals('monthly', parseFloat(e.target.value) || 0)}
                          className="pl-10"
                          disabled={!goals.enabled}
                        />
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {currencyService.formatCurrency(goals.monthly, goals.currency)}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Opciones de notificaciones */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2 text-lg">
                    <Bell className="h-5 w-5" />
                    Notificaciones
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Notificar al alcanzar meta</Label>
                      <p className="text-sm text-muted-foreground">
                        Recibe una notificación cuando alcances tu meta
                      </p>
                    </div>
                    <Switch
                      checked={goals.notifyOnAchievement}
                      onCheckedChange={(checked) => handleUpdateGoals('notifyOnAchievement', checked)}
                      disabled={!goals.enabled}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Notificar en hitos</Label>
                      <p className="text-sm text-muted-foreground">
                        Recibe notificaciones al 50%, 75% y 90% de progreso
                      </p>
                    </div>
                    <Switch
                      checked={goals.notifyOnMilestone}
                      onCheckedChange={(checked) => handleUpdateGoals('notifyOnMilestone', checked)}
                      disabled={!goals.enabled}
                    />
                  </div>
                </CardContent>
              </Card>

              {/* Información adicional */}
              <Alert>
                <Info className="h-4 w-4" />
                <AlertTitle>Consejo</AlertTitle>
                <AlertDescription>
                  Establece metas realistas basadas en tu historial de ventas. 
                  Una meta diaria típica debería ser aproximadamente 1/30 de tu meta mensual.
                </AlertDescription>
              </Alert>

              {/* Botón de guardar */}
              <Button 
                onClick={handleSave} 
                className="w-full"
                disabled={!goals.enabled || isSaving || errors.length > 0}
              >
                <Save className="h-4 w-4 mr-2" />
                {isSaving ? 'Guardando...' : 'Guardar Configuración'}
              </Button>
            </TabsContent>

            {/* Pestaña de Progreso */}
            <TabsContent value="progress" className="space-y-4 mt-4">
              {!goals.enabled ? (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertTitle>Metas deshabilitadas</AlertTitle>
                  <AlertDescription>
                    Habilita las metas en la pestaña de configuración para ver el progreso.
                  </AlertDescription>
                </Alert>
              ) : (
                <>
                  {/* Progreso Diario */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <Calendar className="h-5 w-5 text-blue-500" />
                          Progreso Diario
                        </span>
                        {dailyProgress.achieved && (
                          <Badge variant="default" className="bg-green-500">
                            <Award className="h-3 w-3 mr-1" />
                            ¡Meta alcanzada!
                          </Badge>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Progreso</span>
                          <span className="font-semibold">
                            {dailyProgress.percentage.toFixed(1)}%
                          </span>
                        </div>
                        <Progress value={dailyProgress.percentage} className="h-3" />
                        <div className="flex justify-between text-sm text-muted-foreground">
                          <span>
                            {currencyService.formatCurrency(dailyProgress.current, goals.currency)}
                          </span>
                          <span>
                            de {currencyService.formatCurrency(dailyProgress.goal, goals.currency)}
                          </span>
                        </div>
                      </div>

                      {dailyProgress.milestone && (
                        <Alert>
                          <CheckCircle2 className="h-4 w-4" />
                          <AlertTitle>Hito alcanzado</AlertTitle>
                          <AlertDescription>
                            Has alcanzado el {dailyProgress.milestone} de tu meta diaria
                          </AlertDescription>
                        </Alert>
                      )}

                      {!dailyProgress.achieved && dailyProgress.remaining > 0 && (
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-sm text-muted-foreground">
                            Restante para alcanzar la meta:
                          </p>
                          <p className="text-lg font-semibold">
                            {currencyService.formatCurrency(dailyProgress.remaining, goals.currency)}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>

                  {/* Progreso Mensual */}
                  <Card>
                    <CardHeader>
                      <CardTitle className="flex items-center justify-between">
                        <span className="flex items-center gap-2">
                          <TrendingUp className="h-5 w-5 text-green-500" />
                          Progreso Mensual
                        </span>
                        {monthlyProgress.achieved && (
                          <Badge variant="default" className="bg-green-500">
                            <Award className="h-3 w-3 mr-1" />
                            ¡Meta alcanzada!
                          </Badge>
                        )}
                      </CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-4">
                      <div className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>Progreso</span>
                          <span className="font-semibold">
                            {monthlyProgress.percentage.toFixed(1)}%
                          </span>
                        </div>
                        <Progress value={monthlyProgress.percentage} className="h-3" />
                        <div className="flex justify-between text-sm text-muted-foreground">
                          <span>
                            {currencyService.formatCurrency(monthlyProgress.current, goals.currency)}
                          </span>
                          <span>
                            de {currencyService.formatCurrency(monthlyProgress.goal, goals.currency)}
                          </span>
                        </div>
                      </div>

                      {/* Estadísticas adicionales */}
                      <div className="grid grid-cols-2 gap-3">
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-xs text-muted-foreground">Días transcurridos</p>
                          <p className="text-lg font-semibold">
                            {monthlyProgress.daysElapsed} / {monthlyProgress.daysInMonth}
                          </p>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-xs text-muted-foreground">Promedio diario</p>
                          <p className="text-lg font-semibold">
                            {currencyService.formatCurrency(monthlyProgress.averagePerDay, goals.currency)}
                          </p>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-xs text-muted-foreground">Requerido por día</p>
                          <p className="text-lg font-semibold">
                            {currencyService.formatCurrency(monthlyProgress.requiredPerDay, goals.currency)}
                          </p>
                        </div>
                        <div className="p-3 bg-muted rounded-lg">
                          <p className="text-xs text-muted-foreground">Proyección</p>
                          <p className="text-lg font-semibold">
                            {currencyService.formatCurrency(monthlyProgress.projectedTotal, goals.currency)}
                          </p>
                        </div>
                      </div>

                      {/* Indicador de ritmo */}
                      <Alert variant={monthlyProgress.onTrack ? "default" : "destructive"}>
                        {monthlyProgress.onTrack ? (
                          <>
                            <CheckCircle2 className="h-4 w-4" />
                            <AlertTitle>¡Buen ritmo!</AlertTitle>
                            <AlertDescription>
                              Vas en camino de alcanzar tu meta mensual
                            </AlertDescription>
                          </>
                        ) : (
                          <>
                            <AlertCircle className="h-4 w-4" />
                            <AlertTitle>Ritmo bajo</AlertTitle>
                            <AlertDescription>
                              Necesitas aumentar las ventas para alcanzar la meta mensual
                            </AlertDescription>
                          </>
                        )}
                      </Alert>
                    </CardContent>
                  </Card>
                </>
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import { Separator } from "@/components/ui/separator";
import { Badge } from "@/components/ui/badge";
import { tipService, type TipType, type TipCalculation } from "@/services/tipService";
import { 
  DollarSign, 
  Percent, 
  Star,
  Users,
  Info
} from "lucide-react";

interface TipSelectorProps {
  baseAmount: number;
  includeTax?: boolean;
  onTipChange: (calculation: TipCalculation) => void;
  defaultType?: TipType;
  disabled?: boolean;
}

export function TipSelector({
  baseAmount,
  includeTax = true,
  onTipChange,
  defaultType = 'percentage',
  disabled = false
}: TipSelectorProps) {
  const [selectedType, setSelectedType] = useState<TipType>(defaultType);
  const [customAmount, setCustomAmount] = useState<string>('');
  const [selectedPercentage, setSelectedPercentage] = useState<number>(10);
  const [suggestions, setSuggestions] = useState<{ percentage: number; amount: number; label: string }[]>([]);
  const [calculation, setCalculation] = useState<TipCalculation | null>(null);
  const [config, setConfig] = useState<any>(null);

  // Cargar configuración
  useEffect(() => {
    loadConfig();
  }, []);

  const loadConfig = async () => {
    const tipConfig = await tipService.getConfiguration();
    setConfig(tipConfig);
    if (tipConfig.defaultPercentage) {
      setSelectedPercentage(tipConfig.defaultPercentage);
    }
  };

  // Actualizar sugerencias cuando cambia el monto base
  useEffect(() => {
    const tipSuggestions = tipService.getTipSuggestions(baseAmount);
    setSuggestions(tipSuggestions);
  }, [baseAmount]);

  // Calcular propina cuando cambian los valores
  useEffect(() => {
    if (!config) return;

    let value: number | undefined;

    switch (selectedType) {
      case 'percentage':
        value = selectedPercentage;
        break;
      case 'fixed':
      case 'custom':
        value = parseFloat(customAmount) || 0;
        break;
      case 'none':
        value = 0;
        break;
    }

    const calc = tipService.calculateTip(baseAmount, selectedType, value);
    setCalculation(calc);
    onTipChange(calc);
  }, [selectedType, selectedPercentage, customAmount, baseAmount, config]);

  const handlePercentageClick = (percentage: number) => {
    setSelectedType('percentage');
    setSelectedPercentage(percentage);
  };

  const handleCustomAmountChange = (value: string) => {
    // Solo permitir números y punto decimal
    const sanitized = value.replace(/[^\d.]/g, '');
    setCustomAmount(sanitized);
    setSelectedType('custom');
  };

  if (!config || !calculation) {
    return null;
  }

  if (!config.enabled) {
    return (
      <Card className="opacity-50">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Star className="w-4 h-4" />
            Propinas
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-sm text-muted-foreground">Las propinas están deshabilitadas</p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <Star className="w-5 h-5 text-yellow-500" />
          Propina
        </CardTitle>
        <CardDescription>
          Selecciona o ingresa el monto de propina
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Botones rápidos de porcentaje */}
        <div>
          <Label className="text-sm font-medium mb-2 block">Sugerencias Rápidas</Label>
          <div className="grid grid-cols-4 gap-2">
            {suggestions.map(({ percentage, amount, label }) => (
              <Button
                key={percentage}
                variant={selectedType === 'percentage' && selectedPercentage === percentage ? 'default' : 'outline'}
                size="sm"
                onClick={() => handlePercentageClick(percentage)}
                disabled={disabled}
                className="flex flex-col h-auto py-2"
              >
                <span className="text-xs font-medium">{label}</span>
                <span className="text-lg font-bold">${amount.toFixed(2)}</span>
              </Button>
            ))}
            <Button
              variant={selectedType === 'none' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setSelectedType('none')}
              disabled={disabled}
              className="flex flex-col h-auto py-2"
            >
              <span className="text-xs font-medium">Sin</span>
              <span className="text-lg font-bold">$0.00</span>
            </Button>
          </div>
        </div>

        <Separator />

        {/* Opción de monto personalizado */}
        {config.allowCustom && (
          <div>
            <Label htmlFor="custom-tip" className="text-sm font-medium mb-2 block">
              Monto Personalizado
            </Label>
            <div className="flex items-center gap-2">
              <div className="relative flex-1">
                <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  id="custom-tip"
                  type="text"
                  placeholder="0.00"
                  value={customAmount}
                  onChange={(e) => handleCustomAmountChange(e.target.value)}
                  disabled={disabled}
                  className="pl-10"
                />
              </div>
              <Button
                variant="outline"
                size="icon"
                onClick={() => {
                  setSelectedType('custom');
                }}
                disabled={disabled || !customAmount}
              >
                <Percent className="w-4 h-4" />
              </Button>
            </div>
            {calculation.percentage && selectedType === 'custom' && (
              <p className="text-xs text-muted-foreground mt-1">
                Equivale al {calculation.percentage.toFixed(1)}% del total
              </p>
            )}
          </div>
        )}

        <Separator />

        {/* Resumen del total */}
        <div className="space-y-2 bg-muted/50 p-4 rounded-lg">
          <div className="flex justify-between items-center text-sm">
            <span className="text-muted-foreground">Subtotal</span>
            <span className="font-medium">${baseAmount.toFixed(2)}</span>
          </div>
          
          {calculation.amount > 0 && (
            <div className="flex justify-between items-center text-sm">
              <span className="text-muted-foreground flex items-center gap-1">
                <Star className="w-3 h-3 text-yellow-500" />
                Propina
                {calculation.percentage && (
                  <span className="text-xs">({calculation.percentage.toFixed(0)}%)</span>
                )}
              </span>
              <span className="font-medium text-yellow-600">+${calculation.amount.toFixed(2)}</span>
            </div>
          )}

          <Separator />

          <div className="flex justify-between items-center">
            <span className="font-semibold">Total a Pagar</span>
            <span className="text-2xl font-bold text-primary">
              ${calculation.total.toFixed(2)}
            </span>
          </div>
        </div>

        {/* Información adicional */}
        {calculation.amount > 0 && (
          <div className="flex items-start gap-2 text-xs text-muted-foreground bg-blue-50 dark:bg-blue-950 p-3 rounded-lg">
            <Info className="w-4 h-4 mt-0.5 flex-shrink-0" />
            <p>
              La propina es opcional y va directo para el personal de servicio. 
              ¡Gracias por tu generosidad! 🙏
            </p>
          </div>
        )}

        {/* Límites de propina */}
        {(config.minimumAmount > 0 || config.maximumAmount < 1000000) && (
          <div className="text-xs text-muted-foreground">
            {config.minimumAmount > 0 && (
              <p>Propina mínima: ${config.minimumAmount.toFixed(2)}</p>
            )}
            {config.maximumAmount < 1000000 && (
              <p>Propina máxima: ${config.maximumAmount.toFixed(2)}</p>
            )}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

export default TipSelector;

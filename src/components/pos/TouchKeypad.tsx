import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Delete, X } from 'lucide-react';
import { cn } from '@/lib/utils';

interface TouchKeypadProps {
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
  onCancel?: () => void;
  maxLength?: number;
  allowDecimal?: boolean;
  showActions?: boolean;
  className?: string;
}

export function TouchKeypad({
  value,
  onChange,
  onEnter,
  onCancel,
  maxLength = 10,
  allowDecimal = true,
  showActions = true,
  className
}: TouchKeypadProps) {

  const handleNumber = (num: string) => {
    if (value.length >= maxLength) return;
    
    // Prevenir múltiples decimales
    if (num === '.' && value.includes('.')) return;
    
    // Si es el primer carácter y es punto, agregar 0 antes
    if (num === '.' && value === '') {
      onChange('0.');
      return;
    }
    
    onChange(value + num);
    
    // Feedback háptico
    if ('vibrate' in navigator) {
      navigator.vibrate(10);
    }
  };

  const handleBackspace = () => {
    onChange(value.slice(0, -1));
    
    if ('vibrate' in navigator) {
      navigator.vibrate(15);
    }
  };

  const handleClear = () => {
    onChange('');
    
    if ('vibrate' in navigator) {
      navigator.vibrate(20);
    }
  };

  const handleEnter = () => {
    if (onEnter) {
      onEnter();
      
      if ('vibrate' in navigator) {
        navigator.vibrate([20, 10, 20]);
      }
    }
  };

  const handleCancel = () => {
    if (onCancel) {
      onCancel();
      
      if ('vibrate' in navigator) {
        navigator.vibrate(15);
      }
    }
  };

  const keypadButtons = [
    ['7', '8', '9'],
    ['4', '5', '6'],
    ['1', '2', '3'],
    ['.', '0', '⌫']
  ];

  return (
    <Card className={cn("p-4 space-y-3 touch-select-none", className)}>
      {/* Display */}
      <div className="glass rounded-lg p-4 min-h-[80px] flex items-center justify-end">
        <div className="text-right">
          <div className="text-4xl font-bold font-mono tracking-wider">
            {value || '0'}
          </div>
          <div className="text-sm text-muted-foreground mt-1">
            {value.length} / {maxLength} caracteres
          </div>
        </div>
      </div>

      {/* Number pad */}
      <div className="grid grid-cols-3 gap-3">
        {keypadButtons.map((row, rowIndex) => (
          row.map((key, keyIndex) => {
            // No mostrar punto decimal si no está permitido
            if (key === '.' && !allowDecimal) return null;

            const isBackspace = key === '⌫';
            const isDecimal = key === '.';

            return (
              <Button
                key={`${rowIndex}-${keyIndex}`}
                variant={isBackspace ? "destructive" : "outline"}
                size="lg"
                onClick={() => isBackspace ? handleBackspace() : handleNumber(key)}
                className={cn(
                  "h-16 text-2xl font-semibold touch-manipulation",
                  "active:scale-95 transition-transform",
                  "glass hover:shadow-lg",
                  isDecimal && "text-primary"
                )}
                disabled={key === '.' && !allowDecimal}
              >
                {isBackspace ? (
                  <Delete className="h-6 w-6" />
                ) : (
                  key
                )}
              </Button>
            );
          })
        ))}
      </div>

      {/* Action buttons */}
      {showActions && (
        <div className="grid grid-cols-2 gap-3 pt-2">
          <Button
            variant="outline"
            size="lg"
            onClick={handleClear}
            className="h-14 glass hover:shadow-lg active:scale-95 transition-transform"
          >
            <X className="h-5 w-5 mr-2" />
            Limpiar
          </Button>
          <Button
            variant="default"
            size="lg"
            onClick={handleEnter}
            disabled={!value || value === '0'}
            className="h-14 bg-gradient-to-r from-primary to-primary/80 hover:shadow-lg active:scale-95 transition-transform"
          >
            ✓ Aceptar
          </Button>
        </div>
      )}

      {/* Cancel button (si se provee) */}
      {onCancel && (
        <Button
          variant="ghost"
          size="lg"
          onClick={handleCancel}
          className="w-full h-12 hover:bg-destructive/10 text-destructive"
        >
          Cancelar
        </Button>
      )}
    </Card>
  );
}

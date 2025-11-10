import { useState, useEffect } from 'react';
import { useCashSession } from '@/contexts/CashSessionContext';
import { useAuth } from '@/hooks/useAuth';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { DollarSign, Lock, User, Calendar } from 'lucide-react';
import { useToast } from '@/hooks/use-toast';

export function InitialCashDialog() {
  const { session, setInitialCash, needsInitialCash } = useCashSession();
  const { user } = useAuth();
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [amount, setAmount] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    // Mostrar el diálogo automáticamente si necesita monto inicial
    // Y el usuario está autenticado
    if (needsInitialCash && user) {
      // Pequeño delay para que no aparezca antes de que cargue la UI
      const timer = setTimeout(() => {
        setOpen(true);
      }, 500);
      return () => clearTimeout(timer);
    }
  }, [needsInitialCash, user]);

  const handleSubmit = () => {
    const numAmount = parseFloat(amount);
    
    if (!numAmount || numAmount <= 0) {
      toast({
        title: "Monto inválido",
        description: "Por favor ingresa un monto válido mayor a 0",
        variant: "destructive"
      });
      return;
    }

    setIsSubmitting(true);

    try {
      // Obtener nombre del cajero
      const cashierName = (user as any)?.displayName || user?.email || 'Cajero';
      
      // Establecer el monto inicial
      setInitialCash(numAmount, cashierName);

      toast({
        title: "✅ Caja abierta exitosamente",
        description: `Monto inicial: $${numAmount.toLocaleString()} - ${new Date().toLocaleString()}`,
      });

      // Cerrar el diálogo
      setOpen(false);
      setAmount('');
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo establecer el monto inicial",
        variant: "destructive"
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && amount && !isSubmitting) {
      handleSubmit();
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent className="sm:max-w-md" onInteractOutside={(e) => e.preventDefault()}>
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-2xl">
            <DollarSign className="h-6 w-6 text-pos-success" />
            Apertura de Caja
          </DialogTitle>
          <DialogDescription>
            Antes de comenzar a vender, establece el monto inicial de efectivo en caja
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-6 py-4">
          {/* Información del cajero y fecha */}
          <div className="grid grid-cols-2 gap-4">
            <div className="p-3 glass rounded-lg border border-border">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <User className="h-3 w-3" />
                Cajero
              </div>
              <p className="font-medium">
                {(user as any)?.displayName || user?.email || 'Usuario'}
              </p>
            </div>
            
            <div className="p-3 glass rounded-lg border border-border">
              <div className="flex items-center gap-2 text-sm text-muted-foreground mb-1">
                <Calendar className="h-3 w-3" />
                Fecha
              </div>
              <p className="font-medium">
                {new Date().toLocaleDateString()}
              </p>
            </div>
          </div>

          {/* Alert informativo */}
          <Alert className="border-pos-info/20 bg-pos-info/10">
            <Lock className="h-4 w-4 text-pos-info" />
            <AlertDescription className="text-pos-info">
              <strong>Importante:</strong> Este monto será registrado como el efectivo inicial. 
              Asegúrate de contarlo correctamente antes de continuar.
            </AlertDescription>
          </Alert>
          
          {/* Input de monto */}
          <div className="space-y-3">
            <Label htmlFor="initial-amount" className="text-base">
              Monto Inicial en Efectivo *
            </Label>
            <div className="relative">
              <DollarSign className="absolute left-3 top-1/2 transform -translate-y-1/2 h-5 w-5 text-muted-foreground" />
              <Input
                id="initial-amount"
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                onKeyPress={handleKeyPress}
                className="pl-10 text-lg h-12 glass text-center font-semibold"
                autoFocus
                disabled={isSubmitting}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Ingresa el monto total de efectivo con el que inicias las operaciones del día
            </p>
          </div>
        </div>
        
        <div className="flex justify-end space-x-3 pt-4 border-t">
          <Button
            onClick={handleSubmit}
            disabled={!amount || parseFloat(amount) <= 0 || isSubmitting}
            className="gradient-primary min-w-[140px]"
            size="lg"
          >
            {isSubmitting ? (
              <>
                <div className="animate-spin mr-2 h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                Procesando...
              </>
            ) : (
              <>
                <DollarSign className="w-4 h-4 mr-2" />
                Abrir Caja
              </>
            )}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}

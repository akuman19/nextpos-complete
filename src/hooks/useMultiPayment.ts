import { useState, useCallback, useRef } from 'react';
import { 
  PaymentMethod, 
  PaymentSplit, 
  MixedPayment, 
  PaymentStatus,
  PaymentValidation,
  PaymentResult,
  UsePaymentOptions,
  CreditAccount
} from '@/types/payment';

interface UseMultiPaymentState {
  // Estado del pago
  totalAmount: number;
  currency: string;
  splits: PaymentSplit[];
  isProcessing: boolean;
  currentStep: 'setup' | 'processing' | 'completed' | 'failed';
  
  // Validaciones
  validation: PaymentValidation;
  
  // Métodos
  addSplit: (paymentMethodId: string, amount: number, details?: any) => boolean;
  removeSplit: (splitId: string) => void;
  updateSplit: (splitId: string, updates: Partial<PaymentSplit>) => void;
  processPayment: (customerId?: string, orderId?: string, notes?: string) => Promise<PaymentResult>;
  resetPayment: () => void;
  
  // Cálculos
  totalPaid: number;
  remainingAmount: number;
  totalFees: number;
  isPaymentComplete: boolean;
  canProcess: boolean;
}

export function useMultiPayment(
  initialAmount: number,
  availableMethods: PaymentMethod[],
  options: UsePaymentOptions = {}
): UseMultiPaymentState {
  
  const [totalAmount] = useState(initialAmount);
  const [currency] = useState('MXN');
  const [splits, setSplits] = useState<PaymentSplit[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentStep, setCurrentStep] = useState<'setup' | 'processing' | 'completed' | 'failed'>('setup');
  const [validation, setValidation] = useState<PaymentValidation>({
    isValid: true,
    errors: [],
    warnings: []
  });

  const paymentRef = useRef<MixedPayment | null>(null);

  // Cálculos derivados
  const totalPaid = splits.reduce((sum, split) => sum + split.amount, 0);
  const remainingAmount = totalAmount - totalPaid;
  const totalFees = splits.reduce((sum, split) => {
    const method = availableMethods.find(m => m.id === split.paymentMethodId);
    return sum + (split.amount * (method?.fee || 0));
  }, 0);
  const isPaymentComplete = Math.abs(remainingAmount) < 0.01;
  const canProcess = splits.length > 0 && isPaymentComplete && validation.isValid;

  // Validar pago
  const validatePayment = useCallback(() => {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Validar que hay splits
    if (splits.length === 0) {
      errors.push('Debe agregar al menos un método de pago');
    }

    // Validar montos
    if (totalPaid > totalAmount + 0.01) {
      errors.push('El monto pagado excede el total requerido');
    }

    if (remainingAmount > 0.01) {
      errors.push(`Falta cubrir $${remainingAmount.toFixed(2)}`);
    }

    // Validar límites de métodos
    splits.forEach(split => {
      const method = availableMethods.find(m => m.id === split.paymentMethodId);
      if (method) {
        if (method.maxAmount && split.amount > method.maxAmount) {
          errors.push(`${method.name}: Monto máximo $${method.maxAmount}`);
        }
        if (method.minAmount && split.amount < method.minAmount) {
          errors.push(`${method.name}: Monto mínimo $${method.minAmount}`);
        }
      }
    });

    // Advertencias
    if (totalFees > totalAmount * 0.1) {
      warnings.push('Las comisiones son muy altas (>10% del total)');
    }

    const newValidation: PaymentValidation = {
      isValid: errors.length === 0,
      errors,
      warnings
    };

    setValidation(newValidation);
    return newValidation;
  }, [splits, totalAmount, totalPaid, remainingAmount, totalFees, availableMethods]);

  // Agregar split
  const addSplit = useCallback((paymentMethodId: string, amount: number, details: any = {}) => {
    const method = availableMethods.find(m => m.id === paymentMethodId);
    if (!method) {
      console.error('Método de pago no encontrado:', paymentMethodId);
      return false;
    }

    if (amount <= 0) {
      console.error('El monto debe ser mayor a 0');
      return false;
    }

    if (amount > remainingAmount + 0.01) {
      console.error('El monto excede el restante por pagar');
      return false;
    }

    const newSplit: PaymentSplit = {
      id: `split_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      paymentMethodId,
      amount,
      currency,
      status: 'pending',
      details
    };

    setSplits(prev => [...prev, newSplit]);
    return true;
  }, [availableMethods, remainingAmount, currency]);

  // Remover split
  const removeSplit = useCallback((splitId: string) => {
    setSplits(prev => prev.filter(split => split.id !== splitId));
  }, []);

  // Actualizar split
  const updateSplit = useCallback((splitId: string, updates: Partial<PaymentSplit>) => {
    setSplits(prev => prev.map(split => 
      split.id === splitId ? { ...split, ...updates } : split
    ));
  }, []);

  // Procesar pago
  const processPayment = useCallback(async (
    customerId?: string, 
    orderId?: string, 
    notes?: string
  ): Promise<PaymentResult> => {
    
    // Validar antes de procesar
    const currentValidation = validatePayment();
    if (!currentValidation.isValid) {
      return {
        success: false,
        error: currentValidation.errors.join(', ')
      };
    }

    setIsProcessing(true);
    setCurrentStep('processing');

    try {
      if (options.onPaymentStart) {
        const tempPayment: MixedPayment = {
          id: `payment_${Date.now()}`,
          totalAmount: totalAmount + totalFees,
          currency,
          splits: [...splits],
          status: 'processing',
          createdAt: new Date(),
          customerId,
          orderId,
          notes
        };
        options.onPaymentStart(tempPayment);
      }

      // Procesar cada split
      const processedSplits: PaymentSplit[] = [];
      
      for (const split of splits) {
        const method = availableMethods.find(m => m.id === split.paymentMethodId);
        if (!method) continue;

        // Simular procesamiento
        const processingTime = method.processingTime || 1;
        await new Promise(resolve => setTimeout(resolve, processingTime * 200));

        // Simular éxito/fallo (configurable por método)
        const successRate = method.type === 'cash' ? 1.0 : 0.95; // 100% efectivo, 95% otros
        const success = Math.random() < successRate;

        const processedSplit: PaymentSplit = {
          ...split,
          status: success ? 'completed' : 'failed',
          processedAt: new Date(),
          authorizationCode: success ? `AUTH_${Math.random().toString(36).substring(2, 8).toUpperCase()}` : undefined
        };

        processedSplits.push(processedSplit);

        if (options.onSplitComplete) {
          options.onSplitComplete(processedSplit);
        }

        // Si un pago crítico falla, detener el proceso
        if (!success && split.amount > totalAmount * 0.5) {
          const failedPayment: MixedPayment = {
            id: `payment_${Date.now()}`,
            totalAmount: totalAmount + totalFees,
            currency,
            splits: processedSplits,
            status: 'failed',
            createdAt: new Date(),
            customerId,
            orderId,
            notes
          };

          if (options.onPaymentFailed) {
            options.onPaymentFailed(failedPayment, `Falló el pago con ${method.name}`);
          }

          setCurrentStep('failed');
          setIsProcessing(false);
          
          return {
            success: false,
            error: `Falló el pago con ${method.name}`,
            payment: failedPayment
          };
        }
      }

      // Determinar estado final
      const completedSplits = processedSplits.filter(s => s.status === 'completed');
      const failedSplits = processedSplits.filter(s => s.status === 'failed');
      const totalCompleted = completedSplits.reduce((sum, s) => sum + s.amount, 0);
      
      let finalStatus: "pending" | "processing" | "completed" | "failed" | "partial";
      if (failedSplits.length === 0) {
        finalStatus = 'completed';
      } else if (completedSplits.length === 0) {
        finalStatus = 'failed';
      } else {
        finalStatus = 'partial';
      }

      const finalPayment: MixedPayment = {
        id: `payment_${Date.now()}`,
        totalAmount: totalAmount + totalFees,
        currency,
        splits: processedSplits,
        status: finalStatus,
        createdAt: new Date(),
        completedAt: finalStatus === 'completed' ? new Date() : undefined,
        customerId,
        orderId,
        notes
      };

      paymentRef.current = finalPayment;
      setSplits(processedSplits);
      setCurrentStep(finalStatus === 'completed' ? 'completed' : 'failed');

      if (finalStatus === 'completed' && options.onPaymentComplete) {
        options.onPaymentComplete(finalPayment);
      } else if (finalStatus === 'failed' && options.onPaymentFailed) {
        options.onPaymentFailed(finalPayment, 'Algunos pagos fallaron');
      }

      return {
        success: finalStatus === 'completed',
        payment: finalPayment,
        error: finalStatus === 'failed' ? 'Algunos pagos fallaron' : undefined
      };

    } catch (error) {
      setCurrentStep('failed');
      return {
        success: false,
        error: 'Error inesperado al procesar el pago'
      };
    } finally {
      setIsProcessing(false);
    }
  }, [splits, totalAmount, totalFees, currency, availableMethods, options, validatePayment]);

  // Resetear pago
  const resetPayment = useCallback(() => {
    setSplits([]);
    setIsProcessing(false);
    setCurrentStep('setup');
    setValidation({ isValid: true, errors: [], warnings: [] });
    paymentRef.current = null;
  }, []);

  // Ejecutar validación cuando cambien los splits
  useState(() => {
    validatePayment();
  });

  return {
    totalAmount,
    currency,
    splits,
    isProcessing,
    currentStep,
    validation,
    addSplit,
    removeSplit,
    updateSplit,
    processPayment,
    resetPayment,
    totalPaid,
    remainingAmount,
    totalFees,
    isPaymentComplete,
    canProcess
  };
}

// Hook específico para créditos
export function useCreditPayment(creditAccount: CreditAccount) {
  const [isCharging, setIsCharging] = useState(false);
  const [isPaying, setIsPaying] = useState(false);

  const chargeCredit = useCallback(async (amount: number, description: string, orderId?: string) => {
    if (amount > creditAccount.availableCredit) {
      throw new Error('Monto excede el crédito disponible');
    }

    setIsCharging(true);
    try {
      // Simular carga a crédito
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Aquí iría la lógica real de carga
      return {
        success: true,
        transactionId: `CREDIT_${Date.now()}`,
        newBalance: creditAccount.currentBalance + amount
      };
    } finally {
      setIsCharging(false);
    }
  }, [creditAccount]);

  const payCredit = useCallback(async (amount: number, description: string) => {
    if (amount > creditAccount.currentBalance) {
      throw new Error('Pago excede el balance actual');
    }

    setIsPaying(true);
    try {
      // Simular pago de crédito
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      return {
        success: true,
        transactionId: `PAYMENT_${Date.now()}`,
        newBalance: creditAccount.currentBalance - amount
      };
    } finally {
      setIsPaying(false);
    }
  }, [creditAccount]);

  return {
    chargeCredit,
    payCredit,
    isCharging,
    isPaying,
    availableCredit: creditAccount.availableCredit,
    currentBalance: creditAccount.currentBalance
  };
}
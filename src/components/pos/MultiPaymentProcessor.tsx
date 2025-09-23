import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Separator } from "@/components/ui/separator";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  CreditCard,
  Banknote,
  QrCode,
  Smartphone,
  Clock,
  Trash2,
  Plus,
  CheckCircle,
  AlertCircle,
  Calculator,
  DollarSign,
  Percent,
  RefreshCw,
  Wallet,
  Building2,
  Receipt,
  Shield,
  ExternalLink
} from "lucide-react";
import { 
  PaymentMethod, 
  PaymentSplit, 
  MixedPayment, 
  PaymentMethodType,
  PaymentStatus,
  CreditAccount
} from "@/types/payment";
import { paymentService, PaymentRequest, PaymentResponse } from "@/services/paymentGatewayService";
import { webhookHandler } from "@/services/webhookHandler";

interface MultiPaymentProcessorProps {
  totalAmount: number;
  currency?: string;
  customerId?: string;
  orderId?: string;
  onPaymentComplete: (payment: MixedPayment) => void;
  onPaymentCancel: () => void;
  availableMethods?: PaymentMethod[];
  creditAccount?: CreditAccount;
}

const defaultPaymentMethods: PaymentMethod[] = [
  {
    id: 'cash',
    name: 'Efectivo',
    type: 'cash',
    icon: <Banknote className="w-4 h-4" />,
    enabled: true,
    fee: 0,
    description: 'Pago en efectivo'
  },
  {
    id: 'card_visa',
    name: 'Tarjeta Visa/MC',
    type: 'card',
    icon: <CreditCard className="w-4 h-4" />,
    enabled: true,
    fee: 0.029,
    description: 'Tarjetas de crédito/débito',
    processingTime: 2,
    maxAmount: 50000
  },
  {
    id: 'qr_code',
    name: 'Código QR',
    type: 'qr',
    icon: <QrCode className="w-4 h-4" />,
    enabled: true,
    fee: 0.015,
    description: 'Pagos mediante código QR',
    processingTime: 1
  },
  {
    id: 'bank_transfer',
    name: 'Transferencia',
    type: 'transfer',
    icon: <Building2 className="w-4 h-4" />,
    enabled: true,
    fee: 0.01,
    description: 'Transferencia bancaria',
    processingTime: 5,
    requiresApproval: true
  },
  {
    id: 'store_credit',
    name: 'Crédito',
    type: 'credit',
    icon: <Clock className="w-4 h-4" />,
    enabled: true,
    fee: 0,
    description: 'Cuenta por cobrar',
    requiresApproval: true
  }
];

export function MultiPaymentProcessor({
  totalAmount,
  currency = "MXN",
  customerId,
  orderId,
  onPaymentComplete,
  onPaymentCancel,
  availableMethods = defaultPaymentMethods,
  creditAccount
}: MultiPaymentProcessorProps) {
  const [splits, setSplits] = useState<PaymentSplit[]>([]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [currentSplit, setCurrentSplit] = useState<Partial<PaymentSplit>>({});
  const [showAddSplit, setShowAddSplit] = useState(false);
  const [cashReceived, setCashReceived] = useState<number>(0);
  const [notes, setNotes] = useState("");
  const { toast } = useToast();

  // Calcular totales
  const totalPaid = splits.reduce((sum, split) => sum + split.amount, 0);
  const remainingAmount = totalAmount - totalPaid;
  const totalFees = splits.reduce((sum, split) => {
    const method = availableMethods.find(m => m.id === split.paymentMethodId);
    return sum + (split.amount * (method?.fee || 0));
  }, 0);
  const finalTotal = totalAmount + totalFees;

  // Filtrar métodos disponibles
  const enabledMethods = availableMethods.filter(method => {
    if (!method.enabled) return false;
    if (method.type === 'credit' && !creditAccount) return false;
    if (method.type === 'credit' && customerId && creditAccount?.availableCredit! < remainingAmount) return false;
    return true;
  });

  const addPaymentSplit = () => {
    if (!currentSplit.paymentMethodId || !currentSplit.amount || currentSplit.amount <= 0) {
      toast({
        title: "Datos incompletos",
        description: "Selecciona un método de pago y un monto válido",
        variant: "destructive"
      });
      return;
    }

    if (currentSplit.amount > remainingAmount) {
      toast({
        title: "Monto excedido",
        description: `El monto no puede ser mayor a $${remainingAmount.toFixed(2)}`,
        variant: "destructive"
      });
      return;
    }

    const method = availableMethods.find(m => m.id === currentSplit.paymentMethodId);
    if (method?.maxAmount && currentSplit.amount > method.maxAmount) {
      toast({
        title: "Límite excedido",
        description: `El monto máximo para ${method.name} es $${method.maxAmount}`,
        variant: "destructive"
      });
      return;
    }

    const newSplit: PaymentSplit = {
      id: `split_${Date.now()}`,
      paymentMethodId: currentSplit.paymentMethodId,
      amount: currentSplit.amount,
      currency,
      status: 'pending'
    };

    // Para efectivo, agregar detalles especiales
    if (method?.type === 'cash') {
      newSplit.details = {
        cashReceived: cashReceived || currentSplit.amount,
        change: Math.max(0, (cashReceived || currentSplit.amount) - currentSplit.amount)
      };
    }

    setSplits([...splits, newSplit]);
    setCurrentSplit({});
    setCashReceived(0);
    setShowAddSplit(false);
    
    toast({
      title: "Pago agregado",
      description: `${method?.name} por $${currentSplit.amount.toFixed(2)} agregado`
    });
  };

  const removeSplit = (splitId: string) => {
    setSplits(splits.filter(s => s.id !== splitId));
    toast({
      title: "Pago removido",
      description: "El método de pago ha sido eliminado"
    });
  };

  const processPayment = async () => {
    if (splits.length === 0) {
      toast({
        title: "No hay pagos",
        description: "Agrega al menos un método de pago",
        variant: "destructive"
      });
      return;
    }

    if (Math.abs(remainingAmount) > 0.01) {
      toast({
        title: "Pago incompleto",
        description: `Falta cubrir $${remainingAmount.toFixed(2)}`,
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      const processedSplits: PaymentSplit[] = [];
      let hasFailures = false;
      
      for (const split of splits) {
        const method = availableMethods.find(m => m.id === split.paymentMethodId);
        
        if (!method) {
          toast({
            title: "Método no encontrado",
            description: `El método de pago ${split.paymentMethodId} no está disponible`,
            variant: "destructive"
          });
          continue;
        }

        try {
          let paymentResult: PaymentResponse;

          // Procesar según el tipo de método de pago
          switch (method.type) {
            case 'card':
              // Usar pasarela real para tarjetas (Stripe)
              const cardRequest: PaymentRequest = {
                amount: split.amount,
                currency: currency,
                description: `Pago parcial - Orden ${orderId}`,
                customerId: customerId,
                orderId: orderId,
                metadata: {
                  splitId: split.id,
                  methodType: method.type,
                  methodName: method.name
                }
              };

              paymentResult = await paymentService.processPayment(cardRequest);
              break;

            case 'digital_wallet':
              // PayPal o similar
              const walletRequest: PaymentRequest = {
                amount: split.amount,
                currency: currency,
                description: `Pago digital - Orden ${orderId}`,
                customerId: customerId,
                orderId: orderId,
                metadata: {
                  splitId: split.id,
                  methodType: method.type,
                  walletType: method.name
                }
              };

              // Si es PayPal, usar la pasarela correspondiente
              if (method.name.toLowerCase().includes('paypal')) {
                paymentResult = await paymentService.processPayment(walletRequest);
              } else {
                // Para otros wallets digitales, simular por ahora
                paymentResult = await simulatePaymentProcessing(split, method);
              }
              break;

            case 'cash':
              // Efectivo se procesa localmente, siempre exitoso
              paymentResult = {
                success: true,
                transactionId: `CASH_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                status: 'succeeded',
                metadata: {
                  processedLocally: true,
                  cashierConfirmation: true
                }
              };
              break;

            case 'transfer':
              // Transferencia bancaria - simular verificación
              paymentResult = await simulatePaymentProcessing(split, method);
              break;

            case 'credit':
              // Crédito - procesar localmente con validación de cuenta
              if (creditAccount && creditAccount.availableCredit >= split.amount) {
                paymentResult = {
                  success: true,
                  transactionId: `CREDIT_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
                  status: 'succeeded',
                  metadata: {
                    creditAccountId: creditAccount.id,
                    previousBalance: creditAccount.currentBalance,
                    newBalance: creditAccount.currentBalance + split.amount
                  }
                };
              } else {
                paymentResult = {
                  success: false,
                  status: 'failed',
                  message: 'Crédito insuficiente'
                };
              }
              break;

            default:
              // Método no reconocido, simular
              paymentResult = await simulatePaymentProcessing(split, method);
          }

          // Procesar resultado
          const processedSplit: PaymentSplit = {
            ...split,
            status: paymentResult.success ? 'completed' : 'failed',
            processedAt: new Date(),
            authorizationCode: paymentResult.transactionId || undefined,
            errorMessage: paymentResult.success ? undefined : paymentResult.message,
            metadata: {
              ...paymentResult.metadata,
              gatewayResponse: paymentResult
            }
          };

          processedSplits.push(processedSplit);

          if (!paymentResult.success) {
            hasFailures = true;
            toast({
              title: `Error en ${method.name}`,
              description: paymentResult.message || 'Error desconocido',
              variant: "destructive"
            });
          } else {
            // Registrar callback de webhook para pagos que requieren confirmación
            if ((method.type === 'card' || method.type === 'digital_wallet') && 
                paymentResult.transactionId && 
                paymentResult.status === 'processing') {
              webhookHandler.registerPaymentCallback(
                paymentResult.transactionId,
                (webhookData) => {
                  // Actualizar el estado del pago cuando llegue el webhook
                  console.log('Webhook recibido para pago:', webhookData);
                  toast({
                    title: "Confirmación de pago",
                    description: `Pago ${webhookData.status === 'completed' ? 'confirmado' : 'actualizado'} via webhook`,
                    variant: webhookData.status === 'completed' ? "default" : "destructive"
                  });
                }
              );
            }

            toast({
              title: `${method.name} procesado`,
              description: `$${split.amount.toFixed(2)} procesado exitosamente`,
            });
          }

        } catch (error: any) {
          hasFailures = true;
          const processedSplit: PaymentSplit = {
            ...split,
            status: 'failed',
            processedAt: new Date(),
            errorMessage: error.message || 'Error de conexión'
          };

          processedSplits.push(processedSplit);

          toast({
            title: `Error en ${method.name}`,
            description: error.message || 'Error de conexión',
            variant: "destructive"
          });
        }

        // Breve pausa entre procesamiento de splits
        await new Promise(resolve => setTimeout(resolve, 500));
      }

      // Evaluar resultado general
      const completedSplits = processedSplits.filter(s => s.status === 'completed');
      const failedSplits = processedSplits.filter(s => s.status === 'failed');

      let paymentStatus: PaymentStatus = 'completed';
      if (failedSplits.length > 0) {
        paymentStatus = completedSplits.length > 0 ? 'partial' : 'failed';
      }

      // Crear el pago mixto
      const mixedPayment: MixedPayment = {
        id: `payment_${Date.now()}`,
        totalAmount: finalTotal,
        currency,
        splits: processedSplits,
        status: paymentStatus,
        createdAt: new Date(),
        completedAt: paymentStatus === 'completed' ? new Date() : undefined,
        customerId,
        orderId,
        notes: notes || undefined
      };

      if (paymentStatus === 'completed') {
        onPaymentComplete(mixedPayment);
        toast({
          title: "¡Pago completado!",
          description: `Pago por $${finalTotal.toFixed(2)} procesado exitosamente`
        });
      } else if (paymentStatus === 'partial') {
        toast({
          title: "Pago parcial completado",
          description: `${completedSplits.length} de ${splits.length} pagos procesados exitosamente`,
          variant: "destructive"
        });
      } else {
        toast({
          title: "Pago fallido",
          description: "Todos los métodos de pago fallaron",
          variant: "destructive"
        });
      }

    } catch (error: any) {
      toast({
        title: "Error en el procesamiento",
        description: error.message || "Error desconocido",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Función auxiliar para simular procesamiento de métodos no integrados
  const simulatePaymentProcessing = async (split: PaymentSplit, method: PaymentMethod): Promise<PaymentResponse> => {
    // Simular tiempo de procesamiento
    if (method.processingTime) {
      await new Promise(resolve => setTimeout(resolve, method.processingTime * 100));
    }

    // Simular éxito/fallo (95% éxito para métodos simulados)
    const success = Math.random() > 0.05;
    
    return {
      success,
      transactionId: success ? `SIM_${Date.now()}_${Math.random().toString(36).substring(2, 8)}` : undefined,
      status: success ? 'succeeded' : 'failed',
      message: success ? 'Transacción simulada exitosa' : 'Error simulado en la transacción',
      metadata: {
        simulated: true,
        method: method.name,
        processingTime: method.processingTime
      }
    };
  };

  const quickPaymentButtons = [
    { amount: Math.round(totalAmount), label: "Total" },
    { amount: Math.round(totalAmount / 2), label: "50%" },
    { amount: Math.round(totalAmount / 4), label: "25%" },
    { amount: remainingAmount, label: "Restante" }
  ].filter(btn => btn.amount > 0 && btn.amount <= remainingAmount);

  return (
    <div className="space-y-6 max-w-2xl mx-auto">
      {/* Indicador de pasarelas activas */}
      <Alert className="border-green-200 bg-green-50">
        <Shield className="h-4 w-4 text-green-600" />
        <AlertDescription className="text-green-800">
          <div className="flex items-center justify-between">
            <span>Pagos seguros habilitados con pasarelas reales</span>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className="bg-white">Stripe</Badge>
              <Badge variant="outline" className="bg-white">PayPal</Badge>
            </div>
          </div>
        </AlertDescription>
      </Alert>

      {/* Resumen de pago */}
      <Card className="glass">
        <CardHeader>
          <CardTitle className="flex items-center">
            <Calculator className="w-5 h-5 mr-2" />
            Resumen de Pago
          </CardTitle>
          <CardDescription>
            {orderId && `Orden: ${orderId}`} • Total: ${totalAmount.toFixed(2)} {currency}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-3 gap-4 text-center">
            <div className="p-3 glass rounded-lg">
              <div className="text-2xl font-bold text-pos-success">${totalPaid.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Pagado</div>
            </div>
            <div className="p-3 glass rounded-lg">
              <div className="text-2xl font-bold text-pos-warning">${remainingAmount.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Pendiente</div>
            </div>
            <div className="p-3 glass rounded-lg">
              <div className="text-2xl font-bold text-pos-info">${totalFees.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Comisiones</div>
            </div>
          </div>
          
          {totalFees > 0 && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Total a cobrar con comisiones: ${finalTotal.toFixed(2)}
              </AlertDescription>
            </Alert>
          )}
        </CardContent>
      </Card>

      {/* Información del crédito disponible */}
      {creditAccount && (
        <Card className="glass border-pos-info">
          <CardHeader>
            <CardTitle className="flex items-center text-pos-info">
              <Wallet className="w-5 h-5 mr-2" />
              Cuenta de Crédito
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <div className="text-sm text-muted-foreground">Crédito disponible</div>
                <div className="text-lg font-bold text-pos-success">
                  ${creditAccount.availableCredit.toFixed(2)}
                </div>
              </div>
              <div>
                <div className="text-sm text-muted-foreground">Balance actual</div>
                <div className="text-lg font-bold text-pos-warning">
                  ${creditAccount.currentBalance.toFixed(2)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Métodos de pago seleccionados */}
      {splits.length > 0 && (
        <Card className="glass">
          <CardHeader>
            <CardTitle>Métodos de Pago Seleccionados</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {splits.map((split) => {
              const method = availableMethods.find(m => m.id === split.paymentMethodId);
              const fee = split.amount * (method?.fee || 0);
              
              return (
                <div key={split.id} className="flex items-center justify-between p-3 glass rounded-lg border border-border">
                  <div className="flex items-center space-x-3">
                    {method?.icon}
                    <div>
                      <div className="font-medium">{method?.name}</div>
                      <div className="text-sm text-muted-foreground">
                        ${split.amount.toFixed(2)}
                        {fee > 0 && ` + $${fee.toFixed(2)} comisión`}
                        {split.details?.change! > 0 && ` (Cambio: $${split.details.change.toFixed(2)})`}
                      </div>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Badge variant={split.status === 'completed' ? 'default' : 'secondary'}>
                      {split.status === 'completed' ? 'Procesado' : 'Pendiente'}
                    </Badge>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => removeSplit(split.id)}
                      className="text-pos-danger hover:text-pos-danger hover:bg-pos-danger/10"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </CardContent>
        </Card>
      )}

      {/* Agregar nuevo método de pago */}
      {remainingAmount > 0.01 && (
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center justify-between">
              Agregar Método de Pago
              <Button
                variant="outline"
                size="sm"
                onClick={() => setShowAddSplit(!showAddSplit)}
                className="glass"
              >
                <Plus className="w-4 h-4 mr-1" />
                Agregar
              </Button>
            </CardTitle>
          </CardHeader>
          
          {(showAddSplit || splits.length === 0) && (
            <CardContent className="space-y-4">
              {/* Botones de monto rápido */}
              <div className="grid grid-cols-4 gap-2">
                {quickPaymentButtons.map((btn) => (
                  <Button
                    key={btn.label}
                    variant="outline"
                    size="sm"
                    onClick={() => setCurrentSplit({ ...currentSplit, amount: btn.amount })}
                    className="glass"
                  >
                    {btn.label}
                    <br />
                    <span className="text-xs">${btn.amount}</span>
                  </Button>
                ))}
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Método de Pago</Label>
                  <Select
                    value={currentSplit.paymentMethodId || ""}
                    onValueChange={(value) => setCurrentSplit({ ...currentSplit, paymentMethodId: value })}
                  >
                    <SelectTrigger className="glass">
                      <SelectValue placeholder="Seleccionar método" />
                    </SelectTrigger>
                    <SelectContent>
                      {enabledMethods.map((method) => (
                        <SelectItem key={method.id} value={method.id}>
                          <div className="flex items-center space-x-2">
                            {method.icon}
                            <span>{method.name}</span>
                            {method.fee > 0 && (
                              <span className="text-xs text-muted-foreground">
                                (+{(method.fee * 100).toFixed(1)}%)
                              </span>
                            )}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Monto</Label>
                  <Input
                    type="number"
                    step="0.01"
                    max={remainingAmount}
                    value={currentSplit.amount || ""}
                    onChange={(e) => setCurrentSplit({ ...currentSplit, amount: parseFloat(e.target.value) || 0 })}
                    placeholder="0.00"
                    className="glass"
                  />
                </div>
              </div>

              {/* Campos específicos para efectivo */}
              {currentSplit.paymentMethodId === 'cash' && (
                <div className="space-y-2">
                  <Label>Efectivo Recibido</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={cashReceived || ""}
                    onChange={(e) => setCashReceived(parseFloat(e.target.value) || 0)}
                    placeholder="0.00"
                    className="glass"
                  />
                  {cashReceived > 0 && currentSplit.amount && (
                    <div className="text-sm">
                      <span className="text-muted-foreground">Cambio: </span>
                      <span className="font-bold text-pos-success">
                        ${Math.max(0, cashReceived - currentSplit.amount).toFixed(2)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              <Button
                onClick={addPaymentSplit}
                className="w-full gradient-primary"
                disabled={!currentSplit.paymentMethodId || !currentSplit.amount}
              >
                <Plus className="w-4 h-4 mr-2" />
                Agregar Pago
              </Button>
            </CardContent>
          )}
        </Card>
      )}

      {/* Notas adicionales */}
      <Card className="glass">
        <CardContent className="pt-6">
          <div className="space-y-2">
            <Label>Notas del Pago</Label>
            <Textarea
              placeholder="Agregar notas o comentarios adicionales..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={3}
              className="glass"
            />
          </div>
        </CardContent>
      </Card>

      {/* Botones de acción */}
      <div className="flex space-x-3">
        <Button
          variant="outline"
          onClick={onPaymentCancel}
          className="flex-1 glass"
          disabled={isProcessing}
        >
          Cancelar
        </Button>
        <Button
          onClick={processPayment}
          disabled={isProcessing || remainingAmount > 0.01 || splits.length === 0}
          className="flex-1 gradient-primary"
        >
          {isProcessing ? (
            <>
              <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
              Procesando...
            </>
          ) : (
            <>
              <CheckCircle className="w-4 h-4 mr-2" />
              Procesar Pago (${finalTotal.toFixed(2)})
            </>
          )}
        </Button>
      </div>
    </div>
  );
}
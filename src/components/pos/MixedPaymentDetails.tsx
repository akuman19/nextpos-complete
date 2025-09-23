import React, { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { useToast } from "@/hooks/use-toast";
import {
  CreditCard,
  Banknote,
  QrCode,
  Smartphone,
  Building2,
  Clock,
  CheckCircle,
  AlertCircle,
  DollarSign,
  Receipt,
  Calculator,
  Split,
  Percent,
  Wallet,
  Eye,
  RefreshCw
} from "lucide-react";
import { PaymentSplit, MixedPayment, PaymentMethod, PaymentMethodType } from "@/types/payment";

interface MixedPaymentDetailsProps {
  payment: MixedPayment;
  paymentMethods: PaymentMethod[];
  onRefund?: (splitId: string, amount: number) => void;
  onRetry?: (splitId: string) => void;
  className?: string;
}

interface PaymentSplitCardProps {
  split: PaymentSplit;
  method: PaymentMethod;
  onRefund?: (amount: number) => void;
  onRetry?: () => void;
  isRefunding?: boolean;
  isRetrying?: boolean;
}

function PaymentSplitCard({ 
  split, 
  method, 
  onRefund, 
  onRetry, 
  isRefunding = false, 
  isRetrying = false 
}: PaymentSplitCardProps) {
  const [refundAmount, setRefundAmount] = useState<number>(split.amount);
  const [showRefundDialog, setShowRefundDialog] = useState(false);

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'completed': return 'text-pos-success';
      case 'failed': return 'text-pos-danger';
      case 'processing': return 'text-pos-warning';
      case 'pending': return 'text-pos-info';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-4 h-4 text-pos-success" />;
      case 'failed': return <AlertCircle className="w-4 h-4 text-pos-danger" />;
      case 'processing': return <RefreshCw className="w-4 h-4 text-pos-warning animate-spin" />;
      case 'pending': return <Clock className="w-4 h-4 text-pos-info" />;
      default: return <AlertCircle className="w-4 h-4 text-muted-foreground" />;
    }
  };

  const getMethodIcon = (type: PaymentMethodType) => {
    switch (type) {
      case 'cash': return <Banknote className="w-5 h-5" />;
      case 'card': return <CreditCard className="w-5 h-5" />;
      case 'qr': return <QrCode className="w-5 h-5" />;
      case 'transfer': return <Building2 className="w-5 h-5" />;
      case 'credit': return <Clock className="w-5 h-5" />;
      default: return <Wallet className="w-5 h-5" />;
    }
  };

  const formatDateTime = (date: Date) => {
    return date.toLocaleString('es-MX', {
      year: 'numeric',
      month: 'short',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const handleRefund = () => {
    if (onRefund && refundAmount > 0 && refundAmount <= split.amount) {
      onRefund(refundAmount);
      setShowRefundDialog(false);
    }
  };

  return (
    <Card className="glass border-l-4 border-l-pos-primary">
      <CardContent className="p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center space-x-3">
            <div className="p-2 rounded-lg glass">
              {getMethodIcon(method.type)}
            </div>
            <div>
              <div className="font-medium">{method.name}</div>
              <div className="text-sm text-muted-foreground">
                {split.reference && `Ref: ${split.reference}`}
                {split.authorizationCode && ` • Auth: ${split.authorizationCode}`}
              </div>
            </div>
          </div>
          <div className="text-right">
            <div className="font-bold text-lg">${split.amount.toFixed(2)}</div>
            <div className="flex items-center space-x-1">
              {getStatusIcon(split.status)}
              <span className={`text-sm font-medium ${getStatusColor(split.status)}`}>
                {split.status === 'completed' ? 'Completado' :
                 split.status === 'failed' ? 'Fallido' :
                 split.status === 'processing' ? 'Procesando' : 'Pendiente'}
              </span>
            </div>
          </div>
        </div>

        {/* Detalles específicos por método */}
        {split.details && (
          <div className="space-y-2 p-3 glass rounded-lg border border-border">
            <div className="text-sm font-medium text-muted-foreground">Detalles del Pago</div>
            
            {/* Efectivo */}
            {method.type === 'cash' && split.details.cashReceived && (
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Efectivo recibido:</span>
                  <div className="font-medium">${split.details.cashReceived.toFixed(2)}</div>
                </div>
                {split.details.change && split.details.change > 0 && (
                  <div>
                    <span className="text-muted-foreground">Cambio:</span>
                    <div className="font-medium text-pos-warning">${split.details.change.toFixed(2)}</div>
                  </div>
                )}
              </div>
            )}

            {/* Tarjeta */}
            {method.type === 'card' && (
              <div className="grid grid-cols-2 gap-4 text-sm">
                {split.details.cardLast4 && (
                  <div>
                    <span className="text-muted-foreground">Tarjeta:</span>
                    <div className="font-medium">****{split.details.cardLast4}</div>
                  </div>
                )}
                {split.details.cardType && (
                  <div>
                    <span className="text-muted-foreground">Tipo:</span>
                    <div className="font-medium">{split.details.cardType}</div>
                  </div>
                )}
              </div>
            )}

            {/* QR */}
            {method.type === 'qr' && split.details.qrCode && (
              <div>
                <span className="text-muted-foreground">Código QR:</span>
                <div className="font-medium font-mono text-xs">{split.details.qrCode}</div>
              </div>
            )}

            {/* Transferencia */}
            {method.type === 'transfer' && (
              <div className="grid grid-cols-2 gap-4 text-sm">
                {split.details.transferBank && (
                  <div>
                    <span className="text-muted-foreground">Banco:</span>
                    <div className="font-medium">{split.details.transferBank}</div>
                  </div>
                )}
                {split.details.transferReference && (
                  <div>
                    <span className="text-muted-foreground">Referencia:</span>
                    <div className="font-medium font-mono text-xs">{split.details.transferReference}</div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {/* Información de procesamiento */}
        {split.processedAt && (
          <div className="mt-3 text-xs text-muted-foreground">
            Procesado: {formatDateTime(split.processedAt)}
          </div>
        )}

        {/* Acciones */}
        {split.status === 'completed' && (
          <div className="flex space-x-2 mt-3">
            {onRefund && (
              <Dialog open={showRefundDialog} onOpenChange={setShowRefundDialog}>
                <DialogTrigger asChild>
                  <Button variant="outline" size="sm" className="glass" disabled={isRefunding}>
                    <RefreshCw className="w-3 h-3 mr-1" />
                    Reembolsar
                  </Button>
                </DialogTrigger>
                <DialogContent className="glass">
                  <DialogHeader>
                    <DialogTitle>Reembolsar Pago</DialogTitle>
                    <DialogDescription>
                      Reembolsar pago de ${split.amount.toFixed(2)} realizado con {method.name}
                    </DialogDescription>
                  </DialogHeader>
                  <div className="space-y-4">
                    <div className="space-y-2">
                      <Label>Monto a reembolsar</Label>
                      <Input
                        type="number"
                        step="0.01"
                        max={split.amount}
                        value={refundAmount}
                        onChange={(e) => setRefundAmount(parseFloat(e.target.value) || 0)}
                        className="glass"
                      />
                    </div>
                    <div className="flex space-x-2">
                      <Button
                        variant="outline"
                        onClick={() => setShowRefundDialog(false)}
                        className="flex-1 glass"
                      >
                        Cancelar
                      </Button>
                      <Button
                        onClick={handleRefund}
                        disabled={isRefunding || refundAmount <= 0 || refundAmount > split.amount}
                        className="flex-1 gradient-primary"
                      >
                        {isRefunding ? "Procesando..." : "Reembolsar"}
                      </Button>
                    </div>
                  </div>
                </DialogContent>
              </Dialog>
            )}
          </div>
        )}

        {split.status === 'failed' && onRetry && (
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            disabled={isRetrying}
            className="mt-3 w-full glass"
          >
            {isRetrying ? (
              <>
                <RefreshCw className="w-3 h-3 mr-1 animate-spin" />
                Reintentando...
              </>
            ) : (
              <>
                <RefreshCw className="w-3 h-3 mr-1" />
                Reintentar Pago
              </>
            )}
          </Button>
        )}
      </CardContent>
    </Card>
  );
}

export function MixedPaymentDetails({
  payment,
  paymentMethods,
  onRefund,
  onRetry,
  className = ""
}: MixedPaymentDetailsProps) {
  const [isRefunding, setIsRefunding] = useState<string | null>(null);
  const [isRetrying, setIsRetrying] = useState<string | null>(null);
  const { toast } = useToast();

  const completedSplits = payment.splits.filter(s => s.status === 'completed');
  const failedSplits = payment.splits.filter(s => s.status === 'failed');
  const pendingSplits = payment.splits.filter(s => s.status === 'pending' || s.status === 'processing');
  
  const totalPaid = completedSplits.reduce((sum, split) => sum + split.amount, 0);
  const totalFailed = failedSplits.reduce((sum, split) => sum + split.amount, 0);
  const totalPending = pendingSplits.reduce((sum, split) => sum + split.amount, 0);
  
  const progressPercentage = (totalPaid / payment.totalAmount) * 100;

  const handleRefund = async (splitId: string, amount: number) => {
    if (!onRefund) return;
    
    setIsRefunding(splitId);
    try {
      await onRefund(splitId, amount);
      toast({
        title: "Reembolso procesado",
        description: `Reembolso de $${amount.toFixed(2)} procesado exitosamente`
      });
    } catch (error) {
      toast({
        title: "Error en reembolso",
        description: "No se pudo procesar el reembolso",
        variant: "destructive"
      });
    } finally {
      setIsRefunding(null);
    }
  };

  const handleRetry = async (splitId: string) => {
    if (!onRetry) return;
    
    setIsRetrying(splitId);
    try {
      await onRetry(splitId);
      toast({
        title: "Pago reintentado",
        description: "El pago ha sido procesado nuevamente"
      });
    } catch (error) {
      toast({
        title: "Error al reintentar",
        description: "No se pudo procesar el pago",
        variant: "destructive"
      });
    } finally {
      setIsRetrying(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-pos-success text-white">Completado</Badge>;
      case 'failed':
        return <Badge variant="destructive">Fallido</Badge>;
      case 'partial':
        return <Badge variant="secondary">Parcial</Badge>;
      case 'pending':
        return <Badge variant="outline">Pendiente</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Resumen del pago */}
      <Card className="glass">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle className="flex items-center">
                <Split className="w-5 h-5 mr-2" />
                Pago Mixto #{payment.id}
              </CardTitle>
              <CardDescription>
                {payment.orderId && `Orden: ${payment.orderId} • `}
                Creado: {payment.createdAt.toLocaleString('es-MX')}
              </CardDescription>
            </div>
            {getStatusBadge(payment.status)}
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Progreso del pago */}
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span>Progreso del pago</span>
              <span>{progressPercentage.toFixed(1)}%</span>
            </div>
            <Progress value={progressPercentage} className="h-2" />
          </div>

          {/* Totales */}
          <div className="grid grid-cols-4 gap-4">
            <div className="text-center p-3 glass rounded-lg">
              <div className="text-2xl font-bold text-pos-success">${totalPaid.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Pagado</div>
            </div>
            <div className="text-center p-3 glass rounded-lg">
              <div className="text-2xl font-bold text-pos-warning">${totalPending.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Pendiente</div>
            </div>
            <div className="text-center p-3 glass rounded-lg">
              <div className="text-2xl font-bold text-pos-danger">${totalFailed.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Fallido</div>
            </div>
            <div className="text-center p-3 glass rounded-lg">
              <div className="text-2xl font-bold text-pos-info">${payment.totalAmount.toFixed(2)}</div>
              <div className="text-sm text-muted-foreground">Total</div>
            </div>
          </div>

          {/* Información adicional */}
          {payment.customerId && (
            <Alert>
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>
                Cliente ID: {payment.customerId}
              </AlertDescription>
            </Alert>
          )}

          {payment.notes && (
            <div className="p-3 glass rounded-lg border border-border">
              <div className="text-sm font-medium text-muted-foreground mb-1">Notas:</div>
              <div className="text-sm">{payment.notes}</div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Detalles de cada split */}
      <div className="space-y-4">
        <h3 className="text-lg font-semibold">Métodos de Pago ({payment.splits.length})</h3>
        
        {payment.splits.map((split) => {
          const method = paymentMethods.find(m => m.id === split.paymentMethodId);
          if (!method) return null;

          return (
            <PaymentSplitCard
              key={split.id}
              split={split}
              method={method}
              onRefund={onRefund ? (amount) => handleRefund(split.id, amount) : undefined}
              onRetry={onRetry ? () => handleRetry(split.id) : undefined}
              isRefunding={isRefunding === split.id}
              isRetrying={isRetrying === split.id}
            />
          );
        })}
      </div>

      {/* Resumen por método */}
      <Card className="glass">
        <CardHeader>
          <CardTitle>Resumen por Método</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {paymentMethods
              .filter(method => payment.splits.some(split => split.paymentMethodId === method.id))
              .map(method => {
                const methodSplits = payment.splits.filter(split => split.paymentMethodId === method.id);
                const methodTotal = methodSplits.reduce((sum, split) => sum + split.amount, 0);
                const completedAmount = methodSplits
                  .filter(split => split.status === 'completed')
                  .reduce((sum, split) => sum + split.amount, 0);

                return (
                  <div key={method.id} className="flex items-center justify-between p-3 glass rounded-lg">
                    <div className="flex items-center space-x-3">
                      {method.icon}
                      <div>
                        <div className="font-medium">{method.name}</div>
                        <div className="text-sm text-muted-foreground">
                          {methodSplits.length} transacción{methodSplits.length > 1 ? 'es' : ''}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <div className="font-bold">${completedAmount.toFixed(2)}</div>
                      {methodTotal !== completedAmount && (
                        <div className="text-sm text-muted-foreground">
                          de ${methodTotal.toFixed(2)}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
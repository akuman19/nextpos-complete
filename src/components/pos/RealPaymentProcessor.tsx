import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { 
  realPaymentService, 
  type PaymentTransaction, 
  type RefundTransaction 
} from "@/services/realPaymentService";
import {
  CreditCard,
  Banknote,
  AlertCircle,
  CheckCircle2,
  Clock,
  Loader2,
  DollarSign,
  Receipt,
  RefreshCw,
  ShieldCheck
} from "lucide-react";

interface RealPaymentProcessorProps {
  amount: number;
  currency: string;
  orderId: string;
  customerId?: string;
  description?: string;
  onPaymentComplete?: (transaction: PaymentTransaction) => void;
  onPaymentFailed?: (error: string) => void;
}

export function RealPaymentProcessor({
  amount,
  currency,
  orderId,
  customerId,
  description,
  onPaymentComplete,
  onPaymentFailed
}: RealPaymentProcessorProps) {
  const [selectedMethod, setSelectedMethod] = useState<'stripe' | 'paypal' | 'mercadopago' | null>(null);
  const [currentTransaction, setCurrentTransaction] = useState<PaymentTransaction | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [cardElement, setCardElement] = useState<any>(null);
  const [mercadopagoPreference, setMercadopagoPreference] = useState<string | null>(null);
  const [customerInfo, setCustomerInfo] = useState({
    name: '',
    email: '',
    phone: ''
  });
  const [availableGateways, setAvailableGateways] = useState<string[]>([]);
  
  const stripeCardRef = useRef<HTMLDivElement>(null);
  const paypalButtonRef = useRef<HTMLDivElement>(null);
  const mercadopagoButtonRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  // Inicializar pasarelas disponibles
  useEffect(() => {
    const gateways = realPaymentService.getAvailableGateways();
    setAvailableGateways(gateways);
    
    if (gateways.length > 0 && !selectedMethod) {
      setSelectedMethod(gateways[0] as 'stripe' | 'paypal' | 'mercadopago');
    }
  }, [selectedMethod]);

  // Inicializar elementos de Stripe
  useEffect(() => {
    if (selectedMethod === 'stripe' && stripeCardRef.current && !cardElement) {
      const element = realPaymentService.createStripeCardElement();
      if (element) {
        element.mount(stripeCardRef.current);
        setCardElement(element);
      }
    }
  }, [selectedMethod, cardElement]);

  // Inicializar botón de PayPal
  useEffect(() => {
    if (selectedMethod === 'paypal' && paypalButtonRef.current) {
      const paypalButtonContainer = paypalButtonRef.current;
      paypalButtonContainer.innerHTML = ''; // Limpiar contenido previo
      
      realPaymentService.createPayPalButton(
        paypalButtonContainer.id,
        amount,
        currency,
        handlePayPalApprove
      );
    }
  }, [selectedMethod, amount, currency]);

  // Inicializar MercadoPago
  useEffect(() => {
    if (selectedMethod === 'mercadopago' && !mercadopagoPreference) {
      handleCreateMercadoPagoPreference();
    }
  }, [selectedMethod, mercadopagoPreference]);

  const handleCreateMercadoPagoPreference = async () => {
    setIsProcessing(true);
    try {
      const transaction = await realPaymentService.createPayment(
        orderId,
        amount,
        currency,
        'mercadopago',
        { 
          customerId, 
          description,
          metadata: {
            email: customerInfo.email || 'customer@example.com',
            successUrl: `${window.location.origin}/payment/success`,
            failureUrl: `${window.location.origin}/payment/failure`,
            webhookUrl: `${window.location.origin}/webhooks/mercadopago`
          }
        }
      );

      if (transaction.metadata?.initPoint) {
        setMercadopagoPreference(transaction.transactionId || '');
        setCurrentTransaction(transaction);
        
        // Renderizar botón de MercadoPago
        if (mercadopagoButtonRef.current) {
          realPaymentService.createMercadoPagoCheckout(
            transaction.transactionId!,
            mercadopagoButtonRef.current.id
          );
        }
      }
    } catch (error: any) {
      toast({
        title: "❌ Error",
        description: `Error creando preferencia: ${error.message}`,
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const handlePayPalApprove = async (data: any) => {
    setIsProcessing(true);
    
    try {
      const transaction = await realPaymentService.createPayment(
        orderId,
        amount,
        currency,
        'paypal',
        { customerId, description }
      );

      const processedTransaction = await realPaymentService.processPayment(
        transaction.id,
        {
          orderId,
          amount,
          currency,
          paypalOrderId: data.orderId,
          paypalDetails: data.details
        }
      );

      setCurrentTransaction(processedTransaction);

      if (processedTransaction.status === 'completed') {
        toast({
          title: "🎉 Pago Completado",
          description: `Pago de $${amount} ${currency} procesado correctamente`,
        });
        onPaymentComplete?.(processedTransaction);
      } else {
        throw new Error(processedTransaction.errorMessage || 'Error en el pago');
      }
    } catch (error: any) {
      toast({
        title: "❌ Error en el Pago",
        description: error.message,
        variant: "destructive"
      });
      onPaymentFailed?.(error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleStripePayment = async () => {
    if (!cardElement || !customerInfo.name || !customerInfo.email) {
      toast({
        title: "⚠️ Información Requerida",
        description: "Complete todos los campos del formulario",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      // Crear Payment Intent
      const transaction = await realPaymentService.createPayment(
        orderId,
        amount,
        currency,
        'stripe',
        { customerId, description }
      );

      // Procesar pago con Stripe Elements
      const processedTransaction = await realPaymentService.processPayment(
        transaction.id,
        {
          orderId,
          amount,
          currency,
          clientSecret: transaction.metadata?.clientSecret,
          cardElement,
          customerName: customerInfo.name,
          customerEmail: customerInfo.email
        }
      );

      setCurrentTransaction(processedTransaction);

      if (processedTransaction.status === 'completed') {
        toast({
          title: "🎉 Pago Completado",
          description: `Pago de $${amount} ${currency} procesado correctamente`,
        });
        onPaymentComplete?.(processedTransaction);
      } else {
        throw new Error(processedTransaction.errorMessage || 'Error en el pago');
      }
    } catch (error: any) {
      toast({
        title: "❌ Error en el Pago",
        description: error.message,
        variant: "destructive"
      });
      onPaymentFailed?.(error.message);
    } finally {
      setIsProcessing(false);
    }
  };

  const handleRefund = async () => {
    if (!currentTransaction || currentTransaction.status !== 'completed') {
      toast({
        title: "⚠️ No se puede reembolsar",
        description: "Solo se pueden reembolsar pagos completados",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      const refund = await realPaymentService.refundPayment(
        currentTransaction.id,
        amount,
        'Reembolso solicitado por el usuario'
      );

      if (refund.status === 'completed') {
        toast({
          title: "✅ Reembolso Completado",
          description: `Reembolso de $${amount} ${currency} procesado correctamente`,
        });
      } else {
        throw new Error('Error procesando el reembolso');
      }
    } catch (error: any) {
      toast({
        title: "❌ Error en Reembolso",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return <Badge className="bg-green-500"><CheckCircle2 className="w-3 h-3 mr-1" />Completado</Badge>;
      case 'processing':
        return <Badge className="bg-yellow-500"><Clock className="w-3 h-3 mr-1" />Procesando</Badge>;
      case 'failed':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Fallido</Badge>;
      case 'pending':
        return <Badge variant="outline"><Clock className="w-3 h-3 mr-1" />Pendiente</Badge>;
      default:
        return <Badge variant="outline">{status}</Badge>;
    }
  };

  if (availableGateways.length === 0) {
    return (
      <Card>
        <CardContent className="p-6">
          <Alert>
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              No hay pasarelas de pago configuradas. Configure Stripe o PayPal para procesar pagos reales.
            </AlertDescription>
          </Alert>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Resumen del Pago */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <DollarSign className="w-5 h-5" />
            Procesar Pago Real
          </CardTitle>
          <CardDescription>
            Procese pagos reales utilizando Stripe, PayPal y otras pasarelas
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <span className="text-muted-foreground">Orden:</span>
              <p className="font-medium">{orderId}</p>
            </div>
            <div>
              <span className="text-muted-foreground">Monto:</span>
              <p className="font-medium text-lg">${amount} {currency}</p>
            </div>
            {customerId && (
              <div>
                <span className="text-muted-foreground">Cliente:</span>
                <p className="font-medium">{customerId}</p>
              </div>
            )}
            {description && (
              <div>
                <span className="text-muted-foreground">Descripción:</span>
                <p className="font-medium">{description}</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Selección de Método de Pago */}
      <Card>
        <CardHeader>
          <CardTitle>Método de Pago</CardTitle>
        </CardHeader>
        <CardContent>
          <Tabs value={selectedMethod || ''} onValueChange={(value) => setSelectedMethod(value as 'stripe' | 'paypal' | 'mercadopago')}>
            <TabsList className="grid w-full grid-cols-3">
              {availableGateways.includes('stripe') && (
                <TabsTrigger value="stripe">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Tarjeta (Stripe)
                </TabsTrigger>
              )}
              {availableGateways.includes('paypal') && (
                <TabsTrigger value="paypal">
                  <img src="data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iMjQiIGhlaWdodD0iMjQiIHZpZXdCb3g9IjAgMCAyNCAyNCIgZmlsbD0ibm9uZSIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj4KPHBhdGggZD0iTTcuMDc2IDIxLjMzN0g0LjM5NUwzLjEyMyA5LjE2OUgxMS4zM0MxNy4yIDkuMTY5IDIwLjEzNSAxMS44ODQgMjAuMTM1IDE3LjMxNEMyMC4xMzUgMjIuNzQ0IDE3LjIgMjUuNDU5IDExLjMzIDI1LjQ1OUg4LjY0OUw3LjA3NiAyMS4zMzdaTTE2LjQ2NCAxMy43MzlDMTYuNDY0IDExLjIyNCAxNC43NDkgMTAuNDY2IDEyLjkzNCAxMC40NjZIMTAuNDUzTDkuNjk1IDE3LjMxNEgxMi45MzRDMTQuNzQ5IDE3LjMxNCAxNi40NjQgMTYuNTU2IDE2LjQ2NCAxMy43MzlaIiBmaWxsPSIjMDA3NUZGIi8+Cjwvc3ZnPgo=" alt="PayPal" className="w-4 h-4 mr-2" />
                  PayPal
                </TabsTrigger>
              )}
              {availableGateways.includes('mercadopago') && (
                <TabsTrigger value="mercadopago">
                  <Banknote className="w-4 h-4 mr-2" />
                  MercadoPago
                </TabsTrigger>
              )}
            </TabsList>

            {/* Formulario de Stripe */}
            {selectedMethod === 'stripe' && (
              <TabsContent value="stripe" className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="customer-name">Nombre del Titular</Label>
                    <Input
                      id="customer-name"
                      value={customerInfo.name}
                      onChange={(e) => setCustomerInfo(prev => ({ ...prev, name: e.target.value }))}
                      placeholder="Nombre completo"
                    />
                  </div>
                  <div>
                    <Label htmlFor="customer-email">Email</Label>
                    <Input
                      id="customer-email"
                      type="email"
                      value={customerInfo.email}
                      onChange={(e) => setCustomerInfo(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="email@ejemplo.com"
                    />
                  </div>
                </div>

                <div>
                  <Label>Información de Tarjeta</Label>
                  <div 
                    ref={stripeCardRef}
                    className="p-3 border rounded-md bg-background min-h-[40px]"
                  />
                  <p className="text-xs text-muted-foreground mt-1">
                    Número de tarjeta, fecha de vencimiento, CVC
                  </p>
                </div>

                <Button
                  onClick={handleStripePayment}
                  disabled={isProcessing}
                  className="w-full"
                  size="lg"
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <ShieldCheck className="w-4 h-4 mr-2" />
                  )}
                  Pagar ${amount} {currency} con Stripe
                </Button>
              </TabsContent>
            )}

            {/* Botón de PayPal */}
            {selectedMethod === 'paypal' && (
              <TabsContent value="paypal" className="space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Haga clic en el botón de PayPal para continuar con el pago seguro
                  </AlertDescription>
                </Alert>
                
                <div 
                  id="paypal-button-container" 
                  ref={paypalButtonRef}
                  className="min-h-[45px]"
                />
              </TabsContent>
            )}

            {/* Botón de MercadoPago */}
            {selectedMethod === 'mercadopago' && (
              <TabsContent value="mercadopago" className="space-y-4">
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    MercadoPago - Acepta tarjetas de crédito, débito y más métodos de pago
                  </AlertDescription>
                </Alert>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label htmlFor="mp-customer-email">Email</Label>
                    <Input
                      id="mp-customer-email"
                      type="email"
                      value={customerInfo.email}
                      onChange={(e) => setCustomerInfo(prev => ({ ...prev, email: e.target.value }))}
                      placeholder="email@ejemplo.com"
                      required
                    />
                  </div>
                  <div>
                    <Label htmlFor="mp-customer-phone">Teléfono</Label>
                    <Input
                      id="mp-customer-phone"
                      type="tel"
                      value={customerInfo.phone}
                      onChange={(e) => setCustomerInfo(prev => ({ ...prev, phone: e.target.value }))}
                      placeholder="+57 300 1234567"
                    />
                  </div>
                </div>
                
                <div 
                  id="mercadopago-button-container" 
                  ref={mercadopagoButtonRef}
                  className="min-h-[45px]"
                />

                {isProcessing && (
                  <div className="flex items-center justify-center py-4">
                    <Loader2 className="w-6 h-6 animate-spin mr-2" />
                    <span>Creando preferencia de pago...</span>
                  </div>
                )}
              </TabsContent>
            )}
          </Tabs>
        </CardContent>
      </Card>

      {/* Estado de la Transacción */}
      {currentTransaction && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Receipt className="w-5 h-5" />
              Estado de la Transacción
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-center justify-between">
              <span>Estado:</span>
              {getStatusBadge(currentTransaction.status)}
            </div>

            <Separator />

            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-muted-foreground">ID Transacción:</span>
                <p className="font-mono">{currentTransaction.id}</p>
              </div>
              <div>
                <span className="text-muted-foreground">ID Autorización:</span>
                <p className="font-mono">{currentTransaction.authorizationCode || 'N/A'}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Método:</span>
                <p className="capitalize">{currentTransaction.paymentMethod}</p>
              </div>
              <div>
                <span className="text-muted-foreground">Monto Neto:</span>
                <p>${currentTransaction.netAmount || amount} {currency}</p>
              </div>
              {currentTransaction.fees && currentTransaction.fees > 0 && (
                <div>
                  <span className="text-muted-foreground">Comisiones:</span>
                  <p>${currentTransaction.fees.toFixed(2)} {currency}</p>
                </div>
              )}
              <div>
                <span className="text-muted-foreground">Procesado:</span>
                <p>{currentTransaction.completedAt?.toLocaleString() || 'Pendiente'}</p>
              </div>
            </div>

            {currentTransaction.receiptUrl && (
              <div>
                <Button variant="outline" asChild>
                  <a href={currentTransaction.receiptUrl} target="_blank" rel="noopener noreferrer">
                    Ver Recibo
                  </a>
                </Button>
              </div>
            )}

            {currentTransaction.errorMessage && (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  {currentTransaction.errorMessage}
                </AlertDescription>
              </Alert>
            )}

            {/* Botón de Reembolso */}
            {currentTransaction.status === 'completed' && (
              <div className="pt-4 border-t">
                <Button
                  variant="outline"
                  onClick={handleRefund}
                  disabled={isProcessing}
                >
                  {isProcessing ? (
                    <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  ) : (
                    <RefreshCw className="w-4 h-4 mr-2" />
                  )}
                  Procesar Reembolso
                </Button>
              </div>
            )}
          </CardContent>
        </Card>
      )}
    </div>
  );
}
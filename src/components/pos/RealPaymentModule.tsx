import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { useToast } from "@/hooks/use-toast";
import { RealPaymentProcessor } from "./RealPaymentProcessor";
import { PaymentGatewayConfiguration } from "./PaymentGatewayConfiguration";
import { realPaymentService, type PaymentTransaction } from "@/services/realPaymentService";
import {
  CreditCard,
  Settings,
  History,
  TrendingUp,
  DollarSign,
  CheckCircle2,
  AlertCircle,
  Clock,
  BarChart3,
  Receipt
} from "lucide-react";

interface PaymentStats {
  totalTransactions: number;
  totalAmount: number;
  successRate: number;
  todayTransactions: number;
  todayAmount: number;
}

export function RealPaymentModule() {
  const [activeTab, setActiveTab] = useState('processor');
  const [transactions, setTransactions] = useState<PaymentTransaction[]>([]);
  const [stats, setStats] = useState<PaymentStats>({
    totalTransactions: 0,
    totalAmount: 0,
    successRate: 0,
    todayTransactions: 0,
    todayAmount: 0
  });
  const [demoOrder, setDemoOrder] = useState({
    orderId: `ORDER-${Date.now()}`,
    amount: 150.00,
    currency: 'MXN',
    description: 'Compra de prueba - NextPOS'
  });
  const { toast } = useToast();

  useEffect(() => {
    loadTransactions();
    calculateStats();
  }, []);

  const loadTransactions = () => {
    const allTransactions = realPaymentService.getAllTransactions();
    setTransactions(allTransactions);
  };

  const calculateStats = () => {
    const allTransactions = realPaymentService.getAllTransactions();
    const today = new Date().toDateString();
    
    const todayTransactions = allTransactions.filter(t => 
      t.createdAt.toDateString() === today
    );
    
    const successfulTransactions = allTransactions.filter(t => 
      t.status === 'completed'
    );

    setStats({
      totalTransactions: allTransactions.length,
      totalAmount: allTransactions.reduce((sum, t) => sum + t.amount, 0),
      successRate: allTransactions.length > 0 ? 
        (successfulTransactions.length / allTransactions.length) * 100 : 0,
      todayTransactions: todayTransactions.length,
      todayAmount: todayTransactions.reduce((sum, t) => sum + t.amount, 0)
    });
  };

  const handlePaymentComplete = (transaction: PaymentTransaction) => {
    setTransactions(prev => [transaction, ...prev]);
    calculateStats();
    
    // Generar nueva orden para el siguiente pago
    setDemoOrder(prev => ({
      ...prev,
      orderId: `ORDER-${Date.now()}`
    }));
  };

  const handlePaymentFailed = (error: string) => {
    calculateStats();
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

  const availableGateways = realPaymentService.getAvailableGateways();

  return (
    <div className="space-y-6 p-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold tracking-tight">Sistema de Pagos Reales</h1>
        <p className="text-muted-foreground">
          Procese pagos reales con Stripe, PayPal y otras pasarelas de pago
        </p>
      </div>

      {/* Estadísticas */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Total Transacciones</p>
                <h3 className="text-2xl font-bold">{stats.totalTransactions}</h3>
              </div>
              <Receipt className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Monto Total</p>
                <h3 className="text-2xl font-bold">${stats.totalAmount.toFixed(2)}</h3>
              </div>
              <DollarSign className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Tasa de Éxito</p>
                <h3 className="text-2xl font-bold">{stats.successRate.toFixed(1)}%</h3>
              </div>
              <TrendingUp className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
        
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm font-medium text-muted-foreground">Hoy</p>
                <h3 className="text-2xl font-bold">${stats.todayAmount.toFixed(2)}</h3>
                <p className="text-xs text-muted-foreground">{stats.todayTransactions} transacciones</p>
              </div>
              <BarChart3 className="w-8 h-8 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Estado de Pasarelas */}
      {availableGateways.length > 0 ? (
        <Card>
          <CardContent className="p-6">
            <div className="flex items-center justify-between mb-4">
              <h3 className="font-medium">Pasarelas Configuradas</h3>
              <Badge variant="outline">{availableGateways.length} activa(s)</Badge>
            </div>
            <div className="flex flex-wrap gap-2">
              {availableGateways.map(gateway => (
                <Badge key={gateway} className="bg-green-500">
                  <CheckCircle2 className="w-3 h-3 mr-1" />
                  {gateway.charAt(0).toUpperCase() + gateway.slice(1)}
                </Badge>
              ))}
            </div>
          </CardContent>
        </Card>
      ) : (
        <Alert>
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            No hay pasarelas de pago configuradas. Vaya a la pestaña "Configuración" para configurar Stripe o PayPal.
          </AlertDescription>
        </Alert>
      )}

      {/* Tabs Principal */}
      <Card>
        <CardContent className="p-6">
          <Tabs value={activeTab} onValueChange={setActiveTab}>
            <TabsList className="grid w-full grid-cols-3">
              <TabsTrigger value="processor">
                <CreditCard className="w-4 h-4 mr-2" />
                Procesar Pago
              </TabsTrigger>
              <TabsTrigger value="history">
                <History className="w-4 h-4 mr-2" />
                Historial
              </TabsTrigger>
              <TabsTrigger value="config">
                <Settings className="w-4 h-4 mr-2" />
                Configuración
              </TabsTrigger>
            </TabsList>

            {/* Procesador de Pagos */}
            <TabsContent value="processor" className="mt-6">
              {availableGateways.length > 0 ? (
                <div className="space-y-6">
                  <Alert>
                    <CheckCircle2 className="h-4 w-4" />
                    <AlertDescription>
                      El procesador está listo para procesar pagos reales. Use los datos de prueba proporcionados por cada pasarela para hacer pruebas.
                    </AlertDescription>
                  </Alert>
                  
                  <RealPaymentProcessor
                    amount={demoOrder.amount}
                    currency={demoOrder.currency}
                    orderId={demoOrder.orderId}
                    description={demoOrder.description}
                    onPaymentComplete={handlePaymentComplete}
                    onPaymentFailed={handlePaymentFailed}
                  />
                </div>
              ) : (
                <Alert>
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    Configure al menos una pasarela de pago para procesar transacciones reales.
                  </AlertDescription>
                </Alert>
              )}
            </TabsContent>

            {/* Historial de Transacciones */}
            <TabsContent value="history" className="mt-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-medium">Historial de Transacciones</h3>
                  <Button variant="outline" onClick={loadTransactions}>
                    Actualizar
                  </Button>
                </div>

                {transactions.length > 0 ? (
                  <div className="space-y-3">
                    {transactions.slice(0, 10).map((transaction) => (
                      <Card key={transaction.id}>
                        <CardContent className="p-4">
                          <div className="flex items-center justify-between">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2">
                                <span className="font-medium">#{transaction.orderId}</span>
                                {getStatusBadge(transaction.status)}
                              </div>
                              <p className="text-sm text-muted-foreground">
                                {transaction.description}
                              </p>
                              <p className="text-xs text-muted-foreground">
                                {transaction.createdAt.toLocaleString()} • {transaction.paymentMethod}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-lg font-medium">
                                ${transaction.amount} {transaction.currency}
                              </p>
                              {transaction.netAmount && (
                                <p className="text-sm text-muted-foreground">
                                  Neto: ${transaction.netAmount}
                                </p>
                              )}
                            </div>
                          </div>
                          
                          {transaction.errorMessage && (
                            <Alert variant="destructive" className="mt-3">
                              <AlertCircle className="h-4 w-4" />
                              <AlertDescription>
                                {transaction.errorMessage}
                              </AlertDescription>
                            </Alert>
                          )}
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      No hay transacciones registradas. Procese su primer pago para ver el historial.
                    </AlertDescription>
                  </Alert>
                )}
              </div>
            </TabsContent>

            {/* Configuración */}
            <TabsContent value="config" className="mt-6">
              <PaymentGatewayConfiguration />
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
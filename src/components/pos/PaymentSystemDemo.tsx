import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { MultiPaymentProcessor } from "./MultiPaymentProcessor";
import { MixedPaymentDetails } from "./MixedPaymentDetails";
import { CreditManagement } from "./CreditManagement";
import { useMultiPayment } from "@/hooks/useMultiPayment";
import {
  CreditCard,
  Banknote,
  QrCode,
  Building2,
  Clock,
  Split,
  Calculator,
  Wallet,
  CheckCircle,
  AlertCircle,
  DollarSign,
  TrendingUp,
  Receipt,
  Users,
  Smartphone,
  Settings
} from "lucide-react";
import { 
  PaymentMethod, 
  MixedPayment, 
  CreditAccount 
} from "@/types/payment";

const demoPaymentMethods: PaymentMethod[] = [
  {
    id: 'cash',
    name: 'Efectivo',
    type: 'cash',
    icon: <Banknote className="w-4 h-4" />,
    enabled: true,
    fee: 0,
    description: 'Pago en efectivo directo'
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
    name: 'Crédito Tienda',
    type: 'credit',
    icon: <Clock className="w-4 h-4" />,
    enabled: true,
    fee: 0,
    description: 'Cuenta por cobrar'
  }
];

const demoCreditAccount: CreditAccount = {
  id: "DEMO-CRED-001",
  customerId: "DEMO-CUST-001",
  customerName: "Cliente Demo",
  creditLimit: 5000,
  currentBalance: 1500,
  availableCredit: 3500,
  dueDate: new Date("2024-03-15"),
  interestRate: 2.5,
  status: 'active',
  createdAt: new Date("2023-12-01"),
  lastTransactionAt: new Date("2024-01-15")
};

export function PaymentSystemDemo() {
  const [selectedTab, setSelectedTab] = useState("overview");
  const [demoAmount, setDemoAmount] = useState(250.00);
  const [completedPayments, setCompletedPayments] = useState<MixedPayment[]>([]);
  const [selectedPayment, setSelectedPayment] = useState<MixedPayment | null>(null);
  const { toast } = useToast();

  const paymentHook = useMultiPayment(demoAmount, demoPaymentMethods, {
    onPaymentStart: (payment) => {
      toast({
        title: "Pago iniciado",
        description: `Procesando pago de $${payment.totalAmount.toFixed(2)}`
      });
    },
    onPaymentComplete: (payment) => {
      setCompletedPayments(prev => [payment, ...prev]);
      toast({
        title: "¡Pago completado!",
        description: `Pago de $${payment.totalAmount.toFixed(2)} procesado exitosamente`
      });
    },
    onPaymentFailed: (payment, error) => {
      toast({
        title: "Error en el pago",
        description: error,
        variant: "destructive"
      });
    }
  });

  const features = [
    {
      icon: <CreditCard className="w-8 h-8 text-pos-primary" />,
      title: "Múltiples Métodos",
      description: "Efectivo, tarjeta, QR, transferencia y crédito"
    },
    {
      icon: <Split className="w-8 h-8 text-pos-success" />,
      title: "Pagos Mixtos",
      description: "Divide un pago entre varios métodos"
    },
    {
      icon: <Wallet className="w-8 h-8 text-pos-info" />,
      title: "Gestión de Créditos",
      description: "Cuentas por cobrar y líneas de crédito"
    },
    {
      icon: <Receipt className="w-8 h-8 text-pos-warning" />,
      title: "Seguimiento Completo",
      description: "Historial detallado de transacciones"
    }
  ];

  const stats = [
    {
      label: "Métodos Disponibles",
      value: demoPaymentMethods.filter(m => m.enabled).length,
      icon: <Settings className="w-5 h-5" />
    },
    {
      label: "Pagos Procesados",
      value: completedPayments.length,
      icon: <CheckCircle className="w-5 h-5" />
    },
    {
      label: "Total Procesado",
      value: `$${completedPayments.reduce((sum, p) => sum + p.totalAmount, 0).toFixed(2)}`,
      icon: <DollarSign className="w-5 h-5" />
    },
    {
      label: "Crédito Disponible",
      value: `$${demoCreditAccount.availableCredit.toFixed(2)}`,
      icon: <TrendingUp className="w-5 h-5" />
    }
  ];

  return (
    <div className="space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="text-center space-y-4">
        <h1 className="text-4xl font-bold tracking-tight">
          Sistema de Pagos Múltiples
        </h1>
        <p className="text-xl text-muted-foreground max-w-3xl mx-auto">
          Sistema completo de pagos con soporte para múltiples métodos, pagos mixtos, 
          gestión de créditos y seguimiento detallado de transacciones.
        </p>
      </div>

      {/* Features Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {features.map((feature, index) => (
          <Card key={index} className="glass text-center">
            <CardContent className="p-6">
              <div className="flex justify-center mb-4">
                {feature.icon}
              </div>
              <h3 className="font-semibold text-lg mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground">{feature.description}</p>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {stats.map((stat, index) => (
          <Card key={index} className="glass">
            <CardContent className="p-4">
              <div className="flex items-center">
                <div className="p-2 rounded-lg glass mr-3">
                  {stat.icon}
                </div>
                <div>
                  <div className="font-bold text-lg">{stat.value}</div>
                  <div className="text-sm text-muted-foreground">{stat.label}</div>
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Demo Tabs */}
      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="overview">Resumen</TabsTrigger>
          <TabsTrigger value="multi-payment">Pago Múltiple</TabsTrigger>
          <TabsTrigger value="history">Historial</TabsTrigger>
          <TabsTrigger value="credits">Créditos</TabsTrigger>
          <TabsTrigger value="methods">Métodos</TabsTrigger>
        </TabsList>

        <TabsContent value="overview" className="space-y-6">
          <div className="grid md:grid-cols-2 gap-6">
            <Card className="glass">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Calculator className="w-5 h-5 mr-2" />
                  Demo Interactivo
                </CardTitle>
                <CardDescription>
                  Prueba el sistema con diferentes montos y métodos
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Monto a Procesar</Label>
                  <Input
                    type="number"
                    step="0.01"
                    value={demoAmount}
                    onChange={(e) => setDemoAmount(parseFloat(e.target.value) || 0)}
                    className="text-lg font-bold glass"
                  />
                </div>
                
                <div className="grid grid-cols-3 gap-2">
                  {[100, 250, 500].map(amount => (
                    <Button
                      key={amount}
                      variant="outline"
                      onClick={() => setDemoAmount(amount)}
                      className="glass"
                    >
                      ${amount}
                    </Button>
                  ))}
                </div>

                <Button
                  onClick={() => setSelectedTab("multi-payment")}
                  className="w-full gradient-primary"
                  disabled={demoAmount <= 0}
                >
                  <Split className="w-4 h-4 mr-2" />
                  Iniciar Pago Demo
                </Button>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle className="flex items-center">
                  <Wallet className="w-5 h-5 mr-2" />
                  Cuenta de Crédito Demo
                </CardTitle>
                <CardDescription>
                  Estado de la cuenta de crédito de demostración
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-sm text-muted-foreground">Límite</div>
                    <div className="font-bold text-pos-success">
                      ${demoCreditAccount.creditLimit.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Disponible</div>
                    <div className="font-bold text-pos-info">
                      ${demoCreditAccount.availableCredit.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Balance</div>
                    <div className="font-bold text-pos-warning">
                      ${demoCreditAccount.currentBalance.toFixed(2)}
                    </div>
                  </div>
                  <div>
                    <div className="text-sm text-muted-foreground">Estado</div>
                    <Badge className="bg-pos-success text-white">
                      {demoCreditAccount.status === 'active' ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </div>
                </div>

                <Button
                  onClick={() => setSelectedTab("credits")}
                  variant="outline"
                  className="w-full glass"
                >
                  <Users className="w-4 h-4 mr-2" />
                  Gestionar Créditos
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Información adicional */}
          <Card className="glass">
            <CardHeader>
              <CardTitle>Características del Sistema</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid md:grid-cols-3 gap-6">
                <div>
                  <h4 className="font-semibold mb-2 flex items-center">
                    <CheckCircle className="w-4 h-4 mr-2 text-pos-success" />
                    Métodos de Pago
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Efectivo con cálculo de cambio</li>
                    <li>• Tarjetas de crédito/débito</li>
                    <li>• Códigos QR (WhatsApp, SPEI)</li>
                    <li>• Transferencias bancarias</li>
                    <li>• Cuentas por cobrar/crédito</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2 flex items-center">
                    <Split className="w-4 h-4 mr-2 text-pos-info" />
                    Pagos Mixtos
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Divide entre múltiples métodos</li>
                    <li>• Validación automática de montos</li>
                    <li>• Procesamiento independiente</li>
                    <li>• Manejo de fallos parciales</li>
                    <li>• Cálculo automático de comisiones</li>
                  </ul>
                </div>
                <div>
                  <h4 className="font-semibold mb-2 flex items-center">
                    <Wallet className="w-4 h-4 mr-2 text-pos-warning" />
                    Gestión de Créditos
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li>• Líneas de crédito personalizadas</li>
                    <li>• Control de límites y balances</li>
                    <li>• Historial de transacciones</li>
                    <li>• Notificaciones de vencimiento</li>
                    <li>• Reportes detallados</li>
                  </ul>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="multi-payment" className="space-y-6">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Demo de Pago Múltiple</CardTitle>
              <CardDescription>
                Prueba el procesamiento de pagos con múltiples métodos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <MultiPaymentProcessor
                totalAmount={demoAmount}
                customerId="DEMO-CUSTOMER"
                orderId={`DEMO-${Date.now()}`}
                onPaymentComplete={(payment) => {
                  setCompletedPayments(prev => [payment, ...prev]);
                  setSelectedTab("history");
                  toast({
                    title: "Demo completado",
                    description: `Pago de $${payment.totalAmount.toFixed(2)} procesado exitosamente`
                  });
                }}
                onPaymentCancel={() => setSelectedTab("overview")}
                availableMethods={demoPaymentMethods}
                creditAccount={demoCreditAccount}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="history" className="space-y-6">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Receipt className="w-5 h-5 mr-2" />
                Historial de Pagos Demo
              </CardTitle>
              <CardDescription>
                Pagos procesados en esta sesión de demostración
              </CardDescription>
            </CardHeader>
            <CardContent>
              {completedPayments.length === 0 ? (
                <div className="text-center py-12">
                  <Receipt className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No hay pagos procesados</h3>
                  <p className="text-muted-foreground mb-6">
                    Procesa un pago demo para ver el historial aquí
                  </p>
                  <Button
                    onClick={() => setSelectedTab("multi-payment")}
                    className="gradient-primary"
                  >
                    <Split className="w-4 h-4 mr-2" />
                    Procesar Pago Demo
                  </Button>
                </div>
              ) : (
                <div className="space-y-4">
                  {completedPayments.map((payment) => (
                    <Card key={payment.id} className="glass border-l-4 border-l-pos-success">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">Pago #{payment.id.slice(-6)}</div>
                            <div className="text-sm text-muted-foreground">
                              {payment.splits.length} método{payment.splits.length > 1 ? 's' : ''} • 
                              {payment.createdAt.toLocaleString('es-MX')}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-lg">${payment.totalAmount.toFixed(2)}</div>
                            <Badge className="bg-pos-success text-white">
                              Completado
                            </Badge>
                          </div>
                        </div>
                        <div className="mt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedPayment(payment)}
                            className="glass"
                          >
                            <Receipt className="w-4 h-4 mr-1" />
                            Ver Detalles
                          </Button>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Dialog para mostrar detalles */}
          {selectedPayment && (
            <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
              <div className="bg-background rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
                <div className="p-6">
                  <div className="flex items-center justify-between mb-4">
                    <h2 className="text-lg font-semibold">Detalles del Pago Demo</h2>
                    <Button
                      variant="ghost"
                      onClick={() => setSelectedPayment(null)}
                    >
                      ✕
                    </Button>
                  </div>
                  <MixedPaymentDetails
                    payment={selectedPayment}
                    paymentMethods={demoPaymentMethods}
                  />
                </div>
              </div>
            </div>
          )}
        </TabsContent>

        <TabsContent value="credits" className="space-y-6">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Demo de Gestión de Créditos</CardTitle>
              <CardDescription>
                Sistema completo de cuentas por cobrar y líneas de crédito
              </CardDescription>
            </CardHeader>
            <CardContent>
              <CreditManagement
                onAccountCreated={(account) => {
                  toast({
                    title: "Cuenta demo creada",
                    description: `Nueva cuenta para ${account.customerName}`
                  });
                }}
                onPaymentMade={(transaction) => {
                  toast({
                    title: "Transacción demo",
                    description: `${transaction.type === 'payment' ? 'Pago' : 'Cargo'} por $${Math.abs(transaction.amount).toFixed(2)}`
                  });
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="methods" className="space-y-6">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Métodos de Pago Configurados</CardTitle>
              <CardDescription>
                Configuración y estado de los métodos de pago disponibles
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4">
                {demoPaymentMethods.map((method) => (
                  <Card key={method.id} className="glass border-l-4 border-l-pos-primary">
                    <CardContent className="p-4">
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-4">
                          <div className="p-3 rounded-lg glass">
                            {method.icon}
                          </div>
                          <div>
                            <div className="font-medium text-lg">{method.name}</div>
                            <div className="text-sm text-muted-foreground">
                              {method.description}
                            </div>
                            <div className="flex items-center space-x-4 mt-1">
                              <span className="text-xs">
                                Comisión: {method.fee > 0 ? `${(method.fee * 100).toFixed(1)}%` : 'Gratis'}
                              </span>
                              {method.processingTime && (
                                <span className="text-xs">
                                  Tiempo: {method.processingTime}min
                                </span>
                              )}
                              {method.maxAmount && (
                                <span className="text-xs">
                                  Máximo: ${method.maxAmount.toLocaleString()}
                                </span>
                              )}
                            </div>
                          </div>
                        </div>
                        <div className="text-right">
                          <Badge variant={method.enabled ? "default" : "secondary"}>
                            {method.enabled ? "Activo" : "Inactivo"}
                          </Badge>
                          {method.requiresApproval && (
                            <div className="text-xs text-muted-foreground mt-1">
                              Requiere aprobación
                            </div>
                          )}
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Footer */}
      <Card className="glass">
        <CardContent className="p-6 text-center">
          <h3 className="font-semibold mb-2">Sistema de Pagos Múltiples</h3>
          <p className="text-sm text-muted-foreground">
            Implementación completa con soporte para múltiples métodos de pago, 
            pagos mixtos, gestión de créditos y seguimiento detallado de transacciones.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
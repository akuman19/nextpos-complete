import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  CreditCard,
  Banknote,
  Smartphone,
  Calculator,
  Clock,
  CheckCircle,
  XCircle,
  AlertCircle,
  RefreshCw,
  DollarSign,
  Percent,
  Calendar,
  Receipt,
  QrCode,
  Building2,
  Split,
  TrendingUp,
  Wallet,
  Settings as SettingsIcon
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { MultiPaymentProcessor } from "./MultiPaymentProcessor";
import { MixedPaymentDetails } from "./MixedPaymentDetails";
import { CreditManagement } from "./CreditManagement";
import { 
  PaymentMethod, 
  MixedPayment, 
  PaymentSplit, 
  PaymentMethodType,
  CreditAccount
} from "@/types/payment";

interface Payment {
  id: string;
  transactionId: string;
  amount: number;
  method: "single" | "mixed";
  methodDetails?: PaymentMethodType | PaymentSplit[];
  status: "completed" | "pending" | "failed" | "refunded" | "partial";
  customerId?: string;
  customerName?: string;
  timestamp: Date;
  splits?: PaymentSplit[];
  totalFees?: number;
  details?: {
    cardLast4?: string;
    digitalProvider?: string;
    cashReceived?: number;
    change?: number;
    authCode?: string;
    mixedPaymentId?: string;
  };
}

const defaultPaymentMethods: PaymentMethod[] = [
  { 
    id: "cash", 
    name: "Efectivo", 
    type: "cash", 
    icon: <Banknote className="w-4 h-4" />, 
    enabled: true, 
    fee: 0,
    description: "Pago en efectivo directo"
  },
  { 
    id: "card", 
    name: "Tarjetas", 
    type: "card", 
    icon: <CreditCard className="w-4 h-4" />, 
    enabled: true, 
    fee: 0.029,
    description: "Tarjetas de crédito y débito",
    processingTime: 2,
    maxAmount: 50000
  },
  { 
    id: "qr_payment", 
    name: "Código QR", 
    type: "qr", 
    icon: <QrCode className="w-4 h-4" />, 
    enabled: true, 
    fee: 0.015,
    description: "Pagos mediante código QR"
  },
  { 
    id: "bank_transfer", 
    name: "Transferencia", 
    type: "transfer", 
    icon: <Building2 className="w-4 h-4" />, 
    enabled: true, 
    fee: 0.01,
    description: "Transferencia bancaria",
    processingTime: 5,
    requiresApproval: true
  },
  { 
    id: "store_credit", 
    name: "Crédito Tienda", 
    type: "credit", 
    icon: <Clock className="w-4 h-4" />, 
    enabled: true, 
    fee: 0,
    description: "Cuenta por cobrar de la tienda"
  }
];

interface PaymentMethodLegacy {
  id: string;
  name: string;
  type: "cash" | "card" | "digital" | "crypto";
  icon: any;
  enabled: boolean;
  fee: number;
}

const paymentMethods: PaymentMethodLegacy[] = [
  { id: "cash", name: "Efectivo", type: "cash", icon: Banknote, enabled: true, fee: 0 },
  { id: "card", name: "Tarjeta", type: "card", icon: CreditCard, enabled: true, fee: 2.9 },
  { id: "apple_pay", name: "Apple Pay", type: "digital", icon: Smartphone, enabled: true, fee: 2.5 },
  { id: "google_pay", name: "Google Pay", type: "digital", icon: Smartphone, enabled: true, fee: 2.5 },
  { id: "paypal", name: "PayPal", type: "digital", icon: Smartphone, enabled: true, fee: 3.4 },
  { id: "bitcoin", name: "Bitcoin", type: "crypto", icon: DollarSign, enabled: false, fee: 1.0 },
];

const mockPayments: Payment[] = [
  {
    id: "1",
    transactionId: "TXN-001",
    amount: 245.50,
    method: "single",
    methodDetails: "card" as PaymentMethodType,
    status: "completed",
    customerName: "Ana García",
    timestamp: new Date("2024-01-15T10:30:00"),
    details: { cardLast4: "4567", authCode: "ABC123" },
  },
  {
    id: "2",
    transactionId: "TXN-002",
    amount: 89.99,
    method: "single",
    methodDetails: "cash" as PaymentMethodType,
    status: "completed",
    customerName: "Carlos López",
    timestamp: new Date("2024-01-15T10:15:00"),
    details: { cashReceived: 100, change: 10.01 },
  },
  {
    id: "3",
    transactionId: "TXN-003",
    amount: 156.75,
    method: "single",
    methodDetails: "qr" as PaymentMethodType,
    status: "pending",
    customerName: "María Rodríguez",
    timestamp: new Date("2024-01-15T09:45:00"),
    details: { digitalProvider: "Apple Pay" },
  },
];

export function PaymentsModule() {
  const [payments, setPayments] = useState<Payment[]>(mockPayments);
  const [mixedPayments, setMixedPayments] = useState<MixedPayment[]>([]);
  const [selectedAmount, setSelectedAmount] = useState<number>(0);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [activePaymentMethod, setActivePaymentMethod] = useState<string>("");
  const [showMultiPayment, setShowMultiPayment] = useState(false);
  const [selectedTab, setSelectedTab] = useState("terminal");
  const [selectedMixedPayment, setSelectedMixedPayment] = useState<MixedPayment | null>(null);
  const { toast } = useToast();

  const totalToday = payments
    .filter(p => p.timestamp.toDateString() === new Date().toDateString() && p.status === "completed")
    .reduce((sum, p) => sum + p.amount, 0);

  const completedPayments = payments.filter(p => p.status === "completed").length;
  const pendingPayments = payments.filter(p => p.status === "pending").length;
  const failedPayments = payments.filter(p => p.status === "failed").length;
  const mixedPaymentsCount = mixedPayments.filter(p => p.status === "completed").length;

  const processMultiPayment = (payment: MixedPayment) => {
    const newPayment: Payment = {
      id: Date.now().toString(),
      transactionId: payment.id,
      amount: payment.totalAmount,
      method: "mixed",
      status: payment.status === "completed" ? "completed" : "pending",
      timestamp: payment.completedAt || payment.createdAt,
      customerId: payment.customerId,
      splits: payment.splits,
      totalFees: payment.splits.reduce((sum, split) => {
        const method = defaultPaymentMethods.find(m => m.id === split.paymentMethodId);
        return sum + (split.amount * (method?.fee || 0));
      }, 0),
      details: {
        mixedPaymentId: payment.id
      }
    };

    setPayments([newPayment, ...payments]);
    setMixedPayments([payment, ...mixedPayments]);
    setSelectedAmount(0);
    setShowMultiPayment(false);
  };

  const processPayment = async (method: string, amount: number) => {
    setIsProcessingPayment(true);
    
    // Simular procesamiento
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const newPayment: Payment = {
      id: Date.now().toString(),
      transactionId: `TXN-${String(Date.now()).slice(-6)}`,
      amount,
      method: "single",
      methodDetails: method as PaymentMethodType,
      status: Math.random() > 0.1 ? "completed" : "failed",
      timestamp: new Date(),
      details: method === "cash" ? {
        cashReceived: amount,
        change: 0
      } : {
        authCode: Math.random().toString(36).substring(2, 8).toUpperCase()
      }
    };

    setPayments([newPayment, ...payments]);
    setIsProcessingPayment(false);
    
    if (newPayment.status === "completed") {
      toast({
        title: "Pago procesado",
        description: `Transacción ${newPayment.transactionId} completada exitosamente.`,
      });
    } else {
      toast({
        title: "Error en el pago",
        description: "La transacción no pudo ser procesada.",
        variant: "destructive",
      });
    }
    
    setSelectedAmount(0);
    setActivePaymentMethod("");
  };

  const CashCalculator = ({ onPayment }: { onPayment: (amount: number, received: number) => void }) => {
    const [cashReceived, setCashReceived] = useState<number>(0);
    const change = cashReceived - selectedAmount;

    return (
      <div className="space-y-4">
        <div className="grid grid-cols-3 gap-2">
          {[5, 10, 20, 50, 100, 200, 500, 1000].map((denomination) => (
            <Button
              key={denomination}
              variant="outline"
              onClick={() => setCashReceived(cashReceived + denomination)}
              className="glass"
            >
              ${denomination}
            </Button>
          ))}
        </div>
        
        <div className="space-y-2">
          <Label>Efectivo recibido</Label>
          <Input
            type="number"
            step="0.01"
            value={cashReceived}
            onChange={(e) => setCashReceived(parseFloat(e.target.value) || 0)}
            className="text-lg font-bold text-center"
          />
        </div>
        
        {cashReceived > 0 && (
          <div className="p-4 rounded-lg glass">
            <div className="flex justify-between items-center mb-2">
              <span>Total a pagar:</span>
              <span className="font-bold">${selectedAmount.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center mb-2">
              <span>Efectivo recibido:</span>
              <span className="font-bold">${cashReceived.toFixed(2)}</span>
            </div>
            <div className="flex justify-between items-center text-lg font-bold">
              <span>Cambio:</span>
              <span className={change >= 0 ? "text-pos-success" : "text-pos-danger"}>
                ${Math.abs(change).toFixed(2)}
              </span>
            </div>
          </div>
        )}
        
        <Button
          className="w-full gradient-primary"
          disabled={change < 0}
          onClick={() => onPayment(selectedAmount, cashReceived)}
        >
          Procesar Pago en Efectivo
        </Button>
      </div>
    );
  };

  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Pagos</h1>
          <p className="text-muted-foreground">
            Procesa pagos y administra métodos de pago
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant="outline" className="glass">
            <Clock className="w-4 h-4 mr-1" />
            Terminal Activa
          </Badge>
        </div>
      </div>

      {/* Stats */}
      <div className="grid gap-6 md:grid-cols-5">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ventas de Hoy</CardTitle>
            <DollarSign className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalToday.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {completedPayments} transacciones
            </p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completados</CardTitle>
            <CheckCircle className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-success">{completedPayments}</div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Mixtos</CardTitle>
            <Split className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-info">{mixedPaymentsCount}</div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pendientes</CardTitle>
            <Clock className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-warning">{pendingPayments}</div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Fallidos</CardTitle>
            <XCircle className="h-4 w-4 text-pos-danger" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-danger">{failedPayments}</div>
          </CardContent>
        </Card>
      </div>

      <Tabs value={selectedTab} onValueChange={setSelectedTab} className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="terminal">Terminal de Pagos</TabsTrigger>
          <TabsTrigger value="mixed-payments">Pagos Mixtos</TabsTrigger>
          <TabsTrigger value="credit-management">Gestión de Créditos</TabsTrigger>
          <TabsTrigger value="reports">Reportes</TabsTrigger>
        </TabsList>

        <TabsContent value="terminal" className="space-y-6">
          <div className="grid gap-6 lg:grid-cols-3">
            {/* Payment Terminal */}
            <div className="lg:col-span-2 space-y-6">
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Calculator className="w-5 h-5 mr-2" />
                    Terminal de Pagos Múltiples
                  </CardTitle>
                  <CardDescription>
                    Procesa pagos simples o mixtos con múltiples métodos
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-6">
                  {/* Amount Input */}
                  <div>
                    <Label htmlFor="amount" className="text-lg">Monto a Cobrar</Label>
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      value={selectedAmount}
                      onChange={(e) => setSelectedAmount(parseFloat(e.target.value) || 0)}
                      className="text-2xl font-bold text-center h-16 glass"
                      placeholder="$0.00"
                    />
                  </div>

                  {/* Quick Amount Buttons */}
                  <div className="grid grid-cols-4 gap-2">
                    {[10, 25, 50, 100].map((amount) => (
                      <Button
                        key={amount}
                        variant="outline"
                        onClick={() => setSelectedAmount(amount)}
                        className="glass"
                      >
                        ${amount}
                      </Button>
                    ))}
                  </div>

                  {/* Payment Options */}
                  {selectedAmount > 0 && (
                    <div className="space-y-4">
                      <Label className="text-lg">Opciones de Pago</Label>
                      
                      <div className="grid grid-cols-1 gap-4">
                        {/* Single Payment */}
                        <Card className="glass border-pos-success">
                          <CardHeader>
                            <CardTitle className="text-base flex items-center">
                              <CreditCard className="w-4 h-4 mr-2" />
                              Pago Simple
                            </CardTitle>
                            <CardDescription>Un solo método de pago</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <div className="grid grid-cols-2 gap-2">
                              {paymentMethods.filter(m => m.enabled).slice(0, 4).map((method) => {
                                const Icon = method.icon;
                                return (
                                  <Dialog key={method.id}>
                                    <DialogTrigger asChild>
                                      <Button
                                        variant="outline"
                                        className="h-16 glass hover:gradient-primary hover:text-primary-foreground"
                                        onClick={() => setActivePaymentMethod(method.id)}
                                      >
                                        <div className="text-center">
                                          <Icon className="w-6 h-6 mx-auto mb-1" />
                                          <div className="text-xs font-medium">{method.name}</div>
                                        </div>
                                      </Button>
                                    </DialogTrigger>
                                    
                                    <DialogContent className="glass max-w-md">
                                      <DialogHeader>
                                        <DialogTitle className="flex items-center">
                                          <Icon className="w-5 h-5 mr-2" />
                                          Pago con {method.name}
                                        </DialogTitle>
                                        <DialogDescription>
                                          Monto: ${selectedAmount.toFixed(2)}
                                          {method.fee > 0 && (
                                            <div className="text-pos-warning">
                                              Comisión: ${(selectedAmount * method.fee / 100).toFixed(2)} ({method.fee}%)
                                            </div>
                                          )}
                                        </DialogDescription>
                                      </DialogHeader>
                                      
                                      {method.type === "cash" ? (
                                        <CashCalculator onPayment={(amount, received) => {
                                          processPayment(method.id, amount);
                                        }} />
                                      ) : (
                                        <div className="space-y-4">
                                          <div className="p-6 text-center glass rounded-lg">
                                            {isProcessingPayment ? (
                                              <div className="space-y-4">
                                                <RefreshCw className="w-12 h-12 mx-auto animate-spin text-pos-primary" />
                                                <p>Procesando pago...</p>
                                              </div>
                                            ) : (
                                              <div className="space-y-4">
                                                <Icon className="w-12 h-12 mx-auto text-pos-primary" />
                                                <p className="text-lg font-bold">
                                                  ${(selectedAmount + (selectedAmount * method.fee / 100)).toFixed(2)}
                                                </p>
                                                <p className="text-sm text-muted-foreground">
                                                  {method.type === "card" && "Inserta o desliza la tarjeta"}
                                                  {method.type === "digital" && "Acerca el dispositivo al lector"}
                                                  {method.type === "crypto" && "Escanea el código QR"}
                                                </p>
                                              </div>
                                            )}
                                          </div>
                                          
                                          <Button
                                            className="w-full gradient-primary"
                                            onClick={() => processPayment(method.id, selectedAmount)}
                                            disabled={isProcessingPayment}
                                          >
                                            {isProcessingPayment ? "Procesando..." : "Confirmar Pago"}
                                          </Button>
                                        </div>
                                      )}
                                    </DialogContent>
                                  </Dialog>
                                );
                              })}
                            </div>
                          </CardContent>
                        </Card>

                        {/* Mixed Payment */}
                        <Card className="glass border-pos-info">
                          <CardHeader>
                            <CardTitle className="text-base flex items-center">
                              <Split className="w-4 h-4 mr-2" />
                              Pago Mixto
                            </CardTitle>
                            <CardDescription>Combina múltiples métodos de pago</CardDescription>
                          </CardHeader>
                          <CardContent>
                            <Dialog open={showMultiPayment} onOpenChange={setShowMultiPayment}>
                              <DialogTrigger asChild>
                                <Button className="w-full gradient-secondary">
                                  <Split className="w-4 h-4 mr-2" />
                                  Configurar Pago Mixto
                                </Button>
                              </DialogTrigger>
                              <DialogContent className="glass max-w-4xl max-h-[90vh] overflow-y-auto">
                                <DialogHeader>
                                  <DialogTitle>Pago Mixto - Múltiples Métodos</DialogTitle>
                                  <DialogDescription>
                                    Divide el pago de ${selectedAmount.toFixed(2)} entre diferentes métodos
                                  </DialogDescription>
                                </DialogHeader>
                                <MultiPaymentProcessor
                                  totalAmount={selectedAmount}
                                  onPaymentComplete={processMultiPayment}
                                  onPaymentCancel={() => setShowMultiPayment(false)}
                                  availableMethods={defaultPaymentMethods}
                                />
                              </DialogContent>
                            </Dialog>
                          </CardContent>
                        </Card>
                      </div>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Payment Methods Configuration */}
            <div className="space-y-6">
              <Card className="glass">
                <CardHeader>
                  <CardTitle>Métodos Disponibles</CardTitle>
                  <CardDescription>Configurar métodos de pago</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {defaultPaymentMethods.map((method) => (
                      <div key={method.id} className="flex items-center justify-between p-3 rounded-lg glass">
                        <div className="flex items-center space-x-3">
                          {method.icon}
                          <div>
                            <div className="font-medium">{method.name}</div>
                            <div className="text-xs text-muted-foreground">
                              {method.fee > 0 ? `${(method.fee * 100).toFixed(1)}% comisión` : "Sin comisión"}
                            </div>
                          </div>
                        </div>
                        <Badge variant={method.enabled ? "default" : "secondary"}>
                          {method.enabled ? "Activo" : "Inactivo"}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card className="glass">
                <CardHeader>
                  <CardTitle>Resumen del Día</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span>Efectivo:</span>
                      <span className="font-medium">
                        ${payments.filter(p => p.methodDetails === "cash" && p.status === "completed")
                          .reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tarjetas:</span>
                      <span className="font-medium">
                        ${payments.filter(p => p.methodDetails === "card" && p.status === "completed")
                          .reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Mixtos:</span>
                      <span className="font-medium">
                        ${payments.filter(p => p.method === "mixed" && p.status === "completed")
                          .reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                      </span>
                    </div>
                    <div className="border-t pt-2 flex justify-between font-bold">
                      <span>Total:</span>
                      <span className="text-pos-success">${totalToday.toFixed(2)}</span>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="mixed-payments" className="space-y-6">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Split className="w-5 h-5 mr-2" />
                Historial de Pagos Mixtos
              </CardTitle>
              <CardDescription>
                Pagos realizados con múltiples métodos
              </CardDescription>
            </CardHeader>
            <CardContent>
              {mixedPayments.length === 0 ? (
                <div className="text-center py-12">
                  <Split className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                  <h3 className="text-lg font-semibold mb-2">No hay pagos mixtos</h3>
                  <p className="text-muted-foreground">
                    Los pagos mixtos aparecerán aquí cuando se procesen
                  </p>
                </div>
              ) : (
                <div className="space-y-4">
                  {mixedPayments.map((payment) => (
                    <Card key={payment.id} className="glass border-l-4 border-l-pos-info">
                      <CardContent className="p-4">
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">Pago #{payment.id}</div>
                            <div className="text-sm text-muted-foreground">
                              {payment.splits.length} métodos • {payment.createdAt.toLocaleString('es-MX')}
                            </div>
                          </div>
                          <div className="text-right">
                            <div className="font-bold text-lg">${payment.totalAmount.toFixed(2)}</div>
                            <Badge variant={payment.status === 'completed' ? 'default' : 'secondary'}>
                              {payment.status === 'completed' ? 'Completado' : 'Pendiente'}
                            </Badge>
                          </div>
                        </div>
                        <div className="mt-3">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => setSelectedMixedPayment(payment)}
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

          {/* Dialog para mostrar detalles del pago mixto */}
          {selectedMixedPayment && (
            <Dialog open={!!selectedMixedPayment} onOpenChange={() => setSelectedMixedPayment(null)}>
              <DialogContent className="glass max-w-4xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>Detalles del Pago Mixto</DialogTitle>
                  <DialogDescription>
                    Información completa del pago #{selectedMixedPayment.id}
                  </DialogDescription>
                </DialogHeader>
                <MixedPaymentDetails
                  payment={selectedMixedPayment}
                  paymentMethods={defaultPaymentMethods}
                />
              </DialogContent>
            </Dialog>
          )}
        </TabsContent>

        <TabsContent value="credit-management" className="space-y-6">
          <CreditManagement
            onAccountCreated={(account) => {
              toast({
                title: "Cuenta de crédito creada",
                description: `Nueva cuenta para ${account.customerName}`
              });
            }}
            onPaymentMade={(transaction) => {
              toast({
                title: "Pago de crédito procesado",
                description: `Pago de $${Math.abs(transaction.amount).toFixed(2)} registrado`
              });
            }}
          />
        </TabsContent>

        <TabsContent value="reports" className="space-y-6">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center">
                <TrendingUp className="w-5 h-5 mr-2" />
                Reportes de Pagos
              </CardTitle>
              <CardDescription>Análisis y estadísticas de pagos</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-12">
                <TrendingUp className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">Reportes Avanzados</h3>
                <p className="text-muted-foreground mb-6">
                  Funcionalidad de reportes en desarrollo
                </p>
                <Button variant="outline" className="glass">
                  <SettingsIcon className="w-4 h-4 mr-2" />
                  Configurar Reportes
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Recent Transactions */}
      <Card className="glass">
        <CardHeader>
          <CardTitle>Transacciones Recientes</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {payments.slice(0, 10).map((payment) => (
              <div key={payment.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/50 transition-colors">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 rounded-full bg-pos-success" />
                  <div>
                    <div className="font-medium">{payment.transactionId}</div>
                    <div className="text-sm text-muted-foreground">
                      {payment.customerName || "Cliente anónimo"} • {payment.timestamp.toLocaleTimeString()}
                    </div>
                  </div>
                </div>
                <div className="text-right">
                  <div className="font-bold">${payment.amount}</div>
                  <Badge variant={
                    payment.status === "completed" ? "default" :
                    payment.status === "pending" ? "secondary" : "destructive"
                  }>
                    {payment.status === "completed" ? "Completado" :
                     payment.status === "pending" ? "Pendiente" : "Fallido"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
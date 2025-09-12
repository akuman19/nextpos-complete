import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Payment {
  id: string;
  transactionId: string;
  amount: number;
  method: "cash" | "card" | "digital" | "crypto" | "mixed";
  status: "completed" | "pending" | "failed" | "refunded";
  customerId?: string;
  customerName?: string;
  timestamp: Date;
  details?: {
    cardLast4?: string;
    digitalProvider?: string;
    cashReceived?: number;
    change?: number;
    authCode?: string;
  };
}

interface PaymentMethod {
  id: string;
  name: string;
  type: "cash" | "card" | "digital" | "crypto";
  icon: any;
  enabled: boolean;
  fee: number;
}

const paymentMethods: PaymentMethod[] = [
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
    method: "card",
    status: "completed",
    customerName: "Ana García",
    timestamp: new Date("2024-01-15T10:30:00"),
    details: { cardLast4: "4567", authCode: "ABC123" },
  },
  {
    id: "2",
    transactionId: "TXN-002",
    amount: 89.99,
    method: "cash",
    status: "completed",
    customerName: "Carlos López",
    timestamp: new Date("2024-01-15T10:15:00"),
    details: { cashReceived: 100, change: 10.01 },
  },
  {
    id: "3",
    transactionId: "TXN-003",
    amount: 156.75,
    method: "digital",
    status: "pending",
    customerName: "María Rodríguez",
    timestamp: new Date("2024-01-15T09:45:00"),
    details: { digitalProvider: "Apple Pay" },
  },
];

export function PaymentsModule() {
  const [payments, setPayments] = useState<Payment[]>(mockPayments);
  const [selectedAmount, setSelectedAmount] = useState<number>(0);
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);
  const [activePaymentMethod, setActivePaymentMethod] = useState<string>("");
  const { toast } = useToast();

  const totalToday = payments
    .filter(p => p.timestamp.toDateString() === new Date().toDateString() && p.status === "completed")
    .reduce((sum, p) => sum + p.amount, 0);

  const completedPayments = payments.filter(p => p.status === "completed").length;
  const pendingPayments = payments.filter(p => p.status === "pending").length;
  const failedPayments = payments.filter(p => p.status === "failed").length;

  const processPayment = async (method: string, amount: number) => {
    setIsProcessingPayment(true);
    
    // Simular procesamiento
    await new Promise(resolve => setTimeout(resolve, 2000));
    
    const newPayment: Payment = {
      id: Date.now().toString(),
      transactionId: `TXN-${String(Date.now()).slice(-6)}`,
      amount,
      method: method as any,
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
      <div className="grid gap-6 md:grid-cols-4">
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

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Payment Terminal */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Calculator className="w-5 h-5 mr-2" />
                Terminal de Pagos
              </CardTitle>
              <CardDescription>
                Procesa pagos utilizando múltiples métodos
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

              {/* Payment Methods */}
              {selectedAmount > 0 && (
                <div className="space-y-4">
                  <Label className="text-lg">Método de Pago</Label>
                  <div className="grid grid-cols-2 gap-4">
                    {paymentMethods.filter(m => m.enabled).map((method) => {
                      const Icon = method.icon;
                      return (
                        <Dialog key={method.id}>
                          <DialogTrigger asChild>
                            <Button
                              variant="outline"
                              className="h-20 glass hover:gradient-primary hover:text-primary-foreground"
                              onClick={() => setActivePaymentMethod(method.id)}
                            >
                              <div className="text-center">
                                <Icon className="w-8 h-8 mx-auto mb-2" />
                                <div className="font-medium">{method.name}</div>
                                {method.fee > 0 && (
                                  <div className="text-xs text-muted-foreground">
                                    +{method.fee}% comisión
                                  </div>
                                )}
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
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Payment Methods Configuration */}
        <div className="space-y-6">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Métodos de Pago</CardTitle>
              <CardDescription>Configurar métodos disponibles</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-3">
                {paymentMethods.map((method) => {
                  const Icon = method.icon;
                  return (
                    <div key={method.id} className="flex items-center justify-between p-3 rounded-lg glass">
                      <div className="flex items-center space-x-3">
                        <Icon className="w-5 h-5" />
                        <div>
                          <div className="font-medium">{method.name}</div>
                          <div className="text-xs text-muted-foreground">
                            {method.fee > 0 ? `${method.fee}% comisión` : "Sin comisión"}
                          </div>
                        </div>
                      </div>
                      <Badge variant={method.enabled ? "default" : "secondary"}>
                        {method.enabled ? "Activo" : "Inactivo"}
                      </Badge>
                    </div>
                  );
                })}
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
                    ${payments.filter(p => p.method === "cash" && p.status === "completed")
                      .reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Tarjetas:</span>
                  <span className="font-medium">
                    ${payments.filter(p => p.method === "card" && p.status === "completed")
                      .reduce((sum, p) => sum + p.amount, 0).toFixed(2)}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span>Digital:</span>
                  <span className="font-medium">
                    ${payments.filter(p => p.method === "digital" && p.status === "completed")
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
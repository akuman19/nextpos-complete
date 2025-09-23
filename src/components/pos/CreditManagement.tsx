import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Separator } from "@/components/ui/separator";
import { Progress } from "@/components/ui/progress";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { useToast } from "@/hooks/use-toast";
import {
  Clock,
  DollarSign,
  AlertCircle,
  CheckCircle,
  Calendar,
  User,
  CreditCard,
  TrendingUp,
  TrendingDown,
  Plus,
  Minus,
  RefreshCw,
  Receipt,
  FileText,
  Search,
  Filter,
  Download,
  Send,
  Bell,
  Settings,
  Calculator,
  Banknote,
  Building2,
  Phone,
  Mail
} from "lucide-react";
import { 
  CreditAccount, 
  CreditTransaction, 
  TransactionType, 
  CreditAccountStatus 
} from "@/types/payment";

interface CreditManagementProps {
  customerId?: string;
  onAccountCreated?: (account: CreditAccount) => void;
  onPaymentMade?: (transaction: CreditTransaction) => void;
  className?: string;
}

interface AccountFormData {
  customerId: string;
  customerName: string;
  creditLimit: number;
  interestRate: number;
  notes?: string;
}

interface TransactionFormData {
  accountId: string;
  type: TransactionType;
  amount: number;
  description: string;
  dueDate?: Date;
}

const mockCreditAccounts: CreditAccount[] = [
  {
    id: "CRED-001",
    customerId: "CUST-001",
    customerName: "Juan Pérez García",
    creditLimit: 5000,
    currentBalance: 1250.75,
    availableCredit: 3749.25,
    dueDate: new Date("2024-02-15"),
    interestRate: 2.5,
    status: 'active',
    createdAt: new Date("2023-12-01"),
    lastTransactionAt: new Date("2024-01-10")
  },
  {
    id: "CRED-002",
    customerId: "CUST-002",
    customerName: "Empresa ABC S.A. de C.V.",
    creditLimit: 25000,
    currentBalance: 8750.50,
    availableCredit: 16249.50,
    dueDate: new Date("2024-02-20"),
    interestRate: 1.8,
    status: 'active',
    createdAt: new Date("2023-11-15"),
    lastTransactionAt: new Date("2024-01-12")
  },
  {
    id: "CRED-003",
    customerId: "CUST-003",
    customerName: "María González López",
    creditLimit: 3000,
    currentBalance: 2850.00,
    availableCredit: 150.00,
    dueDate: new Date("2024-01-30"),
    interestRate: 3.0,
    status: 'suspended',
    createdAt: new Date("2023-10-20"),
    lastTransactionAt: new Date("2024-01-05")
  }
];

const mockTransactions: CreditTransaction[] = [
  {
    id: "TXN-001",
    accountId: "CRED-001",
    type: 'charge',
    amount: 450.75,
    balance: 1250.75,
    description: "Venta - Factura #INV-2024-001",
    orderId: "ORD-001",
    dueDate: new Date("2024-02-15"),
    createdAt: new Date("2024-01-10"),
    createdBy: "admin"
  },
  {
    id: "TXN-002",
    accountId: "CRED-001",
    type: 'payment',
    amount: -500.00,
    balance: 800.00,
    description: "Pago recibido - Transferencia bancaria",
    paymentId: "PAY-001",
    createdAt: new Date("2024-01-08"),
    createdBy: "admin"
  },
  {
    id: "TXN-003",
    accountId: "CRED-002",
    type: 'charge',
    amount: 1250.50,
    balance: 8750.50,
    description: "Venta mayorista - Pedido #PED-2024-005",
    orderId: "ORD-002",
    dueDate: new Date("2024-02-20"),
    createdAt: new Date("2024-01-12"),
    createdBy: "admin"
  }
];

export function CreditManagement({ 
  customerId, 
  onAccountCreated, 
  onPaymentMade, 
  className = "" 
}: CreditManagementProps) {
  const [accounts, setAccounts] = useState<CreditAccount[]>(mockCreditAccounts);
  const [transactions, setTransactions] = useState<CreditTransaction[]>(mockTransactions);
  const [selectedAccount, setSelectedAccount] = useState<CreditAccount | null>(null);
  const [showCreateDialog, setShowCreateDialog] = useState(false);
  const [showTransactionDialog, setShowTransactionDialog] = useState(false);
  const [accountForm, setAccountForm] = useState<Partial<AccountFormData>>({});
  const [transactionForm, setTransactionForm] = useState<Partial<TransactionFormData>>({});
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string | 'all'>('all');
  const [isProcessing, setIsProcessing] = useState(false);
  const { toast } = useToast();

  // Filtrar cuentas
  const filteredAccounts = accounts.filter(account => {
    const matchesSearch = account.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         account.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'all' || account.status === statusFilter;
    const matchesCustomer = !customerId || account.customerId === customerId;
    return matchesSearch && matchesStatus && matchesCustomer;
  });

  // Obtener transacciones de una cuenta
  const getAccountTransactions = (accountId: string) => {
    return transactions
      .filter(t => t.accountId === accountId)
      .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
  };

  // Crear nueva cuenta de crédito
  const createCreditAccount = async () => {
    if (!accountForm.customerName || !accountForm.creditLimit || accountForm.creditLimit <= 0) {
      toast({
        title: "Datos incompletos",
        description: "Complete todos los campos requeridos",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      const newAccount: CreditAccount = {
        id: `CRED-${Date.now().toString().slice(-6)}`,
        customerId: accountForm.customerId || `CUST-${Date.now()}`,
        customerName: accountForm.customerName,
        creditLimit: accountForm.creditLimit,
        currentBalance: 0,
        availableCredit: accountForm.creditLimit,
        interestRate: accountForm.interestRate || 2.5,
        status: 'active',
        createdAt: new Date(),
      };

      setAccounts([...accounts, newAccount]);
      setShowCreateDialog(false);
      setAccountForm({});
      
      if (onAccountCreated) {
        onAccountCreated(newAccount);
      }

      toast({
        title: "Cuenta creada",
        description: `Cuenta de crédito para ${newAccount.customerName} creada exitosamente`
      });

    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo crear la cuenta de crédito",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Procesar transacción
  const processTransaction = async () => {
    if (!transactionForm.accountId || !transactionForm.type || !transactionForm.amount || !transactionForm.description) {
      toast({
        title: "Datos incompletos",
        description: "Complete todos los campos requeridos",
        variant: "destructive"
      });
      return;
    }

    const account = accounts.find(a => a.id === transactionForm.accountId);
    if (!account) {
      toast({
        title: "Cuenta no encontrada",
        description: "La cuenta de crédito no existe",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      let transactionAmount = transactionForm.amount;
      if (transactionForm.type === 'payment') {
        transactionAmount = -Math.abs(transactionAmount);
      }

      const newBalance = account.currentBalance + transactionAmount;

      // Validaciones
      if (transactionForm.type === 'charge' && newBalance > account.creditLimit) {
        toast({
          title: "Límite de crédito excedido",
          description: `El monto excede el límite de crédito disponible`,
          variant: "destructive"
        });
        setIsProcessing(false);
        return;
      }

      if (transactionForm.type === 'payment' && newBalance < 0) {
        toast({
          title: "Pago excesivo",
          description: "El pago no puede ser mayor al balance actual",
          variant: "destructive"
        });
        setIsProcessing(false);
        return;
      }

      const newTransaction: CreditTransaction = {
        id: `TXN-${Date.now()}`,
        accountId: transactionForm.accountId,
        type: transactionForm.type,
        amount: transactionAmount,
        balance: newBalance,
        description: transactionForm.description,
        dueDate: transactionForm.dueDate,
        createdAt: new Date(),
        createdBy: "admin" // En una app real, sería el usuario actual
      };

      // Actualizar cuenta
      const updatedAccount: CreditAccount = {
        ...account,
        currentBalance: newBalance,
        availableCredit: account.creditLimit - newBalance,
        lastTransactionAt: new Date()
      };

      setAccounts(accounts.map(a => a.id === account.id ? updatedAccount : a));
      setTransactions([newTransaction, ...transactions]);
      setShowTransactionDialog(false);
      setTransactionForm({});

      if (onPaymentMade && transactionForm.type === 'payment') {
        onPaymentMade(newTransaction);
      }

      toast({
        title: "Transacción procesada",
        description: `${transactionForm.type === 'charge' ? 'Cargo' : 'Pago'} por $${Math.abs(transactionAmount).toFixed(2)} procesado`
      });

    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo procesar la transacción",
        variant: "destructive"
      });
    } finally {
      setIsProcessing(false);
    }
  };

  // Calcular estadísticas
  const totalCreditLimit = accounts.reduce((sum, acc) => sum + acc.creditLimit, 0);
  const totalBalance = accounts.reduce((sum, acc) => sum + acc.currentBalance, 0);
  const totalAvailable = accounts.reduce((sum, acc) => sum + acc.availableCredit, 0);
  const activeAccounts = accounts.filter(acc => acc.status === 'active').length;
  const overdueAccounts = accounts.filter(acc => 
    acc.dueDate && acc.dueDate < new Date() && acc.currentBalance > 0
  ).length;

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-pos-success';
      case 'suspended': return 'text-pos-warning';
      case 'closed': return 'text-muted-foreground';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return <Badge className="bg-pos-success text-white">Activa</Badge>;
      case 'suspended': return <Badge variant="secondary">Suspendida</Badge>;
      case 'closed': return <Badge variant="outline">Cerrada</Badge>;
      default: return <Badge variant="outline">{status}</Badge>;
    }
  };

  const getCreditUsageColor = (account: CreditAccount) => {
    const usage = (account.currentBalance / account.creditLimit) * 100;
    if (usage >= 90) return 'text-pos-danger';
    if (usage >= 70) return 'text-pos-warning';
    return 'text-pos-success';
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('es-MX', {
      style: 'currency',
      currency: 'MXN'
    }).format(amount);
  };

  return (
    <div className={`space-y-6 ${className}`}>
      {/* Estadísticas principales */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <DollarSign className="w-8 h-8 text-pos-success" />
              <div className="ml-3">
                <p className="text-pos-success font-semibold">{formatCurrency(totalCreditLimit)}</p>
                <p className="text-muted-foreground text-sm">Límite Total</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <TrendingUp className="w-8 h-8 text-pos-warning" />
              <div className="ml-3">
                <p className="text-pos-warning font-semibold">{formatCurrency(totalBalance)}</p>
                <p className="text-muted-foreground text-sm">Balance Total</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <TrendingDown className="w-8 h-8 text-pos-info" />
              <div className="ml-3">
                <p className="text-pos-info font-semibold">{formatCurrency(totalAvailable)}</p>
                <p className="text-muted-foreground text-sm">Disponible</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <CheckCircle className="w-8 h-8 text-pos-success" />
              <div className="ml-3">
                <p className="text-pos-success font-semibold">{activeAccounts}</p>
                <p className="text-muted-foreground text-sm">Cuentas Activas</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <AlertCircle className="w-8 h-8 text-pos-danger" />
              <div className="ml-3">
                <p className="text-pos-danger font-semibold">{overdueAccounts}</p>
                <p className="text-muted-foreground text-sm">Vencidas</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Herramientas y filtros */}
      <Card className="glass">
        <CardContent className="p-4">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex-1 min-w-64">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Buscar por nombre o ID de cuenta..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-10 glass"
                />
              </div>
            </div>
            
            <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
              <SelectTrigger className="w-48 glass">
                <SelectValue placeholder="Filtrar por estado" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos los estados</SelectItem>
                <SelectItem value="active">Activas</SelectItem>
                <SelectItem value="suspended">Suspendidas</SelectItem>
                <SelectItem value="closed">Cerradas</SelectItem>
              </SelectContent>
            </Select>

            <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
              <DialogTrigger asChild>
                <Button className="gradient-primary">
                  <Plus className="w-4 h-4 mr-2" />
                  Nueva Cuenta
                </Button>
              </DialogTrigger>
              <DialogContent className="glass max-w-md">
                <DialogHeader>
                  <DialogTitle>Nueva Cuenta de Crédito</DialogTitle>
                  <DialogDescription>
                    Crear una nueva cuenta de crédito para un cliente
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label>Nombre del Cliente *</Label>
                    <Input
                      placeholder="Nombre completo del cliente"
                      value={accountForm.customerName || ""}
                      onChange={(e) => setAccountForm({...accountForm, customerName: e.target.value})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Límite de Crédito *</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder="0.00"
                      value={accountForm.creditLimit || ""}
                      onChange={(e) => setAccountForm({...accountForm, creditLimit: parseFloat(e.target.value) || 0})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Tasa de Interés Mensual (%)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="2.5"
                      value={accountForm.interestRate || ""}
                      onChange={(e) => setAccountForm({...accountForm, interestRate: parseFloat(e.target.value) || 0})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Notas</Label>
                    <Textarea
                      placeholder="Notas adicionales sobre la cuenta..."
                      value={accountForm.notes || ""}
                      onChange={(e) => setAccountForm({...accountForm, notes: e.target.value})}
                      className="glass"
                      rows={3}
                    />
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button
                      variant="outline"
                      onClick={() => setShowCreateDialog(false)}
                      className="flex-1 glass"
                      disabled={isProcessing}
                    >
                      Cancelar
                    </Button>
                    <Button
                      onClick={createCreditAccount}
                      disabled={isProcessing || !accountForm.customerName || !accountForm.creditLimit}
                      className="flex-1 gradient-primary"
                    >
                      {isProcessing ? (
                        <>
                          <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                          Creando...
                        </>
                      ) : (
                        <>
                          <Plus className="w-4 h-4 mr-2" />
                          Crear Cuenta
                        </>
                      )}
                    </Button>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      {/* Lista de cuentas */}
      <div className="space-y-4">
        {filteredAccounts.map((account) => {
          const creditUsage = (account.currentBalance / account.creditLimit) * 100;
          const isOverdue = account.dueDate && account.dueDate < new Date() && account.currentBalance > 0;
          
          return (
            <Card key={account.id} className={`glass cursor-pointer hover:shadow-elevated transition-all ${isOverdue ? 'border-pos-danger' : ''}`}>
              <CardContent className="p-6">
                <div className="flex items-center justify-between">
                  <div className="flex-1">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <h3 className="font-semibold text-lg">{account.customerName}</h3>
                        <p className="text-sm text-muted-foreground">
                          ID: {account.id} • Creada: {account.createdAt.toLocaleDateString('es-MX')}
                        </p>
                      </div>
                      <div className="flex items-center space-x-2">
                        {isOverdue && <Badge variant="destructive">Vencida</Badge>}
                        {getStatusBadge(account.status)}
                      </div>
                    </div>

                    <div className="grid grid-cols-4 gap-4 mb-4">
                      <div>
                        <div className="text-sm text-muted-foreground">Límite</div>
                        <div className="font-bold text-pos-success">{formatCurrency(account.creditLimit)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Balance</div>
                        <div className={`font-bold ${getCreditUsageColor(account)}`}>
                          {formatCurrency(account.currentBalance)}
                        </div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Disponible</div>
                        <div className="font-bold text-pos-info">{formatCurrency(account.availableCredit)}</div>
                      </div>
                      <div>
                        <div className="text-sm text-muted-foreground">Vencimiento</div>
                        <div className={`font-bold ${isOverdue ? 'text-pos-danger' : 'text-muted-foreground'}`}>
                          {account.dueDate ? account.dueDate.toLocaleDateString('es-MX') : 'N/A'}
                        </div>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Uso del crédito</span>
                        <span>{creditUsage.toFixed(1)}%</span>
                      </div>
                      <Progress value={creditUsage} className="h-2" />
                    </div>
                  </div>

                  <div className="ml-6 flex flex-col space-y-2">
                    <Dialog>
                      <DialogTrigger asChild>
                        <Button variant="outline" size="sm" className="glass">
                          <Receipt className="w-4 h-4 mr-1" />
                          Ver Detalle
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="glass max-w-4xl">
                        <DialogHeader>
                          <DialogTitle>Detalle de Cuenta - {account.customerName}</DialogTitle>
                          <DialogDescription>
                            Información completa y transacciones de la cuenta
                          </DialogDescription>
                        </DialogHeader>
                        
                        <Tabs defaultValue="info" className="w-full">
                          <TabsList className="grid w-full grid-cols-2">
                            <TabsTrigger value="info">Información</TabsTrigger>
                            <TabsTrigger value="transactions">Transacciones</TabsTrigger>
                          </TabsList>
                          
                          <TabsContent value="info" className="space-y-4">
                            <div className="grid grid-cols-2 gap-6">
                              <Card className="glass">
                                <CardHeader>
                                  <CardTitle className="text-base">Información de la Cuenta</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                  <div className="flex justify-between">
                                    <span>ID de Cuenta:</span>
                                    <span className="font-mono">{account.id}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Cliente:</span>
                                    <span className="font-medium">{account.customerName}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Estado:</span>
                                    {getStatusBadge(account.status)}
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Tasa de Interés:</span>
                                    <span>{account.interestRate}% mensual</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Fecha de Creación:</span>
                                    <span>{account.createdAt.toLocaleDateString('es-MX')}</span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Última Transacción:</span>
                                    <span>{account.lastTransactionAt?.toLocaleDateString('es-MX') || 'N/A'}</span>
                                  </div>
                                </CardContent>
                              </Card>

                              <Card className="glass">
                                <CardHeader>
                                  <CardTitle className="text-base">Balance Financiero</CardTitle>
                                </CardHeader>
                                <CardContent className="space-y-3">
                                  <div className="flex justify-between">
                                    <span>Límite de Crédito:</span>
                                    <span className="font-bold text-pos-success">
                                      {formatCurrency(account.creditLimit)}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Balance Actual:</span>
                                    <span className={`font-bold ${getCreditUsageColor(account)}`}>
                                      {formatCurrency(account.currentBalance)}
                                    </span>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Crédito Disponible:</span>
                                    <span className="font-bold text-pos-info">
                                      {formatCurrency(account.availableCredit)}
                                    </span>
                                  </div>
                                  <Separator />
                                  <div className="flex justify-between">
                                    <span>Uso del Crédito:</span>
                                    <span className={`font-bold ${getCreditUsageColor(account)}`}>
                                      {creditUsage.toFixed(1)}%
                                    </span>
                                  </div>
                                  <Progress value={creditUsage} className="h-3" />
                                </CardContent>
                              </Card>
                            </div>
                          </TabsContent>
                          
                          <TabsContent value="transactions" className="space-y-4">
                            <div className="flex justify-between items-center">
                              <h3 className="text-lg font-semibold">Historial de Transacciones</h3>
                              <Dialog open={showTransactionDialog} onOpenChange={setShowTransactionDialog}>
                                <DialogTrigger asChild>
                                  <Button 
                                    size="sm" 
                                    className="gradient-primary"
                                    onClick={() => setTransactionForm({accountId: account.id})}
                                  >
                                    <Plus className="w-4 h-4 mr-1" />
                                    Nueva Transacción
                                  </Button>
                                </DialogTrigger>
                                <DialogContent className="glass">
                                  <DialogHeader>
                                    <DialogTitle>Nueva Transacción</DialogTitle>
                                    <DialogDescription>
                                      Agregar cargo o pago a la cuenta de {account.customerName}
                                    </DialogDescription>
                                  </DialogHeader>
                                  <div className="space-y-4">
                                    <div className="space-y-2">
                                      <Label>Tipo de Transacción</Label>
                                      <Select
                                        value={transactionForm.type || ""}
                                        onValueChange={(value: TransactionType) => setTransactionForm({...transactionForm, type: value})}
                                      >
                                        <SelectTrigger className="glass">
                                          <SelectValue placeholder="Seleccionar tipo" />
                                        </SelectTrigger>
                                        <SelectContent>
                                          <SelectItem value="charge">Cargo (Venta)</SelectItem>
                                          <SelectItem value="payment">Pago</SelectItem>
                                          <SelectItem value="adjustment">Ajuste</SelectItem>
                                          <SelectItem value="interest">Interés</SelectItem>
                                        </SelectContent>
                                      </Select>
                                    </div>
                                    
                                    <div className="space-y-2">
                                      <Label>Monto</Label>
                                      <Input
                                        type="number"
                                        step="0.01"
                                        placeholder="0.00"
                                        value={transactionForm.amount || ""}
                                        onChange={(e) => setTransactionForm({...transactionForm, amount: parseFloat(e.target.value) || 0})}
                                        className="glass"
                                      />
                                    </div>
                                    
                                    <div className="space-y-2">
                                      <Label>Descripción</Label>
                                      <Textarea
                                        placeholder="Descripción de la transacción..."
                                        value={transactionForm.description || ""}
                                        onChange={(e) => setTransactionForm({...transactionForm, description: e.target.value})}
                                        className="glass"
                                        rows={2}
                                      />
                                    </div>
                                    
                                    {transactionForm.type === 'charge' && (
                                      <div className="space-y-2">
                                        <Label>Fecha de Vencimiento</Label>
                                        <Input
                                          type="date"
                                          value={transactionForm.dueDate ? transactionForm.dueDate.toISOString().split('T')[0] : ""}
                                          onChange={(e) => setTransactionForm({...transactionForm, dueDate: e.target.value ? new Date(e.target.value) : undefined})}
                                          className="glass"
                                        />
                                      </div>
                                    )}
                                    
                                    <div className="flex space-x-2">
                                      <Button
                                        variant="outline"
                                        onClick={() => setShowTransactionDialog(false)}
                                        className="flex-1 glass"
                                        disabled={isProcessing}
                                      >
                                        Cancelar
                                      </Button>
                                      <Button
                                        onClick={processTransaction}
                                        disabled={isProcessing || !transactionForm.type || !transactionForm.amount || !transactionForm.description}
                                        className="flex-1 gradient-primary"
                                      >
                                        {isProcessing ? (
                                          <>
                                            <RefreshCw className="w-4 h-4 mr-2 animate-spin" />
                                            Procesando...
                                          </>
                                        ) : (
                                          "Procesar"
                                        )}
                                      </Button>
                                    </div>
                                  </div>
                                </DialogContent>
                              </Dialog>
                            </div>
                            
                            <ScrollArea className="h-96">
                              <div className="space-y-3">
                                {getAccountTransactions(account.id).map((transaction) => (
                                  <Card key={transaction.id} className="glass">
                                    <CardContent className="p-4">
                                      <div className="flex items-center justify-between">
                                        <div className="flex items-center space-x-3">
                                          <div className={`p-2 rounded-lg ${
                                            transaction.type === 'charge' ? 'bg-pos-danger/10' :
                                            transaction.type === 'payment' ? 'bg-pos-success/10' :
                                            'bg-pos-info/10'
                                          }`}>
                                            {transaction.type === 'charge' ? <TrendingUp className="w-4 h-4 text-pos-danger" /> :
                                             transaction.type === 'payment' ? <TrendingDown className="w-4 h-4 text-pos-success" /> :
                                             <Calculator className="w-4 h-4 text-pos-info" />}
                                          </div>
                                          <div>
                                            <div className="font-medium">{transaction.description}</div>
                                            <div className="text-sm text-muted-foreground">
                                              {transaction.createdAt.toLocaleString('es-MX')}
                                              {transaction.dueDate && ` • Vence: ${transaction.dueDate.toLocaleDateString('es-MX')}`}
                                            </div>
                                          </div>
                                        </div>
                                        <div className="text-right">
                                          <div className={`font-bold ${
                                            transaction.amount > 0 ? 'text-pos-danger' : 'text-pos-success'
                                          }`}>
                                            {transaction.amount > 0 ? '+' : ''}{formatCurrency(transaction.amount)}
                                          </div>
                                          <div className="text-sm text-muted-foreground">
                                            Balance: {formatCurrency(transaction.balance)}
                                          </div>
                                        </div>
                                      </div>
                                    </CardContent>
                                  </Card>
                                ))}
                              </div>
                            </ScrollArea>
                          </TabsContent>
                        </Tabs>
                      </DialogContent>
                    </Dialog>

                    <Button variant="outline" size="sm" className="glass">
                      <Calculator className="w-4 h-4 mr-1" />
                      Pago Rápido
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {filteredAccounts.length === 0 && (
        <Card className="glass">
          <CardContent className="p-12 text-center">
            <CreditCard className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
            <h3 className="text-lg font-semibold mb-2">No se encontraron cuentas</h3>
            <p className="text-muted-foreground mb-6">
              {searchQuery ? "No hay cuentas que coincidan con tu búsqueda" : "Aún no hay cuentas de crédito creadas"}
            </p>
            <Button 
              onClick={() => setShowCreateDialog(true)}
              className="gradient-primary"
            >
              <Plus className="w-4 h-4 mr-2" />
              Crear Primera Cuenta
            </Button>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
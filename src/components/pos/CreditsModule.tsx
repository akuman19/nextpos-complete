import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Textarea } from '../ui/textarea';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ScrollArea } from '../ui/scroll-area';
import { Alert, AlertDescription } from '../ui/alert';
import { useToast } from '@/hooks/use-toast';
import {
  Search,
  Plus,
  DollarSign,
  Calendar,
  User,
  CreditCard,
  AlertTriangle,
  CheckCircle,
  Clock,
  TrendingUp,
  TrendingDown,
  FileText,
  Receipt,
  Send,
  Phone,
  Mail,
  Calculator,
  Banknote,
  Eye,
  Edit,
  Filter,
  Download,
  RefreshCw,
  AlertCircle,
  Users,
  Target
} from 'lucide-react';

interface CreditAccount {
  id: string;
  customerId: string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  creditLimit: number;
  currentBalance: number;
  availableCredit: number;
  overdueAmount: number;
  lastPaymentDate: Date;
  lastPurchaseDate: Date;
  status: 'active' | 'suspended' | 'closed';
  paymentTerms: number; // días
  interestRate: number;
  createdDate: Date;
  notes: string;
}

interface CreditTransaction {
  id: string;
  accountId: string;
  customerName: string;
  type: 'sale' | 'payment' | 'adjustment' | 'interest';
  amount: number;
  balance: number;
  description: string;
  dueDate: Date;
  transactionDate: Date;
  status: 'pending' | 'paid' | 'overdue';
  invoiceId?: string;
  paymentMethod?: string;
}

interface Payment {
  id: string;
  accountId: string;
  customerName: string;
  amount: number;
  paymentDate: Date;
  paymentMethod: string;
  reference: string;
  appliedTo: string[];
  notes: string;
}

const mockCreditAccounts: CreditAccount[] = [
  {
    id: "CRE-001",
    customerId: "CUST-001",
    customerName: "Restaurante El Buen Sabor",
    customerEmail: "admin@elbuensabor.com",
    customerPhone: "+52 55 1234 5678",
    creditLimit: 50000,
    currentBalance: 12750,
    availableCredit: 37250,
    overdueAmount: 3200,
    lastPaymentDate: new Date("2025-09-10"),
    lastPurchaseDate: new Date("2025-09-14"),
    status: "active",
    paymentTerms: 30,
    interestRate: 2.5,
    createdDate: new Date("2025-01-15"),
    notes: "Cliente frecuente, buen historial de pago"
  },
  {
    id: "CRE-002",
    customerId: "CUST-002",
    customerName: "Cafetería Central",
    customerEmail: "pedidos@cafeteriacentral.com",
    customerPhone: "+52 55 9876 5432",
    creditLimit: 25000,
    currentBalance: 8900,
    availableCredit: 16100,
    overdueAmount: 0,
    lastPaymentDate: new Date("2025-09-12"),
    lastPurchaseDate: new Date("2025-09-15"),
    status: "active",
    paymentTerms: 15,
    interestRate: 2.0,
    createdDate: new Date("2025-02-20"),
    notes: "Pagos puntuales, excelente cliente"
  },
  {
    id: "CRE-003",
    customerId: "CUST-003",
    customerName: "Hotel Plaza Mayor",
    customerEmail: "compras@hotelplaza.com",
    customerPhone: "+52 55 5555 1111",
    creditLimit: 75000,
    currentBalance: 45600,
    availableCredit: 29400,
    overdueAmount: 12000,
    lastPaymentDate: new Date("2025-08-28"),
    lastPurchaseDate: new Date("2025-09-13"),
    status: "active",
    paymentTerms: 45,
    interestRate: 3.0,
    createdDate: new Date("2024-11-10"),
    notes: "Cliente de alto volumen, requiere seguimiento"
  },
  {
    id: "CRE-004",
    customerId: "CUST-004",
    customerName: "Panadería San José",
    customerEmail: "info@panaderiasanjose.com",
    customerPhone: "+52 55 7777 8888",
    creditLimit: 15000,
    currentBalance: 14800,
    overdueAmount: 8500,
    availableCredit: 200,
    lastPaymentDate: new Date("2025-08-15"),
    lastPurchaseDate: new Date("2025-09-05"),
    status: "suspended",
    paymentTerms: 30,
    interestRate: 3.5,
    createdDate: new Date("2025-03-05"),
    notes: "Cuenta suspendida por mora prolongada"
  }
];

const mockTransactions: CreditTransaction[] = [
  {
    id: "TXN-001",
    accountId: "CRE-001",
    customerName: "Restaurante El Buen Sabor",
    type: "sale",
    amount: 2850,
    balance: 12750,
    description: "Venta a crédito - Factura #INV-001",
    dueDate: new Date("2025-10-14"),
    transactionDate: new Date("2025-09-14"),
    status: "pending",
    invoiceId: "INV-001"
  },
  {
    id: "TXN-002",
    accountId: "CRE-001",
    customerName: "Restaurante El Buen Sabor",
    type: "payment",
    amount: -5000,
    balance: 9900,
    description: "Pago recibido - Transferencia",
    dueDate: new Date("2025-09-10"),
    transactionDate: new Date("2025-09-10"),
    status: "paid",
    paymentMethod: "Transferencia"
  },
  {
    id: "TXN-003",
    accountId: "CRE-002",
    customerName: "Cafetería Central",
    type: "sale",
    amount: 1200,
    balance: 8900,
    description: "Venta a crédito - Factura #INV-002",
    dueDate: new Date("2025-09-30"),
    transactionDate: new Date("2025-09-15"),
    status: "pending",
    invoiceId: "INV-002"
  },
  {
    id: "TXN-004",
    accountId: "CRE-003",
    customerName: "Hotel Plaza Mayor",
    type: "sale",
    amount: 8900,
    balance: 45600,
    description: "Venta a crédito - Factura #INV-003",
    dueDate: new Date("2025-08-28"),
    transactionDate: new Date("2025-07-14"),
    status: "overdue",
    invoiceId: "INV-003"
  }
];

const mockPayments: Payment[] = [
  {
    id: "PAY-001",
    accountId: "CRE-001",
    customerName: "Restaurante El Buen Sabor",
    amount: 5000,
    paymentDate: new Date("2025-09-10"),
    paymentMethod: "Transferencia Bancaria",
    reference: "TRF-20250910-001",
    appliedTo: ["TXN-005", "TXN-006"],
    notes: "Pago parcial de facturas pendientes"
  },
  {
    id: "PAY-002",
    accountId: "CRE-002",
    customerName: "Cafetería Central",
    amount: 2500,
    paymentDate: new Date("2025-09-12"),
    paymentMethod: "Efectivo",
    reference: "EFE-20250912-001",
    appliedTo: ["TXN-007"],
    notes: "Pago completo de factura"
  }
];

export default function CreditsModule() {
  const [creditAccounts] = useState<CreditAccount[]>(mockCreditAccounts);
  const [transactions] = useState<CreditTransaction[]>(mockTransactions);
  const [payments] = useState<Payment[]>(mockPayments);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedStatus, setSelectedStatus] = useState("todos");
  const [activeTab, setActiveTab] = useState("accounts");
  const [showPaymentDialog, setShowPaymentDialog] = useState(false);
  const [showAccountDialog, setShowAccountDialog] = useState(false);
  const [selectedAccount, setSelectedAccount] = useState<CreditAccount | null>(null);
  const [paymentForm, setPaymentForm] = useState({
    amount: 0,
    paymentMethod: "",
    reference: "",
    notes: ""
  });
  const [accountForm, setAccountForm] = useState({
    customerName: "",
    customerEmail: "",
    customerPhone: "",
    creditLimit: 10000,
    paymentTerms: 30,
    interestRate: 2.5,
    notes: ""
  });

  const { toast } = useToast();

  const filteredAccounts = creditAccounts.filter(account => {
    const matchesSearch = account.customerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         account.customerEmail.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         account.id.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = selectedStatus === "todos" || account.status === selectedStatus;
    
    return matchesSearch && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-pos-success';
      case 'suspended': return 'text-pos-danger';
      case 'closed': return 'text-muted-foreground';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'suspended': return 'destructive';
      case 'closed': return 'secondary';
      default: return 'outline';
    }
  };

  const getTransactionStatusColor = (status: string) => {
    switch (status) {
      case 'paid': return 'text-pos-success';
      case 'pending': return 'text-pos-warning';
      case 'overdue': return 'text-pos-danger';
      default: return 'text-muted-foreground';
    }
  };

  const getTransactionStatusBadge = (status: string) => {
    switch (status) {
      case 'paid': return 'default';
      case 'pending': return 'secondary';
      case 'overdue': return 'destructive';
      default: return 'outline';
    }
  };

  const handleProcessPayment = () => {
    if (!selectedAccount || !paymentForm.amount || !paymentForm.paymentMethod) {
      toast({
        title: "Datos incompletos",
        description: "Por favor completa todos los campos requeridos",
        variant: "destructive"
      });
      return;
    }

    const newPayment: Payment = {
      id: `PAY-${Date.now().toString().slice(-3)}`,
      accountId: selectedAccount.id,
      customerName: selectedAccount.customerName,
      amount: paymentForm.amount,
      paymentDate: new Date(),
      paymentMethod: paymentForm.paymentMethod,
      reference: paymentForm.reference,
      appliedTo: [],
      notes: paymentForm.notes
    };

    toast({
      title: "Pago registrado",
      description: `Pago de $${paymentForm.amount.toLocaleString()} registrado exitosamente`,
    });

    setShowPaymentDialog(false);
    setPaymentForm({
      amount: 0,
      paymentMethod: "",
      reference: "",
      notes: ""
    });
    setSelectedAccount(null);
  };

  const handleCreateAccount = () => {
    if (!accountForm.customerName || !accountForm.customerEmail) {
      toast({
        title: "Datos incompletos",
        description: "Nombre y email son requeridos",
        variant: "destructive"
      });
      return;
    }

    const newAccount: CreditAccount = {
      id: `CRE-${Date.now().toString().slice(-3)}`,
      customerId: `CUST-${Date.now().toString().slice(-3)}`,
      customerName: accountForm.customerName,
      customerEmail: accountForm.customerEmail,
      customerPhone: accountForm.customerPhone,
      creditLimit: accountForm.creditLimit,
      currentBalance: 0,
      availableCredit: accountForm.creditLimit,
      overdueAmount: 0,
      lastPaymentDate: new Date(),
      lastPurchaseDate: new Date(),
      status: 'active',
      paymentTerms: accountForm.paymentTerms,
      interestRate: accountForm.interestRate,
      createdDate: new Date(),
      notes: accountForm.notes
    };

    toast({
      title: "Cuenta creada",
      description: `Cuenta de crédito para ${newAccount.customerName} creada exitosamente`,
    });

    setShowAccountDialog(false);
    setAccountForm({
      customerName: "",
      customerEmail: "",
      customerPhone: "",
      creditLimit: 10000,
      paymentTerms: 30,
      interestRate: 2.5,
      notes: ""
    });
  };

  // Cálculos de estadísticas
  const totalAccounts = creditAccounts.length;
  const activeAccounts = creditAccounts.filter(a => a.status === 'active').length;
  const totalCreditLimits = creditAccounts.reduce((sum, a) => sum + a.creditLimit, 0);
  const totalOutstanding = creditAccounts.reduce((sum, a) => sum + a.currentBalance, 0);
  const totalOverdue = creditAccounts.reduce((sum, a) => sum + a.overdueAmount, 0);
  const recentPayments = payments.filter(p => {
    const daysDiff = (new Date().getTime() - p.paymentDate.getTime()) / (1000 * 3600 * 24);
    return daysDiff <= 7;
  });

  return (
    <div className="space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Gestión de Créditos</h2>
          <p className="text-muted-foreground">
            Administra cuentas de crédito, pagos y cuentas por cobrar
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="glass">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          <Dialog open={showAccountDialog} onOpenChange={setShowAccountDialog}>
            <DialogTrigger asChild>
              <Button className="gradient-primary">
                <Plus className="h-4 w-4 mr-2" />
                Nueva Cuenta
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Nueva Cuenta de Crédito</DialogTitle>
                <DialogDescription>
                  Crea una nueva cuenta de crédito para un cliente
                </DialogDescription>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Nombre del Cliente *</Label>
                    <Input
                      placeholder="Nombre completo o empresa"
                      value={accountForm.customerName}
                      onChange={(e) => setAccountForm({...accountForm, customerName: e.target.value})}
                      className="glass"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Email *</Label>
                    <Input
                      type="email"
                      placeholder="correo@cliente.com"
                      value={accountForm.customerEmail}
                      onChange={(e) => setAccountForm({...accountForm, customerEmail: e.target.value})}
                      className="glass"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Teléfono</Label>
                  <Input
                    placeholder="+52 55 1234 5678"
                    value={accountForm.customerPhone}
                    onChange={(e) => setAccountForm({...accountForm, customerPhone: e.target.value})}
                    className="glass"
                  />
                </div>
                
                <div className="grid grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>Límite de Crédito</Label>
                    <Input
                      type="number"
                      placeholder="10000"
                      value={accountForm.creditLimit}
                      onChange={(e) => setAccountForm({...accountForm, creditLimit: parseFloat(e.target.value)})}
                      className="glass"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Términos de Pago (días)</Label>
                    <Select 
                      value={accountForm.paymentTerms.toString()} 
                      onValueChange={(value) => setAccountForm({...accountForm, paymentTerms: parseInt(value)})}
                    >
                      <SelectTrigger className="glass">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="15">15 días</SelectItem>
                        <SelectItem value="30">30 días</SelectItem>
                        <SelectItem value="45">45 días</SelectItem>
                        <SelectItem value="60">60 días</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="space-y-2">
                    <Label>Tasa de Interés (%)</Label>
                    <Input
                      type="number"
                      step="0.1"
                      placeholder="2.5"
                      value={accountForm.interestRate}
                      onChange={(e) => setAccountForm({...accountForm, interestRate: parseFloat(e.target.value)})}
                      className="glass"
                    />
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Notas</Label>
                  <Textarea
                    placeholder="Información adicional sobre el cliente..."
                    value={accountForm.notes}
                    onChange={(e) => setAccountForm({...accountForm, notes: e.target.value})}
                    className="glass"
                    rows={3}
                  />
                </div>
              </div>
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowAccountDialog(false)} className="glass">
                  Cancelar
                </Button>
                <Button onClick={handleCreateAccount} className="gradient-primary" disabled={!accountForm.customerName || !accountForm.customerEmail}>
                  <Plus className="w-4 h-4 mr-2" />
                  Crear Cuenta
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cuentas Activas</CardTitle>
            <Users className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-primary">{activeAccounts}</div>
            <p className="text-xs text-muted-foreground">
              de {totalAccounts} totales
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Límites Otorgados</CardTitle>
            <Target className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-info">${totalCreditLimits.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Crédito total autorizado
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Por Cobrar</CardTitle>
            <DollarSign className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-warning">${totalOutstanding.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Saldo pendiente
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vencido</CardTitle>
            <AlertTriangle className="h-4 w-4 text-pos-danger" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-danger">${totalOverdue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Requiere atención
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pagos Recientes</CardTitle>
            <CheckCircle className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-success">{recentPayments.length}</div>
            <p className="text-xs text-muted-foreground">
              Últimos 7 días
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="glass">
          <TabsTrigger value="accounts">Cuentas de Crédito</TabsTrigger>
          <TabsTrigger value="transactions">Movimientos</TabsTrigger>
          <TabsTrigger value="payments">Pagos</TabsTrigger>
          <TabsTrigger value="analytics">Análisis</TabsTrigger>
        </TabsList>

        <TabsContent value="accounts" className="space-y-4">
          {/* Filtros */}
          <Card className="glass">
            <CardContent className="p-6">
              <div className="flex space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar cuentas..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 glass"
                  />
                </div>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-48 glass">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="active">Activas</SelectItem>
                    <SelectItem value="suspended">Suspendidas</SelectItem>
                    <SelectItem value="closed">Cerradas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Cuentas */}
          <div className="space-y-4">
            {filteredAccounts.map((account) => (
              <Card key={account.id} className="glass hover:shadow-elevated transition-all duration-200">
                <CardContent className="p-6">
                  <div className="flex items-start justify-between">
                    <div className="space-y-4 flex-1">
                      <div className="flex items-start justify-between">
                        <div>
                          <div className="flex items-center space-x-2">
                            <h3 className="text-lg font-semibold">{account.customerName}</h3>
                            <Badge variant={getStatusBadge(account.status)} className="capitalize">
                              {account.status === 'active' ? 'Activa' : account.status === 'suspended' ? 'Suspendida' : 'Cerrada'}
                            </Badge>
                          </div>
                          <p className="text-sm text-muted-foreground">{account.id}</p>
                          <div className="flex items-center space-x-4 text-sm text-muted-foreground mt-2">
                            <span className="flex items-center">
                              <Mail className="w-4 h-4 mr-1" />
                              {account.customerEmail}
                            </span>
                            <span className="flex items-center">
                              <Phone className="w-4 h-4 mr-1" />
                              {account.customerPhone}
                            </span>
                          </div>
                        </div>
                        {account.overdueAmount > 0 && (
                          <Alert className="max-w-xs border-pos-danger/20 bg-pos-danger/10">
                            <AlertTriangle className="h-4 w-4 text-pos-danger" />
                            <AlertDescription className="text-pos-danger">
                              Saldo vencido: ${account.overdueAmount.toLocaleString()}
                            </AlertDescription>
                          </Alert>
                        )}
                      </div>
                      
                      <div className="grid grid-cols-4 gap-6">
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Límite de Crédito</p>
                          <p className="text-lg font-semibold text-pos-info">${account.creditLimit.toLocaleString()}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Saldo Actual</p>
                          <p className="text-lg font-semibold text-pos-warning">${account.currentBalance.toLocaleString()}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Crédito Disponible</p>
                          <p className="text-lg font-semibold text-pos-success">${account.availableCredit.toLocaleString()}</p>
                        </div>
                        <div className="space-y-1">
                          <p className="text-sm text-muted-foreground">Términos de Pago</p>
                          <p className="text-lg font-semibold">{account.paymentTerms} días</p>
                        </div>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="text-sm text-muted-foreground space-x-4">
                          <span>Último pago: {account.lastPaymentDate.toLocaleDateString()}</span>
                          <span>Última compra: {account.lastPurchaseDate.toLocaleDateString()}</span>
                          <span>Interés: {account.interestRate}%</span>
                        </div>
                        <div className="flex space-x-2">
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="glass"
                            onClick={() => setSelectedAccount(account)}
                          >
                            <Eye className="w-3 h-3 mr-2" />
                            Ver Detalle
                          </Button>
                          <Button 
                            variant="outline" 
                            size="sm" 
                            className="glass"
                            onClick={() => {
                              setSelectedAccount(account);
                              setShowPaymentDialog(true);
                            }}
                          >
                            <Banknote className="w-3 h-3 mr-2" />
                            Registrar Pago
                          </Button>
                        </div>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="transactions" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Movimientos de Crédito</CardTitle>
              <CardDescription>
                Historial de transacciones y movimientos de todas las cuentas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {transactions.map((transaction) => (
                  <div key={transaction.id} className="flex items-center justify-between p-4 glass rounded-lg">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium">{transaction.customerName}</h4>
                        <Badge variant={getTransactionStatusBadge(transaction.status)} className="capitalize">
                          {transaction.status === 'paid' ? 'Pagado' : 
                           transaction.status === 'pending' ? 'Pendiente' : 'Vencido'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{transaction.description}</p>
                      <div className="flex items-center text-xs text-muted-foreground space-x-4">
                        <span>Fecha: {transaction.transactionDate.toLocaleDateString()}</span>
                        <span>Vence: {transaction.dueDate.toLocaleDateString()}</span>
                        {transaction.invoiceId && <span>Factura: {transaction.invoiceId}</span>}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold text-lg ${transaction.amount > 0 ? 'text-pos-warning' : 'text-pos-success'}`}>
                        {transaction.amount > 0 ? '+' : ''}${Math.abs(transaction.amount).toLocaleString()}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Saldo: ${transaction.balance.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Historial de Pagos</CardTitle>
              <CardDescription>
                Registro de todos los pagos recibidos
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {payments.map((payment) => (
                  <div key={payment.id} className="flex items-center justify-between p-4 glass rounded-lg">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium">{payment.customerName}</h4>
                        <Badge variant="default" className="bg-pos-success">
                          <CheckCircle className="w-3 h-3 mr-1" />
                          Pagado
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{payment.paymentMethod}</p>
                      <div className="flex items-center text-xs text-muted-foreground space-x-4">
                        <span>Fecha: {payment.paymentDate.toLocaleDateString()}</span>
                        <span>Referencia: {payment.reference}</span>
                        <span>Aplicado a: {payment.appliedTo.length} movimientos</span>
                      </div>
                      {payment.notes && (
                        <p className="text-xs text-muted-foreground">{payment.notes}</p>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg text-pos-success">
                        ${payment.amount.toLocaleString()}
                      </p>
                      <Button variant="outline" size="sm" className="glass mt-2">
                        <Receipt className="w-3 h-3 mr-2" />
                        Ver Recibo
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="glass">
              <CardHeader>
                <CardTitle>Distribución de Crédito</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Crédito Utilizado</span>
                      <span className="font-medium">${totalOutstanding.toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div className="bg-pos-warning h-3 rounded-full transition-all w-1/2" />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Crédito Disponible</span>
                      <span className="font-medium">${(totalCreditLimits - totalOutstanding).toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div className="bg-pos-success h-3 rounded-full transition-all w-1/2" />
                    </div>
                  </div>
                  
                  <div className="pt-4 border-t">
                    <div className="grid grid-cols-2 gap-4 text-center">
                      <div>
                        <p className="text-2xl font-bold text-pos-warning">
                          {((totalOutstanding / totalCreditLimits) * 100).toFixed(1)}%
                        </p>
                        <p className="text-sm text-muted-foreground">Utilización</p>
                      </div>
                      <div>
                        <p className="text-2xl font-bold text-pos-danger">
                          {((totalOverdue / totalOutstanding) * 100).toFixed(1)}%
                        </p>
                        <p className="text-sm text-muted-foreground">Morosidad</p>
                      </div>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
            
            <Card className="glass">
              <CardHeader>
                <CardTitle>Cuentas por Estado</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {[
                    { status: 'active', label: 'Activas', count: creditAccounts.filter(a => a.status === 'active').length, color: 'pos-success' },
                    { status: 'suspended', label: 'Suspendidas', count: creditAccounts.filter(a => a.status === 'suspended').length, color: 'pos-danger' },
                    { status: 'closed', label: 'Cerradas', count: creditAccounts.filter(a => a.status === 'closed').length, color: 'muted-foreground' }
                  ].map((item) => (
                    <div key={item.status} className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>{item.label}</span>
                        <span className="font-medium">{item.count} cuentas</span>
                      </div>
                      <div className="w-full bg-muted rounded-full h-2">
                        <div className={`h-2 rounded-full transition-all w-${Math.round((item.count / totalAccounts) * 10)}/10 bg-${item.color}`} />
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog de Pago */}
      <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Registrar Pago</DialogTitle>
            <DialogDescription>
              {selectedAccount && `Registrar pago para ${selectedAccount.customerName}`}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {selectedAccount && (
              <div className="p-4 glass rounded-lg">
                <div className="grid grid-cols-2 gap-4 text-sm">
                  <div>
                    <span className="text-muted-foreground">Saldo Actual:</span>
                    <p className="font-semibold text-pos-warning">${selectedAccount.currentBalance.toLocaleString()}</p>
                  </div>
                  <div>
                    <span className="text-muted-foreground">Saldo Vencido:</span>
                    <p className="font-semibold text-pos-danger">${selectedAccount.overdueAmount.toLocaleString()}</p>
                  </div>
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <Label>Monto del Pago *</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm({...paymentForm, amount: parseFloat(e.target.value)})}
                className="glass"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Método de Pago *</Label>
              <Select 
                value={paymentForm.paymentMethod} 
                onValueChange={(value) => setPaymentForm({...paymentForm, paymentMethod: value})}
              >
                <SelectTrigger className="glass">
                  <SelectValue placeholder="Seleccionar método" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="Efectivo">Efectivo</SelectItem>
                  <SelectItem value="Transferencia Bancaria">Transferencia Bancaria</SelectItem>
                  <SelectItem value="Tarjeta de Crédito">Tarjeta de Crédito</SelectItem>
                  <SelectItem value="Tarjeta de Débito">Tarjeta de Débito</SelectItem>
                  <SelectItem value="Cheque">Cheque</SelectItem>
                </SelectContent>
              </Select>
            </div>
            
            <div className="space-y-2">
              <Label>Referencia</Label>
              <Input
                placeholder="Número de referencia o transacción"
                value={paymentForm.reference}
                onChange={(e) => setPaymentForm({...paymentForm, reference: e.target.value})}
                className="glass"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Notas</Label>
              <Textarea
                placeholder="Notas adicionales..."
                value={paymentForm.notes}
                onChange={(e) => setPaymentForm({...paymentForm, notes: e.target.value})}
                className="glass"
                rows={3}
              />
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setShowPaymentDialog(false)} className="glass">
              Cancelar
            </Button>
            <Button onClick={handleProcessPayment} className="gradient-primary">
              <CheckCircle className="w-4 h-4 mr-2" />
              Registrar Pago
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
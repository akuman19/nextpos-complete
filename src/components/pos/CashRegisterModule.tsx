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
  DollarSign,
  Plus,
  Minus,
  Calculator,
  Clock,
  User,
  Lock,
  Unlock,
  Eye,
  EyeOff,
  TrendingUp,
  TrendingDown,
  FileText,
  Receipt,
  Banknote,
  CreditCard,
  Coins,
  Wallet,
  ArrowUpCircle,
  ArrowDownCircle,
  RotateCcw,
  Calendar,
  AlertTriangle,
  CheckCircle,
  Info,
  Download,
  Printer,
  RefreshCw,
  ShoppingCart,
  Users,
  Target,
  Activity
} from 'lucide-react';

interface CashRegister {
  id: string;
  name: string;
  location: string;
  status: 'open' | 'closed' | 'suspended';
  currentCashier: string;
  openingTime: Date;
  closingTime?: Date;
  initialCash: number;
  currentCash: number;
  totalSales: number;
  totalTransactions: number;
  lastActivity: Date;
}

interface CashMovement {
  id: string;
  registerId: string;
  type: 'sale' | 'deposit' | 'withdrawal' | 'opening' | 'closing' | 'adjustment';
  amount: number;
  previousBalance: number;
  newBalance: number;
  description: string;
  cashier: string;
  timestamp: Date;
  reference?: string;
  transactionId?: string;
}

interface CashCount {
  denomination: number;
  quantity: number;
  total: number;
}

interface CashSession {
  id: string;
  registerId: string;
  cashier: string;
  openingTime: Date;
  closingTime?: Date;
  initialCash: number;
  finalCash?: number;
  expectedCash?: number;
  difference?: number;
  totalSales: number;
  totalTransactions: number;
  status: 'active' | 'closed';
  notes?: string;
}

// Sistema MONO-CAJA: Solo una caja activa por sesión
const mockRegisters: CashRegister[] = [
  {
    id: "REG-001",
    name: "Caja Principal",
    location: "Mostrador Principal",
    status: "open",
    currentCashier: "María González",
    openingTime: new Date("2025-09-15T08:00:00"),
    initialCash: 5000,
    currentCash: 21200,
    totalSales: 40700,
    totalTransactions: 140,
    lastActivity: new Date("2025-09-15T14:30:00")
  }
];

const mockMovements: CashMovement[] = [
  {
    id: "MOV-001",
    registerId: "REG-001",
    type: "sale",
    amount: 450,
    previousBalance: 12000,
    newBalance: 12450,
    description: "Venta - Ticket #TKT-001",
    cashier: "María González",
    timestamp: new Date("2025-09-15T14:30:00"),
    transactionId: "TKT-001"
  },
  {
    id: "MOV-002",
    registerId: "REG-001",
    type: "withdrawal",
    amount: -1000,
    previousBalance: 13000,
    newBalance: 12000,
    description: "Retiro autorizado para cambio",
    cashier: "María González",
    timestamp: new Date("2025-09-15T13:45:00"),
    reference: "RET-001"
  },
  {
    id: "MOV-003",
    registerId: "REG-002",
    type: "deposit",
    amount: 500,
    previousBalance: 8250,
    newBalance: 8750,
    description: "Depósito adicional de billetes",
    cashier: "Carlos Ruiz",
    timestamp: new Date("2025-09-15T12:30:00"),
    reference: "DEP-001"
  },
  {
    id: "MOV-004",
    registerId: "REG-001",
    type: "opening",
    amount: 5000,
    previousBalance: 0,
    newBalance: 5000,
    description: "Apertura de caja",
    cashier: "María González",
    timestamp: new Date("2025-09-15T08:00:00")
  }
];

// Sistema MONO-CAJA: Solo una sesión activa
const mockSessions: CashSession[] = [
  {
    id: "SES-001",
    registerId: "REG-001",
    cashier: "María González",
    openingTime: new Date("2025-09-15T08:00:00"),
    initialCash: 5000,
    totalSales: 40700,
    totalTransactions: 140,
    status: "active"
  },
  {
    id: "SES-002",
    registerId: "REG-001",
    cashier: "Ana Martínez",
    openingTime: new Date("2025-09-14T08:00:00"),
    closingTime: new Date("2025-09-14T18:00:00"),
    initialCash: 2000,
    finalCash: 6850,
    expectedCash: 6900,
    difference: -50,
    totalSales: 9650,
    totalTransactions: 67,
    status: "closed",
    notes: "Diferencia menor, verificada y justificada"
  }
];

const denominations = [
  { value: 1000, type: 'bill', label: '$1000' },
  { value: 500, type: 'bill', label: '$500' },
  { value: 200, type: 'bill', label: '$200' },
  { value: 100, type: 'bill', label: '$100' },
  { value: 50, type: 'bill', label: '$50' },
  { value: 20, type: 'bill', label: '$20' },
  { value: 10, type: 'coin', label: '$10' },
  { value: 5, type: 'coin', label: '$5' },
  { value: 2, type: 'coin', label: '$2' },
  { value: 1, type: 'coin', label: '$1' },
  { value: 0.5, type: 'coin', label: '50¢' }
];

export default function CashRegisterModule() {
  const [registers] = useState<CashRegister[]>(mockRegisters);
  const [movements] = useState<CashMovement[]>(mockMovements);
  const [sessions] = useState<CashSession[]>(mockSessions);
  const [selectedRegister, setSelectedRegister] = useState<CashRegister | null>(null);
  const [activeTab, setActiveTab] = useState("registers");
  const [showMovementDialog, setShowMovementDialog] = useState(false);
  const [showCountDialog, setShowCountDialog] = useState(false);
  const [showInitialCashDialog, setShowInitialCashDialog] = useState(false);
  const [movementType, setMovementType] = useState<'deposit' | 'withdrawal'>('deposit');
  const [movementForm, setMovementForm] = useState({
    amount: 0,
    description: "",
    reference: ""
  });
  const [cashCount, setCashCount] = useState<CashCount[]>(
    denominations.map(d => ({ denomination: d.value, quantity: 0, total: 0 }))
  );
  const [sessionForm, setSessionForm] = useState({
    initialCash: 0,
    notes: ""
  });
  const [initialCashForm, setInitialCashForm] = useState({
    amount: 0,
    notes: ""
  });

  const { toast } = useToast();

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'open': return 'text-pos-success';
      case 'closed': return 'text-muted-foreground';
      case 'suspended': return 'text-pos-warning';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'open': return 'default';
      case 'closed': return 'secondary';
      case 'suspended': return 'destructive';
      default: return 'outline';
    }
  };

  const getMovementTypeIcon = (type: string) => {
    switch (type) {
      case 'sale': return <ShoppingCart className="w-4 h-4 text-pos-success" />;
      case 'deposit': return <ArrowUpCircle className="w-4 h-4 text-pos-info" />;
      case 'withdrawal': return <ArrowDownCircle className="w-4 h-4 text-pos-warning" />;
      case 'opening': return <Unlock className="w-4 h-4 text-pos-primary" />;
      case 'closing': return <Lock className="w-4 h-4 text-muted-foreground" />;
      case 'adjustment': return <RotateCcw className="w-4 h-4 text-pos-danger" />;
      default: return <Activity className="w-4 h-4" />;
    }
  };

  const getMovementTypeLabel = (type: string) => {
    switch (type) {
      case 'sale': return 'Venta';
      case 'deposit': return 'Depósito';
      case 'withdrawal': return 'Retiro';
      case 'opening': return 'Apertura';
      case 'closing': return 'Cierre';
      case 'adjustment': return 'Ajuste';
      default: return type;
    }
  };

  const handleCashMovement = () => {
    if (!selectedRegister || !movementForm.amount || !movementForm.description) {
      toast({
        title: "Datos incompletos",
        description: "Por favor completa todos los campos requeridos",
        variant: "destructive"
      });
      return;
    }

    const amount = movementType === 'withdrawal' ? -Math.abs(movementForm.amount) : Math.abs(movementForm.amount);
    const newMovement: CashMovement = {
      id: `MOV-${Date.now().toString().slice(-3)}`,
      registerId: selectedRegister.id,
      type: movementType,
      amount: amount,
      previousBalance: selectedRegister.currentCash,
      newBalance: selectedRegister.currentCash + amount,
      description: movementForm.description,
      cashier: selectedRegister.currentCashier,
      timestamp: new Date(),
      reference: movementForm.reference
    };

    toast({
      title: "Movimiento registrado",
      description: `${movementType === 'deposit' ? 'Depósito' : 'Retiro'} de $${Math.abs(amount).toLocaleString()} registrado exitosamente`,
    });

    setShowMovementDialog(false);
    setMovementForm({
      amount: 0,
      description: "",
      reference: ""
    });
    setSelectedRegister(null);
  };

  const handleCashCount = () => {
    const totalCounted = cashCount.reduce((sum, item) => sum + item.total, 0);
    
    toast({
      title: "Arqueo completado",
      description: `Total contado: $${totalCounted.toLocaleString()}`,
    });

    setShowCountDialog(false);
    setCashCount(denominations.map(d => ({ denomination: d.value, quantity: 0, total: 0 })));
    setSelectedRegister(null);
  };

  const updateCashCount = (index: number, quantity: number) => {
    const newCashCount = [...cashCount];
    newCashCount[index] = {
      ...newCashCount[index],
      quantity: quantity,
      total: quantity * newCashCount[index].denomination
    };
    setCashCount(newCashCount);
  };

  const handleOpenSession = () => {
    if (!selectedRegister || !sessionForm.initialCash) {
      toast({
        title: "Datos incompletos",
        description: "Por favor completa todos los campos requeridos",
        variant: "destructive"
      });
      return;
    }

    const newSession: CashSession = {
      id: `SES-${Date.now().toString().slice(-3)}`,
      registerId: selectedRegister.id,
      cashier: selectedRegister.currentCashier,
      openingTime: new Date(),
      initialCash: sessionForm.initialCash,
      totalSales: 0,
      totalTransactions: 0,
      status: "active",
      notes: sessionForm.notes
    };

    toast({
      title: "Sesión iniciada",
      description: `Caja ${selectedRegister.name} abierta con $${sessionForm.initialCash.toLocaleString()}`,
    });

    // setShowSessionDialog(false); // No usado en sistema mono-caja
    setSessionForm({
      initialCash: 0,
      notes: ""
    });
    setSelectedRegister(null);
  };

  const handleSetInitialCash = () => {
    if (!initialCashForm.amount) {
      toast({
        title: "Monto requerido",
        description: "Por favor ingresa el monto inicial del día",
        variant: "destructive"
      });
      return;
    }

    const newMovement: CashMovement = {
      id: `MOV-${Date.now().toString().slice(-3)}`,
      registerId: "REG-001", // Caja principal por defecto
      type: "opening",
      amount: initialCashForm.amount,
      previousBalance: 0,
      newBalance: initialCashForm.amount,
      description: `Monto inicial del día - ${new Date().toLocaleDateString()}`,
      cashier: "Sistema",
      timestamp: new Date(),
      reference: `INIT-${new Date().toISOString().slice(0, 10)}`
    };

    toast({
      title: "Monto inicial establecido",
      description: `Monto inicial del día: $${initialCashForm.amount.toLocaleString()}`,
    });

    setShowInitialCashDialog(false);
    setInitialCashForm({
      amount: 0,
      notes: ""
    });
  };

  const handleCloseRegister = (register: CashRegister) => {
    toast({
      title: "Caja cerrada",
      description: `${register.name} cerrada exitosamente`,
    });
  };

  // Cálculos de estadísticas
  const activeRegisters = registers.filter(r => r.status === 'open').length;
  const totalCashInRegisters = registers.reduce((sum, r) => r.status === 'open' ? sum + r.currentCash : sum, 0);
  const totalSalesToday = registers.reduce((sum, r) => sum + r.totalSales, 0);
  const totalTransactionsToday = registers.reduce((sum, r) => sum + r.totalTransactions, 0);
  const todayMovements = movements.filter(m => {
    const today = new Date();
    const movementDate = new Date(m.timestamp);
    return movementDate.toDateString() === today.toDateString();
  });

  return (
    <div className="space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Gestión de Caja</h2>
          <p className="text-muted-foreground">
            Control de efectivo, arqueos y operaciones de caja
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            variant="outline" 
            className="glass"
            onClick={() => setShowInitialCashDialog(true)}
          >
            <DollarSign className="h-4 w-4 mr-2" />
            Monto Inicial
          </Button>
          <Button variant="outline" className="glass">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          <Button variant="outline" className="glass">
            <Printer className="h-4 w-4 mr-2" />
            Imprimir
          </Button>
        </div>
      </div>

      {/* Estadísticas - Sistema Mono-Caja */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Estado de Caja</CardTitle>
            <Activity className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-success">Abierta</div>
            <p className="text-xs text-muted-foreground">
              {registers[0]?.currentCashier}
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Efectivo en Caja</CardTitle>
            <Banknote className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-success">${totalCashInRegisters.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Saldo actual
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ventas del Día</CardTitle>
            <TrendingUp className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-info">${totalSalesToday.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              {totalTransactionsToday} transacciones
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Movimientos Hoy</CardTitle>
            <RefreshCw className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-warning">{todayMovements.length}</div>
            <p className="text-xs text-muted-foreground">
              Operaciones registradas
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="glass">
          <TabsTrigger value="registers">Estado de Caja</TabsTrigger>
          <TabsTrigger value="movements">Movimientos</TabsTrigger>
          <TabsTrigger value="sessions">Sesiones</TabsTrigger>
          <TabsTrigger value="reports">Reportes</TabsTrigger>
        </TabsList>

        <TabsContent value="registers" className="space-y-4">
          {/* Sistema Mono-Caja: Vista única y destacada */}
          <div className="max-w-2xl mx-auto">
            {registers.map((register) => (
              <Card key={register.id} className="glass hover:shadow-elevated transition-all duration-200 border-2 border-pos-primary/20">
                <CardContent className="p-8">
                  <div className="space-y-6">
                    <div className="flex items-start justify-between">
                      <div>
                        <div className="flex items-center space-x-3">
                          <h3 className="text-2xl font-bold">{register.name}</h3>
                          <Badge variant={getStatusBadge(register.status)} className="capitalize px-3 py-1">
                            {register.status === 'open' ? 'Abierta' : 
                             register.status === 'closed' ? 'Cerrada' : 'Suspendida'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground mt-1">{register.location}</p>
                      </div>
                      {register.status === 'open' && (
                        <div className="flex h-4 w-4 relative">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-pos-success opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-4 w-4 bg-pos-success"></span>
                        </div>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-4">
                      <div className="p-4 glass rounded-lg">
                        <span className="text-sm text-muted-foreground">Cajero</span>
                        <p className="text-lg font-semibold mt-1">{register.currentCashier}</p>
                      </div>
                      
                      <div className="p-4 glass rounded-lg">
                        <span className="text-sm text-muted-foreground">Hora Apertura</span>
                        <p className="text-lg font-semibold mt-1">
                          {register.openingTime.toLocaleTimeString()}
                        </p>
                      </div>
                      
                      <div className="p-4 glass rounded-lg border-2 border-pos-success/30">
                        <span className="text-sm text-muted-foreground">Efectivo en Caja</span>
                        <p className="text-2xl font-bold text-pos-success mt-1">${register.currentCash.toLocaleString()}</p>
                      </div>
                      
                      <div className="p-4 glass rounded-lg border-2 border-pos-info/30">
                        <span className="text-sm text-muted-foreground">Ventas del Día</span>
                        <p className="text-2xl font-bold text-pos-info mt-1">${register.totalSales.toLocaleString()}</p>
                      </div>
                      
                      <div className="p-4 glass rounded-lg">
                        <span className="text-sm text-muted-foreground">Transacciones</span>
                        <p className="text-lg font-semibold mt-1">{register.totalTransactions}</p>
                      </div>
                      
                      <div className="p-4 glass rounded-lg">
                        <span className="text-sm text-muted-foreground">Última Actividad</span>
                        <p className="text-lg font-semibold mt-1">
                          {register.lastActivity.toLocaleTimeString()}
                        </p>
                      </div>
                      
                      <div className="flex justify-between">
                        <span className="text-sm text-muted-foreground">Última actividad:</span>
                        <span className="text-sm font-medium">
                          {register.lastActivity.toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                    
                    <Separator />
                    
                    {/* Acciones de la Caja */}
                    <div className="grid grid-cols-3 gap-3">
                      <Button 
                        variant="outline" 
                        className="glass"
                        onClick={() => {
                          setSelectedRegister(register);
                          setMovementType('deposit');
                          setShowMovementDialog(true);
                        }}
                      >
                        <ArrowUpCircle className="w-4 h-4 mr-2" />
                        Depósito
                      </Button>
                      <Button 
                        variant="outline" 
                        className="glass"
                        onClick={() => {
                          setSelectedRegister(register);
                          setMovementType('withdrawal');
                          setShowMovementDialog(true);
                        }}
                      >
                        <ArrowDownCircle className="w-4 h-4 mr-2" />
                        Retiro
                      </Button>
                      
                      <Button 
                        variant="outline" 
                        className="glass"
                        onClick={() => {
                          setSelectedRegister(register);
                          setShowCountDialog(true);
                        }}
                      >
                        <Calculator className="w-4 h-4 mr-2" />
                        Arqueo
                      </Button>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="movements" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Movimientos de Efectivo</CardTitle>
              <CardDescription>
                Historial de todos los movimientos de caja del día
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {movements.map((movement) => (
                  <div key={movement.id} className="flex items-center justify-between p-4 glass rounded-lg">
                    <div className="flex items-center space-x-4">
                      {getMovementTypeIcon(movement.type)}
                      <div className="space-y-1">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-medium">{getMovementTypeLabel(movement.type)}</h4>
                          <Badge variant="outline" className="text-xs">
                            {movement.registerId}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">{movement.description}</p>
                        <div className="flex items-center text-xs text-muted-foreground space-x-4">
                          <span className="flex items-center">
                            <User className="w-3 h-3 mr-1" />
                            {movement.cashier}
                          </span>
                          <span className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {movement.timestamp.toLocaleTimeString()}
                          </span>
                          {movement.reference && (
                            <span className="flex items-center">
                              <FileText className="w-3 h-3 mr-1" />
                              {movement.reference}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`font-bold text-lg ${movement.amount >= 0 ? 'text-pos-success' : 'text-pos-danger'}`}>
                        {movement.amount >= 0 ? '+' : ''}${movement.amount.toLocaleString()}
                      </p>
                      <p className="text-sm text-muted-foreground">
                        Saldo: ${movement.newBalance.toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="sessions" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Sesiones de Caja</CardTitle>
              <CardDescription>
                Historial de apertura y cierre de cajas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {sessions.map((session) => (
                  <div key={session.id} className="p-4 glass rounded-lg">
                    <div className="flex items-start justify-between">
                      <div className="space-y-2">
                        <div className="flex items-center space-x-2">
                          <h4 className="font-medium">{session.registerId}</h4>
                          <Badge variant={session.status === 'active' ? 'default' : 'secondary'}>
                            {session.status === 'active' ? 'Activa' : 'Cerrada'}
                          </Badge>
                        </div>
                        <div className="flex items-center text-sm text-muted-foreground space-x-4">
                          <span className="flex items-center">
                            <User className="w-3 h-3 mr-1" />
                            {session.cashier}
                          </span>
                          <span className="flex items-center">
                            <Clock className="w-3 h-3 mr-1" />
                            {session.openingTime.toLocaleString()}
                          </span>
                          {session.closingTime && (
                            <span className="flex items-center">
                              <Lock className="w-3 h-3 mr-1" />
                              {session.closingTime.toLocaleString()}
                            </span>
                          )}
                        </div>
                        {session.notes && (
                          <p className="text-sm text-muted-foreground">{session.notes}</p>
                        )}
                      </div>
                      <div className="text-right space-y-1">
                        <div className="grid grid-cols-2 gap-4 text-sm">
                          <div>
                            <span className="text-muted-foreground">Inicial:</span>
                            <p className="font-medium">${session.initialCash.toLocaleString()}</p>
                          </div>
                          {session.finalCash && (
                            <div>
                              <span className="text-muted-foreground">Final:</span>
                              <p className="font-medium">${session.finalCash.toLocaleString()}</p>
                            </div>
                          )}
                          <div>
                            <span className="text-muted-foreground">Ventas:</span>
                            <p className="font-medium">${session.totalSales.toLocaleString()}</p>
                          </div>
                          <div>
                            <span className="text-muted-foreground">Transacciones:</span>
                            <p className="font-medium">{session.totalTransactions}</p>
                          </div>
                        </div>
                        {session.difference !== undefined && (
                          <div className={`text-sm font-medium ${session.difference === 0 ? 'text-pos-success' : session.difference > 0 ? 'text-pos-info' : 'text-pos-danger'}`}>
                            Diferencia: {session.difference >= 0 ? '+' : ''}${session.difference.toLocaleString()}
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="reports" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card className="glass">
              <CardHeader>
                <CardTitle>Resumen del Día</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between">
                    <span>Total en Cajas:</span>
                    <span className="font-bold text-pos-success">${totalCashInRegisters.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Ventas Totales:</span>
                    <span className="font-bold text-pos-info">${totalSalesToday.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transacciones:</span>
                    <span className="font-bold">{totalTransactionsToday}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Promedio por Transacción:</span>
                    <span className="font-bold">
                      ${totalTransactionsToday > 0 ? (totalSalesToday / totalTransactionsToday).toLocaleString() : '0'}
                    </span>
                  </div>
                  <Separator />
                  <div className="flex justify-between">
                    <span>Efectivo en Caja:</span>
                    <span className="font-bold text-pos-success">${totalCashInRegisters.toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Movimientos del Día:</span>
                    <span className="font-bold text-pos-warning">{todayMovements.length}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle>Desglose de Ventas</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span className="font-medium">Total Ventas</span>
                      <span className="font-bold text-pos-info">${totalSalesToday.toLocaleString()}</span>
                    </div>
                    <div className="w-full bg-muted rounded-full h-3">
                      <div 
                        className="bg-gradient-primary h-3 rounded-full transition-all"
                        style={{ width: '100%' }}
                      />
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{totalTransactionsToday} transacciones</span>
                      <span>100%</span>
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Monto Inicial:</span>
                      <span className="font-medium">${registers[0]?.initialCash.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Efectivo Actual:</span>
                      <span className="font-medium">${registers[0]?.currentCash.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Diferencia:</span>
                      <span className="font-bold text-pos-success">
                        +${(registers[0]?.currentCash - registers[0]?.initialCash).toLocaleString()}
                      </span>
                    </div>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Dialog de Movimiento de Efectivo */}
      <Dialog open={showMovementDialog} onOpenChange={setShowMovementDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {movementType === 'deposit' ? 'Depósito de Efectivo' : 'Retiro de Efectivo'}
            </DialogTitle>
            <DialogDescription>
              {selectedRegister && `${movementType === 'deposit' ? 'Agregar' : 'Retirar'} efectivo de ${selectedRegister.name}`}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {selectedRegister && (
              <div className="p-4 glass rounded-lg">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Efectivo Actual:</span>
                  <span className="font-bold text-pos-success">${selectedRegister.currentCash.toLocaleString()}</span>
                </div>
              </div>
            )}
            
            <div className="space-y-2">
              <Label>Monto *</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={movementForm.amount}
                onChange={(e) => setMovementForm({...movementForm, amount: parseFloat(e.target.value)})}
                className="glass"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Descripción *</Label>
              <Textarea
                placeholder="Motivo del movimiento..."
                value={movementForm.description}
                onChange={(e) => setMovementForm({...movementForm, description: e.target.value})}
                className="glass"
                rows={3}
              />
            </div>
            
            <div className="space-y-2">
              <Label>Referencia</Label>
              <Input
                placeholder="Número de referencia (opcional)"
                value={movementForm.reference}
                onChange={(e) => setMovementForm({...movementForm, reference: e.target.value})}
                className="glass"
              />
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setShowMovementDialog(false)} className="glass">
              Cancelar
            </Button>
            <Button onClick={handleCashMovement} className="gradient-primary">
              {movementType === 'deposit' ? (
                <ArrowUpCircle className="w-4 h-4 mr-2" />
              ) : (
                <ArrowDownCircle className="w-4 h-4 mr-2" />
              )}
              Registrar {movementType === 'deposit' ? 'Depósito' : 'Retiro'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Arqueo */}
      <Dialog open={showCountDialog} onOpenChange={setShowCountDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Arqueo de Caja</DialogTitle>
            <DialogDescription>
              {selectedRegister && `Contar el efectivo en ${selectedRegister.name}`}
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {selectedRegister && (
              <div className="p-4 glass rounded-lg">
                <div className="flex justify-between text-sm">
                  <span className="text-muted-foreground">Efectivo Registrado:</span>
                  <span className="font-bold text-pos-info">${selectedRegister.currentCash.toLocaleString()}</span>
                </div>
              </div>
            )}
            
            <div className="space-y-4">
              <h4 className="font-medium">Billetes</h4>
              <div className="grid grid-cols-2 gap-4">
                {denominations.filter(d => d.type === 'bill').map((denom, index) => {
                  const cashIndex = cashCount.findIndex(c => c.denomination === denom.value);
                  return (
                    <div key={denom.value} className="flex items-center space-x-2">
                      <Label className="w-16">{denom.label}</Label>
                      <Input
                        type="number"
                        placeholder="0"
                        value={cashCount[cashIndex]?.quantity || 0}
                        onChange={(e) => updateCashCount(cashIndex, parseInt(e.target.value) || 0)}
                        className="w-20 glass"
                      />
                      <span className="text-sm text-muted-foreground w-20">
                        ${cashCount[cashIndex]?.total.toLocaleString() || 0}
                      </span>
                    </div>
                  );
                })}
              </div>
              
              <h4 className="font-medium">Monedas</h4>
              <div className="grid grid-cols-2 gap-4">
                {denominations.filter(d => d.type === 'coin').map((denom, index) => {
                  const cashIndex = cashCount.findIndex(c => c.denomination === denom.value);
                  return (
                    <div key={denom.value} className="flex items-center space-x-2">
                      <Label className="w-16">{denom.label}</Label>
                      <Input
                        type="number"
                        placeholder="0"
                        value={cashCount[cashIndex]?.quantity || 0}
                        onChange={(e) => updateCashCount(cashIndex, parseInt(e.target.value) || 0)}
                        className="w-20 glass"
                      />
                      <span className="text-sm text-muted-foreground w-20">
                        ${cashCount[cashIndex]?.total.toLocaleString() || 0}
                      </span>
                    </div>
                  );
                })}
              </div>
            </div>
            
            <div className="p-4 glass rounded-lg">
              <div className="flex justify-between text-lg font-bold">
                <span>Total Contado:</span>
                <span className="text-pos-success">
                  ${cashCount.reduce((sum, item) => sum + item.total, 0).toLocaleString()}
                </span>
              </div>
              {selectedRegister && (
                <div className="flex justify-between text-sm text-muted-foreground mt-2">
                  <span>Diferencia:</span>
                  <span className={
                    cashCount.reduce((sum, item) => sum + item.total, 0) - selectedRegister.currentCash === 0
                      ? 'text-pos-success'
                      : cashCount.reduce((sum, item) => sum + item.total, 0) - selectedRegister.currentCash > 0
                      ? 'text-pos-info'
                      : 'text-pos-danger'
                  }>
                    {(cashCount.reduce((sum, item) => sum + item.total, 0) - selectedRegister.currentCash) >= 0 ? '+' : ''}
                    ${(cashCount.reduce((sum, item) => sum + item.total, 0) - selectedRegister.currentCash).toLocaleString()}
                  </span>
                </div>
              )}
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setShowCountDialog(false)} className="glass">
              Cancelar
            </Button>
            <Button onClick={handleCashCount} className="gradient-primary">
              <Calculator className="w-4 h-4 mr-2" />
              Completar Arqueo
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Monto Inicial del Día */}
      <Dialog open={showInitialCashDialog} onOpenChange={setShowInitialCashDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Establecer Monto Inicial del Día</DialogTitle>
            <DialogDescription>
              Define el efectivo inicial para comenzar las operaciones del día
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <Alert className="border-pos-info/20 bg-pos-info/10">
              <Info className="h-4 w-4 text-pos-info" />
              <AlertDescription className="text-pos-info">
                Este monto será registrado como el efectivo inicial en la caja principal para el día {new Date().toLocaleDateString()}
              </AlertDescription>
            </Alert>
            
            <div className="space-y-2">
              <Label>Monto Inicial *</Label>
              <Input
                type="number"
                placeholder="0.00"
                value={initialCashForm.amount}
                onChange={(e) => setInitialCashForm({...initialCashForm, amount: parseFloat(e.target.value)})}
                className="glass"
              />
              <p className="text-xs text-muted-foreground">
                Ingresa el monto en efectivo con el que iniciarás las operaciones
              </p>
            </div>
            
            <div className="space-y-2">
              <Label>Notas</Label>
              <Textarea
                placeholder="Observaciones del monto inicial..."
                value={initialCashForm.notes}
                onChange={(e) => setInitialCashForm({...initialCashForm, notes: e.target.value})}
                className="glass"
                rows={3}
              />
            </div>
          </div>
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setShowInitialCashDialog(false)} className="glass">
              Cancelar
            </Button>
            <Button onClick={handleSetInitialCash} className="gradient-primary">
              <DollarSign className="w-4 h-4 mr-2" />
              Establecer Monto
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de Apertura de Sesión */}
      {/* Este dialog se mantiene para funcionalidad futura si se requiere */}
      <Dialog open={false} onOpenChange={() => {}}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Abrir Sesión de Caja</DialogTitle>
          </DialogHeader>
        </DialogContent>
      </Dialog>
    </div>
  );
}
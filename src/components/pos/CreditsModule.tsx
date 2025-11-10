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
  Wallet,
  AlertTriangle,
  CheckCircle,
  Clock,
  BookOpen,
  Receipt,
  Banknote,
  Eye,
  Edit,
  Download,
  AlertCircle,
  Users,
  TrendingDown
} from 'lucide-react';

interface CreditAccount {
  id: string;
  customerId: string;
  customerName: string;
  customerPhone: string;
  customerAddress: string;
  totalDebt: number;
  totalPaid: number;
  balance: number;
  lastPurchaseDate: Date;
  lastPaymentDate?: Date;
  status: 'active' | 'overdue' | 'paid';
  notes: string;
}

interface FiadoTransaction {
  id: string;
  accountId: string;
  customerName: string;
  type: 'compra' | 'abono';
  amount: number;
  balance: number;
  description: string;
  date: Date;
  items?: string;
}

const mockCreditAccounts: CreditAccount[] = [
  {
    id: "FIA-001",
    customerId: "CUST-001",
    customerName: "María González",
    customerPhone: "+57 300 123 4567",
    customerAddress: "Calle 45 #12-34",
    totalDebt: 85000,
    totalPaid: 72250,
    balance: 12750,
    lastPurchaseDate: new Date("2025-10-20"),
    lastPaymentDate: new Date("2025-10-15"),
    status: "active",
    notes: "Cliente de confianza"
  },
  {
    id: "FIA-002",
    customerId: "CUST-002",
    customerName: "Carlos Rodríguez",
    customerPhone: "+57 301 987 6543",
    customerAddress: "Carrera 7 #89-01",
    totalDebt: 45000,
    totalPaid: 36100,
    balance: 8900,
    lastPurchaseDate: new Date("2025-10-22"),
    lastPaymentDate: new Date("2025-10-18"),
    status: "active",
    notes: "Paga puntualmente"
  },
  {
    id: "FIA-003",
    customerId: "CUST-003",
    customerName: "Ana Martínez",
    customerPhone: "+57 302 555 1111",
    customerAddress: "Calle 12 #5-67",
    totalDebt: 125000,
    totalPaid: 79400,
    balance: 45600,
    lastPurchaseDate: new Date("2025-10-24"),
    lastPaymentDate: new Date("2025-09-30"),
    status: "overdue",
    notes: "Adeuda desde hace un mes"
  },
  {
    id: "FIA-004",
    customerId: "CUST-004",
    customerName: "Luis Ramírez",
    customerPhone: "+57 303 777 8888",
    customerAddress: "Avenida 15 #23-45",
    totalDebt: 28000,
    totalPaid: 13200,
    balance: 14800,
    lastPurchaseDate: new Date("2025-10-10"),
    lastPaymentDate: new Date("2025-09-20"),
    status: "overdue",
    notes: "Debe más de 30 días"
  }
];

export default function CreditsModule() {
  const { toast } = useToast();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedStatus, setSelectedStatus] = useState<'all' | 'active' | 'overdue' | 'paid'>('all');
  const [accounts, setAccounts] = useState<CreditAccount[]>(mockCreditAccounts);
  const [selectedAccount, setSelectedAccount] = useState<CreditAccount | null>(null);

  const filteredAccounts = accounts.filter(account => {
    const matchesSearch = account.customerName.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         account.customerPhone.includes(searchTerm) ||
                         account.id.includes(searchTerm);
    const matchesStatus = selectedStatus === 'all' || account.status === selectedStatus;
    return matchesSearch && matchesStatus;
  });

  const totalDebt = accounts.reduce((sum, acc) => sum + acc.balance, 0);
  const overdueAccounts = accounts.filter(acc => acc.status === 'overdue').length;
  const activeAccounts = accounts.filter(acc => acc.status === 'active').length;

  return (
    <div className="flex-1 space-y-6 p-8 pt-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Libretas de Fiado</h1>
          <p className="text-muted-foreground">
            Administra las cuentas fiadas de tus clientes
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline">
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
          <Dialog>
            <DialogTrigger asChild>
              <Button className="gradient-primary">
                <Plus className="w-4 h-4 mr-2" />
                Nueva Cuenta
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Abrir Nueva Libreta de Fiado</DialogTitle>
                <DialogDescription>
                  Registra un nuevo cliente para compras fiadas
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                <div>
                  <Label htmlFor="name">Nombre del Cliente *</Label>
                  <Input id="name" placeholder="Ej: María González" />
                </div>
                <div>
                  <Label htmlFor="phone">Teléfono *</Label>
                  <Input id="phone" placeholder="+57 300 123 4567" />
                </div>
                <div>
                  <Label htmlFor="address">Dirección</Label>
                  <Textarea id="address" placeholder="Calle 123 #45-67" rows={2} />
                </div>
                <div>
                  <Label htmlFor="notes">Notas</Label>
                  <Textarea id="notes" placeholder="Información adicional del cliente" rows={2} />
                </div>
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline">Cancelar</Button>
                <Button className="gradient-primary">
                  <BookOpen className="w-4 h-4 mr-2" />
                  Crear Libreta
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cuentas Activas</CardTitle>
            <Users className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeAccounts}</div>
            <p className="text-xs text-muted-foreground">de {accounts.length} totales</p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Por Cobrar</CardTitle>
            <Wallet className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalDebt.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">Saldo pendiente</p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vencidas</CardTitle>
            <AlertTriangle className="h-4 w-4 text-pos-danger" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-danger">{overdueAccounts}</div>
            <p className="text-xs text-muted-foreground">Requieren atención</p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Promedio por Cuenta</CardTitle>
            <TrendingDown className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">
              ${accounts.length > 0 ? Math.round(totalDebt / accounts.length).toLocaleString() : 0}
            </div>
            <p className="text-xs text-muted-foreground">Por cliente</p>
          </CardContent>
        </Card>
      </div>

      {/* Search and Filter */}
      <div className="flex space-x-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, teléfono o ID..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-10"
          />
        </div>
        <Select value={selectedStatus} onValueChange={(value: any) => setSelectedStatus(value)}>
          <SelectTrigger className="w-[180px]">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Todas</SelectItem>
            <SelectItem value="active">Activas</SelectItem>
            <SelectItem value="overdue">Vencidas</SelectItem>
            <SelectItem value="paid">Pagadas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Accounts List */}
      <Card className="glass">
        <CardHeader>
          <CardTitle>Libretas de Fiado</CardTitle>
          <CardDescription>
            {filteredAccounts.length} cuenta{filteredAccounts.length !== 1 ? 's' : ''} encontrada{filteredAccounts.length !== 1 ? 's' : ''}
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[500px]">
            <div className="space-y-4">
              {filteredAccounts.map((account) => (
                <Card key={account.id} className="p-4 hover:bg-accent/50 transition-colors cursor-pointer">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1 flex-1">
                      <div className="flex items-center space-x-2">
                        <h3 className="font-semibold">{account.customerName}</h3>
                        <Badge variant={
                          account.status === 'active' ? 'default' :
                          account.status === 'overdue' ? 'destructive' : 'secondary'
                        }>
                          {account.status === 'active' ? 'Activa' :
                           account.status === 'overdue' ? 'Vencida' : 'Pagada'}
                        </Badge>
                      </div>
                      <div className="text-sm text-muted-foreground space-y-1">
                        <div className="flex items-center">
                          <User className="w-3 h-3 mr-2" />
                          {account.customerPhone} • {account.id}
                        </div>
                        <div>{account.customerAddress}</div>
                        <div className="flex items-center space-x-4 text-xs mt-2">
                          <span>
                            Última compra: {account.lastPurchaseDate.toLocaleDateString()}
                          </span>
                          {account.lastPaymentDate && (
                            <span>
                              Último abono: {account.lastPaymentDate.toLocaleDateString()}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-end space-y-2">
                      <div className="text-right">
                        <div className={`text-2xl font-bold ${account.balance > 0 ? 'text-pos-danger' : 'text-pos-success'}`}>
                          ${account.balance.toLocaleString()}
                        </div>
                        <p className="text-xs text-muted-foreground">Saldo pendiente</p>
                      </div>
                      <div className="flex space-x-1">
                        <Button size="sm" variant="outline">
                          <Eye className="w-4 h-4" />
                        </Button>
                        <Button size="sm" variant="outline">
                          <Banknote className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </div>
                  {account.notes && (
                    <div className="mt-2 text-sm text-muted-foreground italic">
                      📝 {account.notes}
                    </div>
                  )}
                </Card>
              ))}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}

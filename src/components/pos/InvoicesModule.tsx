import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import {
  Search,
  Plus,
  Eye,
  Edit,
  Download,
  Trash2,
  FileText,
  Calendar,
  DollarSign,
  User,
  Filter,
  RefreshCw,
  Printer,
  Send,
  CheckCircle,
  XCircle,
  Clock,
  ShoppingBag,
  Receipt,
  Package,
  CreditCard,
  AlertTriangle,
  TrendingUp,
  Users,
  Home,
  Store,
} from "lucide-react";
import { salesService, type Sale } from "@/services/salesService";
import { customersService } from "@/services/customersService";
import { useToast } from "@/hooks/use-toast";
import { useCountryConfig } from "@/hooks/useCountryConfig";
import { useConfigEvents } from "@/hooks/useEventBus";

// Interfaz específica para abarrotes - más simple y directa
interface ReceiptItem {
  id: string;
  productName: string;
  quantity: number;
  unitPrice: number;
  total: number;
  category: string;
}

// Factura/Recibo simplificado para abarrotes
interface GroceryReceipt {
  id: string;
  receiptNumber: string;
  date: Date;
  customerName?: string;
  customerPhone?: string;
  customerAddress?: string;
  items: ReceiptItem[];
  subtotal: number;
  tax: number;
  total: number;
  paymentMethod: 'cash' | 'card' | 'transfer';
  status: 'completed' | 'refunded' | 'partial_refund';
  cashierName: string;
  notes?: string;
  isCredit?: boolean;
  creditDueDate?: Date;
}

const statusConfig = {
  completed: { label: "Completada", color: "bg-green-500", icon: CheckCircle },
  refunded: { label: "Devuelto", color: "bg-red-500", icon: XCircle },
  partial_refund: { label: "Dev. Parcial", color: "bg-yellow-500", icon: AlertTriangle },
};

const paymentMethodConfig = {
  cash: { label: "Efectivo", icon: DollarSign, color: "text-green-600" },
  card: { label: "Tarjeta", icon: CreditCard, color: "text-blue-600" },
  transfer: { label: "Transferencia", icon: Send, color: "text-purple-600" },
};

export function InvoicesModule() {
  const [loading, setLoading] = useState(true);
  const [receipts, setReceipts] = useState<GroceryReceipt[]>([]);
  const [selectedReceipt, setSelectedReceipt] = useState<GroceryReceipt | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [paymentFilter, setPaymentFilter] = useState<string>("all");
  const [dateRange, setDateRange] = useState<string>("today");
  const [sortBy, setSortBy] = useState<string>("date");
  const { toast } = useToast();
  const { formatPrice } = useCountryConfig();

  // Estado para configuración de empresa
  const [companySettings, setCompanySettings] = useState(() => {
    const saved = localStorage.getItem('companySettings');
    return saved ? JSON.parse(saved) : {
      name: 'Mi Abarrotes',
      address: 'Calle 123 #45-67, Barrio Centro\nBogotá, Colombia',
      phone: '(601) 234-5678',
      email: 'ventas@miabarrotes.com',
      taxId: '123.456.789-0',
      logo: '',
      website: 'www.miabarrotes.com'
    };
  });

  // Cargar recibos de ventas desde Firebase
  useEffect(() => {
    loadReceipts();
  }, []);

  // Escuchar cambios en configuración de empresa
  useConfigEvents({
    onConfigUpdated: (data) => {
      if (data?.type === 'company') {
        setCompanySettings(data.settings);
        toast({
          title: "Configuración actualizada",
          description: "Los datos de la empresa se han actualizado en los recibos"
        });
      }
    }
  });

  const loadReceipts = async () => {
    try {
      setLoading(true);
      
      // Obtener todas las ventas
      const sales = await salesService.getSales();
      
      // Convertir ventas a recibos para abarrotes
      const receiptsData: GroceryReceipt[] = sales.map((sale, index) => ({
        id: sale.id,
        receiptNumber: `REC-${new Date(sale.date).getFullYear()}-${String(index + 1).padStart(4, '0')}`,
        date: sale.date,
        customerName: sale.customer?.name,
        customerPhone: '', // No disponible en el tipo Sale.customer
        customerAddress: '', // No disponible en el tipo Sale.customer
        items: sale.items.map(item => ({
          id: item.id,
          productName: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.totalPrice,
          category: getProductCategory(item.productName) // Categorizar productos
        })),
        subtotal: sale.subtotal,
        tax: sale.tax,
        total: sale.total,
        paymentMethod: getPaymentMethod(sale.paymentMethod),
        status: sale.status === 'completed' ? 'completed' : 'completed',
        cashierName: 'Cajero Principal', // En un sistema real, obtener del usuario logueado
        notes: sale.notes,
        isCredit: false // Por defecto no es crédito en abarrotes
      }));
      
      setReceipts(receiptsData);
    } catch (error) {
      console.error('Error cargando recibos:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los recibos de venta",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Función helper para obtener categoría del producto basado en el nombre
  const getProductCategory = (productName: string): string => {
    const name = productName.toLowerCase();
    if (name.includes('coca') || name.includes('gaseosa') || name.includes('jugo')) return 'Bebidas y Refrescos';
    if (name.includes('pan') || name.includes('torta') || name.includes('galleta')) return 'Panadería y Pastelería';
    if (name.includes('leche') || name.includes('queso') || name.includes('yogurt')) return 'Lácteos y Huevos';
    if (name.includes('arroz') || name.includes('frijol') || name.includes('pasta')) return 'Despensa Básica';
    if (name.includes('aceite') || name.includes('sal') || name.includes('azúcar')) return 'Aceites y Condimentos';
    if (name.includes('carne') || name.includes('pollo') || name.includes('jamón')) return 'Carnes y Embutidos';
    return 'Otros';
  };

  // Función helper para mapear métodos de pago
  const getPaymentMethod = (method: string): 'cash' | 'card' | 'transfer' => {
    switch (method) {
      case 'cash': return 'cash';
      case 'card': return 'card';
      case 'transfer': return 'transfer';
      default: return 'cash';
    }
  };

  // Filtrar recibos según criterios específicos de abarrotes
  const filteredReceipts = receipts.filter(receipt => {
    const matchesSearch = 
      receipt.receiptNumber.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (receipt.customerName && receipt.customerName.toLowerCase().includes(searchQuery.toLowerCase())) ||
      receipt.items.some(item => item.productName.toLowerCase().includes(searchQuery.toLowerCase()));
    
    const matchesStatus = statusFilter === "all" || receipt.status === statusFilter;
    const matchesPayment = paymentFilter === "all" || receipt.paymentMethod === paymentFilter;
    
    // Filtro por rango de fecha
    const today = new Date();
    const receiptDate = new Date(receipt.date);
    let matchesDate = true;
    
    switch (dateRange) {
      case "today":
        matchesDate = receiptDate.toDateString() === today.toDateString();
        break;
      case "yesterday":
        const yesterday = new Date(today);
        yesterday.setDate(yesterday.getDate() - 1);
        matchesDate = receiptDate.toDateString() === yesterday.toDateString();
        break;
      case "week":
        const weekAgo = new Date(today);
        weekAgo.setDate(weekAgo.getDate() - 7);
        matchesDate = receiptDate >= weekAgo;
        break;
      case "month":
        const monthAgo = new Date(today);
        monthAgo.setMonth(monthAgo.getMonth() - 1);
        matchesDate = receiptDate >= monthAgo;
        break;
      default:
        matchesDate = true;
    }
    
    return matchesSearch && matchesStatus && matchesPayment && matchesDate;
  });

  const sortedReceipts = [...filteredReceipts].sort((a, b) => {
    switch (sortBy) {
      case "date":
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      case "amount":
        return b.total - a.total;
      case "customer":
        const aName = a.customerName || 'Cliente General';
        const bName = b.customerName || 'Cliente General';
        return aName.localeCompare(bName);
      case "items":
        return b.items.length - a.items.length;
      default:
        return 0;
    }
  });

  // Función para procesar devolución parcial o completa
  const processRefund = (receiptId: string, isPartial: boolean = false) => {
    setReceipts(prev => prev.map(receipt =>
      receipt.id === receiptId 
        ? { ...receipt, status: isPartial ? 'partial_refund' : 'refunded' }
        : receipt
    ));
    
    toast({
      title: "Devolución procesada",
      description: `${isPartial ? 'Devolución parcial' : 'Devolución completa'} registrada correctamente`,
    });
  };

  // Función para reimprimir recibo
  const reprintReceipt = (receipt: GroceryReceipt) => {
    toast({
      title: "Reimprimiendo recibo",
      description: `Recibo ${receipt.receiptNumber} enviado a impresora`,
    });
  };

  // Obtener resumen de ventas específico para abarrotes
  const getSalesSummary = () => {
    const totalSales = filteredReceipts.reduce((sum, receipt) => sum + receipt.total, 0);
    const totalTransactions = filteredReceipts.length;
    const cashSales = filteredReceipts.filter(r => r.paymentMethod === 'cash').reduce((sum, r) => sum + r.total, 0);
    const cardSales = filteredReceipts.filter(r => r.paymentMethod === 'card').reduce((sum, r) => sum + r.total, 0);
    const transferSales = filteredReceipts.filter(r => r.paymentMethod === 'transfer').reduce((sum, r) => sum + r.total, 0);
    const completedSales = filteredReceipts.filter(r => r.status === 'completed').length;
    const refundedSales = filteredReceipts.filter(r => r.status === 'refunded' || r.status === 'partial_refund').length;
    
    // Top productos vendidos
    const productSales: { [key: string]: { quantity: number; total: number } } = {};
    filteredReceipts.forEach(receipt => {
      receipt.items.forEach(item => {
        if (!productSales[item.productName]) {
          productSales[item.productName] = { quantity: 0, total: 0 };
        }
        productSales[item.productName].quantity += item.quantity;
        productSales[item.productName].total += item.total;
      });
    });

    return { 
      totalSales, 
      totalTransactions, 
      cashSales, 
      cardSales, 
      transferSales, 
      completedSales, 
      refundedSales,
      productSales,
      averageTicket: totalTransactions > 0 ? totalSales / totalTransactions : 0
    };
  };

  const summary = getSalesSummary();

  return (
    <div className="p-6 space-y-6 animate-slide-up">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <RefreshCw className="h-8 w-8 animate-spin text-pos-primary" />
            <p className="text-muted-foreground">Cargando recibos de venta...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Header mejorado para abarrotes */}
          <div className="glass rounded-lg p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-gradient-to-r from-blue-500 to-blue-600 rounded-lg">
                  <Receipt className="w-8 h-8 text-white" />
                </div>
                <div>
                  <h1 className="text-3xl font-bold tracking-tight">Recibos de Venta</h1>
                  <p className="text-muted-foreground">Gestión completa de recibos y facturación para tu abarrotes</p>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <Button variant="outline" className="glass">
                  <Printer className="w-4 h-4 mr-2" />
                  Configurar Impresora
                </Button>
                <Button variant="outline" className="glass">
                  <Download className="w-4 h-4 mr-2" />
                  Exportar Reporte
                </Button>
              </div>
            </div>

            {/* Estadísticas rápidas del día */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center">
                <div className="text-2xl font-bold text-pos-success">{summary.totalTransactions}</div>
                <div className="text-sm text-muted-foreground">Ventas {dateRange === 'today' ? 'Hoy' : 'Período'}</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-pos-primary">{formatPrice(summary.totalSales)}</div>
                <div className="text-sm text-muted-foreground">Total Vendido</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-pos-info">{formatPrice(summary.averageTicket)}</div>
                <div className="text-sm text-muted-foreground">Ticket Promedio</div>
              </div>
              <div className="text-center">
                <div className="text-2xl font-bold text-pos-warning">{summary.refundedSales}</div>
                <div className="text-sm text-muted-foreground">Devoluciones</div>
              </div>
            </div>
          </div>
          {/* Tarjetas de resumen específicas para abarrotes */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="glass border-l-4 border-l-green-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ventas en Efectivo</CardTitle>
                <DollarSign className="h-5 w-5 text-green-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-green-600">{formatPrice(summary.cashSales)}</div>
                <p className="text-xs text-muted-foreground">
                  {filteredReceipts.filter(r => r.paymentMethod === 'cash').length} transacciones
                </p>
              </CardContent>
            </Card>

            <Card className="glass border-l-4 border-l-blue-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ventas con Tarjeta</CardTitle>
                <CreditCard className="h-5 w-5 text-blue-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-blue-600">{formatPrice(summary.cardSales)}</div>
                <p className="text-xs text-muted-foreground">
                  {filteredReceipts.filter(r => r.paymentMethod === 'card').length} transacciones
                </p>
              </CardContent>
            </Card>

            <Card className="glass border-l-4 border-l-purple-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Transferencias</CardTitle>
                <Send className="h-5 w-5 text-purple-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-purple-600">{formatPrice(summary.transferSales)}</div>
                <p className="text-xs text-muted-foreground">
                  {filteredReceipts.filter(r => r.paymentMethod === 'transfer').length} transacciones
                </p>
              </CardContent>
            </Card>

            <Card className="glass border-l-4 border-l-orange-500">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Productos Vendidos</CardTitle>
                <Package className="h-5 w-5 text-orange-500" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold text-orange-600">
                  {Object.values(summary.productSales).reduce((sum, p) => sum + p.quantity, 0)}
                </div>
                <p className="text-xs text-muted-foreground">
                  unidades totales
                </p>
              </CardContent>
            </Card>
          </div>
          {/* Filtros y búsqueda específicos para abarrotes */}
          <Card className="glass">
            <CardContent className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
                {/* Búsqueda */}
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar por recibo, cliente o producto..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 glass"
                  />
                </div>
                
                {/* Filtro por período */}
                <Select value={dateRange} onValueChange={setDateRange}>
                  <SelectTrigger className="glass">
                    <Calendar className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Período" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="today">Hoy</SelectItem>
                    <SelectItem value="yesterday">Ayer</SelectItem>
                    <SelectItem value="week">Esta Semana</SelectItem>
                    <SelectItem value="month">Este Mes</SelectItem>
                    <SelectItem value="all">Todos los Períodos</SelectItem>
                  </SelectContent>
                </Select>

                {/* Filtro por método de pago */}
                <Select value={paymentFilter} onValueChange={setPaymentFilter}>
                  <SelectTrigger className="glass">
                    <CreditCard className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Método de Pago" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Todos los Métodos</SelectItem>
                    <SelectItem value="cash">Efectivo</SelectItem>
                    <SelectItem value="card">Tarjeta</SelectItem>
                    <SelectItem value="transfer">Transferencia</SelectItem>
                  </SelectContent>
                </Select>

                {/* Ordenar por */}
                <Select value={sortBy} onValueChange={setSortBy}>
                  <SelectTrigger className="glass">
                    <Filter className="w-4 h-4 mr-2" />
                    <SelectValue placeholder="Ordenar por" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="date">Fecha (Reciente)</SelectItem>
                    <SelectItem value="amount">Monto (Mayor)</SelectItem>
                    <SelectItem value="customer">Cliente (A-Z)</SelectItem>
                    <SelectItem value="items">Cantidad Items</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              {/* Acciones rápidas */}
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-2 text-sm text-muted-foreground">
                  <FileText className="w-4 h-4" />
                  <span>Mostrando {sortedReceipts.length} de {receipts.length} recibos</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Button variant="outline" size="sm" onClick={loadReceipts} className="glass">
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Actualizar
                  </Button>
                  <Button variant="outline" size="sm" className="glass">
                    <TrendingUp className="w-4 h-4 mr-2" />
                    Reporte Detallado
                  </Button>
                </div>
              </div>
            </CardContent>
          </Card>
          {/* Tabla de recibos optimizada para abarrotes */}
          <Card className="glass">
            <CardHeader className="pb-3">
              <div className="flex items-center justify-between">
                <CardTitle className="flex items-center space-x-2">
                  <ShoppingBag className="w-5 h-5" />
                  <span>Historial de Ventas</span>
                </CardTitle>
                <Badge variant="secondary" className="glass">
                  {sortedReceipts.length} recibos
                </Badge>
              </div>
            </CardHeader>
            <CardContent className="p-0">
              <ScrollArea className="h-[600px]">
                <Table>
                  <TableHeader className="sticky top-0 bg-background">
                    <TableRow>
                      <TableHead>Recibo</TableHead>
                      <TableHead>Fecha/Hora</TableHead>
                      <TableHead>Cliente</TableHead>
                      <TableHead>Items</TableHead>
                      <TableHead>Método Pago</TableHead>
                      <TableHead>Total</TableHead>
                      <TableHead>Estado</TableHead>
                      <TableHead>Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {sortedReceipts.map((receipt) => {
                      const StatusIcon = statusConfig[receipt.status].icon;
                      const PaymentIcon = paymentMethodConfig[receipt.paymentMethod].icon;
                      
                      return (
                        <TableRow key={receipt.id} className="hover:bg-gray-50/50">
                          <TableCell>
                            <div className="font-mono text-sm font-medium">
                              {receipt.receiptNumber}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {receipt.cashierName}
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <div className="text-sm">
                              {new Date(receipt.date).toLocaleDateString('es-CO')}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {new Date(receipt.date).toLocaleTimeString('es-CO', { 
                                hour: '2-digit', 
                                minute: '2-digit' 
                              })}
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <div className="text-sm">
                              {receipt.customerName || (
                                <span className="text-muted-foreground italic">Cliente General</span>
                              )}
                            </div>
                            {receipt.customerPhone && (
                              <div className="text-xs text-muted-foreground">
                                {receipt.customerPhone}
                              </div>
                            )}
                          </TableCell>
                          
                          <TableCell>
                            <div className="text-sm font-medium">
                              {receipt.items.length} productos
                            </div>
                            <div className="text-xs text-muted-foreground">
                              {receipt.items.reduce((sum, item) => sum + item.quantity, 0)} unidades
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <div className={`flex items-center space-x-1 text-sm ${paymentMethodConfig[receipt.paymentMethod].color}`}>
                              <PaymentIcon className="w-4 h-4" />
                              <span>{paymentMethodConfig[receipt.paymentMethod].label}</span>
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <div className="text-sm font-bold text-pos-success">
                              {formatPrice(receipt.total)}
                            </div>
                            <div className="text-xs text-muted-foreground">
                              + {formatPrice(receipt.tax)} IVA
                            </div>
                          </TableCell>
                          
                          <TableCell>
                            <Badge className={`${statusConfig[receipt.status].color} text-white text-xs`}>
                              <StatusIcon className="w-3 h-3 mr-1" />
                              {statusConfig[receipt.status].label}
                            </Badge>
                          </TableCell>
                          
                          <TableCell>
                            <div className="flex items-center space-x-1">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setSelectedReceipt(receipt);
                                  setIsViewDialogOpen(true);
                                }}
                                className="h-8 w-8 p-0"
                              >
                                <Eye className="h-3 w-3" />
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => reprintReceipt(receipt)}
                                className="h-8 w-8 p-0"
                              >
                                <Printer className="h-3 w-3" />
                              </Button>
                              {receipt.status === 'completed' && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => processRefund(receipt.id)}
                                  className="h-8 w-8 p-0 text-orange-600 hover:text-orange-700"
                                >
                                  <RefreshCw className="h-3 w-3" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      );
                    })}
                  </TableBody>
                </Table>
              
                {sortedReceipts.length === 0 && (
                  <div className="p-8 text-center text-muted-foreground">
                    <Receipt className="w-12 h-12 mx-auto mb-4 opacity-50" />
                    <p className="font-medium">No se encontraron recibos</p>
                    <p className="text-sm">
                      {dateRange === 'today' 
                        ? 'No hay ventas registradas para hoy' 
                        : 'Prueba ajustando los filtros de búsqueda'
                      }
                    </p>
                  </div>
                )}
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Diálogo de detalle del recibo - Específico para abarrotes */}
          <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              {selectedReceipt && (
                <>
                  <DialogHeader>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-3">
                        <div className="p-2 bg-gradient-to-r from-green-500 to-green-600 rounded-lg">
                          <Receipt className="w-6 h-6 text-white" />
                        </div>
                        <div>
                          <DialogTitle>Recibo de Venta #{selectedReceipt.receiptNumber}</DialogTitle>
                          <DialogDescription>
                            {new Date(selectedReceipt.date).toLocaleString('es-CO')} • {selectedReceipt.cashierName}
                          </DialogDescription>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Badge className={`${statusConfig[selectedReceipt.status].color} text-white`}>
                          {statusConfig[selectedReceipt.status].label}
                        </Badge>
                        <Badge variant="outline" className={paymentMethodConfig[selectedReceipt.paymentMethod].color}>
                          {paymentMethodConfig[selectedReceipt.paymentMethod].label}
                        </Badge>
                      </div>
                    </div>
                  </DialogHeader>

                  <div className="space-y-6">
                    {/* Información del negocio y cliente */}
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <Card className="glass">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg flex items-center">
                            <Store className="w-5 h-5 mr-2" />
                            {companySettings.name}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm space-y-1">
                          <p>NIT: {companySettings.taxId}</p>
                          <p>{companySettings.address}</p>
                          <p>Tel: {companySettings.phone}</p>
                          <p>Email: {companySettings.email}</p>
                          {companySettings.website && (
                            <p>Web: {companySettings.website}</p>
                          )}
                        </CardContent>
                      </Card>
                      
                      <Card className="glass">
                        <CardHeader className="pb-3">
                          <CardTitle className="text-lg flex items-center">
                            <User className="w-5 h-5 mr-2" />
                            {selectedReceipt.customerName || 'Cliente General'}
                          </CardTitle>
                        </CardHeader>
                        <CardContent className="text-sm space-y-1">
                          {selectedReceipt.customerPhone && <p>Tel: {selectedReceipt.customerPhone}</p>}
                          {selectedReceipt.customerAddress && <p>{selectedReceipt.customerAddress}</p>}
                          {!selectedReceipt.customerName && (
                            <p className="text-muted-foreground italic">Venta sin registro de cliente</p>
                          )}
                        </CardContent>
                      </Card>
                    </div>

                    {/* Productos comprados */}
                    <Card className="glass">
                      <CardHeader>
                        <CardTitle className="flex items-center justify-between">
                          <span className="flex items-center">
                            <Package className="w-5 h-5 mr-2" />
                            Productos Comprados
                          </span>
                          <Badge variant="secondary">
                            {selectedReceipt.items.length} productos
                          </Badge>
                        </CardTitle>
                      </CardHeader>
                      <CardContent>
                        <Table>
                          <TableHeader>
                            <TableRow>
                              <TableHead>Producto</TableHead>
                              <TableHead>Categoría</TableHead>
                              <TableHead className="text-center">Cant.</TableHead>
                              <TableHead className="text-right">P. Unit.</TableHead>
                              <TableHead className="text-right">Total</TableHead>
                            </TableRow>
                          </TableHeader>
                          <TableBody>
                            {selectedReceipt.items.map((item) => (
                              <TableRow key={item.id}>
                                <TableCell className="font-medium">{item.productName}</TableCell>
                                <TableCell>
                                  <Badge variant="outline" className="text-xs">
                                    {item.category}
                                  </Badge>
                                </TableCell>
                                <TableCell className="text-center">{item.quantity}</TableCell>
                                <TableCell className="text-right">{formatPrice(item.unitPrice)}</TableCell>
                                <TableCell className="text-right font-medium">{formatPrice(item.total)}</TableCell>
                              </TableRow>
                            ))}
                          </TableBody>
                        </Table>
                      </CardContent>
                    </Card>

                    {/* Resumen de totales */}
                    <Card className="glass border-l-4 border-l-green-500">
                      <CardContent className="p-6">
                        <div className="space-y-3">
                          <div className="flex justify-between text-lg">
                            <span>Subtotal:</span>
                            <span className="font-medium">{formatPrice(selectedReceipt.subtotal)}</span>
                          </div>
                          <div className="flex justify-between">
                            <span>IVA (19%):</span>
                            <span className="font-medium">{formatPrice(selectedReceipt.tax)}</span>
                          </div>
                          <Separator />
                          <div className="flex justify-between text-xl font-bold">
                            <span>Total Pagado:</span>
                            <span className="text-pos-success">{formatPrice(selectedReceipt.total)}</span>
                          </div>
                          <div className="flex justify-between text-sm text-muted-foreground">
                            <span>Método de pago:</span>
                            <span className="flex items-center">
                              {React.createElement(paymentMethodConfig[selectedReceipt.paymentMethod].icon, { 
                                className: "w-4 h-4 mr-1" 
                              })}
                              {paymentMethodConfig[selectedReceipt.paymentMethod].label}
                            </span>
                          </div>
                        </div>
                      </CardContent>
                    </Card>

                    {/* Notas adicionales */}
                    {selectedReceipt.notes && (
                      <Card className="glass">
                        <CardHeader>
                          <CardTitle className="text-lg flex items-center">
                            <FileText className="w-5 h-5 mr-2" />
                            Notas Adicionales
                          </CardTitle>
                        </CardHeader>
                        <CardContent>
                          <p className="text-sm text-muted-foreground">{selectedReceipt.notes}</p>
                        </CardContent>
                      </Card>
                    )}

                    {/* Acciones disponibles */}
                    <div className="flex flex-col sm:flex-row justify-end space-y-2 sm:space-y-0 sm:space-x-2">
                      <Button variant="outline" onClick={() => reprintReceipt(selectedReceipt)}>
                        <Printer className="w-4 h-4 mr-2" />
                        Reimprimir Recibo
                      </Button>
                      <Button variant="outline">
                        <Download className="w-4 h-4 mr-2" />
                        Descargar PDF
                      </Button>
                      {selectedReceipt.status === 'completed' && (
                        <>
                          <Button 
                            variant="outline" 
                            className="text-orange-600 hover:text-orange-700 border-orange-300"
                            onClick={() => processRefund(selectedReceipt.id, true)}
                          >
                            <RefreshCw className="w-4 h-4 mr-2" />
                            Devolución Parcial
                          </Button>
                          <Button 
                            variant="outline" 
                            className="text-red-600 hover:text-red-700 border-red-300"
                            onClick={() => processRefund(selectedReceipt.id, false)}
                          >
                            <XCircle className="w-4 h-4 mr-2" />
                            Devolución Completa
                          </Button>
                        </>
                      )}
                    </div>

                    {/* Pie de recibo */}
                    <div className="text-center text-sm text-muted-foreground border-t pt-4">
                      <p>¡Gracias por su compra!</p>
                      <p>Recibo generado el {new Date().toLocaleString('es-CO')}</p>
                      <p className="font-mono text-xs">{selectedReceipt.id}</p>
                    </div>
                  </div>
                </>
              )}
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
import { useState, useEffect } from "react";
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
} from "lucide-react";
import { salesService, type Sale } from "@/services/salesService";
import { customersService } from "@/services/customersService";
import { useToast } from "@/hooks/use-toast";

interface InvoiceItem {
  id: string;
  description: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

// Interfaz simplificada para facturas derivadas de ventas
interface Invoice {
  id: string;
  number: string;
  date: Date;
  dueDate: string;
  customerName: string;
  customerEmail: string;
  customerAddress: string;
  items: InvoiceItem[];
  subtotal: number;
  tax: number;
  total: number;
  status: 'draft' | 'sent' | 'paid' | 'overdue' | 'cancelled';
  notes?: string;
}

const statusConfig = {
  draft: { label: "Borrador", color: "bg-gray-500", icon: Clock },
  sent: { label: "Enviada", color: "bg-blue-500", icon: Send },
  paid: { label: "Pagada", color: "bg-green-500", icon: CheckCircle },
  overdue: { label: "Vencida", color: "bg-red-500", icon: XCircle },
  cancelled: { label: "Cancelada", color: "bg-gray-400", icon: XCircle },
};

export function InvoicesModule() {
  const [loading, setLoading] = useState(true);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [selectedInvoice, setSelectedInvoice] = useState<Invoice | null>(null);
  const [isViewDialogOpen, setIsViewDialogOpen] = useState(false);
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<string>("date");
  const { toast } = useToast();

  // Cargar facturas de Firebase al montar el componente
  useEffect(() => {
    loadInvoices();
  }, []);

  const loadInvoices = async () => {
    try {
      setLoading(true);
      
      // Obtener ventas completadas que se pueden convertir en facturas
      const sales = await salesService.getSales();
      const completedSales = sales.filter(sale => sale.status === 'completed');
      
      // Convertir ventas a facturas
      const invoicesData: Invoice[] = completedSales.map((sale, index) => ({
        id: sale.id,
        number: sale.receiptNumber || `INV-${new Date().getFullYear()}-${String(index + 1).padStart(3, '0')}`,
        date: sale.date,
        dueDate: new Date(sale.date.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 días después
        customerName: sale.customer?.name || 'Cliente General',
        customerEmail: sale.customer?.email || '',
        customerAddress: sale.customer?.email || 'Dirección no disponible',
        items: sale.items.map(item => ({
          id: item.id,
          description: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          total: item.totalPrice
        })),
        subtotal: sale.subtotal,
        tax: sale.tax,
        total: sale.total,
        status: 'sent' as const,
        notes: sale.notes
      }));
      
      setInvoices(invoicesData);
    } catch (error) {
      console.error('Error cargando facturas:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar las facturas",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Nuevo estado para el formulario de creación
  const [newInvoice, setNewInvoice] = useState<Partial<Invoice>>({
    customerName: "",
    customerEmail: "",
    customerAddress: "",
    items: [],
    notes: "",
    status: 'draft',
  });

  const [newItem, setNewItem] = useState<Partial<InvoiceItem>>({
    description: "",
    quantity: 1,
    unitPrice: 0,
  });

  const filteredInvoices = invoices.filter(invoice => {
    const matchesSearch = 
      invoice.number.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.customerName.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === "all" || invoice.status === statusFilter;
    
    return matchesSearch && matchesStatus;
  });

  const sortedInvoices = [...filteredInvoices].sort((a, b) => {
    switch (sortBy) {
      case "date":
        return new Date(b.date).getTime() - new Date(a.date).getTime();
      case "amount":
        return b.total - a.total;
      case "customer":
        return a.customerName.localeCompare(b.customerName);
      default:
        return 0;
    }
  });

  const addItemToNewInvoice = () => {
    if (!newItem.description || !newItem.quantity || !newItem.unitPrice) return;
    
    const item: InvoiceItem = {
      id: Date.now().toString(),
      description: newItem.description,
      quantity: newItem.quantity!,
      unitPrice: newItem.unitPrice!,
      total: newItem.quantity! * newItem.unitPrice!,
    };

    setNewInvoice(prev => ({
      ...prev,
      items: [...(prev.items || []), item],
    }));

    setNewItem({
      description: "",
      quantity: 1,
      unitPrice: 0,
    });
  };

  const removeItemFromNewInvoice = (itemId: string) => {
    setNewInvoice(prev => ({
      ...prev,
      items: prev.items?.filter(item => item.id !== itemId) || [],
    }));
  };

  const calculateInvoiceTotal = (items: InvoiceItem[]) => {
    const subtotal = items.reduce((sum, item) => sum + item.total, 0);
    const tax = subtotal * 0.16; // 16% IVA
    return {
      subtotal,
      tax,
      total: subtotal + tax,
    };
  };

  const saveNewInvoice = () => {
    if (!newInvoice.customerName || !newInvoice.items?.length) return;

    const { subtotal, tax, total } = calculateInvoiceTotal(newInvoice.items);
    const invoiceNumber = `INV-2025-${String(invoices.length + 1).padStart(3, '0')}`;
    
    const invoice: Invoice = {
      id: Date.now().toString(),
      number: invoiceNumber,
      date: new Date(),
      dueDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 días
      customerName: newInvoice.customerName!,
      customerEmail: newInvoice.customerEmail || "",
      customerAddress: newInvoice.customerAddress || "",
      items: newInvoice.items,
      subtotal,
      tax,
      total,
      status: newInvoice.status as Invoice['status'] || 'draft',
      notes: newInvoice.notes,
    };

    setInvoices(prev => [invoice, ...prev]);
    setNewInvoice({
      customerName: "",
      customerEmail: "",
      customerAddress: "",
      items: [],
      notes: "",
      status: 'draft',
    });
    setIsCreateDialogOpen(false);
  };

  const updateInvoiceStatus = (invoiceId: string, newStatus: Invoice['status']) => {
    setInvoices(prev => prev.map(invoice =>
      invoice.id === invoiceId ? { ...invoice, status: newStatus } : invoice
    ));
  };

  const deleteInvoice = (invoiceId: string) => {
    setInvoices(prev => prev.filter(invoice => invoice.id !== invoiceId));
  };

  const getTotalSummary = () => {
    const totalAmount = filteredInvoices.reduce((sum, inv) => sum + inv.total, 0);
    const paidAmount = filteredInvoices.filter(inv => inv.status === 'paid').reduce((sum, inv) => sum + inv.total, 0);
    const pendingAmount = filteredInvoices.filter(inv => inv.status === 'sent').reduce((sum, inv) => sum + inv.total, 0);
    const overdueAmount = filteredInvoices.filter(inv => inv.status === 'overdue').reduce((sum, inv) => sum + inv.total, 0);

    return { totalAmount, paidAmount, pendingAmount, overdueAmount };
  };

  const summary = getTotalSummary();

  return (
    <div className="p-6 space-y-6 animate-slide-up">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <RefreshCw className="h-8 w-8 animate-spin text-pos-primary" />
            <p className="text-muted-foreground">Cargando facturas...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Facturación</h1>
              <p className="text-muted-foreground">Gestiona tus facturas y facturación</p>
            </div>
            <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
              <DialogTrigger asChild>
                <Button className="gradient-primary">
              <Plus className="w-4 h-4 mr-2" />
              Nueva Factura
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle>Crear Nueva Factura</DialogTitle>
              <DialogDescription>
                Completa los datos para generar una nueva factura
              </DialogDescription>
            </DialogHeader>
            
            <div className="space-y-6">
              {/* Información del Cliente */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="customerName">Nombre del Cliente *</Label>
                  <Input
                    id="customerName"
                    value={newInvoice.customerName || ""}
                    onChange={(e) => setNewInvoice(prev => ({ ...prev, customerName: e.target.value }))}
                    placeholder="Empresa ABC S.A."
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="customerEmail">Email del Cliente</Label>
                  <Input
                    id="customerEmail"
                    type="email"
                    value={newInvoice.customerEmail || ""}
                    onChange={(e) => setNewInvoice(prev => ({ ...prev, customerEmail: e.target.value }))}
                    placeholder="cliente@empresa.com"
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="customerAddress">Dirección del Cliente</Label>
                <Textarea
                  id="customerAddress"
                  value={newInvoice.customerAddress || ""}
                  onChange={(e) => setNewInvoice(prev => ({ ...prev, customerAddress: e.target.value }))}
                  placeholder="Dirección completa del cliente"
                  rows={2}
                />
              </div>

              {/* Agregar Items */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Items de la Factura</h3>
                
                <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                  <div className="space-y-2">
                    <Label>Descripción</Label>
                    <Input
                      value={newItem.description || ""}
                      onChange={(e) => setNewItem(prev => ({ ...prev, description: e.target.value }))}
                      placeholder="Descripción del producto/servicio"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Cantidad</Label>
                    <Input
                      type="number"
                      min="1"
                      value={newItem.quantity || 1}
                      onChange={(e) => setNewItem(prev => ({ ...prev, quantity: parseInt(e.target.value) || 1 }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Precio Unitario</Label>
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={newItem.unitPrice || 0}
                      onChange={(e) => setNewItem(prev => ({ ...prev, unitPrice: parseFloat(e.target.value) || 0 }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>&nbsp;</Label>
                    <Button onClick={addItemToNewInvoice} className="w-full">
                      <Plus className="w-4 h-4 mr-2" />
                      Agregar
                    </Button>
                  </div>
                </div>

                {/* Lista de Items */}
                {newInvoice.items && newInvoice.items.length > 0 && (
                  <div className="border rounded-lg p-4">
                    <Table>
                      <TableHeader>
                        <TableRow>
                          <TableHead>Descripción</TableHead>
                          <TableHead>Cantidad</TableHead>
                          <TableHead>Precio Unit.</TableHead>
                          <TableHead>Total</TableHead>
                          <TableHead></TableHead>
                        </TableRow>
                      </TableHeader>
                      <TableBody>
                        {newInvoice.items.map((item) => (
                          <TableRow key={item.id}>
                            <TableCell>{item.description}</TableCell>
                            <TableCell>{item.quantity}</TableCell>
                            <TableCell>${item.unitPrice.toFixed(2)}</TableCell>
                            <TableCell>${item.total.toFixed(2)}</TableCell>
                            <TableCell>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => removeItemFromNewInvoice(item.id)}
                                className="text-red-500"
                              >
                                <Trash2 className="w-4 h-4" />
                              </Button>
                            </TableCell>
                          </TableRow>
                        ))}
                      </TableBody>
                    </Table>
                    
                    {/* Totales */}
                    <div className="mt-4 space-y-2 text-right">
                      {(() => {
                        const { subtotal, tax, total } = calculateInvoiceTotal(newInvoice.items);
                        return (
                          <>
                            <div className="flex justify-end space-x-4">
                              <span>Subtotal:</span>
                              <span>${subtotal.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-end space-x-4">
                              <span>IVA (16%):</span>
                              <span>${tax.toFixed(2)}</span>
                            </div>
                            <div className="flex justify-end space-x-4 font-bold text-lg">
                              <span>Total:</span>
                              <span>${total.toFixed(2)}</span>
                            </div>
                          </>
                        );
                      })()}
                    </div>
                  </div>
                )}
              </div>

              {/* Notas y Estado */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="notes">Notas</Label>
                  <Textarea
                    id="notes"
                    value={newInvoice.notes || ""}
                    onChange={(e) => setNewInvoice(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Términos de pago, observaciones..."
                    rows={3}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="status">Estado Inicial</Label>
                  <Select
                    value={newInvoice.status || 'draft'}
                    onValueChange={(value) => setNewInvoice(prev => ({ ...prev, status: value as Invoice['status'] }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Borrador</SelectItem>
                      <SelectItem value="sent">Enviada</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Botones de acción */}
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancelar
                </Button>
                <Button 
                  onClick={saveNewInvoice}
                  disabled={!newInvoice.customerName || !newInvoice.items?.length}
                  className="gradient-primary"
                >
                  Crear Factura
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      {/* Summary Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Facturado</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${summary.totalAmount.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              {filteredInvoices.length} facturas
            </p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Cobrado</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">${summary.paidAmount.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Facturas pagadas
            </p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Pendiente</CardTitle>
            <Clock className="h-4 w-4 text-blue-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-blue-600">${summary.pendingAmount.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Por cobrar
            </p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Vencido</CardTitle>
            <XCircle className="h-4 w-4 text-red-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">${summary.overdueAmount.toFixed(2)}</div>
            <p className="text-xs text-muted-foreground">
              Pagos atrasados
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <Card className="glass">
        <CardContent className="p-6">
          <div className="flex flex-col md:flex-row md:items-center justify-between space-y-4 md:space-y-0 md:space-x-4">
            <div className="relative flex-1 max-w-md">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar facturas..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="flex items-center space-x-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Estado" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todos los estados</SelectItem>
                  <SelectItem value="draft">Borrador</SelectItem>
                  <SelectItem value="sent">Enviada</SelectItem>
                  <SelectItem value="paid">Pagada</SelectItem>
                  <SelectItem value="overdue">Vencida</SelectItem>
                  <SelectItem value="cancelled">Cancelada</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={setSortBy}>
                <SelectTrigger className="w-40">
                  <SelectValue placeholder="Ordenar por" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="date">Fecha</SelectItem>
                  <SelectItem value="amount">Monto</SelectItem>
                  <SelectItem value="customer">Cliente</SelectItem>
                </SelectContent>
              </Select>

              <Button variant="outline" size="icon">
                <RefreshCw className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Invoices Table */}
      <Card className="glass">
        <CardContent className="p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Número</TableHead>
                <TableHead>Cliente</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead>Vencimiento</TableHead>
                <TableHead>Monto</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sortedInvoices.map((invoice) => {
                const StatusIcon = statusConfig[invoice.status].icon;
                return (
                  <TableRow key={invoice.id}>
                    <TableCell className="font-medium">{invoice.number}</TableCell>
                    <TableCell>
                      <div>
                        <div className="font-medium">{invoice.customerName}</div>
                        <div className="text-sm text-muted-foreground">{invoice.customerEmail}</div>
                      </div>
                    </TableCell>
                    <TableCell>{new Date(invoice.date).toLocaleDateString('es-ES')}</TableCell>
                    <TableCell>{new Date(invoice.dueDate).toLocaleDateString('es-ES')}</TableCell>
                    <TableCell className="font-medium">${invoice.total.toFixed(2)}</TableCell>
                    <TableCell>
                      <Badge className={`${statusConfig[invoice.status].color} text-white`}>
                        <StatusIcon className="w-3 h-3 mr-1" />
                        {statusConfig[invoice.status].label}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => {
                            setSelectedInvoice(invoice);
                            setIsViewDialogOpen(true);
                          }}
                        >
                          <Eye className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <Edit className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <Download className="h-4 w-4" />
                        </Button>
                        <Button variant="ghost" size="icon">
                          <Printer className="h-4 w-4" />
                        </Button>
                        {invoice.status === 'draft' && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => deleteInvoice(invoice.id)}
                            className="text-red-500"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>

          {sortedInvoices.length === 0 && (
            <div className="p-8 text-center text-muted-foreground">
              <FileText className="w-12 h-12 mx-auto mb-4 opacity-50" />
              <p>No se encontraron facturas</p>
              <p className="text-sm">Prueba ajustando los filtros de búsqueda</p>
            </div>
          )}
        </CardContent>
      </Card>

      {/* View Invoice Dialog */}
      <Dialog open={isViewDialogOpen} onOpenChange={setIsViewDialogOpen}>
        <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
          {selectedInvoice && (
            <>
              <DialogHeader>
                <DialogTitle className="flex items-center justify-between">
                  <span>Factura {selectedInvoice.number}</span>
                  <div className="flex items-center space-x-2">
                    <Badge className={`${statusConfig[selectedInvoice.status].color} text-white`}>
                      {statusConfig[selectedInvoice.status].label}
                    </Badge>
                    <Select
                      value={selectedInvoice.status}
                      onValueChange={(value) => updateInvoiceStatus(selectedInvoice.id, value as Invoice['status'])}
                    >
                      <SelectTrigger className="w-32">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="draft">Borrador</SelectItem>
                        <SelectItem value="sent">Enviada</SelectItem>
                        <SelectItem value="paid">Pagada</SelectItem>
                        <SelectItem value="overdue">Vencida</SelectItem>
                        <SelectItem value="cancelled">Cancelada</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </DialogTitle>
                <DialogDescription>
                  Detalles completos de la factura
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-6">
                {/* Invoice Header */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <h3 className="font-semibold mb-2">Información de la Empresa</h3>
                    <div className="text-sm space-y-1">
                      <p className="font-medium">Mi Empresa S.A.</p>
                      <p>RUT: 12.345.678-9</p>
                      <p>Av. Principal 123, Ciudad</p>
                      <p>Teléfono: +56 9 1234 5678</p>
                      <p>Email: contacto@miempresa.com</p>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-semibold mb-2">Facturar a:</h3>
                    <div className="text-sm space-y-1">
                      <p className="font-medium">{selectedInvoice.customerName}</p>
                      <p>{selectedInvoice.customerEmail}</p>
                      <p>{selectedInvoice.customerAddress}</p>
                    </div>
                  </div>
                </div>

                {/* Invoice Details */}
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div>
                    <Label className="text-sm font-medium">Fecha de Emisión</Label>
                    <p className="text-sm">{new Date(selectedInvoice.date).toLocaleDateString('es-ES')}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Fecha de Vencimiento</Label>
                    <p className="text-sm">{new Date(selectedInvoice.dueDate).toLocaleDateString('es-ES')}</p>
                  </div>
                  <div>
                    <Label className="text-sm font-medium">Número de Factura</Label>
                    <p className="text-sm font-mono">{selectedInvoice.number}</p>
                  </div>
                </div>

                {/* Items Table */}
                <div>
                  <h3 className="font-semibold mb-4">Detalle de Items</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Descripción</TableHead>
                        <TableHead>Cantidad</TableHead>
                        <TableHead>Precio Unitario</TableHead>
                        <TableHead>Total</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {selectedInvoice.items.map((item) => (
                        <TableRow key={item.id}>
                          <TableCell>{item.description}</TableCell>
                          <TableCell>{item.quantity}</TableCell>
                          <TableCell>${item.unitPrice.toFixed(2)}</TableCell>
                          <TableCell>${item.total.toFixed(2)}</TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>
                </div>

                {/* Totals */}
                <div className="border-t pt-4">
                  <div className="space-y-2 text-right">
                    <div className="flex justify-end space-x-4">
                      <span>Subtotal:</span>
                      <span>${selectedInvoice.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-end space-x-4">
                      <span>IVA (16%):</span>
                      <span>${selectedInvoice.tax.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-end space-x-4 font-bold text-lg">
                      <span>Total:</span>
                      <span className="text-pos-primary">${selectedInvoice.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>

                {/* Notes */}
                {selectedInvoice.notes && (
                  <div>
                    <h3 className="font-semibold mb-2">Notas</h3>
                    <p className="text-sm text-muted-foreground">{selectedInvoice.notes}</p>
                  </div>
                )}

                {/* Action Buttons */}
                <div className="flex justify-end space-x-2">
                  <Button variant="outline">
                    <Download className="w-4 h-4 mr-2" />
                    Descargar PDF
                  </Button>
                  <Button variant="outline">
                    <Printer className="w-4 h-4 mr-2" />
                    Imprimir
                  </Button>
                  <Button variant="outline">
                    <Send className="w-4 h-4 mr-2" />
                    Enviar por Email
                  </Button>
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
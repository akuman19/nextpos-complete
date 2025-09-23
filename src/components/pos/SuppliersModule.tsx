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
  Edit,
  Trash2,
  Building2,
  Phone,
  Mail,
  MapPin,
  User,
  Package,
  DollarSign,
  Calendar,
  FileText,
  Star,
  AlertCircle,
  CheckCircle,
  Clock,
  TrendingUp,
  Truck,
  CreditCard,
  Calculator,
  Download,
  Upload,
  Eye,
  Filter
} from 'lucide-react';

interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  country: string;
  taxId: string;
  category: string;
  rating: number;
  status: 'active' | 'inactive' | 'pending';
  paymentTerms: string;
  creditLimit: number;
  totalPurchases: number;
  lastOrderDate: Date;
  notes: string;
  website?: string;
  bankAccount?: string;
}

interface PurchaseOrder {
  id: string;
  supplierId: string;
  supplierName: string;
  orderDate: Date;
  expectedDate: Date;
  status: 'pending' | 'confirmed' | 'shipped' | 'delivered' | 'cancelled';
  total: number;
  items: number;
}

const mockSuppliers: Supplier[] = [
  {
    id: "SUP-001",
    name: "Distribuidora Alimentaria S.A.",
    contactPerson: "Carlos Mendoza",
    email: "carlos@distribuidora.com",
    phone: "+52 55 1234 5678",
    address: "Av. Industrial 123",
    city: "Ciudad de México",
    country: "México",
    taxId: "DAL850301ABC",
    category: "Alimentos y Bebidas",
    rating: 4.8,
    status: "active",
    paymentTerms: "30 días",
    creditLimit: 50000,
    totalPurchases: 125000,
    lastOrderDate: new Date("2025-09-10"),
    notes: "Proveedor principal de productos alimentarios. Excelente calidad y puntualidad en entregas.",
    website: "www.distribuidora.com",
    bankAccount: "1234567890"
  },
  {
    id: "SUP-002", 
    name: "TechEquip Solutions",
    contactPerson: "Ana Rodríguez",
    email: "ana@techequip.com",
    phone: "+52 55 9876 5432",
    address: "Blvd. Tecnológico 456",
    city: "Guadalajara",
    country: "México",
    taxId: "TES920515DEF",
    category: "Tecnología",
    rating: 4.5,
    status: "active",
    paymentTerms: "15 días",
    creditLimit: 75000,
    totalPurchases: 89000,
    lastOrderDate: new Date("2025-09-12"),
    notes: "Especializada en equipos tecnológicos para POS y sistemas de gestión.",
    website: "www.techequip.com"
  },
  {
    id: "SUP-003",
    name: "Empaques y Suministros",
    contactPerson: "Luis García",
    email: "luis@empaques.com",
    phone: "+52 55 5555 1111",
    address: "Calle Industrial 789",
    city: "Monterrey",
    country: "México",
    taxId: "EYS880707GHI",
    category: "Empaques y Materiales",
    rating: 4.2,
    status: "active",
    paymentTerms: "45 días",
    creditLimit: 25000,
    totalPurchases: 34000,
    lastOrderDate: new Date("2025-09-08"),
    notes: "Proveedor de empaques, bolsas y materiales de empaque."
  },
  {
    id: "SUP-004",
    name: "Cafetería Premium",
    contactPerson: "María Elena Vega",
    email: "maria@cafeteriapremium.com",
    phone: "+52 55 7777 8888",
    address: "Zona Cafetera 321",
    city: "Veracruz",
    country: "México",
    taxId: "CPR910203JKL",
    category: "Alimentos y Bebidas",
    rating: 4.9,
    status: "active",
    paymentTerms: "20 días",
    creditLimit: 40000,
    totalPurchases: 67000,
    lastOrderDate: new Date("2025-09-14"),
    notes: "Especialista en café premium y productos gourmet."
  },
  {
    id: "SUP-005",
    name: "Limpieza Industrial Corp",
    contactPerson: "Roberto Sánchez",
    email: "roberto@limpiezaindustrial.com",
    phone: "+52 55 3333 4444",
    address: "Parque Industrial 567",
    city: "Puebla",
    country: "México",
    taxId: "LIC750912MNO",
    category: "Limpieza y Mantenimiento",
    rating: 4.0,
    status: "inactive",
    paymentTerms: "60 días",
    creditLimit: 15000,
    totalPurchases: 12000,
    lastOrderDate: new Date("2025-08-15"),
    notes: "Proveedor de productos de limpieza y mantenimiento."
  }
];

const mockPurchaseOrders: PurchaseOrder[] = [
  {
    id: "PO-001",
    supplierId: "SUP-001",
    supplierName: "Distribuidora Alimentaria S.A.",
    orderDate: new Date("2025-09-10"),
    expectedDate: new Date("2025-09-17"),
    status: "delivered",
    total: 15750,
    items: 45
  },
  {
    id: "PO-002",
    supplierId: "SUP-002", 
    supplierName: "TechEquip Solutions",
    orderDate: new Date("2025-09-12"),
    expectedDate: new Date("2025-09-20"),
    status: "shipped",
    total: 8900,
    items: 12
  },
  {
    id: "PO-003",
    supplierId: "SUP-004",
    supplierName: "Cafetería Premium",
    orderDate: new Date("2025-09-14"),
    expectedDate: new Date("2025-09-18"),
    status: "confirmed",
    total: 4200,
    items: 25
  }
];

const categories = ["Todos", "Alimentos y Bebidas", "Tecnología", "Empaques y Materiales", "Limpieza y Mantenimiento"];

export default function SuppliersModule() {
  const [suppliers] = useState<Supplier[]>(mockSuppliers);
  const [purchaseOrders] = useState<PurchaseOrder[]>(mockPurchaseOrders);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [selectedStatus, setSelectedStatus] = useState("todos");
  const [showSupplierDialog, setShowSupplierDialog] = useState(false);
  const [selectedSupplier, setSelectedSupplier] = useState<Supplier | null>(null);
  const [activeTab, setActiveTab] = useState("suppliers");
  const [supplierForm, setSupplierForm] = useState<Partial<Supplier>>({
    status: 'active',
    category: 'Alimentos y Bebidas',
    paymentTerms: '30 días',
    rating: 5,
    creditLimit: 10000,
    totalPurchases: 0
  });

  const { toast } = useToast();

  const filteredSuppliers = suppliers.filter(supplier => {
    const matchesSearch = supplier.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         supplier.contactPerson.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         supplier.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         supplier.taxId.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesCategory = selectedCategory === "Todos" || supplier.category === selectedCategory;
    const matchesStatus = selectedStatus === "todos" || supplier.status === selectedStatus;
    
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const handleAddSupplier = () => {
    const newSupplier: Supplier = {
      id: `SUP-${Date.now().toString().slice(-3)}`,
      name: supplierForm.name || "",
      contactPerson: supplierForm.contactPerson || "",
      email: supplierForm.email || "",
      phone: supplierForm.phone || "",
      address: supplierForm.address || "",
      city: supplierForm.city || "",
      country: supplierForm.country || "México",
      taxId: supplierForm.taxId || "",
      category: supplierForm.category || "Alimentos y Bebidas",
      rating: supplierForm.rating || 5,
      status: supplierForm.status || 'active',
      paymentTerms: supplierForm.paymentTerms || "30 días",
      creditLimit: supplierForm.creditLimit || 10000,
      totalPurchases: 0,
      lastOrderDate: new Date(),
      notes: supplierForm.notes || "",
      website: supplierForm.website,
      bankAccount: supplierForm.bankAccount
    };

    toast({
      title: "Proveedor agregado",
      description: `${newSupplier.name} ha sido agregado exitosamente`,
    });

    setShowSupplierDialog(false);
    setSupplierForm({
      status: 'active',
      category: 'Alimentos y Bebidas',
      paymentTerms: '30 días',
      rating: 5,
      creditLimit: 10000,
      totalPurchases: 0
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-pos-success';
      case 'inactive': return 'text-pos-danger';
      case 'pending': return 'text-pos-warning';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'inactive': return 'destructive';
      case 'pending': return 'secondary';
      default: return 'outline';
    }
  };

  const getOrderStatusColor = (status: string) => {
    switch (status) {
      case 'delivered': return 'text-pos-success';
      case 'shipped': return 'text-pos-info';
      case 'confirmed': return 'text-pos-warning';
      case 'pending': return 'text-muted-foreground';
      case 'cancelled': return 'text-pos-danger';
      default: return 'text-muted-foreground';
    }
  };

  const getOrderStatusBadge = (status: string) => {
    switch (status) {
      case 'delivered': return 'default';
      case 'shipped': return 'secondary';
      case 'confirmed': return 'secondary';
      case 'pending': return 'outline';
      case 'cancelled': return 'destructive';
      default: return 'outline';
    }
  };

  const totalSuppliers = suppliers.length;
  const activeSuppliers = suppliers.filter(s => s.status === 'active').length;
  const totalPurchases = suppliers.reduce((sum, s) => sum + s.totalPurchases, 0);
  const pendingOrders = purchaseOrders.filter(po => po.status === 'pending' || po.status === 'confirmed').length;

  return (
    <div className="space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Proveedores</h2>
          <p className="text-muted-foreground">
            Gestiona proveedores y órdenes de compra
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="glass">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          <Dialog open={showSupplierDialog} onOpenChange={setShowSupplierDialog}>
            <DialogTrigger asChild>
              <Button className="gradient-primary">
                <Plus className="h-4 w-4 mr-2" />
                Nuevo Proveedor
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Nuevo Proveedor</DialogTitle>
                <DialogDescription>
                  Agrega un nuevo proveedor al sistema
                </DialogDescription>
              </DialogHeader>
              
              <Tabs defaultValue="basic" className="w-full">
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="basic">Información Básica</TabsTrigger>
                  <TabsTrigger value="contact">Contacto</TabsTrigger>
                  <TabsTrigger value="commercial">Comercial</TabsTrigger>
                </TabsList>
                
                <TabsContent value="basic" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nombre del Proveedor *</Label>
                      <Input
                        placeholder="Nombre de la empresa"
                        value={supplierForm.name || ""}
                        onChange={(e) => setSupplierForm({...supplierForm, name: e.target.value})}
                        className="glass"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Persona de Contacto *</Label>
                      <Input
                        placeholder="Nombre del contacto"
                        value={supplierForm.contactPerson || ""}
                        onChange={(e) => setSupplierForm({...supplierForm, contactPerson: e.target.value})}
                        className="glass"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Categoría</Label>
                      <Select 
                        value={supplierForm.category || ""} 
                        onValueChange={(value) => setSupplierForm({...supplierForm, category: value})}
                      >
                        <SelectTrigger className="glass">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {categories.filter(c => c !== "Todos").map((category) => (
                            <SelectItem key={category} value={category}>
                              {category}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Estado</Label>
                      <Select 
                        value={supplierForm.status || ""} 
                        onValueChange={(value: 'active' | 'inactive' | 'pending') => setSupplierForm({...supplierForm, status: value})}
                      >
                        <SelectTrigger className="glass">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Activo</SelectItem>
                          <SelectItem value="inactive">Inactivo</SelectItem>
                          <SelectItem value="pending">Pendiente</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>RFC/NIT *</Label>
                    <Input
                      placeholder="RFC o NIT del proveedor"
                      value={supplierForm.taxId || ""}
                      onChange={(e) => setSupplierForm({...supplierForm, taxId: e.target.value})}
                      className="glass"
                    />
                  </div>
                </TabsContent>
                
                <TabsContent value="contact" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Email *</Label>
                      <Input
                        type="email"
                        placeholder="correo@proveedor.com"
                        value={supplierForm.email || ""}
                        onChange={(e) => setSupplierForm({...supplierForm, email: e.target.value})}
                        className="glass"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Teléfono *</Label>
                      <Input
                        placeholder="+52 55 1234 5678"
                        value={supplierForm.phone || ""}
                        onChange={(e) => setSupplierForm({...supplierForm, phone: e.target.value})}
                        className="glass"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Dirección *</Label>
                    <Input
                      placeholder="Dirección completa"
                      value={supplierForm.address || ""}
                      onChange={(e) => setSupplierForm({...supplierForm, address: e.target.value})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Ciudad</Label>
                      <Input
                        placeholder="Ciudad"
                        value={supplierForm.city || ""}
                        onChange={(e) => setSupplierForm({...supplierForm, city: e.target.value})}
                        className="glass"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>País</Label>
                      <Input
                        placeholder="País"
                        value={supplierForm.country || "México"}
                        onChange={(e) => setSupplierForm({...supplierForm, country: e.target.value})}
                        className="glass"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Sitio Web</Label>
                    <Input
                      placeholder="www.proveedor.com"
                      value={supplierForm.website || ""}
                      onChange={(e) => setSupplierForm({...supplierForm, website: e.target.value})}
                      className="glass"
                    />
                  </div>
                </TabsContent>
                
                <TabsContent value="commercial" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Términos de Pago</Label>
                      <Select 
                        value={supplierForm.paymentTerms || ""} 
                        onValueChange={(value) => setSupplierForm({...supplierForm, paymentTerms: value})}
                      >
                        <SelectTrigger className="glass">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="Contado">Contado</SelectItem>
                          <SelectItem value="15 días">15 días</SelectItem>
                          <SelectItem value="30 días">30 días</SelectItem>
                          <SelectItem value="45 días">45 días</SelectItem>
                          <SelectItem value="60 días">60 días</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="space-y-2">
                      <Label>Límite de Crédito</Label>
                      <Input
                        type="number"
                        placeholder="10000"
                        value={supplierForm.creditLimit || ""}
                        onChange={(e) => setSupplierForm({...supplierForm, creditLimit: parseFloat(e.target.value)})}
                        className="glass"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Cuenta Bancaria</Label>
                    <Input
                      placeholder="Número de cuenta bancaria"
                      value={supplierForm.bankAccount || ""}
                      onChange={(e) => setSupplierForm({...supplierForm, bankAccount: e.target.value})}
                      className="glass"
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Calificación (1-5)</Label>
                    <Select 
                      value={supplierForm.rating?.toString() || ""} 
                      onValueChange={(value) => setSupplierForm({...supplierForm, rating: parseInt(value)})}
                    >
                      <SelectTrigger className="glass">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1 - Malo</SelectItem>
                        <SelectItem value="2">2 - Regular</SelectItem>
                        <SelectItem value="3">3 - Bueno</SelectItem>
                        <SelectItem value="4">4 - Muy Bueno</SelectItem>
                        <SelectItem value="5">5 - Excelente</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Notas</Label>
                    <Textarea
                      placeholder="Notas adicionales sobre el proveedor..."
                      value={supplierForm.notes || ""}
                      onChange={(e) => setSupplierForm({...supplierForm, notes: e.target.value})}
                      className="glass"
                      rows={3}
                    />
                  </div>
                </TabsContent>
              </Tabs>
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowSupplierDialog(false)} className="glass">
                  Cancelar
                </Button>
                <Button onClick={handleAddSupplier} className="gradient-primary" disabled={!supplierForm.name || !supplierForm.email}>
                  <Plus className="w-4 h-4 mr-2" />
                  Agregar Proveedor
                </Button>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Proveedores</CardTitle>
            <Building2 className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-primary">{totalSuppliers}</div>
            <p className="text-xs text-muted-foreground">
              {activeSuppliers} activos
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Compras Totales</CardTitle>
            <DollarSign className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-success">${totalPurchases.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Acumulado histórico
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Órdenes Pendientes</CardTitle>
            <Clock className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-warning">{pendingOrders}</div>
            <p className="text-xs text-muted-foreground">
              Requieren atención
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Calificación Promedio</CardTitle>
            <Star className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-warning">
              {(suppliers.reduce((sum, s) => sum + s.rating, 0) / suppliers.length).toFixed(1)}
            </div>
            <p className="text-xs text-muted-foreground">
              De 5.0 estrellas
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="glass">
          <TabsTrigger value="suppliers">Proveedores</TabsTrigger>
          <TabsTrigger value="orders">Órdenes de Compra</TabsTrigger>
          <TabsTrigger value="analytics">Análisis</TabsTrigger>
        </TabsList>

        <TabsContent value="suppliers" className="space-y-4">
          {/* Filtros */}
          <Card className="glass">
            <CardContent className="p-6">
              <div className="flex space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar proveedores..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 glass"
                  />
                </div>
                <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                  <SelectTrigger className="w-48 glass">
                    <SelectValue placeholder="Categoría" />
                  </SelectTrigger>
                  <SelectContent>
                    {categories.map((category) => (
                      <SelectItem key={category} value={category}>
                        {category}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-32 glass">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos</SelectItem>
                    <SelectItem value="active">Activos</SelectItem>
                    <SelectItem value="inactive">Inactivos</SelectItem>
                    <SelectItem value="pending">Pendientes</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Proveedores */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredSuppliers.map((supplier) => (
              <Card key={supplier.id} className="glass hover:shadow-elevated transition-all duration-200">
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <CardTitle className="text-lg">{supplier.name}</CardTitle>
                      <CardDescription>{supplier.category}</CardDescription>
                    </div>
                    <Badge variant={getStatusBadge(supplier.status)} className="capitalize">
                      {supplier.status === 'active' ? 'Activo' : supplier.status === 'inactive' ? 'Inactivo' : 'Pendiente'}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex items-center text-sm">
                      <User className="w-4 h-4 mr-2 text-muted-foreground" />
                      {supplier.contactPerson}
                    </div>
                    <div className="flex items-center text-sm">
                      <Mail className="w-4 h-4 mr-2 text-muted-foreground" />
                      {supplier.email}
                    </div>
                    <div className="flex items-center text-sm">
                      <Phone className="w-4 h-4 mr-2 text-muted-foreground" />
                      {supplier.phone}
                    </div>
                    <div className="flex items-center text-sm">
                      <MapPin className="w-4 h-4 mr-2 text-muted-foreground" />
                      {supplier.city}, {supplier.country}
                    </div>
                  </div>
                  
                  <Separator />
                  
                  <div className="space-y-2">
                    <div className="flex justify-between text-sm">
                      <span>Compras Totales:</span>
                      <span className="font-medium text-pos-success">${supplier.totalPurchases.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Límite de Crédito:</span>
                      <span className="font-medium">${supplier.creditLimit.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>Términos de Pago:</span>
                      <span className="font-medium">{supplier.paymentTerms}</span>
                    </div>
                    <div className="flex justify-between text-sm items-center">
                      <span>Calificación:</span>
                      <div className="flex items-center">
                        <Star className="w-4 h-4 text-pos-warning mr-1" />
                        <span className="font-medium">{supplier.rating}/5</span>
                      </div>
                    </div>
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button variant="outline" size="sm" className="flex-1 glass">
                      <Eye className="w-3 h-3 mr-2" />
                      Ver
                    </Button>
                    <Button variant="outline" size="sm" className="flex-1 glass">
                      <Edit className="w-3 h-3 mr-2" />
                      Editar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="orders" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Órdenes de Compra Recientes</CardTitle>
              <CardDescription>
                Últimas órdenes de compra realizadas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {purchaseOrders.map((order) => (
                  <div key={order.id} className="flex items-center justify-between p-4 glass rounded-lg">
                    <div className="space-y-1">
                      <div className="flex items-center space-x-2">
                        <h4 className="font-medium">{order.id}</h4>
                        <Badge variant={getOrderStatusBadge(order.status)} className="capitalize">
                          {order.status === 'delivered' ? 'Entregada' : 
                           order.status === 'shipped' ? 'Enviada' :
                           order.status === 'confirmed' ? 'Confirmada' :
                           order.status === 'pending' ? 'Pendiente' : 'Cancelada'}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground">{order.supplierName}</p>
                      <div className="flex items-center text-xs text-muted-foreground space-x-4">
                        <span>Pedido: {order.orderDate.toLocaleDateString()}</span>
                        <span>Esperado: {order.expectedDate.toLocaleDateString()}</span>
                        <span>{order.items} items</span>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg text-pos-success">${order.total.toLocaleString()}</p>
                      <div className="flex space-x-1">
                        <Button variant="outline" size="sm" className="glass">
                          <Eye className="w-3 h-3" />
                        </Button>
                        <Button variant="outline" size="sm" className="glass">
                          <Edit className="w-3 h-3" />
                        </Button>
                      </div>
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
                <CardTitle>Compras por Categoría</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {categories.filter(c => c !== "Todos").map((category) => {
                    const categorySuppliers = suppliers.filter(s => s.category === category);
                    const categoryTotal = categorySuppliers.reduce((sum, s) => sum + s.totalPurchases, 0);
                    const percentage = totalPurchases > 0 ? (categoryTotal / totalPurchases) * 100 : 0;
                    
                    return (
                      <div key={category} className="space-y-2">
                        <div className="flex justify-between text-sm">
                          <span>{category}</span>
                          <span className="font-medium">${categoryTotal.toLocaleString()}</span>
                        </div>
                        <div className="w-full bg-muted rounded-full h-2">
                          <div 
                            className="bg-pos-primary h-2 rounded-full transition-all" 
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </CardContent>
            </Card>
            
            <Card className="glass">
              <CardHeader>
                <CardTitle>Top Proveedores</CardTitle>
                <CardDescription>Por volumen de compras</CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {suppliers
                    .sort((a, b) => b.totalPurchases - a.totalPurchases)
                    .slice(0, 5)
                    .map((supplier, index) => (
                      <div key={supplier.id} className="flex items-center justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="w-8 h-8 rounded-full bg-pos-primary/20 flex items-center justify-center">
                            <span className="text-sm font-bold text-pos-primary">{index + 1}</span>
                          </div>
                          <div>
                            <p className="font-medium text-sm">{supplier.name}</p>
                            <p className="text-xs text-muted-foreground">{supplier.category}</p>
                          </div>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-sm text-pos-success">${supplier.totalPurchases.toLocaleString()}</p>
                          <div className="flex items-center">
                            <Star className="w-3 h-3 text-pos-warning mr-1" />
                            <span className="text-xs">{supplier.rating}</span>
                          </div>
                        </div>
                      </div>
                    ))}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
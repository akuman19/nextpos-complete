import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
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
  Users,
  Plus,
  Search,
  Edit,
  Star,
  Phone,
  Mail,
  MapPin,
  Calendar,
  CreditCard,
  Gift,
  TrendingUp,
  User,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface Customer {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  type: "regular" | "vip" | "wholesale";
  points: number;
  totalSpent: number;
  visits: number;
  lastVisit: Date;
  registeredAt: Date;
  notes: string;
  credit: number;
}

const mockCustomers: Customer[] = [
  {
    id: "1",
    name: "Ana García López",
    email: "ana.garcia@email.com",
    phone: "+52 55 1234 5678",
    address: "Av. Reforma 123, Col. Centro, CDMX",
    type: "vip",
    points: 1250,
    totalSpent: 2450.75,
    visits: 45,
    lastVisit: new Date("2024-01-15"),
    registeredAt: new Date("2023-06-10"),
    notes: "Cliente frecuente, prefiere café americano sin azúcar",
    credit: 0,
  },
  {
    id: "2",
    name: "Carlos Mendoza",
    email: "carlos.mendoza@empresa.com",
    phone: "+52 55 9876 5432",
    address: "Calle Insurgentes 456, Col. Roma, CDMX",
    type: "wholesale",
    points: 580,
    totalSpent: 5890.25,
    visits: 28,
    lastVisit: new Date("2024-01-12"),
    registeredAt: new Date("2023-08-15"),
    notes: "Compras al mayoreo para oficina, descuento del 15%",
    credit: 150.00,
  },
  {
    id: "3",
    name: "María Rodríguez",
    email: "maria.rodriguez@gmail.com",
    phone: "+52 55 5555 1234",
    address: "Av. Universidad 789, Col. Del Valle, CDMX",
    type: "regular",
    points: 320,
    totalSpent: 890.50,
    visits: 15,
    lastVisit: new Date("2024-01-08"),
    registeredAt: new Date("2023-11-20"),
    notes: "Le gustan los productos de panadería",
    credit: 0,
  },
];

export function CustomersModule() {
  const [customers, setCustomers] = useState<Customer[]>(mockCustomers);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("todos");
  const [isAddingCustomer, setIsAddingCustomer] = useState(false);
  const { toast } = useToast();

  const filteredCustomers = customers.filter(customer => {
    const matchesSearch = 
      customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      customer.phone.includes(searchQuery);
    const matchesType = selectedType === "todos" || customer.type === selectedType;
    return matchesSearch && matchesType;
  });

  const totalCustomers = customers.length;
  const vipCustomers = customers.filter(c => c.type === "vip").length;
  const totalRevenue = customers.reduce((sum, c) => sum + c.totalSpent, 0);
  const totalPoints = customers.reduce((sum, c) => sum + c.points, 0);

  const CustomerForm = ({ customer, onSave, onCancel }: {
    customer?: Customer;
    onSave: (customer: Partial<Customer>) => void;
    onCancel: () => void;
  }) => {
    const [formData, setFormData] = useState({
      name: customer?.name || "",
      email: customer?.email || "",
      phone: customer?.phone || "",
      address: customer?.address || "",
      type: customer?.type || "regular" as const,
      notes: customer?.notes || "",
      credit: customer?.credit || 0,
    });

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onSave(formData);
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="name">Nombre Completo</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="email">Email</Label>
            <Input
              id="email"
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="phone">Teléfono</Label>
            <Input
              id="phone"
              value={formData.phone}
              onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="type">Tipo de Cliente</Label>
            <Select value={formData.type} onValueChange={(value: "regular" | "vip" | "wholesale") => setFormData({ ...formData, type: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="regular">Regular</SelectItem>
                <SelectItem value="vip">VIP</SelectItem>
                <SelectItem value="wholesale">Mayorista</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label htmlFor="address">Dirección</Label>
          <Input
            id="address"
            value={formData.address}
            onChange={(e) => setFormData({ ...formData, address: e.target.value })}
          />
        </div>

        <div>
          <Label htmlFor="credit">Crédito Disponible ($)</Label>
          <Input
            id="credit"
            type="number"
            step="0.01"
            value={formData.credit}
            onChange={(e) => setFormData({ ...formData, credit: parseFloat(e.target.value) })}
          />
        </div>

        <div>
          <Label htmlFor="notes">Notas</Label>
          <Textarea
            id="notes"
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            placeholder="Preferencias, alergias, comentarios especiales..."
          />
        </div>

        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" className="gradient-primary">
            {customer ? "Actualizar" : "Crear"} Cliente
          </Button>
        </div>
      </form>
    );
  };

  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Clientes</h1>
          <p className="text-muted-foreground">
            Administra tu base de datos de clientes y programas de fidelización
          </p>
        </div>
        <Dialog open={isAddingCustomer} onOpenChange={setIsAddingCustomer}>
          <DialogTrigger asChild>
            <Button className="gradient-primary">
              <Plus className="w-4 h-4 mr-2" />
              Nuevo Cliente
            </Button>
          </DialogTrigger>
          <DialogContent className="max-w-2xl glass">
            <DialogHeader>
              <DialogTitle>Agregar Nuevo Cliente</DialogTitle>
              <DialogDescription>
                Registra un nuevo cliente en la base de datos.
              </DialogDescription>
            </DialogHeader>
            <CustomerForm
              onSave={(customerData) => {
                const newCustomer: Customer = {
                  id: Date.now().toString(),
                  ...customerData as Omit<Customer, 'id' | 'points' | 'totalSpent' | 'visits' | 'lastVisit' | 'registeredAt'>,
                  points: 0,
                  totalSpent: 0,
                  visits: 0,
                  lastVisit: new Date(),
                  registeredAt: new Date(),
                };
                setCustomers([...customers, newCustomer]);
                setIsAddingCustomer(false);
                toast({
                  title: "Cliente agregado",
                  description: "El cliente ha sido registrado exitosamente.",
                });
              }}
              onCancel={() => setIsAddingCustomer(false)}
            />
          </DialogContent>
        </Dialog>
      </div>

      {/* Stats */}
      <div className="grid gap-6 md:grid-cols-4">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Clientes</CardTitle>
            <Users className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalCustomers}</div>
            <p className="text-xs text-muted-foreground">
              +{Math.floor(totalCustomers * 0.1)} este mes
            </p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Clientes VIP</CardTitle>
            <Star className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{vipCustomers}</div>
            <p className="text-xs text-muted-foreground">
              {((vipCustomers / totalCustomers) * 100).toFixed(1)}% del total
            </p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
            <TrendingUp className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              De todos los clientes
            </p>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Puntos Activos</CardTitle>
            <Gift className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalPoints.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              En el programa de fidelización
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Filters and Search */}
      <div className="flex space-x-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar por nombre, email o teléfono..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 glass"
          />
        </div>
        <Select value={selectedType} onValueChange={setSelectedType}>
          <SelectTrigger className="w-48 glass">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos los clientes</SelectItem>
            <SelectItem value="regular">Regulares</SelectItem>
            <SelectItem value="vip">VIP</SelectItem>
            <SelectItem value="wholesale">Mayoristas</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Customers Table */}
      <Card className="glass">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-4 font-medium">Cliente</th>
                  <th className="text-left p-4 font-medium">Tipo</th>
                  <th className="text-left p-4 font-medium">Contacto</th>
                  <th className="text-left p-4 font-medium">Puntos</th>
                  <th className="text-left p-4 font-medium">Total Gastado</th>
                  <th className="text-left p-4 font-medium">Visitas</th>
                  <th className="text-left p-4 font-medium">Última Visita</th>
                  <th className="text-right p-4 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredCustomers.map((customer) => (
                  <tr key={customer.id} className="border-b border-border/25 hover:bg-accent/50">
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        <div className="w-10 h-10 rounded-full bg-gradient-primary flex items-center justify-center">
                          <User className="w-5 h-5 text-primary-foreground" />
                        </div>
                        <div>
                          <div className="font-medium">{customer.name}</div>
                          <div className="text-sm text-muted-foreground">
                            Registrado: {customer.registeredAt.toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <Badge 
                        variant={
                          customer.type === "vip" ? "default" :
                          customer.type === "wholesale" ? "secondary" : "outline"
                        }
                        className={
                          customer.type === "vip" ? "gradient-primary text-primary-foreground" : ""
                        }
                      >
                        {customer.type === "vip" && <Star className="w-3 h-3 mr-1" />}
                        {customer.type === "vip" ? "VIP" : 
                         customer.type === "wholesale" ? "Mayorista" : "Regular"}
                      </Badge>
                    </td>
                    <td className="p-4">
                      <div className="space-y-1">
                        <div className="flex items-center text-sm">
                          <Mail className="w-3 h-3 mr-1 text-muted-foreground" />
                          {customer.email}
                        </div>
                        <div className="flex items-center text-sm">
                          <Phone className="w-3 h-3 mr-1 text-muted-foreground" />
                          {customer.phone}
                        </div>
                      </div>
                    </td>
                    <td className="p-4">
                      <div className="flex items-center">
                        <Gift className="w-4 h-4 text-pos-warning mr-1" />
                        <span className="font-medium">{customer.points}</span>
                      </div>
                    </td>
                    <td className="p-4 font-medium text-pos-success">
                      ${customer.totalSpent.toLocaleString()}
                    </td>
                    <td className="p-4">{customer.visits}</td>
                    <td className="p-4">
                      <div className="flex items-center text-sm">
                        <Calendar className="w-3 h-3 mr-1 text-muted-foreground" />
                        {customer.lastVisit.toLocaleDateString()}
                      </div>
                    </td>
                    <td className="p-4 text-right">
                      <div className="flex justify-end space-x-1">
                        <Dialog>
                          <DialogTrigger asChild>
                            <Button variant="ghost" size="icon" className="h-8 w-8">
                              <Edit className="h-4 w-4" />
                            </Button>
                          </DialogTrigger>
                          <DialogContent className="max-w-4xl glass">
                            <DialogHeader>
                              <DialogTitle>Perfil de Cliente - {customer.name}</DialogTitle>
                            </DialogHeader>
                            
                            <Tabs defaultValue="info" className="w-full">
                              <TabsList className="grid w-full grid-cols-3">
                                <TabsTrigger value="info">Información</TabsTrigger>
                                <TabsTrigger value="history">Historial</TabsTrigger>
                                <TabsTrigger value="loyalty">Fidelización</TabsTrigger>
                              </TabsList>
                              
                              <TabsContent value="info" className="space-y-4">
                                <CustomerForm
                                  customer={customer}
                                  onSave={(customerData) => {
                                    setCustomers(customers.map(c => 
                                      c.id === customer.id 
                                        ? { ...c, ...customerData }
                                        : c
                                    ));
                                    toast({
                                      title: "Cliente actualizado",
                                      description: "Los cambios han sido guardados.",
                                    });
                                  }}
                                  onCancel={() => {}}
                                />
                              </TabsContent>
                              
                              <TabsContent value="history">
                                <Card className="glass">
                                  <CardHeader>
                                    <CardTitle>Historial de Compras</CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="space-y-4">
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <Label>Total Gastado</Label>
                                          <div className="text-2xl font-bold text-pos-success">
                                            ${customer.totalSpent.toLocaleString()}
                                          </div>
                                        </div>
                                        <div>
                                          <Label>Promedio por Visita</Label>
                                          <div className="text-2xl font-bold">
                                            ${(customer.totalSpent / customer.visits).toFixed(2)}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="text-sm text-muted-foreground">
                                        Historial de transacciones aparecería aquí...
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              </TabsContent>
                              
                              <TabsContent value="loyalty">
                                <Card className="glass">
                                  <CardHeader>
                                    <CardTitle>Programa de Fidelización</CardTitle>
                                  </CardHeader>
                                  <CardContent>
                                    <div className="space-y-4">
                                      <div className="grid grid-cols-2 gap-4">
                                        <div>
                                          <Label>Puntos Actuales</Label>
                                          <div className="text-2xl font-bold text-pos-warning">
                                            {customer.points}
                                          </div>
                                        </div>
                                        <div>
                                          <Label>Crédito Disponible</Label>
                                          <div className="text-2xl font-bold text-pos-info">
                                            ${customer.credit}
                                          </div>
                                        </div>
                                      </div>
                                      <div className="space-y-2">
                                        <Button variant="outline" className="w-full">
                                          <Gift className="w-4 h-4 mr-2" />
                                          Canjear Puntos
                                        </Button>
                                        <Button variant="outline" className="w-full">
                                          <CreditCard className="w-4 h-4 mr-2" />
                                          Agregar Crédito
                                        </Button>
                                      </div>
                                    </div>
                                  </CardContent>
                                </Card>
                              </TabsContent>
                            </Tabs>
                          </DialogContent>
                        </Dialog>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
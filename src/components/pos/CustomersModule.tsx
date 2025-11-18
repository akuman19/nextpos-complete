import { useState, useEffect } from "react";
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
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { customersService, type Customer } from "@/services/customersService";
import { usePagination } from "@/hooks/usePagination";
import { Pagination } from "@/components/ui/pagination";

export function CustomersModule() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("todos");
  const [isAddingCustomer, setIsAddingCustomer] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    loadCustomers();
    
    const unsubscribe = customersService.subscribeToCustomers((updatedCustomers) => {
      setCustomers(updatedCustomers);
    });

    return () => {
      unsubscribe();
      customersService.cleanup();
    };
  }, []);

  const loadCustomers = async () => {
    try {
      setLoading(true);
      const customersData = await customersService.getCustomers();
      setCustomers(customersData);
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los clientes",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const filteredCustomers = customers.filter(customer => {
    const matchesSearch = 
      customer.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (customer.email && customer.email.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (customer.phone && customer.phone.includes(searchQuery));
    const matchesType = selectedType === "todos" || customer.type === selectedType;
    return matchesSearch && matchesType;
  });

  // Paginación
  const {
    paginatedItems: paginatedCustomers,
    pagination,
    goToPage,
    setPageSize
  } = usePagination({
    items: filteredCustomers,
    initialPage: 1,
    initialPageSize: 20,
    autoReset: true
  });

  const totalCustomers = customers.length;
  const vipCustomers = customers.filter(c => c.type === "vip").length;
  const totalRevenue = customers.reduce((sum, c) => sum + (c.totalSpent || 0), 0);
  const totalPoints = customers.reduce((sum, c) => sum + (c.points || 0), 0);

  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {loading && (
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center space-x-2">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Cargando clientes...</span>
          </div>
        </div>
      )}

      {!loading && (
        <>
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
                    Completa la información del cliente
                  </DialogDescription>
                </DialogHeader>
                <form onSubmit={async (e) => {
                  e.preventDefault();
                  const formData = new FormData(e.currentTarget);
                  const name = formData.get('name') as string;
                  const phone = formData.get('phone') as string;
                  
                  if (!name || !phone) {
                    toast({
                      title: "❌ Campos requeridos",
                      description: "Por favor completa el nombre y teléfono",
                      variant: "destructive",
                    });
                    return;
                  }

                  try {
                    setLoading(true);
                    await customersService.createCustomer({
                      name,
                      email: formData.get('email') as string || undefined,
                      phone,
                      type: formData.get('type') as 'regular' | 'vip' | 'wholesale' || 'regular',
                      address: formData.get('address') as string || undefined,
                      taxId: formData.get('idNumber') as string || undefined,
                      notes: formData.get('notes') as string || undefined,
                      isActive: true,
                      points: 0,
                      totalSpent: 0,
                      visits: 0,
                      registeredAt: new Date(),
                    });
                    
                    toast({
                      title: "✅ Cliente creado",
                      description: `${name} ha sido agregado exitosamente.`,
                    });
                    setIsAddingCustomer(false);
                    e.currentTarget.reset();
                    await loadCustomers();
                  } catch (error) {
                    console.error('Error creating customer:', error);
                    toast({
                      title: "❌ Error",
                      description: "No se pudo crear el cliente. Por favor intenta de nuevo.",
                      variant: "destructive",
                    });
                  } finally {
                    setLoading(false);
                  }
                }}>
                  <div className="space-y-4 py-4">
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="name">Nombre Completo *</Label>
                        <Input id="name" name="name" placeholder="Juan Pérez" required />
                      </div>
                      <div>
                        <Label htmlFor="email">Email</Label>
                        <Input id="email" name="email" type="email" placeholder="juan@ejemplo.com" />
                      </div>
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="phone">Teléfono *</Label>
                        <Input id="phone" name="phone" placeholder="+57 300 123 4567" required />
                      </div>
                      <div>
                        <Label htmlFor="type">Tipo de Cliente</Label>
                        <select 
                          id="type" 
                          name="type" 
                          className="flex h-10 w-full rounded-md border border-input bg-background px-3 py-2 text-sm ring-offset-background focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                          defaultValue="regular"
                        >
                          <option value="regular">Regular</option>
                          <option value="vip">VIP</option>
                          <option value="wholesale">Mayorista</option>
                        </select>
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="address">Dirección</Label>
                      <Textarea id="address" name="address" placeholder="Calle 123 #45-67" rows={2} />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <Label htmlFor="city">Ciudad</Label>
                        <Input id="city" name="city" placeholder="Bogotá" />
                      </div>
                      <div>
                        <Label htmlFor="idNumber">Documento</Label>
                        <Input id="idNumber" name="idNumber" placeholder="CC 1234567890" />
                      </div>
                    </div>
                    <div>
                      <Label htmlFor="notes">Notas</Label>
                      <Textarea id="notes" name="notes" placeholder="Información adicional del cliente" rows={2} />
                    </div>
                    <div className="flex justify-end space-x-2 pt-4">
                      <Button type="button" variant="outline" onClick={() => setIsAddingCustomer(false)}>
                        Cancelar
                      </Button>
                      <Button type="submit" className="gradient-primary" disabled={loading}>
                        <Plus className="w-4 h-4 mr-2" />
                        {loading ? 'Creando...' : 'Crear Cliente'}
                      </Button>
                    </div>
                  </div>
                </form>
              </DialogContent>
            </Dialog>
          </div>

          <div className="grid gap-6 md:grid-cols-4">
            <Card className="glass">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Clientes</CardTitle>
                <Users className="h-4 w-4 text-pos-primary" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalCustomers}</div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Clientes VIP</CardTitle>
                <Star className="h-4 w-4 text-pos-warning" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{vipCustomers}</div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Ingresos Totales</CardTitle>
                <TrendingUp className="h-4 w-4 text-pos-success" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">${totalRevenue.toFixed(2)}</div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Puntos Acumulados</CardTitle>
                <Gift className="h-4 w-4 text-pos-info" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{totalPoints.toLocaleString()}</div>
              </CardContent>
            </Card>
          </div>

          <div className="flex space-x-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar clientes por nombre, email o teléfono..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 glass"
              />
            </div>
          </div>

          <Card className="glass">
            <CardContent className="p-0">
              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead>
                    <tr className="border-b border-border/50">
                      <th className="text-left p-4 font-medium">Cliente</th>
                      <th className="text-left p-4 font-medium">Contacto</th>
                      <th className="text-left p-4 font-medium">Tipo</th>
                      <th className="text-left p-4 font-medium">Gastos</th>
                      <th className="text-left p-4 font-medium">Puntos</th>
                      <th className="text-left p-4 font-medium">Crédito</th>
                      <th className="text-right p-4 font-medium">Acciones</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedCustomers.map((customer) => (
                      <tr key={customer.id} className="border-b border-border/25 hover:bg-accent/50">
                        <td className="p-4">
                          <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-full bg-gradient-to-r from-pos-primary to-pos-secondary flex items-center justify-center text-white font-medium">
                              {customer.name.charAt(0).toUpperCase()}
                            </div>
                            <div>
                              <div className="font-medium">{customer.name}</div>
                              <div className="text-sm text-muted-foreground">
                                Cliente desde {customer.registeredAt ? new Date(customer.registeredAt).toLocaleDateString() : 'N/A'}
                              </div>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="space-y-1">
                            {customer.email && (
                              <div className="flex items-center text-sm">
                                <Mail className="w-3 h-3 mr-1 text-muted-foreground" />
                                {customer.email}
                              </div>
                            )}
                            {customer.phone && (
                              <div className="flex items-center text-sm">
                                <Phone className="w-3 h-3 mr-1 text-muted-foreground" />
                                {customer.phone}
                              </div>
                            )}
                          </div>
                        </td>
                        <td className="p-4">
                          <Badge variant="outline">
                            {customer.type === "regular" ? "Regular" : 
                             customer.type === "vip" ? "VIP" : 
                             "Mayorista"}
                          </Badge>
                        </td>
                        <td className="p-4">
                          <div className="text-sm">
                            <div className="font-medium">${(customer.totalSpent || 0).toFixed(2)}</div>
                            <div className="text-muted-foreground">{customer.visits || 0} visitas</div>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="flex items-center">
                            <Gift className="w-4 h-4 mr-1 text-pos-warning" />
                            <span className="font-medium">{customer.points || 0}</span>
                          </div>
                        </td>
                        <td className="p-4">
                          <div className="text-sm">
                            <div className="font-medium">${(customer.credit || 0).toFixed(2)}</div>
                          </div>
                        </td>
                        <td className="p-4 text-right">
                          <Button variant="ghost" size="icon" className="h-8 w-8">
                            <Edit className="h-4 w-4" />
                          </Button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {filteredCustomers.length > 0 && (
                <div className="border-t p-4">
                  <Pagination
                    page={pagination.page}
                    pageSize={pagination.pageSize}
                    total={pagination.total}
                    totalPages={pagination.totalPages}
                    hasNext={pagination.hasNext}
                    hasPrevious={pagination.hasPrevious}
                    onPageChange={goToPage}
                    onPageSizeChange={setPageSize}
                  />
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
}

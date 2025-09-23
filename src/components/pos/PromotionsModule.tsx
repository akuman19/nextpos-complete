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
import { Switch } from '../ui/switch';
import { useToast } from '@/hooks/use-toast';
import {
  Tag,
  Percent,
  Calendar,
  Clock,
  Users,
  Package,
  Gift,
  TrendingUp,
  Plus,
  Edit,
  Trash2,
  Search,
  Filter,
  Copy,
  Play,
  Pause,
  Eye,
  BarChart3,
  Target,
  Zap,
  Star,
  ShoppingCart,
  DollarSign,
  AlertTriangle,
  CheckCircle,
  Info,
  Settings,
  Save,
  Download,
  Upload,
  RefreshCw,
  Calendar as CalendarIcon,
  Clock as ClockIcon,
  User as UserIcon,
  Package as PackageIcon
} from 'lucide-react';

interface Promotion {
  id: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed_amount' | 'buy_x_get_y' | 'combo' | 'time_based' | 'customer_based';
  status: 'active' | 'inactive' | 'scheduled' | 'expired';
  priority: number;
  startDate: Date;
  endDate: Date;
  conditions: PromotionConditions;
  discountValue: number;
  applicableProducts: string[];
  applicableCustomers: string[];
  usageLimit?: number;
  usageCount: number;
  combinable: boolean;
  autoApply: boolean;
  requireCode: boolean;
  promoCode?: string;
  minimumPurchase?: number;
  maximumDiscount?: number;
  timeBased?: TimeBasedConfig;
  buyXGetY?: BuyXGetYConfig;
  combo?: ComboConfig;
  createdAt: Date;
  createdBy: string;
}

interface PromotionConditions {
  minimumItems?: number;
  minimumAmount?: number;
  specificDays?: string[];
  specificHours?: { start: string; end: string }[];
  customerTypes?: string[];
  paymentMethods?: string[];
}

interface TimeBasedConfig {
  happyHours?: { start: string; end: string; days: string[] }[];
  specificDates?: string[];
  recurringDays?: string[];
}

interface BuyXGetYConfig {
  buyQuantity: number;
  getQuantity: number;
  sameProduct: boolean;
  getProducts?: string[];
  maxApplications?: number;
}

interface ComboConfig {
  products: { productId: string; quantity: number; required: boolean }[];
  comboPrice: number;
  allowSubstitution: boolean;
}

const mockPromotions: Promotion[] = [
  {
    id: "PROMO-001",
    name: "Descuento Black Friday",
    description: "20% de descuento en toda la tienda",
    type: "percentage",
    status: "active",
    priority: 1,
    startDate: new Date("2025-09-16T00:00:00"),
    endDate: new Date("2025-09-30T23:59:59"),
    conditions: {
      minimumAmount: 50,
      specificDays: ["friday", "saturday"]
    },
    discountValue: 20,
    applicableProducts: [],
    applicableCustomers: [],
    usageLimit: 1000,
    usageCount: 245,
    combinable: false,
    autoApply: true,
    requireCode: false,
    maximumDiscount: 100,
    createdAt: new Date("2025-09-10T10:00:00"),
    createdBy: "admin"
  },
  {
    id: "PROMO-002",
    name: "Lleva 3 Paga 2",
    description: "En productos seleccionados de limpieza",
    type: "buy_x_get_y",
    status: "active",
    priority: 2,
    startDate: new Date("2025-09-01T00:00:00"),
    endDate: new Date("2025-09-25T23:59:59"),
    conditions: {
      minimumItems: 3
    },
    discountValue: 0,
    applicableProducts: ["PROD-001", "PROD-002", "PROD-003"],
    applicableCustomers: [],
    usageCount: 89,
    combinable: true,
    autoApply: true,
    requireCode: false,
    buyXGetY: {
      buyQuantity: 3,
      getQuantity: 1,
      sameProduct: true,
      maxApplications: 5
    },
    createdAt: new Date("2025-08-25T14:30:00"),
    createdBy: "manager1"
  },
  {
    id: "PROMO-003",
    name: "Happy Hour Bebidas",
    description: "15% descuento en bebidas de 3PM a 6PM",
    type: "time_based",
    status: "active",
    priority: 3,
    startDate: new Date("2025-09-01T00:00:00"),
    endDate: new Date("2025-12-31T23:59:59"),
    conditions: {
      specificHours: [{ start: "15:00", end: "18:00" }]
    },
    discountValue: 15,
    applicableProducts: ["CAT-BEBIDAS"],
    applicableCustomers: [],
    usageCount: 156,
    combinable: true,
    autoApply: true,
    requireCode: false,
    timeBased: {
      happyHours: [{ start: "15:00", end: "18:00", days: ["monday", "tuesday", "wednesday", "thursday", "friday"] }]
    },
    createdAt: new Date("2025-08-30T09:00:00"),
    createdBy: "admin"
  },
  {
    id: "PROMO-004",
    name: "Combo Desayuno",
    description: "Café + Pan + Fruta por $5.99",
    type: "combo",
    status: "active",
    priority: 4,
    startDate: new Date("2025-09-01T00:00:00"),
    endDate: new Date("2025-12-31T23:59:59"),
    conditions: {
      specificHours: [{ start: "06:00", end: "11:00" }]
    },
    discountValue: 0,
    applicableProducts: [],
    applicableCustomers: [],
    usageCount: 78,
    combinable: false,
    autoApply: false,
    requireCode: false,
    combo: {
      products: [
        { productId: "PROD-CAFE", quantity: 1, required: true },
        { productId: "PROD-PAN", quantity: 1, required: true },
        { productId: "PROD-FRUTA", quantity: 1, required: false }
      ],
      comboPrice: 5.99,
      allowSubstitution: true
    },
    createdAt: new Date("2025-08-28T11:15:00"),
    createdBy: "manager2"
  },
  {
    id: "PROMO-005",
    name: "Cliente VIP",
    description: "10% descuento para clientes premium",
    type: "customer_based",
    status: "active",
    priority: 5,
    startDate: new Date("2025-01-01T00:00:00"),
    endDate: new Date("2025-12-31T23:59:59"),
    conditions: {
      customerTypes: ["premium", "vip"]
    },
    discountValue: 10,
    applicableProducts: [],
    applicableCustomers: ["CUST-VIP"],
    usageCount: 234,
    combinable: true,
    autoApply: true,
    requireCode: false,
    maximumDiscount: 50,
    createdAt: new Date("2025-01-01T00:00:00"),
    createdBy: "admin"
  }
];

export default function PromotionsModule() {
  const [promotions] = useState<Promotion[]>(mockPromotions);
  const [selectedPromotion, setSelectedPromotion] = useState<Promotion | null>(null);
  const [activeTab, setActiveTab] = useState("promotions");
  const [showPromotionDialog, setShowPromotionDialog] = useState(false);
  const [showDetailsDialog, setShowDetailsDialog] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedType, setSelectedType] = useState("todos");
  const [selectedStatus, setSelectedStatus] = useState("todos");

  const [promotionForm, setPromotionForm] = useState({
    name: "",
    description: "",
    type: "percentage",
    discountValue: 0,
    startDate: "",
    endDate: "",
    minimumPurchase: 0,
    maximumDiscount: 0,
    usageLimit: 0,
    promoCode: "",
    requireCode: false,
    autoApply: true,
    combinable: true,
    priority: 1,
    applicableProducts: [] as string[],
    applicableCustomers: [] as string[],
    conditions: {
      minimumItems: 0,
      minimumAmount: 0,
      specificDays: [] as string[],
      specificHours: [] as { start: string; end: string }[]
    }
  });

  const { toast } = useToast();

  const filteredPromotions = promotions.filter(promotion => {
    const matchesSearch = promotion.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         promotion.description.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesType = selectedType === "todos" || promotion.type === selectedType;
    const matchesStatus = selectedStatus === "todos" || promotion.status === selectedStatus;
    
    return matchesSearch && matchesType && matchesStatus;
  });

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'active': return 'text-pos-success';
      case 'inactive': return 'text-muted-foreground';
      case 'scheduled': return 'text-pos-info';
      case 'expired': return 'text-pos-danger';
      default: return 'text-muted-foreground';
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active': return 'default';
      case 'inactive': return 'secondary';
      case 'scheduled': return 'outline';
      case 'expired': return 'destructive';
      default: return 'outline';
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'percentage': return 'Porcentaje';
      case 'fixed_amount': return 'Monto Fijo';
      case 'buy_x_get_y': return 'Lleva X Paga Y';
      case 'combo': return 'Combo';
      case 'time_based': return 'Por Horario';
      case 'customer_based': return 'Por Cliente';
      default: return type;
    }
  };

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'percentage': return Percent;
      case 'fixed_amount': return DollarSign;
      case 'buy_x_get_y': return Gift;
      case 'combo': return Package;
      case 'time_based': return Clock;
      case 'customer_based': return Users;
      default: return Tag;
    }
  };

  const handleSavePromotion = () => {
    if (!promotionForm.name || !promotionForm.description) {
      toast({
        title: "Datos incompletos",
        description: "Por favor completa todos los campos requeridos",
        variant: "destructive"
      });
      return;
    }

    const newPromotion: Promotion = {
      id: `PROMO-${Date.now().toString().slice(-3)}`,
      name: promotionForm.name,
      description: promotionForm.description,
      type: promotionForm.type as any,
      status: "inactive",
      priority: promotionForm.priority,
      startDate: new Date(promotionForm.startDate),
      endDate: new Date(promotionForm.endDate),
      conditions: promotionForm.conditions,
      discountValue: promotionForm.discountValue,
      applicableProducts: promotionForm.applicableProducts,
      applicableCustomers: promotionForm.applicableCustomers,
      usageLimit: promotionForm.usageLimit || undefined,
      usageCount: 0,
      combinable: promotionForm.combinable,
      autoApply: promotionForm.autoApply,
      requireCode: promotionForm.requireCode,
      promoCode: promotionForm.promoCode || undefined,
      minimumPurchase: promotionForm.minimumPurchase || undefined,
      maximumDiscount: promotionForm.maximumDiscount || undefined,
      createdAt: new Date(),
      createdBy: "admin"
    };

    toast({
      title: "Promoción creada",
      description: `${newPromotion.name} configurada exitosamente`,
    });

    setShowPromotionDialog(false);
    resetForm();
  };

  const resetForm = () => {
    setPromotionForm({
      name: "",
      description: "",
      type: "percentage",
      discountValue: 0,
      startDate: "",
      endDate: "",
      minimumPurchase: 0,
      maximumDiscount: 0,
      usageLimit: 0,
      promoCode: "",
      requireCode: false,
      autoApply: true,
      combinable: true,
      priority: 1,
      applicableProducts: [],
      applicableCustomers: [],
      conditions: {
        minimumItems: 0,
        minimumAmount: 0,
        specificDays: [],
        specificHours: []
      }
    });
  };

  const handleToggleStatus = (promotionId: string) => {
    toast({
      title: "Estado actualizado",
      description: "El estado de la promoción ha sido cambiado",
    });
  };

  const handleDuplicatePromotion = (promotion: Promotion) => {
    toast({
      title: "Promoción duplicada",
      description: `Se ha creado una copia de ${promotion.name}`,
    });
  };

  // Estadísticas
  const activePromotions = promotions.filter(p => p.status === 'active').length;
  const totalUsage = promotions.reduce((sum, p) => sum + p.usageCount, 0);
  const averageDiscount = promotions.reduce((sum, p) => sum + p.discountValue, 0) / promotions.length;
  const scheduledPromotions = promotions.filter(p => p.status === 'scheduled').length;

  return (
    <div className="space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Promociones y Descuentos</h2>
          <p className="text-muted-foreground">
            Gestiona ofertas, descuentos y promociones especiales
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" className="glass">
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          <Dialog open={showPromotionDialog} onOpenChange={setShowPromotionDialog}>
            <DialogTrigger asChild>
              <Button className="gradient-primary">
                <Plus className="h-4 w-4 mr-2" />
                Nueva Promoción
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Nueva Promoción</DialogTitle>
                <DialogDescription>
                  Configura una nueva promoción o descuento
                </DialogDescription>
              </DialogHeader>
              
              <Tabs defaultValue="basic" className="space-y-4">
                <TabsList className="glass">
                  <TabsTrigger value="basic">Información Básica</TabsTrigger>
                  <TabsTrigger value="conditions">Condiciones</TabsTrigger>
                  <TabsTrigger value="advanced">Configuración Avanzada</TabsTrigger>
                </TabsList>

                <TabsContent value="basic" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Nombre de la Promoción *</Label>
                      <Input
                        placeholder="Ej: Descuento Black Friday"
                        value={promotionForm.name}
                        onChange={(e) => setPromotionForm({...promotionForm, name: e.target.value})}
                        className="glass"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Tipo de Promoción *</Label>
                      <Select 
                        value={promotionForm.type} 
                        onValueChange={(value) => setPromotionForm({...promotionForm, type: value})}
                      >
                        <SelectTrigger className="glass">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="percentage">Descuento Porcentual</SelectItem>
                          <SelectItem value="fixed_amount">Descuento Fijo</SelectItem>
                          <SelectItem value="buy_x_get_y">Lleva X Paga Y</SelectItem>
                          <SelectItem value="combo">Combo</SelectItem>
                          <SelectItem value="time_based">Por Horario</SelectItem>
                          <SelectItem value="customer_based">Por Cliente</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Descripción</Label>
                    <Textarea
                      placeholder="Describe los detalles de la promoción..."
                      value={promotionForm.description}
                      onChange={(e) => setPromotionForm({...promotionForm, description: e.target.value})}
                      className="glass"
                      rows={3}
                    />
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Valor del Descuento</Label>
                      <div className="relative">
                        <Input
                          type="number"
                          step="0.01"
                          value={promotionForm.discountValue}
                          onChange={(e) => setPromotionForm({...promotionForm, discountValue: parseFloat(e.target.value)})}
                          className="glass pr-8"
                        />
                        {promotionForm.type === 'percentage' && (
                          <Percent className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                        )}
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Prioridad (1-10)</Label>
                      <Input
                        type="number"
                        min="1"
                        max="10"
                        value={promotionForm.priority}
                        onChange={(e) => setPromotionForm({...promotionForm, priority: parseInt(e.target.value)})}
                        className="glass"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Fecha de Inicio</Label>
                      <Input
                        type="datetime-local"
                        value={promotionForm.startDate}
                        onChange={(e) => setPromotionForm({...promotionForm, startDate: e.target.value})}
                        className="glass"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Fecha de Fin</Label>
                      <Input
                        type="datetime-local"
                        value={promotionForm.endDate}
                        onChange={(e) => setPromotionForm({...promotionForm, endDate: e.target.value})}
                        className="glass"
                      />
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="conditions" className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Compra Mínima ($)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={promotionForm.minimumPurchase}
                        onChange={(e) => setPromotionForm({...promotionForm, minimumPurchase: parseFloat(e.target.value)})}
                        className="glass"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Descuento Máximo ($)</Label>
                      <Input
                        type="number"
                        step="0.01"
                        value={promotionForm.maximumDiscount}
                        onChange={(e) => setPromotionForm({...promotionForm, maximumDiscount: parseFloat(e.target.value)})}
                        className="glass"
                      />
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label>Cantidad Mínima de Items</Label>
                      <Input
                        type="number"
                        value={promotionForm.conditions.minimumItems}
                        onChange={(e) => setPromotionForm({
                          ...promotionForm, 
                          conditions: {...promotionForm.conditions, minimumItems: parseInt(e.target.value)}
                        })}
                        className="glass"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label>Límite de Usos</Label>
                      <Input
                        type="number"
                        value={promotionForm.usageLimit}
                        onChange={(e) => setPromotionForm({...promotionForm, usageLimit: parseInt(e.target.value)})}
                        className="glass"
                        placeholder="Ilimitado si está vacío"
                      />
                    </div>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Días Específicos</Label>
                    <div className="grid grid-cols-4 gap-2">
                      {['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'].map((day) => (
                        <div key={day} className="flex items-center space-x-2">
                          <input
                            type="checkbox"
                            id={day}
                            title={`Incluir ${day === 'monday' ? 'Lunes' :
                             day === 'tuesday' ? 'Martes' :
                             day === 'wednesday' ? 'Miércoles' :
                             day === 'thursday' ? 'Jueves' :
                             day === 'friday' ? 'Viernes' :
                             day === 'saturday' ? 'Sábado' : 'Domingo'}`}
                            checked={promotionForm.conditions.specificDays.includes(day)}
                            onChange={(e) => {
                              const days = e.target.checked 
                                ? [...promotionForm.conditions.specificDays, day]
                                : promotionForm.conditions.specificDays.filter(d => d !== day);
                              setPromotionForm({
                                ...promotionForm,
                                conditions: {...promotionForm.conditions, specificDays: days}
                              });
                            }}
                            className="rounded"
                          />
                          <Label htmlFor={day} className="text-sm capitalize">
                            {day === 'monday' ? 'Lun' :
                             day === 'tuesday' ? 'Mar' :
                             day === 'wednesday' ? 'Mié' :
                             day === 'thursday' ? 'Jue' :
                             day === 'friday' ? 'Vie' :
                             day === 'saturday' ? 'Sáb' : 'Dom'}
                          </Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </TabsContent>

                <TabsContent value="advanced" className="space-y-4">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <Label>Aplicar Automáticamente</Label>
                      <Switch 
                        checked={promotionForm.autoApply}
                        onCheckedChange={(checked) => setPromotionForm({...promotionForm, autoApply: checked})}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label>Combinable con Otras Promociones</Label>
                      <Switch 
                        checked={promotionForm.combinable}
                        onCheckedChange={(checked) => setPromotionForm({...promotionForm, combinable: checked})}
                      />
                    </div>
                    
                    <div className="flex items-center justify-between">
                      <Label>Requiere Código de Promoción</Label>
                      <Switch 
                        checked={promotionForm.requireCode}
                        onCheckedChange={(checked) => setPromotionForm({...promotionForm, requireCode: checked})}
                      />
                    </div>
                  </div>
                  
                  {promotionForm.requireCode && (
                    <div className="space-y-2">
                      <Label>Código de Promoción</Label>
                      <Input
                        placeholder="Ej: BLACKFRIDAY2025"
                        value={promotionForm.promoCode}
                        onChange={(e) => setPromotionForm({...promotionForm, promoCode: e.target.value})}
                        className="glass"
                      />
                    </div>
                  )}
                  
                  <Alert className="border-pos-info/20 bg-pos-info/10">
                    <Info className="h-4 w-4 text-pos-info" />
                    <AlertDescription className="text-pos-info">
                      Las promociones con mayor prioridad (número menor) se aplicarán primero.
                      Las promociones no combinables cancelarán otras promociones de menor prioridad.
                    </AlertDescription>
                  </Alert>
                </TabsContent>
              </Tabs>
              
              <div className="flex justify-end space-x-2 pt-4">
                <Button variant="outline" onClick={() => setShowPromotionDialog(false)} className="glass">
                  Cancelar
                </Button>
                <Button onClick={handleSavePromotion} className="gradient-primary">
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Promoción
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
            <CardTitle className="text-sm font-medium">Promociones Activas</CardTitle>
            <Zap className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-success">{activePromotions}</div>
            <p className="text-xs text-muted-foreground">
              En funcionamiento
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Usos Totales</CardTitle>
            <TrendingUp className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-primary">{totalUsage.toLocaleString()}</div>
            <p className="text-xs text-muted-foreground">
              Aplicaciones de descuentos
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Descuento Promedio</CardTitle>
            <Percent className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-info">{averageDiscount.toFixed(1)}%</div>
            <p className="text-xs text-muted-foreground">
              Todas las promociones
            </p>
          </CardContent>
        </Card>
        
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Programadas</CardTitle>
            <Calendar className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-warning">{scheduledPromotions}</div>
            <p className="text-xs text-muted-foreground">
              Próximas a activar
            </p>
          </CardContent>
        </Card>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="glass">
          <TabsTrigger value="promotions">Promociones</TabsTrigger>
          <TabsTrigger value="analytics">Análisis</TabsTrigger>
          <TabsTrigger value="templates">Plantillas</TabsTrigger>
          <TabsTrigger value="settings">Configuración</TabsTrigger>
        </TabsList>

        <TabsContent value="promotions" className="space-y-4">
          {/* Filtros */}
          <Card className="glass">
            <CardContent className="p-6">
              <div className="flex space-x-4">
                <div className="relative flex-1">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    placeholder="Buscar promociones..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-10 glass"
                  />
                </div>
                <Select value={selectedType} onValueChange={setSelectedType}>
                  <SelectTrigger className="w-48 glass">
                    <SelectValue placeholder="Tipo" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos los tipos</SelectItem>
                    <SelectItem value="percentage">Porcentaje</SelectItem>
                    <SelectItem value="fixed_amount">Monto Fijo</SelectItem>
                    <SelectItem value="buy_x_get_y">Lleva X Paga Y</SelectItem>
                    <SelectItem value="combo">Combo</SelectItem>
                    <SelectItem value="time_based">Por Horario</SelectItem>
                    <SelectItem value="customer_based">Por Cliente</SelectItem>
                  </SelectContent>
                </Select>
                <Select value={selectedStatus} onValueChange={setSelectedStatus}>
                  <SelectTrigger className="w-48 glass">
                    <SelectValue placeholder="Estado" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="todos">Todos los estados</SelectItem>
                    <SelectItem value="active">Activas</SelectItem>
                    <SelectItem value="inactive">Inactivas</SelectItem>
                    <SelectItem value="scheduled">Programadas</SelectItem>
                    <SelectItem value="expired">Expiradas</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Lista de Promociones */}
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filteredPromotions.map((promotion) => {
              const TypeIcon = getTypeIcon(promotion.type);
              
              return (
                <Card key={promotion.id} className="glass hover:shadow-elevated transition-all duration-200">
                  <CardContent className="p-6">
                    <div className="space-y-4">
                      <div className="flex items-start justify-between">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 glass rounded-lg">
                            <TypeIcon className="h-6 w-6 text-pos-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{promotion.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {getTypeLabel(promotion.type)}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center space-x-2">
                          <Badge variant={getStatusBadge(promotion.status)}>
                            {promotion.status === 'active' ? 'Activa' : 
                             promotion.status === 'inactive' ? 'Inactiva' : 
                             promotion.status === 'scheduled' ? 'Programada' : 'Expirada'}
                          </Badge>
                          {promotion.status === 'active' && (
                            <div className="flex h-2 w-2">
                              <span className="animate-ping absolute inline-flex h-2 w-2 rounded-full bg-pos-success opacity-75"></span>
                              <span className="relative inline-flex rounded-full h-2 w-2 bg-pos-success"></span>
                            </div>
                          )}
                        </div>
                      </div>
                      
                      <p className="text-sm text-muted-foreground line-clamp-2">
                        {promotion.description}
                      </p>
                      
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Descuento:</span>
                          <span className="font-medium">
                            {promotion.type === 'percentage' ? `${promotion.discountValue}%` :
                             promotion.type === 'fixed_amount' ? `$${promotion.discountValue}` :
                             promotion.type === 'combo' ? `$${promotion.combo?.comboPrice}` :
                             'Especial'}
                          </span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Usos:</span>
                          <span>{promotion.usageCount.toLocaleString()}</span>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Prioridad:</span>
                          <Badge variant="outline" className="text-xs">
                            {promotion.priority}
                          </Badge>
                        </div>
                        <div className="flex items-center justify-between text-sm">
                          <span className="text-muted-foreground">Vigencia:</span>
                          <span className="text-xs">
                            {promotion.endDate.toLocaleDateString()}
                          </span>
                        </div>
                      </div>
                      
                      <div className="flex flex-wrap gap-1">
                        {promotion.autoApply && (
                          <Badge variant="outline" className="text-xs">
                            Auto
                          </Badge>
                        )}
                        {promotion.combinable && (
                          <Badge variant="outline" className="text-xs">
                            Combinable
                          </Badge>
                        )}
                        {promotion.requireCode && (
                          <Badge variant="outline" className="text-xs">
                            Código
                          </Badge>
                        )}
                      </div>
                      
                      <Separator />
                      
                      <div className="flex space-x-2">
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1 glass"
                          onClick={() => {
                            setSelectedPromotion(promotion);
                            setShowDetailsDialog(true);
                          }}
                        >
                          <Eye className="w-3 h-3 mr-2" />
                          Ver
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="flex-1 glass"
                          onClick={() => handleToggleStatus(promotion.id)}
                        >
                          {promotion.status === 'active' ? (
                            <>
                              <Pause className="w-3 h-3 mr-2" />
                              Pausar
                            </>
                          ) : (
                            <>
                              <Play className="w-3 h-3 mr-2" />
                              Activar
                            </>
                          )}
                        </Button>
                        <Button 
                          variant="outline" 
                          size="sm" 
                          className="glass"
                          onClick={() => handleDuplicatePromotion(promotion)}
                        >
                          <Copy className="w-3 h-3" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </TabsContent>

        <TabsContent value="analytics" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Análisis de Promociones</CardTitle>
              <CardDescription>
                Rendimiento y estadísticas de las promociones
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-4">
                  <h4 className="font-medium">Top 5 Promociones por Usos</h4>
                  <div className="space-y-3">
                    {promotions
                      .sort((a, b) => b.usageCount - a.usageCount)
                      .slice(0, 5)
                      .map((promo, index) => (
                        <div key={promo.id} className="flex items-center justify-between p-3 glass rounded-lg">
                          <div className="flex items-center space-x-3">
                            <Badge variant="outline" className="w-6 h-6 p-0 flex items-center justify-center">
                              {index + 1}
                            </Badge>
                            <div>
                              <p className="font-medium text-sm">{promo.name}</p>
                              <p className="text-xs text-muted-foreground">{getTypeLabel(promo.type)}</p>
                            </div>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-pos-primary">{promo.usageCount}</p>
                            <p className="text-xs text-muted-foreground">usos</p>
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-medium">Distribución por Tipo</h4>
                  <div className="space-y-3">
                    {Object.entries(
                      promotions.reduce((acc, promo) => {
                        acc[promo.type] = (acc[promo.type] || 0) + 1;
                        return acc;
                      }, {} as Record<string, number>)
                    ).map(([type, count]) => (
                      <div key={type} className="flex items-center justify-between p-3 glass rounded-lg">
                        <div className="flex items-center space-x-3">
                          {React.createElement(getTypeIcon(type), { className: "h-4 w-4 text-pos-primary" })}
                          <span className="text-sm">{getTypeLabel(type)}</span>
                        </div>
                        <Badge variant="outline">{count}</Badge>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="templates" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Plantillas de Promociones</CardTitle>
              <CardDescription>
                Plantillas predefinidas para crear promociones rápidamente
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {[
                  {
                    name: "Black Friday",
                    description: "Descuento del 20% en toda la tienda",
                    type: "percentage",
                    icon: Tag
                  },
                  {
                    name: "Lleva 3 Paga 2",
                    description: "En productos seleccionados",
                    type: "buy_x_get_y",
                    icon: Gift
                  },
                  {
                    name: "Happy Hour",
                    description: "Descuento por horario específico",
                    type: "time_based",
                    icon: Clock
                  },
                  {
                    name: "Cliente VIP",
                    description: "Descuento para clientes premium",
                    type: "customer_based",
                    icon: Star
                  },
                  {
                    name: "Combo Especial",
                    description: "Productos agrupados con precio especial",
                    type: "combo",
                    icon: Package
                  },
                  {
                    name: "Descuento Fijo",
                    description: "Cantidad fija de descuento",
                    type: "fixed_amount",
                    icon: DollarSign
                  }
                ].map((template) => (
                  <Card key={template.name} className="glass hover:shadow-elevated transition-all duration-200 cursor-pointer">
                    <CardContent className="p-6">
                      <div className="space-y-4">
                        <div className="flex items-center space-x-3">
                          <div className="p-2 glass rounded-lg">
                            <template.icon className="h-6 w-6 text-pos-primary" />
                          </div>
                          <div>
                            <h3 className="font-semibold">{template.name}</h3>
                            <p className="text-sm text-muted-foreground">
                              {getTypeLabel(template.type)}
                            </p>
                          </div>
                        </div>
                        
                        <p className="text-sm text-muted-foreground">
                          {template.description}
                        </p>
                        
                        <Button className="w-full glass" variant="outline">
                          <Plus className="w-4 h-4 mr-2" />
                          Usar Plantilla
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="settings" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle>Configuración de Promociones</CardTitle>
              <CardDescription>
                Ajustes generales del sistema de promociones
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Aplicar Promociones Automáticamente</Label>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label>Permitir Combinación de Promociones</Label>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label>Mostrar Descuentos en Tickets</Label>
                  <Switch defaultChecked />
                </div>
                
                <div className="flex items-center justify-between">
                  <Label>Notificar Promociones Expiradas</Label>
                  <Switch defaultChecked />
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Límites del Sistema</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Máximo Descuento Permitido (%)</Label>
                    <Input type="number" defaultValue="50" className="glass" />
                  </div>
                  <div className="space-y-2">
                    <Label>Máximo de Promociones por Venta</Label>
                    <Input type="number" defaultValue="3" className="glass" />
                  </div>
                </div>
              </div>
              
              <div className="flex justify-end space-x-2">
                <Button variant="outline" className="glass">
                  Restablecer
                </Button>
                <Button className="gradient-primary">
                  <Save className="w-4 h-4 mr-2" />
                  Guardar Configuración
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog de Detalles de Promoción */}
      <Dialog open={showDetailsDialog} onOpenChange={setShowDetailsDialog}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>
              {selectedPromotion && selectedPromotion.name}
            </DialogTitle>
            <DialogDescription>
              Detalles completos de la promoción
            </DialogDescription>
          </DialogHeader>
          
          {selectedPromotion && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label>Estado</Label>
                  <Badge variant={getStatusBadge(selectedPromotion.status)}>
                    {selectedPromotion.status === 'active' ? 'Activa' : 
                     selectedPromotion.status === 'inactive' ? 'Inactiva' : 
                     selectedPromotion.status === 'scheduled' ? 'Programada' : 'Expirada'}
                  </Badge>
                </div>
                
                <div className="space-y-2">
                  <Label>Tipo</Label>
                  <div className="flex items-center space-x-2">
                    {React.createElement(getTypeIcon(selectedPromotion.type), { className: "h-4 w-4" })}
                    <span>{getTypeLabel(selectedPromotion.type)}</span>
                  </div>
                </div>
                
                <div className="space-y-2">
                  <Label>Prioridad</Label>
                  <Badge variant="outline">{selectedPromotion.priority}</Badge>
                </div>
              </div>
              
              <Separator />
              
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h4 className="font-medium">Información General</h4>
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm text-muted-foreground">Descripción</Label>
                      <p className="text-sm">{selectedPromotion.description}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Valor de Descuento</Label>
                      <p className="text-sm font-medium">
                        {selectedPromotion.type === 'percentage' ? `${selectedPromotion.discountValue}%` :
                         selectedPromotion.type === 'fixed_amount' ? `$${selectedPromotion.discountValue}` :
                         'Especial'}
                      </p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Período de Vigencia</Label>
                      <p className="text-sm">
                        {selectedPromotion.startDate.toLocaleDateString()} - {selectedPromotion.endDate.toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
                
                <div className="space-y-4">
                  <h4 className="font-medium">Estadísticas de Uso</h4>
                  <div className="space-y-3">
                    <div>
                      <Label className="text-sm text-muted-foreground">Usos Totales</Label>
                      <p className="text-sm font-medium">{selectedPromotion.usageCount.toLocaleString()}</p>
                    </div>
                    {selectedPromotion.usageLimit && (
                      <div>
                        <Label className="text-sm text-muted-foreground">Límite de Usos</Label>
                        <p className="text-sm">{selectedPromotion.usageLimit.toLocaleString()}</p>
                      </div>
                    )}
                    <div>
                      <Label className="text-sm text-muted-foreground">Creada por</Label>
                      <p className="text-sm">{selectedPromotion.createdBy}</p>
                    </div>
                    <div>
                      <Label className="text-sm text-muted-foreground">Fecha de Creación</Label>
                      <p className="text-sm">{selectedPromotion.createdAt.toLocaleDateString()}</p>
                    </div>
                  </div>
                </div>
              </div>
              
              <Separator />
              
              <div className="space-y-4">
                <h4 className="font-medium">Condiciones y Restricciones</h4>
                <div className="grid grid-cols-2 gap-4">
                  {selectedPromotion.minimumPurchase && (
                    <div>
                      <Label className="text-sm text-muted-foreground">Compra Mínima</Label>
                      <p className="text-sm">${selectedPromotion.minimumPurchase}</p>
                    </div>
                  )}
                  {selectedPromotion.maximumDiscount && (
                    <div>
                      <Label className="text-sm text-muted-foreground">Descuento Máximo</Label>
                      <p className="text-sm">${selectedPromotion.maximumDiscount}</p>
                    </div>
                  )}
                  <div>
                    <Label className="text-sm text-muted-foreground">Aplicación Automática</Label>
                    <p className="text-sm">{selectedPromotion.autoApply ? 'Sí' : 'No'}</p>
                  </div>
                  <div>
                    <Label className="text-sm text-muted-foreground">Combinable</Label>
                    <p className="text-sm">{selectedPromotion.combinable ? 'Sí' : 'No'}</p>
                  </div>
                </div>
              </div>
              
              {selectedPromotion.type === 'buy_x_get_y' && selectedPromotion.buyXGetY && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h4 className="font-medium">Configuración "Lleva X Paga Y"</h4>
                    <div className="grid grid-cols-3 gap-4">
                      <div>
                        <Label className="text-sm text-muted-foreground">Cantidad a Comprar</Label>
                        <p className="text-sm font-medium">{selectedPromotion.buyXGetY.buyQuantity}</p>
                      </div>
                      <div>
                        <Label className="text-sm text-muted-foreground">Cantidad Gratis</Label>
                        <p className="text-sm font-medium">{selectedPromotion.buyXGetY.getQuantity}</p>
                      </div>
                      <div>
                        <Label className="text-sm text-muted-foreground">Mismo Producto</Label>
                        <p className="text-sm">{selectedPromotion.buyXGetY.sameProduct ? 'Sí' : 'No'}</p>
                      </div>
                    </div>
                  </div>
                </>
              )}
              
              {selectedPromotion.type === 'combo' && selectedPromotion.combo && (
                <>
                  <Separator />
                  <div className="space-y-4">
                    <h4 className="font-medium">Configuración de Combo</h4>
                    <div className="space-y-3">
                      <div>
                        <Label className="text-sm text-muted-foreground">Precio del Combo</Label>
                        <p className="text-sm font-medium">${selectedPromotion.combo.comboPrice}</p>
                      </div>
                      <div>
                        <Label className="text-sm text-muted-foreground">Permite Sustitución</Label>
                        <p className="text-sm">{selectedPromotion.combo.allowSubstitution ? 'Sí' : 'No'}</p>
                      </div>
                      <div>
                        <Label className="text-sm text-muted-foreground">Productos del Combo</Label>
                        <div className="space-y-1">
                          {selectedPromotion.combo.products.map((product, index) => (
                            <p key={index} className="text-sm">
                              • {product.productId} x{product.quantity} {product.required ? '(Requerido)' : '(Opcional)'}
                            </p>
                          ))}
                        </div>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}
          
          <div className="flex justify-end space-x-2 pt-4">
            <Button variant="outline" onClick={() => setShowDetailsDialog(false)} className="glass">
              Cerrar
            </Button>
            <Button className="gradient-primary">
              <Edit className="w-4 h-4 mr-2" />
              Editar Promoción
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
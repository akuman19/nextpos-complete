import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { MultiPaymentProcessor } from "./MultiPaymentProcessor";
import { thermalPrinterService, SaleData } from "@/services/thermalPrinter";
import BarcodeScannerModule from "./BarcodeScannerModule";
import { barcodeScannerService, ScanResult } from "@/services/barcodeScannerService";
import { productsService } from "@/services/productsService";
import { customersService, type Customer } from "@/services/customersService";
import { salesService, type Sale } from "@/services/salesService";
import { type Product } from "@/types/inventory";
import {
  Search,
  Scan,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Smartphone,
  ShoppingCart,
  Calculator,
  Users,
  Receipt,
  Percent,
  Gift,
  Clock,
  CheckCircle,
  AlertCircle,
  Package,
  DollarSign,
  Settings,
  User,
  Phone,
  Mail,
  MapPin,
  FileText,
  Printer,
  Send,
  RefreshCw,
  Camera,
  QrCode
} from "lucide-react";

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  categoryId: string;
  sku: string;
  discount: number;
  taxable: boolean;
  notes?: string;
}

interface PaymentMethod {
  id: string;
  name: string;
  icon: React.ReactNode;
  fee: number;
  enabled: boolean;
}

const mockProducts: Product[] = [
  { 
    id: "1", 
    name: "Café Americano Grande", 
    description: "Café americano de 16oz con granos premium",
    sku: "CAF-AME-GRA", 
    barcode: "7501234567890",
    categoryId: "bebidas-calientes",
    tags: ["café", "caliente", "americano"],
    price: 4.50, 
    cost: 2.50,
    profitMargin: 0.44,
    stock: 50, 
    minStock: 10,
    reorderPoint: 15,
    reorderQuantity: 100,
    reservedStock: 0,
    availableStock: 50,
    trackStock: true,
    allowBackorder: false,
    taxable: true,
    isDigital: false,
    requiresShipping: false,
    hasVariants: false,
    variants: [],
    alternativeSuppliers: [],
    trackBatches: false,
    batches: [],
    images: [],
    searchKeywords: ["café", "americano", "bebida"],
    status: "active" as const,
    isVisible: true,
    isFeatured: false,
    allowReviews: true,
    viewCount: 0,
    salesCount: 0,
    reviewCount: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  { 
    id: "2", 
    name: "Croissant de Mantequilla", 
    description: "Croissant francés recién horneado",
    sku: "PAN-CRO-MAN", 
    barcode: "7501234567891",
    categoryId: "panaderia",
    tags: ["pan", "croissant", "mantequilla"],
    price: 3.00, 
    cost: 1.50,
    profitMargin: 0.50,
    stock: 25, 
    minStock: 5,
    reorderPoint: 10,
    reorderQuantity: 50,
    reservedStock: 0,
    availableStock: 25,
    trackStock: true,
    allowBackorder: false,
    taxable: true,
    isDigital: false,
    requiresShipping: false,
    hasVariants: false,
    variants: [],
    alternativeSuppliers: [],
    trackBatches: false,
    batches: [],
    images: [],
    searchKeywords: ["pan", "croissant", "panadería"],
    status: "active" as const,
    isVisible: true,
    isFeatured: false,
    allowReviews: true,
    viewCount: 0,
    salesCount: 0,
    reviewCount: 0,
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const mockCustomers: Customer[] = [
  {
    id: "1",
    name: "Juan Pérez García",
    email: "juan.perez@email.com",
    phone: "+52 55 1234 5678",
    address: "Av. Reforma 123, Col. Centro, CDMX",
    taxId: "PEGJ850101ABC",
    type: "individual",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: "2", 
    name: "Empresa ABC S.A. de C.V.",
    email: "contacto@empresaabc.com",
    phone: "+52 55 9876 5432",
    address: "Blvd. Insurgentes 456, Col. Roma Norte, CDMX",
    taxId: "EAB900201DEF",
    type: "business",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  },
  {
    id: "3",
    name: "María González López",
    email: "maria.gonzalez@email.com", 
    phone: "+52 55 5555 1234",
    address: "Calle Madero 789, Col. Polanco, CDMX",
    type: "individual",
    isActive: true,
    createdAt: new Date(),
    updatedAt: new Date()
  }
];

const categories = ["Todos", "Bebidas Calientes", "Bebidas Frías", "Comida", "Panadería"];

const paymentMethods: PaymentMethod[] = [
  { 
    id: "cash", 
    name: "Efectivo", 
    icon: <Banknote className="w-4 h-4" />, 
    fee: 0, 
    enabled: true 
  },
  { 
    id: "card", 
    name: "Tarjeta", 
    icon: <CreditCard className="w-4 h-4" />, 
    fee: 0.03, 
    enabled: true 
  },
  { 
    id: "transfer", 
    name: "Transferencia", 
    icon: <Smartphone className="w-4 h-4" />, 
    fee: 0.01, 
    enabled: true 
  },
  { 
    id: "credit", 
    name: "Crédito", 
    icon: <Clock className="w-4 h-4" />, 
    fee: 0, 
    enabled: false 
  }
];

export function SalesModule() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);
  const [globalDiscount, setGlobalDiscount] = useState(0);
  const [discountType, setDiscountType] = useState<'percentage' | 'fixed'>('percentage');
  const [notes, setNotes] = useState("");
  const [paymentDialogOpen, setPaymentDialogOpen] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<string>("");
  const [receivedAmount, setReceivedAmount] = useState<number>(0);
  const [isProcessing, setIsProcessing] = useState(false);
  const [autoPrint, setAutoPrint] = useState(true);
  const [isPrinting, setIsPrinting] = useState(false);
  const [showCustomerDialog, setShowCustomerDialog] = useState(false);
  const [quickSale, setQuickSale] = useState(false);
  const [customerForm, setCustomerForm] = useState<Partial<Customer>>({});
  
  // Firebase data state
  const [products, setProducts] = useState<Product[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  
  const { toast } = useToast();

  // Load data from Firebase on component mount
  useEffect(() => {
    loadData();
    
    // Set up real-time listeners
    const unsubscribeProducts = productsService.subscribeToProducts((updatedProducts) => {
      setProducts(updatedProducts);
    });

    const unsubscribeCustomers = customersService.subscribeToCustomers((updatedCustomers) => {
      setCustomers(updatedCustomers);
    });

    return () => {
      unsubscribeProducts();
      unsubscribeCustomers();
      productsService.cleanup();
      customersService.cleanup();
    };
  }, []);

  const loadData = async () => {
    try {
      setLoading(true);
      const [productsData, customersData] = await Promise.all([
        productsService.getProducts(),
        customersService.getCustomers(),
      ]);
      setProducts(productsData);
      setCustomers(customersData);
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const addToCart = (product: Product) => {
    if (product.stock <= 0) {
      toast({
        title: "Sin stock",
        description: `El producto ${product.name} no tiene stock disponible`,
        variant: "destructive"
      });
      return;
    }

    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
      if (existingItem.quantity >= product.stock) {
        toast({
          title: "Stock insuficiente", 
          description: `Solo hay ${product.stock} unidades disponibles`,
          variant: "destructive"
        });
        return;
      }
      
      setCart(cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        categoryId: product.categoryId,
        sku: product.sku,
        discount: 0,
        taxable: product.taxable,
        notes: ""
      }]);
    }

    toast({
      title: "Producto agregado",
      description: `${product.name} agregado al carrito`
    });
  };

  const updateQuantity = (id: string, newQuantity: number) => {
    if (newQuantity === 0) {
      setCart(cart.filter(item => item.id !== id));
      return;
    }

    const product = products.find(p => p.id === id);
    if (product && newQuantity > product.stock) {
      toast({
        title: "Stock insuficiente",
        description: `Solo hay ${product.stock} unidades disponibles`,
        variant: "destructive"
      });
      return;
    }

    setCart(cart.map(item =>
      item.id === id ? { ...item, quantity: newQuantity } : item
    ));
  };

  const updateItemDiscount = (id: string, discount: number) => {
    setCart(cart.map(item =>
      item.id === id ? { ...item, discount } : item
    ));
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
    toast({
      title: "Producto eliminado",
      description: "Producto removido del carrito"
    });
  };

  const clearCart = () => {
    setCart([]);
    setSelectedCustomer(null);
    setGlobalDiscount(0);
    setNotes("");
    toast({
      title: "Carrito limpio",
      description: "Todos los productos han sido removidos"
    });
  };

  // === FUNCIONES DEL ESCÁNER ===
  
  const [showScanner, setShowScanner] = useState(false);
  const [lastScannedProduct, setLastScannedProduct] = useState<Product | null>(null);

  const handleScanResult = (result: ScanResult) => {
    const product = products.find(p => 
      p.barcode === result.code || 
      p.sku === result.code ||
      p.id === result.code
    );

    if (product) {
      setLastScannedProduct(product);
      addToCart(product);
      toast({
        title: "Producto escaneado",
        description: `${product.name} agregado al carrito`,
        duration: 2000
      });
    } else {
      toast({
        title: "Producto no encontrado",
        description: `Código ${result.code} no encontrado en el inventario`,
        variant: "destructive",
        duration: 3000
      });
    }
  };

  const toggleScanner = () => {
    setShowScanner(!showScanner);
  };

  const searchByBarcode = (barcode: string) => {
    const product = products.find(p => 
      p.barcode === barcode || 
      p.sku === barcode ||
      p.id === barcode
    );

    if (product) {
      addToCart(product);
      setSearchQuery(""); // Limpiar búsqueda
    } else {
      toast({
        title: "Producto no encontrado",
        description: `Código ${barcode} no encontrado`,
        variant: "destructive"
      });
    }
  };

  // Buscar automáticamente cuando se escriba un código de barras
  useEffect(() => {
    if (searchQuery.length >= 8 && /^\d+$/.test(searchQuery)) {
      // Si es un código numérico de al menos 8 dígitos, intentar buscar automáticamente
      const timer = setTimeout(() => {
        searchByBarcode(searchQuery);
      }, 1000);

      return () => clearTimeout(timer);
    }
  }, [searchQuery]);

  // === FIN FUNCIONES DEL ESCÁNER ===

  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === "Todos" || product.categoryId === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         product.sku.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         (product.barcode && product.barcode.includes(searchQuery));
    return matchesCategory && matchesSearch;
  });

  // Cálculos
  const itemsSubtotal = cart.reduce((sum, item) => {
    const itemTotal = item.price * item.quantity;
    const itemDiscount = item.discount;
    return sum + (itemTotal - itemDiscount);
  }, 0);

  const globalDiscountAmount = discountType === 'percentage' 
    ? (itemsSubtotal * globalDiscount / 100)
    : globalDiscount;

  const subtotal = itemsSubtotal - globalDiscountAmount;
  const taxAmount = cart.reduce((sum, item) => {
    const itemTotal = (item.price * item.quantity) - item.discount;
    // Aplicar tasa de impuesto estándar si el producto es taxable
    const taxRate = item.taxable ? 0.16 : 0; // 16% IVA en México
    return sum + (itemTotal * taxRate);
  }, 0);
  
  const total = subtotal + taxAmount;
  const paymentFee = selectedPaymentMethod ? 
    (paymentMethods.find(pm => pm.id === selectedPaymentMethod)?.fee || 0) * total : 0;
  const finalTotal = total + paymentFee;

  const change = receivedAmount - finalTotal;

  // Función para calcular el total
  const calculateTotal = () => finalTotal;

  // Función para imprimir recibo automáticamente
  const printReceipt = async (sale: Sale) => {
    if (!autoPrint) return;
    
    const activePrinter = thermalPrinterService.getActivePrinter();
    if (!activePrinter) {
      toast({
        title: "Sin impresora configurada",
        description: "Configure una impresora para imprimir recibos automáticamente",
        variant: "destructive"
      });
      return;
    }

    setIsPrinting(true);
    try {
      // Convertir datos de venta al formato requerido por la impresora
      const saleData: SaleData = {
        id: sale.id,
        receiptNumber: `R-${sale.id.replace('SALE-', '')}`,
        date: sale.date,
        cashier: 'Cajero Principal', // En un sistema real, obtener del usuario logueado
        customer: sale.customer ? {
          name: sale.customer.name,
          taxId: "", // No disponible en la interfaz Sale
          address: "" // No disponible en la interfaz Sale
        } : undefined,
        items: sale.items.map(item => ({
          code: item.productSku || item.productId,
          name: item.productName,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
          discount: item.discount || 0,
          tax: item.tax || 0,
          subtotal: item.totalPrice
        })),
        totals: {
          subtotal: sale.subtotal,
          discount: sale.discount,
          tax: sale.tax,
          total: sale.total
        },
        payment: {
          method: getPaymentMethodName(sale.paymentMethod),
          amount: receivedAmount,
          change: change > 0 ? change : 0
        }
      };

      const success = await thermalPrinterService.printReceipt(saleData);
      
      if (success) {
        toast({
          title: "Recibo impreso",
          description: "El recibo se ha impreso correctamente"
        });
      } else {
        toast({
          title: "Error de impresión",
          description: "No se pudo imprimir el recibo",
          variant: "destructive"
        });
      }
    } catch (error) {
      console.error('Error al imprimir:', error);
      toast({
        title: "Error de impresión",
        description: "Ocurrió un error al intentar imprimir el recibo",
        variant: "destructive"
      });
    } finally {
      setIsPrinting(false);
    }
  };

  // Obtener nombre legible del método de pago
  const getPaymentMethodName = (methodId: string): string => {
    const method = paymentMethods.find(pm => pm.id === methodId);
    return method?.name || methodId;
  };

  const processPayment = async () => {
    if (!selectedPaymentMethod) {
      toast({
        title: "Método de pago requerido",
        description: "Selecciona un método de pago",
        variant: "destructive"
      });
      return;
    }

    if (selectedPaymentMethod === 'cash' && receivedAmount < finalTotal) {
      toast({
        title: "Monto insuficiente",
        description: "El monto recibido es menor al total",
        variant: "destructive"
      });
      return;
    }

    setIsProcessing(true);

    try {
      const sale: Omit<Sale, 'id' | 'createdAt' | 'updatedAt'> = {
        customer: selectedCustomer ? {
          id: selectedCustomer.id,
          name: selectedCustomer.name,
          email: selectedCustomer.email
        } : undefined,
        items: cart.map(item => ({
          id: item.id,
          productId: item.id,
          productName: item.name,
          productSku: item.sku,
          quantity: item.quantity,
          unitPrice: item.price,
          totalPrice: (item.price * item.quantity) - item.discount,
          tax: item.taxable ? 0.16 : 0,
          discount: item.discount
        })),
        subtotal,
        tax: taxAmount,
        discount: globalDiscountAmount,
        total: finalTotal,
        paymentMethod: selectedPaymentMethod,
        status: 'completed',
        date: new Date(),
        isActive: true,
        notes,
        paymentDetails: {
          change: selectedPaymentMethod === 'cash' ? receivedAmount - finalTotal : 0,
          receivedAmount: selectedPaymentMethod === 'cash' ? receivedAmount : finalTotal,
        }
      };

      const processedSale = await salesService.createSale(sale);

      toast({
        title: "¡Venta completada!",
        description: `Venta por $${finalTotal.toFixed(2)} procesada exitosamente`,
      });

      // Imprimir recibo automáticamente
      if (autoPrint) {
        await printReceipt(processedSale);
      }

      // Limpiar carrito y cerrar modal
      clearCart();
      setPaymentDialogOpen(false);
      setSelectedPaymentMethod("");
      setReceivedAmount(0);
    } catch (error) {
      toast({
        title: "Error en el pago",
        description: "No se pudo procesar la venta",
        variant: "destructive",
      });
    } finally {
      setIsProcessing(false);
    }
  };

  const addCustomer = async () => {
    try {
      const newCustomerData: Omit<Customer, 'id' | 'registeredAt' | 'updatedAt'> = {
        name: customerForm.name || "",
        email: customerForm.email || "",
        phone: customerForm.phone || "",
        address: customerForm.address || "",
        type: customerForm.type as "regular" | "vip" | "wholesale" || "regular",
        notes: "",
        credit: 0,
        isActive: true,
        createdAt: new Date()
      };

      const newCustomer = await customersService.createCustomer(newCustomerData);
      
      setSelectedCustomer(newCustomer);
      setShowCustomerDialog(false);
      setCustomerForm({});
      
      toast({
        title: "Cliente agregado",
        description: `${newCustomer.name} ha sido agregado a la venta`
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo crear el cliente",
        variant: "destructive"
      });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="flex items-center space-x-2">
          <RefreshCw className="w-6 h-6 animate-spin" />
          <span>Cargando sistema de ventas...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="flex h-screen">
      {/* Sección de Productos */}
      <div className="flex-1 flex flex-col p-6 space-y-6 animate-slide-up">
        {/* Header mejorado */}
        <div className="glass rounded-lg p-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Punto de Venta</h1>
              <p className="text-muted-foreground">Gestiona tus ventas de manera eficiente</p>
            </div>
            <div className="flex items-center space-x-3">
              <Button variant="outline" className="glass flex items-center gap-2">
                <Scan className="w-4 h-4" />
                Escanear Código
              </Button>
              <Button variant="outline" className="glass flex items-center gap-2">
                <Settings className="w-4 h-4" />
                Configurar
              </Button>
            </div>
          </div>

          {/* Estadísticas rápidas */}
          <div className="grid grid-cols-4 gap-4">
            <div className="glass p-4 rounded-lg">
              <div className="flex items-center">
                <Package className="w-8 h-8 text-pos-primary" />
                <div className="ml-3">
                  <p className="text-pos-primary font-semibold">{products.length}</p>
                  <p className="text-muted-foreground text-sm">Productos</p>
                </div>
              </div>
            </div>
            <div className="glass p-4 rounded-lg">
              <div className="flex items-center">
                <DollarSign className="w-8 h-8 text-pos-success" />
                <div className="ml-3">
                  <p className="text-pos-success font-semibold">${finalTotal.toFixed(2)}</p>
                  <p className="text-muted-foreground text-sm">Total Venta</p>
                </div>
              </div>
            </div>
            <div className="glass p-4 rounded-lg">
              <div className="flex items-center">
                <ShoppingCart className="w-8 h-8 text-pos-warning" />
                <div className="ml-3">
                  <p className="text-pos-warning font-semibold">{cart.length}</p>
                  <p className="text-muted-foreground text-sm">En Carrito</p>
                </div>
              </div>
            </div>
            <div className="glass p-4 rounded-lg">
              <div className="flex items-center">
                <Users className="w-8 h-8 text-pos-info" />
                <div className="ml-3">
                  <p className="text-pos-info font-semibold">{selectedCustomer ? '1' : '0'}</p>
                  <p className="text-muted-foreground text-sm">Cliente</p>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Búsqueda y filtros mejorados */}
        <div className="glass rounded-lg p-6">
          <div className="flex space-x-4 mb-4">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, SKU o código de barras..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 glass"
              />
            </div>
            
            {/* Botón del Escáner */}
            <Button
              onClick={toggleScanner}
              variant={showScanner ? "default" : "outline"}
              className={`${showScanner ? 'bg-blue-600 hover:bg-blue-700' : 'glass'} transition-all`}
            >
              {showScanner ? <QrCode className="w-4 h-4 mr-2" /> : <Scan className="w-4 h-4 mr-2" />}
              {showScanner ? 'Escáner Activo' : 'Escanear'}
            </Button>
            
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
          </div>

          {/* Información del último producto escaneado */}
          {lastScannedProduct && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <div className="flex items-center gap-3">
                <CheckCircle className="w-5 h-5 text-green-600" />
                <div className="flex-1">
                  <p className="text-sm font-semibold text-green-800">Último escaneado:</p>
                  <p className="text-sm text-green-700">{lastScannedProduct.name}</p>
                </div>
                <Badge className="bg-green-100 text-green-800">
                  {lastScannedProduct.sku}
                </Badge>
              </div>
            </div>
          )}

          {/* Switch para venta rápida */}
          <div className="flex items-center space-x-2">
            <Switch 
              id="quick-sale" 
              checked={quickSale}
              onCheckedChange={setQuickSale}
            />
            <Label htmlFor="quick-sale">Venta rápida (sin cliente)</Label>
          </div>
        </div>

        {/* Grid de productos mejorado */}
        <div className="flex-1 glass rounded-lg p-6">
          <ScrollArea className="h-full">
            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
              {filteredProducts.map((product) => (
                <Card 
                  key={product.id} 
                  className="glass hover:shadow-elevated transition-all duration-200 cursor-pointer group hover:scale-105"
                  onClick={() => addToCart(product)}
                >
                  <CardContent className="p-4">
                    <div className="aspect-square bg-gradient-card rounded-lg mb-3 flex items-center justify-center group-hover:shadow-glow transition-all">
                      <Package className="w-8 h-8 text-pos-primary" />
                    </div>
                    
                    <div className="space-y-2">
                      <h3 className="font-semibold text-sm line-clamp-2">{product.name}</h3>
                      <p className="text-xs text-muted-foreground">{product.sku}</p>
                      
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-lg text-pos-success">${product.price.toFixed(2)}</span>
                        <Badge 
                          variant={product.stock > product.minStock ? "default" : product.stock > 0 ? "secondary" : "destructive"}
                          className="text-xs"
                        >
                          {product.stock}
                        </Badge>
                      </div>
                      
                      {product.stock <= product.minStock && product.stock > 0 && (
                        <Alert className="border-orange-200 bg-orange-50">
                          <AlertCircle className="h-3 w-3 text-orange-600" />
                          <AlertDescription className="text-xs text-orange-700">
                            Stock bajo
                          </AlertDescription>
                        </Alert>
                      )}
                      
                      {product.stock === 0 && (
                        <Alert className="border-red-200 bg-red-50">
                          <AlertCircle className="h-3 w-3 text-red-600" />
                          <AlertDescription className="text-xs text-red-700">
                            Sin stock
                          </AlertDescription>
                        </Alert>
                      )}
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ScrollArea>
        </div>
      </div>

      {/* Sección del Carrito Mejorada */}
      <div className="w-96 glass shadow-xl flex flex-col">
        {/* Header del carrito */}
        <div className="p-6 border-b border-border">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-xl font-bold flex items-center">
              <ShoppingCart className="w-5 h-5 mr-2" />
              Carrito
            </h2>
            <Badge variant="secondary" className="glass">
              {cart.reduce((sum, item) => sum + item.quantity, 0)} items
            </Badge>
          </div>

          {/* Cliente seleccionado */}
          {!quickSale && (
            <div className="space-y-3">
              {selectedCustomer ? (
                <div className="p-3 glass rounded-lg border border-pos-info/20">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center">
                      <User className="w-4 h-4 text-pos-info mr-2" />
                      <div>
                        <p className="font-medium text-pos-info">{selectedCustomer.name}</p>
                        <p className="text-xs text-muted-foreground">{selectedCustomer.email}</p>
                      </div>
                    </div>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => setSelectedCustomer(null)}
                      className="text-pos-danger hover:text-pos-danger hover:bg-pos-danger/10"
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-2">
                  <Select 
                    value={selectedCustomer?.id || ""} 
                    onValueChange={(value) => {
                      const customer = customers.find(c => c.id === value);
                      setSelectedCustomer(customer || null);
                    }}
                  >
                    <SelectTrigger className="glass">
                      <SelectValue placeholder="Seleccionar cliente" />
                    </SelectTrigger>
                    <SelectContent>
                      {customers.map((customer) => (
                        <SelectItem key={customer.id} value={customer.id}>
                          {customer.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Button 
                    variant="outline" 
                    size="sm" 
                    className="w-full glass"
                    onClick={() => setShowCustomerDialog(true)}
                  >
                    <Plus className="w-3 h-3 mr-1" />
                    Nuevo Cliente
                  </Button>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Lista de items del carrito */}
        <div className="flex-1 overflow-hidden">
          <ScrollArea className="h-full">
            {cart.length === 0 ? (
              <div className="p-6 text-center text-muted-foreground">
                <ShoppingCart className="w-16 h-16 mx-auto mb-4 text-muted-foreground/50" />
                <p className="font-medium">Carrito vacío</p>
                <p className="text-sm">Selecciona productos para comenzar</p>
              </div>
            ) : (
              <div className="p-4 space-y-3">
                {cart.map((item) => (
                  <Card key={item.id} className="glass border-l-4 border-l-pos-success">
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <h4 className="font-medium text-sm">{item.name}</h4>
                          <p className="text-xs text-muted-foreground">{item.sku}</p>
                          <p className="text-sm font-medium text-pos-success">
                            ${item.price.toFixed(2)} × {item.quantity} = ${(item.price * item.quantity).toFixed(2)}
                          </p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeFromCart(item.id)}
                          className="text-pos-danger hover:text-pos-danger hover:bg-pos-danger/10"
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                      
                      <div className="flex items-center justify-between">
                        <div className="flex items-center space-x-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateQuantity(item.id, item.quantity - 1)}
                            className="h-8 w-8 p-0 glass hover:bg-pos-danger/20 hover:border-pos-danger/50"
                          >
                            <Minus className="w-3 h-3" />
                          </Button>
                          <span className="w-8 text-center font-medium">{item.quantity}</span>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => updateQuantity(item.id, item.quantity + 1)}
                            className="h-8 w-8 p-0 glass hover:bg-pos-success/20 hover:border-pos-success/50"
                          >
                            <Plus className="w-3 h-3" />
                          </Button>
                        </div>
                        
                        <div className="flex items-center space-x-1">
                          <Input
                            type="number"
                            placeholder="Desc."
                            className="w-16 h-8 text-xs glass"
                            value={item.discount}
                            onChange={(e) => updateItemDiscount(item.id, parseFloat(e.target.value) || 0)}
                          />
                          <Percent className="w-3 h-3 text-muted-foreground" />
                        </div>
                      </div>
                      
                      {item.discount > 0 && (
                        <div className="mt-2 p-2 glass rounded border border-pos-success/20">
                          <p className="text-xs text-pos-success">
                            Descuento: -${item.discount.toFixed(2)}
                          </p>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>

        {/* Resumen y pago */}
        {cart.length > 0 && (
          <div className="border-t border-border p-6 space-y-4">
            {/* Descuento global */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Descuento Global</Label>
              <div className="flex space-x-2">
                <Input
                  type="number"
                  placeholder="0"
                  value={globalDiscount}
                  onChange={(e) => setGlobalDiscount(parseFloat(e.target.value) || 0)}
                  className="flex-1 glass"
                />
                <Select value={discountType} onValueChange={(value: 'percentage' | 'fixed') => setDiscountType(value)}>
                  <SelectTrigger className="w-20 glass">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="percentage">%</SelectItem>
                    <SelectItem value="fixed">$</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            {/* Notas */}
            <div className="space-y-2">
              <Label className="text-sm font-medium">Notas</Label>
              <Textarea
                placeholder="Notas adicionales..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                rows={2}
                className="text-sm glass"
              />
            </div>

            {/* Resumen de totales */}
            <div className="space-y-2 p-4 glass rounded-lg border border-border">
              <div className="flex justify-between text-sm">
                <span>Subtotal:</span>
                <span className="font-medium">${itemsSubtotal.toFixed(2)}</span>
              </div>
              {globalDiscountAmount > 0 && (
                <div className="flex justify-between text-sm text-pos-success">
                  <span>Descuento:</span>
                  <span className="font-medium">-${globalDiscountAmount.toFixed(2)}</span>
                </div>
              )}
              <div className="flex justify-between text-sm">
                <span>Impuestos:</span>
                <span className="font-medium">${taxAmount.toFixed(2)}</span>
              </div>
              {paymentFee > 0 && (
                <div className="flex justify-between text-sm text-pos-warning">
                  <span>Comisión:</span>
                  <span className="font-medium">${paymentFee.toFixed(2)}</span>
                </div>
              )}
              <Separator className="my-2" />
              <div className="flex justify-between font-bold text-lg">
                <span>Total:</span>
                <span className="text-pos-success">${finalTotal.toFixed(2)}</span>
              </div>
            </div>

            {/* Configuración de impresión */}
            <div className="flex items-center justify-between p-3 glass rounded-lg border border-border">
              <div className="flex items-center space-x-2">
                <Printer className="w-4 h-4 text-muted-foreground" />
                <span className="text-sm font-medium">Imprimir recibo automáticamente</span>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  checked={autoPrint}
                  onCheckedChange={setAutoPrint}
                />
                {isPrinting && (
                  <div className="flex items-center space-x-1 text-xs text-muted-foreground">
                    <RefreshCw className="w-3 h-3 animate-spin" />
                    <span>Imprimiendo...</span>
                  </div>
                )}
              </div>
            </div>

            {/* Botones de acción */}
            <div className="space-y-2">
              <Dialog open={paymentDialogOpen} onOpenChange={setPaymentDialogOpen}>
                <DialogTrigger asChild>
                  <Button className="w-full gradient-primary">
                    <CreditCard className="w-4 h-4 mr-2" />
                    Procesar Pago
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
                  <DialogHeader>
                    <DialogTitle>Procesar Pago - Métodos Múltiples</DialogTitle>
                    <DialogDescription>
                      Total a pagar: ${finalTotal.toFixed(2)} • Soporte para pagos mixtos
                    </DialogDescription>
                  </DialogHeader>
                  
                  <Tabs defaultValue="multi-payment" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                      <TabsTrigger value="multi-payment">Pago Múltiple</TabsTrigger>
                      <TabsTrigger value="single-payment">Pago Simple</TabsTrigger>
                      <TabsTrigger value="summary">Resumen</TabsTrigger>
                    </TabsList>
                    
                    <TabsContent value="multi-payment" className="space-y-4">
                      <div className="border rounded-lg p-4 glass">
                        <MultiPaymentProcessor
                          totalAmount={finalTotal}
                          customerId={selectedCustomer?.id}
                          orderId={`ORDER-${Date.now()}`}
                          onPaymentComplete={(payment) => {
                            console.log('Payment completed:', payment);
                            toast({
                              title: "¡Pago completado!",
                              description: `Pago mixto de $${payment.totalAmount.toFixed(2)} procesado exitosamente`
                            });
                            clearCart();
                            setPaymentDialogOpen(false);
                          }}
                          onPaymentCancel={() => setPaymentDialogOpen(false)}
                        />
                      </div>
                    </TabsContent>
                    
                    <TabsContent value="single-payment" className="space-y-4">
                      <div className="space-y-3">
                        <Label>Método de Pago Único</Label>
                        <div className="grid grid-cols-2 gap-2">
                          {paymentMethods.filter(pm => pm.enabled).map((method) => (
                            <Button
                              key={method.id}
                              variant={selectedPaymentMethod === method.id ? "default" : "outline"}
                              onClick={() => setSelectedPaymentMethod(method.id)}
                              className="flex items-center justify-center p-4 glass"
                            >
                              {method.icon}
                              <span className="ml-2 text-xs">{method.name}</span>
                            </Button>
                          ))}
                        </div>
                      </div>

                      {selectedPaymentMethod === 'cash' && (
                        <div className="space-y-2">
                          <Label>Monto Recibido</Label>
                          <Input
                            type="number"
                            placeholder="0.00"
                            value={receivedAmount}
                            onChange={(e) => setReceivedAmount(parseFloat(e.target.value) || 0)}
                            className="glass"
                          />
                          {change >= 0 && receivedAmount > 0 && (
                            <p className="text-sm text-pos-success">
                              Cambio: ${change.toFixed(2)}
                            </p>
                          )}
                        </div>
                      )}

                      <Button 
                        onClick={processPayment} 
                        disabled={isProcessing || !selectedPaymentMethod}
                        className="w-full gradient-primary"
                      >
                        {isProcessing ? (
                          <>
                            <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></div>
                            Procesando...
                          </>
                        ) : (
                          <>
                            <CheckCircle className="w-4 h-4 mr-2" />
                            Confirmar Pago Simple
                          </>
                        )}
                      </Button>
                    </TabsContent>
                    
                    <TabsContent value="summary" className="space-y-4">
                      <div className="space-y-3">
                        {selectedCustomer && (
                          <div className="p-3 glass rounded-lg border border-pos-info/20">
                            <h4 className="font-medium text-pos-info">Cliente</h4>
                            <p className="text-sm text-pos-info/80">{selectedCustomer.name}</p>
                            <p className="text-xs text-muted-foreground">{selectedCustomer.email}</p>
                          </div>
                        )}
                        
                        <div className="p-3 glass rounded-lg border border-border">
                          <h4 className="font-medium mb-2">Items ({cart.length})</h4>
                          <div className="space-y-1 max-h-32 overflow-y-auto">
                            {cart.map((item) => (
                              <div key={item.id} className="flex justify-between text-sm">
                                <span>{item.name} × {item.quantity}</span>
                                <span>${(item.price * item.quantity).toFixed(2)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                        
                        <div className="p-3 glass rounded-lg border border-pos-success/20">
                          <div className="space-y-2">
                            <div className="flex justify-between text-sm">
                              <span>Subtotal:</span>
                              <span>${itemsSubtotal.toFixed(2)}</span>
                            </div>
                            {globalDiscountAmount > 0 && (
                              <div className="flex justify-between text-sm text-pos-success">
                                <span>Descuento:</span>
                                <span>-${globalDiscountAmount.toFixed(2)}</span>
                              </div>
                            )}
                            <div className="flex justify-between text-sm">
                              <span>Impuestos:</span>
                              <span>${taxAmount.toFixed(2)}</span>
                            </div>
                            <Separator />
                            <div className="flex justify-between font-bold text-lg">
                              <span>Total Final:</span>
                              <span className="text-pos-success">${finalTotal.toFixed(2)}</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    </TabsContent>
                  </Tabs>
                </DialogContent>
              </Dialog>

              <div className="flex space-x-2">
                <Button variant="outline" onClick={clearCart} className="flex-1 glass">
                  <Trash2 className="w-4 h-4 mr-2" />
                  Limpiar
                </Button>
                <Button variant="outline" className="flex-1 glass">
                  <Receipt className="w-4 h-4 mr-2" />
                  Cotizar
                </Button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Dialog para nuevo cliente */}
      <Dialog open={showCustomerDialog} onOpenChange={setShowCustomerDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Nuevo Cliente</DialogTitle>
            <DialogDescription>
              Agrega un nuevo cliente al sistema
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            <div className="space-y-4">
              <div className="space-y-2">
                <Label>Nombre *</Label>
                <Input
                  placeholder="Nombre completo"
                  value={customerForm.name || ""}
                  onChange={(e) => setCustomerForm({...customerForm, name: e.target.value})}
                  className="glass"
                />
              </div>
              <div className="space-y-2">
                <Label>Tipo</Label>
                <Select 
                  value={customerForm.type || "individual"} 
                  onValueChange={(value: 'individual' | 'business') => setCustomerForm({...customerForm, type: value})}
                >
                  <SelectTrigger className="glass">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="individual">Individual</SelectItem>
                    <SelectItem value="business">Empresa</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            
            <div className="space-y-2">
              <Label>Email</Label>
              <Input
                type="email"
                placeholder="correo@ejemplo.com"
                value={customerForm.email || ""}
                onChange={(e) => setCustomerForm({...customerForm, email: e.target.value})}
                className="glass"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Teléfono</Label>
              <Input
                placeholder="+52 55 1234 5678"
                value={customerForm.phone || ""}
                onChange={(e) => setCustomerForm({...customerForm, phone: e.target.value})}
                className="glass"
              />
            </div>
            
            <div className="space-y-2">
              <Label>Dirección</Label>
              <Textarea
                placeholder="Dirección completa"
                value={customerForm.address || ""}
                onChange={(e) => setCustomerForm({...customerForm, address: e.target.value})}
                className="glass"
              />
            </div>
            
            {customerForm.type === 'business' && (
              <div className="space-y-2">
                <Label>RFC/NIT</Label>
                <Input
                  placeholder="RFC o NIT"
                  value={customerForm.taxId || ""}
                  onChange={(e) => setCustomerForm({...customerForm, taxId: e.target.value})}
                  className="glass"
                />
              </div>
            )}
            
            <div className="flex space-x-2">
              <Button variant="outline" onClick={() => setShowCustomerDialog(false)} className="flex-1 glass">
                Cancelar
              </Button>
              <Button onClick={addCustomer} className="flex-1 gradient-primary" disabled={!customerForm.name}>
                <Plus className="w-4 h-4 mr-2" />
                Agregar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Módulo del Escáner */}
      {showScanner && (
        <Dialog open={showScanner} onOpenChange={setShowScanner}>
          <DialogContent className="max-w-6xl h-[90vh] p-0">
            <DialogHeader className="p-6 pb-0">
              <DialogTitle className="flex items-center gap-2">
                <QrCode className="w-6 h-6" />
                Escáner de Códigos de Barras - Ventas
              </DialogTitle>
              <DialogDescription>
                Escanee códigos de barras para agregar productos automáticamente al carrito
              </DialogDescription>
            </DialogHeader>
            
            <div className="flex-1 p-6 pt-0">
              <BarcodeScannerModule
                mode="sales"
                onScanComplete={handleScanResult}
                onProductFound={(product) => {
                  if (product) {
                    const compatibleProduct: Product = {
                      id: product.id,
                      name: product.name,
                      description: product.description || '',
                      sku: product.sku,
                      barcode: product.barcode || '',
                      categoryId: product.category || 'general',
                      tags: [],
                      price: product.price,
                      cost: product.price * 0.6, // Estimación
                      profitMargin: 0.4,
                      stock: product.stock,
                      minStock: 5,
                      reorderPoint: 10,
                      reorderQuantity: 50,
                      reservedStock: 0,
                      availableStock: product.stock,
                      trackStock: true,
                      allowBackorder: false,
                      taxable: true,
                      isDigital: false,
                      requiresShipping: false,
                      hasVariants: false,
                      variants: [],
                      alternativeSuppliers: [],
                      trackBatches: false,
                      batches: [],
                      images: [],
                      searchKeywords: [product.name.toLowerCase()],
                      status: "active" as const,
                      isVisible: true,
                      isFeatured: false,
                      allowReviews: true,
                      viewCount: 0,
                      salesCount: 0,
                      reviewCount: 0,
                      createdAt: new Date(),
                      updatedAt: new Date()
                    };
                    setLastScannedProduct(compatibleProduct);
                  }
                }}
                className="h-full"
              />
            </div>
            
            <div className="p-6 border-t">
              <div className="flex items-center justify-between">
                <div className="text-sm text-gray-600">
                  {cart.length > 0 && (
                    <span>
                      Carrito: {cart.length} productos • 
                      Total: ${calculateTotal().toFixed(2)}
                    </span>
                  )}
                </div>
                <Button
                  onClick={() => setShowScanner(false)}
                  variant="outline"
                >
                  Cerrar Escáner
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
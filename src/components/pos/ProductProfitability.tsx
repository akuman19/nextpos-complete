import React, { useState, useMemo } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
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
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  DollarSign,
  TrendingUp,
  TrendingDown,
  Calculator,
  PieChart,
  BarChart3,
  Target,
  AlertCircle,
  ArrowUpDown,
  Eye,
  Package,
  ShoppingCart
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { type Product } from "@/types/inventory";

interface ProfitabilityAnalysis {
  grossProfit: number;
  grossProfitMargin: number;
  markupPercentage: number;
  breakEvenQuantity: number;
  totalPotentialProfit: number;
  profitPerUnit: number;
  costPercentage: number;
  profitCategory: 'high' | 'medium' | 'low' | 'loss';
}

interface ProductProfitabilityProps {
  products: Product[];
  onProductUpdate?: (productId: string, updates: Partial<Product>) => void;
}

export function ProductProfitability({ products, onProductUpdate }: ProductProfitabilityProps) {
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [sortBy, setSortBy] = useState<'profit' | 'margin' | 'markup' | 'revenue'>('profit');
  const [filterCategory, setFilterCategory] = useState<string>('all');
  const [profitDialog, setProfitDialog] = useState(false);
  const [simulationPrice, setSimulationPrice] = useState<number>(0);
  const { toast } = useToast();

  // Calcular análisis de rentabilidad para un producto
  const calculateProfitability = (product: Product): ProfitabilityAnalysis => {
    const cost = product.cost || 0;
    const grossProfit = product.price - cost;
    const grossProfitMargin = product.price > 0 ? (grossProfit / product.price) * 100 : 0;
    const markupPercentage = cost > 0 ? (grossProfit / cost) * 100 : 0;
    const profitPerUnit = grossProfit;
    const costPercentage = product.price > 0 ? (cost / product.price) * 100 : 0;
    const totalPotentialProfit = grossProfit * product.stock;
    
    // Punto de equilibrio (asumiendo costos fijos de $0 para simplicidad)
    const breakEvenQuantity = cost > 0 ? Math.ceil(cost / grossProfit) : 0;
    
    // Categorizar rentabilidad
    let profitCategory: 'high' | 'medium' | 'low' | 'loss';
    if (grossProfitMargin >= 50) profitCategory = 'high';
    else if (grossProfitMargin >= 25) profitCategory = 'medium';
    else if (grossProfitMargin > 0) profitCategory = 'low';
    else profitCategory = 'loss';

    return {
      grossProfit,
      grossProfitMargin,
      markupPercentage,
      breakEvenQuantity,
      totalPotentialProfit,
      profitPerUnit,
      costPercentage,
      profitCategory
    };
  };

  // Productos con análisis de rentabilidad
  const productsWithProfitability = useMemo(() => {
    return products.map(product => ({
      ...product,
      profitability: calculateProfitability(product)
    }));
  }, [products]);

  // Obtener producto seleccionado con rentabilidad
  const selectedProductWithProfitability = useMemo(() => {
    if (!selectedProduct) return null;
    return productsWithProfitability.find(p => p.id === selectedProduct.id) || null;
  }, [selectedProduct, productsWithProfitability]);

  // Filtrar y ordenar productos
  const filteredAndSortedProducts = useMemo(() => {
    let filtered = productsWithProfitability;
    
    if (filterCategory !== 'all') {
      filtered = filtered.filter(p => p.categoryId === filterCategory);
    }

    return filtered.sort((a, b) => {
      switch (sortBy) {
        case 'profit':
          return b.profitability.grossProfit - a.profitability.grossProfit;
        case 'margin':
          return b.profitability.grossProfitMargin - a.profitability.grossProfitMargin;
        case 'markup':
          return b.profitability.markupPercentage - a.profitability.markupPercentage;
        case 'revenue':
          return (b.salesCount || 0) * b.price - (a.salesCount || 0) * a.price;
        default:
          return 0;
      }
    });
  }, [productsWithProfitability, sortBy, filterCategory]);

  // Estadísticas generales
  const overallStats = useMemo(() => {
    const totalProducts = filteredAndSortedProducts.length;
    const totalRevenue = filteredAndSortedProducts.reduce((sum, p) => sum + ((p.salesCount || 0) * p.price), 0);
    const totalCost = filteredAndSortedProducts.reduce((sum, p) => sum + (p.cost * (p.salesCount || 0)), 0);
    const totalProfit = totalRevenue - totalCost;
    const averageMargin = filteredAndSortedProducts.reduce((sum, p) => sum + p.profitability.grossProfitMargin, 0) / totalProducts;
    
    const highProfitProducts = filteredAndSortedProducts.filter(p => p.profitability.profitCategory === 'high').length;
    const lowProfitProducts = filteredAndSortedProducts.filter(p => p.profitability.profitCategory === 'low').length;
    const lossProducts = filteredAndSortedProducts.filter(p => p.profitability.profitCategory === 'loss').length;

    return {
      totalProducts,
      totalRevenue,
      totalProfit,
      averageMargin,
      highProfitProducts,
      lowProfitProducts,
      lossProducts
    };
  }, [filteredAndSortedProducts]);

  // Simulación de precio
  const simulateProfit = (product: Product, newPrice: number) => {
    const simProduct = { ...product, price: newPrice };
    return calculateProfitability(simProduct);
  };

  // Categorías únicas
  const categories = ['all', ...Array.from(new Set(products.map(p => p.categoryId)))];

  const getProfitabilityColor = (category: string) => {
    switch (category) {
      case 'high': return 'text-green-500';
      case 'medium': return 'text-blue-500';
      case 'low': return 'text-yellow-500';
      case 'loss': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  const getProfitabilityBadge = (category: string) => {
    switch (category) {
      case 'high': return 'Alta';
      case 'medium': return 'Media';
      case 'low': return 'Baja';
      case 'loss': return 'Pérdida';
      default: return 'N/A';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Análisis de Rentabilidad</h2>
          <p className="text-muted-foreground">
            Analiza la ganancia y margen de cada producto
          </p>
        </div>
        <div className="flex space-x-2">
          <Dialog open={profitDialog} onOpenChange={setProfitDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="glass">
                <Calculator className="w-4 h-4 mr-2" />
                Calculadora
              </Button>
            </DialogTrigger>
          </Dialog>
        </div>
      </div>

      {/* Estadísticas generales */}
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <DollarSign className="w-4 h-4 text-green-500" />
              </div>
              <div>
                <div className="font-bold text-lg">${overallStats.totalProfit.toFixed(2)}</div>
                <div className="text-sm text-muted-foreground">Ganancia Total</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <Target className="w-4 h-4 text-blue-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{overallStats.averageMargin.toFixed(1)}%</div>
                <div className="text-sm text-muted-foreground">Margen Promedio</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <TrendingUp className="w-4 h-4 text-green-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{overallStats.highProfitProducts}</div>
                <div className="text-sm text-muted-foreground">Alta Rentabilidad</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <AlertCircle className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{overallStats.lossProducts}</div>
                <div className="text-sm text-muted-foreground">Con Pérdidas</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Filtros y ordenamiento */}
      <div className="flex items-center space-x-4">
        <div>
          <Label>Ordenar por:</Label>
          <Select value={sortBy} onValueChange={(value: any) => setSortBy(value)}>
            <SelectTrigger className="w-40 glass">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="profit">Ganancia</SelectItem>
              <SelectItem value="margin">Margen %</SelectItem>
              <SelectItem value="markup">Markup %</SelectItem>
              <SelectItem value="revenue">Ingresos</SelectItem>
            </SelectContent>
          </Select>
        </div>
        
        <div>
          <Label>Categoría:</Label>
          <Select value={filterCategory} onValueChange={setFilterCategory}>
            <SelectTrigger className="w-40 glass">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Todas</SelectItem>
              {categories.slice(1).map(category => (
                <SelectItem key={category} value={category}>
                  {category}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Tabla de productos */}
      <Card className="glass">
        <CardHeader>
          <CardTitle>Rentabilidad por Producto</CardTitle>
          <CardDescription>
            Análisis detallado de ganancia y margen de cada producto
          </CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-auto max-h-96">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead>Costo</TableHead>
                  <TableHead>Precio</TableHead>
                  <TableHead>Ganancia</TableHead>
                  <TableHead>Margen %</TableHead>
                  <TableHead>Markup %</TableHead>
                  <TableHead>Rentabilidad</TableHead>
                  <TableHead>Stock</TableHead>
                  <TableHead>Ganancia Potencial</TableHead>
                  <TableHead>Acciones</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredAndSortedProducts.map((product) => (
                  <TableRow key={product.id}>
                    <TableCell>
                      <div className="flex items-center space-x-2">
                        {product.images.length > 0 && (
                          <img
                            src={product.images[0]}
                            alt={product.name}
                            className="w-8 h-8 rounded object-cover"
                            onError={(e) => {
                              e.currentTarget.src = '/placeholder.svg';
                            }}
                          />
                        )}
                        <div>
                          <div className="font-medium">{product.name}</div>
                          <div className="text-sm text-muted-foreground">{product.sku}</div>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>${(product.cost || 0).toFixed(2)}</TableCell>
                    <TableCell>${product.price.toFixed(2)}</TableCell>
                    <TableCell>
                      <div className={`font-medium ${
                        product.profitability.grossProfit >= 0 ? 'text-green-500' : 'text-red-500'
                      }`}>
                        ${product.profitability.grossProfit.toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <div className={`font-medium ${getProfitabilityColor(product.profitability.profitCategory)}`}>
                        {product.profitability.grossProfitMargin.toFixed(1)}%
                      </div>
                    </TableCell>
                    <TableCell>
                      {product.profitability.markupPercentage.toFixed(1)}%
                    </TableCell>
                    <TableCell>
                      <Badge 
                        variant={product.profitability.profitCategory === 'high' ? 'default' : 
                                product.profitability.profitCategory === 'medium' ? 'secondary' :
                                product.profitability.profitCategory === 'low' ? 'outline' : 'destructive'}
                      >
                        {getProfitabilityBadge(product.profitability.profitCategory)}
                      </Badge>
                    </TableCell>
                    <TableCell>{product.stock}</TableCell>
                    <TableCell>
                      <div className="font-medium text-blue-500">
                        ${product.profitability.totalPotentialProfit.toFixed(2)}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setSelectedProduct(product);
                          setSimulationPrice(product.price);
                          setProfitDialog(true);
                        }}
                      >
                        <Eye className="w-4 h-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Dialog de calculadora de rentabilidad */}
      <Dialog open={profitDialog} onOpenChange={setProfitDialog}>
        <DialogContent className="max-w-4xl glass max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center">
              <Calculator className="w-5 h-5 mr-2" />
              Calculadora de Rentabilidad
              {selectedProduct && ` - ${selectedProduct.name}`}
            </DialogTitle>
            <DialogDescription>
              Simula diferentes precios y analiza el impacto en la rentabilidad
            </DialogDescription>
          </DialogHeader>

        {selectedProduct && selectedProductWithProfitability && (
          <Tabs defaultValue="analysis" className="w-full">
            <TabsList>
              <TabsTrigger value="analysis">Análisis</TabsTrigger>
              <TabsTrigger value="simulation">Simulación</TabsTrigger>
              <TabsTrigger value="recommendations">Recomendaciones</TabsTrigger>
            </TabsList>

            <TabsContent value="analysis" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="text-lg">Información Actual</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="flex justify-between">
                      <span>Precio de Costo:</span>
                      <span className="font-medium">${selectedProduct.cost.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Precio de Venta:</span>
                      <span className="font-medium">${selectedProduct.price.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ganancia por Unidad:</span>
                      <span className={`font-medium ${
                        selectedProductWithProfitability.profitability.grossProfit >= 0 ? 'text-green-500' : 'text-red-500'
                      }`}>
                        ${selectedProductWithProfitability.profitability.grossProfit.toFixed(2)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span>Stock Disponible:</span>
                      <span className="font-medium">{selectedProduct.stock}</span>
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="text-lg">Métricas de Rentabilidad</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="space-y-2">
                      <div className="flex justify-between">
                        <span>Margen de Ganancia:</span>
                        <span className={`font-medium ${getProfitabilityColor(selectedProductWithProfitability.profitability.profitCategory)}`}>
                          {selectedProductWithProfitability.profitability.grossProfitMargin.toFixed(1)}%
                        </span>
                      </div>
                      <Progress 
                        value={Math.min(selectedProductWithProfitability.profitability.grossProfitMargin, 100)} 
                        className="h-2"
                      />
                    </div>
                    
                    <div className="flex justify-between">
                      <span>Markup:</span>
                      <span className="font-medium">{selectedProductWithProfitability.profitability.markupPercentage.toFixed(1)}%</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Ganancia Potencial:</span>
                      <span className="font-medium text-blue-500">
                        ${selectedProductWithProfitability.profitability.totalPotentialProfit.toFixed(2)}
                      </span>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>

            <TabsContent value="simulation" className="space-y-4">
              <div className="space-y-4">
                <div>
                  <Label htmlFor="simPrice">Simular Nuevo Precio de Venta</Label>
                  <Input
                    id="simPrice"
                    type="number"
                    step="0.01"
                    value={simulationPrice}
                    onChange={(e) => setSimulationPrice(parseFloat(e.target.value) || 0)}
                    className="glass"
                  />
                </div>

                {simulationPrice > 0 && (
                  <Card className="glass">
                    <CardHeader>
                      <CardTitle className="text-lg">Resultados de Simulación</CardTitle>
                    </CardHeader>
                    <CardContent>
                      {(() => {
                        const simulation = simulateProfit(selectedProduct, simulationPrice);
                        return (
                          <div className="grid gap-4 md:grid-cols-2">
                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span>Nueva Ganancia:</span>
                                <span className={`font-medium ${
                                  simulation.grossProfit >= 0 ? 'text-green-500' : 'text-red-500'
                                }`}>
                                  ${simulation.grossProfit.toFixed(2)}
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>Nuevo Margen:</span>
                                <span className={`font-medium ${getProfitabilityColor(simulation.profitCategory)}`}>
                                  {simulation.grossProfitMargin.toFixed(1)}%
                                </span>
                              </div>
                              <div className="flex justify-between">
                                <span>Diferencia:</span>
                                <span className={`font-medium ${
                                  simulation.grossProfit - selectedProductWithProfitability.profitability.grossProfit >= 0 ? 'text-green-500' : 'text-red-500'
                                }`}>
                                  ${(simulation.grossProfit - selectedProductWithProfitability.profitability.grossProfit).toFixed(2)}
                                </span>
                              </div>
                            </div>
                            <div className="space-y-2">
                              <div className="flex justify-between">
                                <span>Nuevo Markup:</span>
                                <span className="font-medium">{simulation.markupPercentage.toFixed(1)}%</span>
                              </div>
                              <div className="flex justify-between">
                                <span>Nueva Rentabilidad:</span>
                                <Badge variant={simulation.profitCategory === 'high' ? 'default' : 
                                              simulation.profitCategory === 'medium' ? 'secondary' :
                                              simulation.profitCategory === 'low' ? 'outline' : 'destructive'}>
                                  {getProfitabilityBadge(simulation.profitCategory)}
                                </Badge>
                              </div>
                              <div className="flex justify-between">
                                <span>Ganancia Potencial:</span>
                                <span className="font-medium text-blue-500">
                                  ${simulation.totalPotentialProfit.toFixed(2)}
                                </span>
                              </div>
                            </div>
                          </div>
                        );
                      })()}
                    </CardContent>
                  </Card>
                )}
              </div>
            </TabsContent>

            <TabsContent value="recommendations" className="space-y-4">
              <div className="space-y-4">
                {selectedProductWithProfitability.profitability.profitCategory === 'loss' && (
                  <Card className="glass border-red-500/20">
                    <CardContent className="p-4">
                      <div className="flex items-start space-x-2">
                        <AlertCircle className="w-5 h-5 text-red-500 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-red-500">Producto con Pérdidas</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            Este producto está generando pérdidas. Considera aumentar el precio a al menos 
                            ${(selectedProduct.cost * 1.1).toFixed(2)} para obtener un margen mínimo del 10%.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                {selectedProductWithProfitability.profitability.profitCategory === 'low' && (
                  <Card className="glass border-yellow-500/20">
                    <CardContent className="p-4">
                      <div className="flex items-start space-x-2">
                        <AlertCircle className="w-5 h-5 text-yellow-500 mt-0.5" />
                        <div>
                          <h4 className="font-medium text-yellow-500">Rentabilidad Baja</h4>
                          <p className="text-sm text-muted-foreground mt-1">
                            El margen de ganancia es bajo. Considera aumentar el precio a 
                            ${(selectedProduct.cost * 1.3).toFixed(2)} para obtener un margen del 30%.
                          </p>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                )}

                <Card className="glass">
                  <CardHeader>
                    <CardTitle className="text-lg">Sugerencias de Precios</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between items-center p-2 rounded glass">
                        <span>Precio de Equilibrio (0% ganancia):</span>
                        <span className="font-medium">${selectedProduct.cost.toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center p-2 rounded glass">
                        <span>Precio con 25% margen:</span>
                        <span className="font-medium">${(selectedProduct.cost / 0.75).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center p-2 rounded glass">
                        <span>Precio con 50% margen:</span>
                        <span className="font-medium">${(selectedProduct.cost / 0.5).toFixed(2)}</span>
                      </div>
                      <div className="flex justify-between items-center p-2 rounded glass">
                        <span>Precio competitivo estimado:</span>
                        <span className="font-medium">${(selectedProduct.cost * 1.4).toFixed(2)}</span>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>
            </TabsContent>
          </Tabs>
        )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
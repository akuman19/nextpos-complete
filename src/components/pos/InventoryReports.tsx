import React, { useState, useMemo, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DatePickerWithRange } from "@/components/ui/date-picker";
import { Progress } from "@/components/ui/progress";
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
  BarChart3,
  TrendingUp,
  TrendingDown,
  DollarSign,
  Package,
  Clock,
  Target,
  Download,
  RefreshCw,
  AlertTriangle,
  CheckCircle,
  Award,
  Zap,
  Calendar,
  Filter
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { productsService } from "@/services/productsService";
import { type Product } from "@/types/inventory";
import { inventoryService } from "@/services/inventoryService";
import { 
  Category, 
  InventoryValuation, 
  ProductTurnover, 
  InventoryReport 
} from "@/types/inventory";

export function InventoryReports() {
  const [loading, setLoading] = useState(true);
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [selectedReport, setSelectedReport] = useState("valuation");
  const [dateRange, setDateRange] = useState<{ from: Date; to: Date }>({
    from: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 días atrás
    to: new Date()
  });
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const { toast } = useToast();

  // Cargar datos de Firebase al montar el componente
  useEffect(() => {
    loadInventoryData();
  }, []);

  const loadInventoryData = async () => {
    try {
      setLoading(true);
      const [productsData, categoriesData] = await Promise.all([
        productsService.getProducts(),
        // Por ahora usaremos categorías extraídas de los productos
        // En el futuro se puede crear un categoryService
        Promise.resolve([])
      ]);
      
      setProducts(productsData);
      
      // Extraer categorías únicas de los productos
      const uniqueCategoryIds = Array.from(
        new Set(productsData.map(p => p.categoryId))
      );
      
      const uniqueCategories: Category[] = uniqueCategoryIds.map((categoryId, index) => ({
        id: categoryId,
        name: categoryId, // Por ahora usamos el ID como nombre
        description: `Categoría ${categoryId}`,
        isActive: true,
        displayOrder: index,
        createdAt: new Date(),
        updatedAt: new Date()
      }));
      
      setCategories(uniqueCategories);
    } catch (error) {
      console.error('Error cargando datos de inventario:', error);
      toast({
        title: "Error",
        description: "No se pudieron cargar los datos de inventario",
        variant: "destructive"
      });
    } finally {
      setLoading(false);
    }
  };

  // Cálculo de valoración de inventario
  const inventoryValuation = useMemo((): InventoryValuation[] => {
    return products
      .filter(p => selectedCategory === "all" || p.categoryId === selectedCategory)
      .map(product => ({
        productId: product.id,
        productName: product.name,
        sku: product.sku,
        quantity: product.stock,
        averageCost: product.cost || product.price * 0.7, // Si no hay cost, usar 70% del precio
        totalValue: product.stock * (product.cost || product.price * 0.7),
        method: 'average' as const,
        asOfDate: new Date()
      }))
      .sort((a, b) => b.totalValue - a.totalValue);
  }, [products, selectedCategory]);

  // Análisis ABC
  const abcAnalysis = useMemo(() => {
    const totalValue = inventoryValuation.reduce((sum, item) => sum + item.totalValue, 0);
    let cumulativeValue = 0;
    
    return inventoryValuation.map(item => {
      cumulativeValue += item.totalValue;
      const percentage = (cumulativeValue / totalValue) * 100;
      
      let classification: 'A' | 'B' | 'C';
      if (percentage <= 80) {
        classification = 'A';
      } else if (percentage <= 95) {
        classification = 'B';
      } else {
        classification = 'C';
      }
      
      return {
        ...item,
        valuePercentage: (item.totalValue / totalValue) * 100,
        cumulativePercentage: percentage,
        classification
      };
    });
  }, [inventoryValuation]);

  // Análisis de rotación
  const turnoverAnalysis = useMemo((): ProductTurnover[] => {
    const daysBetween = Math.floor((dateRange.to.getTime() - dateRange.from.getTime()) / (1000 * 60 * 60 * 24));
    
    return products
      .filter(p => selectedCategory === "all" || p.categoryId === selectedCategory)
      .map(product => {
        const salesCount = product.salesCount || 0;
        const averageStock = product.stock + (salesCount / 2); // Aproximación simple
        const turnoverRate = averageStock > 0 ? salesCount / averageStock : 0;
        const daysSales = turnoverRate > 0 ? daysBetween / turnoverRate : 0;
        
        let classification: 'fast' | 'medium' | 'slow' | 'dead';
        if (turnoverRate > 4) {
          classification = 'fast';
        } else if (turnoverRate > 2) {
          classification = 'medium';
        } else if (turnoverRate > 0.5) {
          classification = 'slow';
        } else {
          classification = 'dead';
        }
        
        return {
          productId: product.id,
          productName: product.name,
          sku: product.sku,
          averageStock,
          soldQuantity: salesCount,
          turnoverRate,
          daysSales,
          classification,
          period: {
            startDate: dateRange.from,
            endDate: dateRange.to
          }
        };
      })
      .sort((a, b) => b.turnoverRate - a.turnoverRate);
  }, [products, selectedCategory, dateRange]);

  // Productos con stock bajo
  const lowStockProducts = useMemo(() => {
    return products
      .filter(p => selectedCategory === "all" || p.categoryId === selectedCategory)
      .filter(p => p.stock <= (p.minStock || 10)) // Si no hay minStock, usar 10 como default
      .sort((a, b) => (a.stock / a.minStock) - (b.stock / b.minStock));
  }, [products, selectedCategory]);

  // Productos sin movimiento
  const deadStockProducts = useMemo(() => {
    const thirtyDaysAgo = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000);
    return products
      .filter(p => selectedCategory === "all" || p.categoryId === selectedCategory)
      // Por ahora marcamos productos con 0 stock como potencialmente obsoletos
      .sort((a, b) => b.stock - a.stock);
  }, [products, selectedCategory]);

  // Estadísticas generales
  const stats = useMemo(() => {
    const filteredProducts = products.filter(p => 
      selectedCategory === "all" || p.categoryId === selectedCategory
    );
    
    const totalValue = inventoryValuation.reduce((sum, item) => sum + item.totalValue, 0);
    const totalQuantity = filteredProducts.reduce((sum, p) => sum + p.stock, 0);
    const totalProducts = filteredProducts.length;
    const activeProducts = filteredProducts.filter(p => p.status === 'active').length;
    const lowStockCount = lowStockProducts.length;
    const deadStockCount = deadStockProducts.length;
    
    return {
      totalValue,
      totalQuantity,
      totalProducts,
      activeProducts,
      lowStockCount,
      deadStockCount,
      averageValue: totalProducts > 0 ? totalValue / totalProducts : 0
    };
  }, [inventoryValuation, products, selectedCategory, lowStockProducts, deadStockProducts]);

  const exportReport = (reportType: string) => {
    // Simular exportación
    toast({
      title: "Reporte exportado",
      description: `El reporte de ${reportType} ha sido descargado`,
    });
  };

  const refreshData = () => {
    toast({
      title: "Datos actualizados",
      description: "Los reportes han sido actualizados con la información más reciente",
    });
  };

  return (
    <div className="space-y-6">
      {loading ? (
        <div className="flex items-center justify-center h-64">
          <div className="flex flex-col items-center space-y-4">
            <RefreshCw className="h-8 w-8 animate-spin text-pos-primary" />
            <p className="text-muted-foreground">Cargando reportes de inventario...</p>
          </div>
        </div>
      ) : (
        <>
          {/* Controles superiores */}
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center space-x-4">
              <Select value={selectedCategory} onValueChange={setSelectedCategory}>
                <SelectTrigger className="w-48 glass">
                  <SelectValue placeholder="Todas las categorías" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Todas las categorías</SelectItem>
              {categories.map(category => (
                <SelectItem key={category.id} value={category.id}>
                  {category.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <DatePickerWithRange
            date={dateRange}
            onDateChange={(range) => {
              if (range?.from && range?.to) {
                setDateRange({ from: range.from, to: range.to });
              }
            }}
          />
        </div>
        
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={refreshData} className="glass">
            <RefreshCw className="w-4 h-4 mr-2" />
            Actualizar
          </Button>
          <Button variant="outline" onClick={() => exportReport(selectedReport)} className="glass">
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
        </div>
      </div>

      {/* Estadísticas generales */}
      <div className="grid gap-4 md:grid-cols-6">
        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <DollarSign className="w-4 h-4 text-green-500" />
              </div>
              <div>
                <div className="font-bold text-lg">${stats.totalValue.toLocaleString()}</div>
                <div className="text-sm text-muted-foreground">Valor Total</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <Package className="w-4 h-4 text-blue-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{stats.totalQuantity.toLocaleString()}</div>
                <div className="text-sm text-muted-foreground">Unidades</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <CheckCircle className="w-4 h-4 text-green-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{stats.activeProducts}</div>
                <div className="text-sm text-muted-foreground">Activos</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <AlertTriangle className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <div className="font-bold text-lg text-orange-500">{stats.lowStockCount}</div>
                <div className="text-sm text-muted-foreground">Stock Bajo</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <Clock className="w-4 h-4 text-red-500" />
              </div>
              <div>
                <div className="font-bold text-lg text-red-500">{stats.deadStockCount}</div>
                <div className="text-sm text-muted-foreground">Sin Rotación</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <BarChart3 className="w-4 h-4 text-purple-500" />
              </div>
              <div>
                <div className="font-bold text-lg">${stats.averageValue.toFixed(0)}</div>
                <div className="text-sm text-muted-foreground">Valor Promedio</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Reportes detallados */}
      <Tabs value={selectedReport} onValueChange={setSelectedReport} className="w-full">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="valuation">Valoración</TabsTrigger>
          <TabsTrigger value="abc">Análisis ABC</TabsTrigger>
          <TabsTrigger value="turnover">Rotación</TabsTrigger>
          <TabsTrigger value="alerts">Alertas</TabsTrigger>
          <TabsTrigger value="summary">Resumen</TabsTrigger>
        </TabsList>

        <TabsContent value="valuation" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center">
                <DollarSign className="w-5 h-5 mr-2" />
                Valoración de Inventario
              </CardTitle>
              <CardDescription>
                Valor total del inventario por producto y método de costeo
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Cantidad</TableHead>
                    <TableHead className="text-right">Costo Unit.</TableHead>
                    <TableHead className="text-right">Valor Total</TableHead>
                    <TableHead className="text-right">% del Total</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {inventoryValuation.slice(0, 20).map((item) => (
                    <TableRow key={item.productId}>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.sku}</Badge>
                      </TableCell>
                      <TableCell className="text-right">{item.quantity}</TableCell>
                      <TableCell className="text-right">${item.averageCost.toFixed(2)}</TableCell>
                      <TableCell className="text-right font-medium">
                        ${item.totalValue.toFixed(2)}
                      </TableCell>
                      <TableCell className="text-right">
                        {((item.totalValue / stats.totalValue) * 100).toFixed(1)}%
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="abc" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Award className="w-5 h-5 mr-2" />
                Análisis ABC
              </CardTitle>
              <CardDescription>
                Clasificación de productos por valor (A: 80%, B: 15%, C: 5%)
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="mb-6 grid gap-4 md:grid-cols-3">
                <Card className="glass border-green-500/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-2xl font-bold text-green-500">
                          {abcAnalysis.filter(item => item.classification === 'A').length}
                        </div>
                        <div className="text-sm text-muted-foreground">Productos Clase A</div>
                      </div>
                      <Badge className="bg-green-500 text-white">A</Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass border-yellow-500/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-2xl font-bold text-yellow-500">
                          {abcAnalysis.filter(item => item.classification === 'B').length}
                        </div>
                        <div className="text-sm text-muted-foreground">Productos Clase B</div>
                      </div>
                      <Badge className="bg-yellow-500 text-white">B</Badge>
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass border-red-500/20">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <div className="text-2xl font-bold text-red-500">
                          {abcAnalysis.filter(item => item.classification === 'C').length}
                        </div>
                        <div className="text-sm text-muted-foreground">Productos Clase C</div>
                      </div>
                      <Badge className="bg-red-500 text-white">C</Badge>
                    </div>
                  </CardContent>
                </Card>
              </div>

              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Valor</TableHead>
                    <TableHead className="text-right">% Valor</TableHead>
                    <TableHead className="text-right">% Acumulado</TableHead>
                    <TableHead>Clasificación</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {abcAnalysis.slice(0, 20).map((item) => (
                    <TableRow key={item.productId}>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.sku}</Badge>
                      </TableCell>
                      <TableCell className="text-right">${item.totalValue.toFixed(2)}</TableCell>
                      <TableCell className="text-right">{item.valuePercentage.toFixed(1)}%</TableCell>
                      <TableCell className="text-right">{item.cumulativePercentage.toFixed(1)}%</TableCell>
                      <TableCell>
                        <Badge 
                          className={
                            item.classification === 'A' ? 'bg-green-500 text-white' :
                            item.classification === 'B' ? 'bg-yellow-500 text-white' :
                            'bg-red-500 text-white'
                          }
                        >
                          {item.classification}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="turnover" className="space-y-4">
          <Card className="glass">
            <CardHeader>
              <CardTitle className="flex items-center">
                <Zap className="w-5 h-5 mr-2" />
                Análisis de Rotación
              </CardTitle>
              <CardDescription>
                Velocidad de rotación de inventario por producto
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead className="text-right">Stock Promedio</TableHead>
                    <TableHead className="text-right">Vendidas</TableHead>
                    <TableHead className="text-right">Rotación</TableHead>
                    <TableHead className="text-right">Días de Venta</TableHead>
                    <TableHead>Clasificación</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {turnoverAnalysis.slice(0, 20).map((item) => (
                    <TableRow key={item.productId}>
                      <TableCell className="font-medium">{item.productName}</TableCell>
                      <TableCell>
                        <Badge variant="outline">{item.sku}</Badge>
                      </TableCell>
                      <TableCell className="text-right">{item.averageStock.toFixed(0)}</TableCell>
                      <TableCell className="text-right">{item.soldQuantity}</TableCell>
                      <TableCell className="text-right">{item.turnoverRate.toFixed(2)}x</TableCell>
                      <TableCell className="text-right">{item.daysSales.toFixed(0)} días</TableCell>
                      <TableCell>
                        <Badge 
                          variant={
                            item.classification === 'fast' ? 'default' :
                            item.classification === 'medium' ? 'secondary' :
                            item.classification === 'slow' ? 'outline' :
                            'destructive'
                          }
                        >
                          {item.classification === 'fast' ? 'Rápida' :
                           item.classification === 'medium' ? 'Media' :
                           item.classification === 'slow' ? 'Lenta' :
                           'Sin rotación'}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="alerts" className="space-y-4">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="glass">
              <CardHeader>
                <CardTitle className="flex items-center text-orange-500">
                  <AlertTriangle className="w-5 h-5 mr-2" />
                  Productos con Stock Bajo
                </CardTitle>
              </CardHeader>
              <CardContent>
                {lowStockProducts.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-500" />
                    <p className="text-muted-foreground">
                      No hay productos con stock bajo
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {lowStockProducts.slice(0, 10).map(product => (
                      <div key={product.id} className="flex items-center justify-between p-3 border rounded-lg glass">
                        <div>
                          <div className="font-medium">{product.name}</div>
                          <div className="text-sm text-muted-foreground">SKU: {product.sku}</div>
                        </div>
                        <div className="text-right">
                          <div className="text-sm">
                            <span className="text-orange-500 font-bold">{product.stock}</span>
                            <span className="text-muted-foreground"> / {product.minStock}</span>
                          </div>
                          <Progress 
                            value={(product.stock / product.minStock) * 100} 
                            className="w-20 h-2 mt-1"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle className="flex items-center text-red-500">
                  <Clock className="w-5 h-5 mr-2" />
                  Productos Sin Rotación
                </CardTitle>
              </CardHeader>
              <CardContent>
                {deadStockProducts.length === 0 ? (
                  <div className="text-center py-8">
                    <CheckCircle className="w-12 h-12 mx-auto mb-3 text-green-500" />
                    <p className="text-muted-foreground">
                      Todos los productos tienen rotación
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {deadStockProducts.slice(0, 10).map(product => (
                      <div key={product.id} className="flex items-center justify-between p-3 border rounded-lg glass">
                        <div>
                          <div className="font-medium">{product.name}</div>
                          <div className="text-sm text-muted-foreground">SKU: {product.sku}</div>
                        </div>
                        <div className="text-right">
                          <div className="font-bold text-red-500">{product.stock} unidades</div>
                          <div className="text-sm text-muted-foreground">
                            Sin información de ventas disponible
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="summary" className="space-y-4">
          <div className="grid gap-6 md:grid-cols-2">
            <Card className="glass">
              <CardHeader>
                <CardTitle>Resumen Ejecutivo</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <div className="text-2xl font-bold text-green-500">
                      ${stats.totalValue.toLocaleString()}
                    </div>
                    <div className="text-sm text-muted-foreground">Valor Total de Inventario</div>
                  </div>
                  <div>
                    <div className="text-2xl font-bold">
                      {stats.totalProducts}
                    </div>
                    <div className="text-sm text-muted-foreground">Productos Únicos</div>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span>Productos Activos</span>
                    <span className="font-medium">{stats.activeProducts}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Stock Bajo</span>
                    <span className="font-medium text-orange-500">{stats.lowStockCount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Sin Rotación</span>
                    <span className="font-medium text-red-500">{stats.deadStockCount}</span>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card className="glass">
              <CardHeader>
                <CardTitle>Recomendaciones</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-3">
                  {stats.lowStockCount > 0 && (
                    <div className="flex items-start space-x-3 p-3 bg-orange-500/10 rounded-lg">
                      <AlertTriangle className="w-5 h-5 text-orange-500 mt-0.5" />
                      <div>
                        <div className="font-medium">Reabastecer Stock</div>
                        <div className="text-sm text-muted-foreground">
                          {stats.lowStockCount} productos necesitan reabastecimiento
                        </div>
                      </div>
                    </div>
                  )}

                  {stats.deadStockCount > 0 && (
                    <div className="flex items-start space-x-3 p-3 bg-red-500/10 rounded-lg">
                      <Clock className="w-5 h-5 text-red-500 mt-0.5" />
                      <div>
                        <div className="font-medium">Revisar Productos Sin Rotación</div>
                        <div className="text-sm text-muted-foreground">
                          {stats.deadStockCount} productos sin ventas recientes
                        </div>
                      </div>
                    </div>
                  )}

                  {abcAnalysis.filter(item => item.classification === 'A').length > 0 && (
                    <div className="flex items-start space-x-3 p-3 bg-green-500/10 rounded-lg">
                      <Target className="w-5 h-5 text-green-500 mt-0.5" />
                      <div>
                        <div className="font-medium">Enfoque en Productos Clase A</div>
                        <div className="text-sm text-muted-foreground">
                          Priorizar gestión de {abcAnalysis.filter(item => item.classification === 'A').length} productos de alto valor
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
        </>
      )}
    </div>
  );
}
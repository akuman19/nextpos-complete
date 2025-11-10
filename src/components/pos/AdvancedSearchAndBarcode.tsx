import React, { useState, useEffect, useRef } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
import { Slider } from "@/components/ui/slider";
import { eventBus, SystemEvents } from "@/services/eventBus";
import { advancedInventoryService } from "@/services/advancedInventoryService";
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
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Scan,
  Search,
  Filter,
  SortAsc,
  SortDesc,
  ScanLine,
  QrCode,
  Camera,
  Download,
  RefreshCw,
  Grid,
  List,
  MapPin,
  Tag,
  DollarSign,
  Package,
  Calendar,
  TrendingUp,
  TrendingDown,
  Eye,
  Zap
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Product, Category, SearchFilters, SearchResult } from "@/types/inventory";

interface AdvancedSearchProps {
  products: Product[];
  categories: Category[];
  onProductSelect: (product: Product) => void;
  onBarcodeDetected?: (barcode: string) => void;
}

export function AdvancedSearchAndBarcode({
  products,
  categories,
  onProductSelect,
  onBarcodeDetected
}: AdvancedSearchProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [filters, setFilters] = useState<SearchFilters>({
    limit: 20,
    offset: 0,
    sortBy: 'name',
    sortOrder: 'asc'
  });
  const [searchResults, setSearchResults] = useState<SearchResult>({
    products: [],
    totalCount: 0,
    facets: {
      categories: [],
      brands: [],
      priceRanges: []
    }
  });
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [isScannerActive, setIsScannerActive] = useState(false);
  const [scannerDialog, setScannerDialog] = useState(false);
  const [lastScanResult, setLastScanResult] = useState<string>("");
  const videoRef = useRef<HTMLVideoElement>(null);
  const { toast } = useToast();

  // Ejecutar búsqueda cuando cambien los filtros
  useEffect(() => {
    performSearch();
  }, [searchQuery, filters, products]);
  
  // ✅ Escuchar eventos de productos y códigos de barras
  useEffect(() => {
    const unsubscribers = [
      eventBus.on(SystemEvents.PRODUCT_ADDED, performSearch),
      eventBus.on(SystemEvents.PRODUCT_UPDATED, performSearch),
      eventBus.on(SystemEvents.PRODUCT_DELETED, performSearch),
      eventBus.on(SystemEvents.STOCK_UPDATED, performSearch),
      eventBus.on(SystemEvents.BARCODE_ASSIGNED, handleBarcodeAssigned),
    ];
    
    return () => {
      unsubscribers.forEach(unsub => unsub());
    };
  }, []);
  
  const handleBarcodeAssigned = (data: { productId: string; barcode: string }) => {
    performSearch();
    toast({
      title: "Código de barras asignado",
      description: `Nuevo código: ${data.barcode}`,
    });
  };

  // Función de búsqueda avanzada
  const performSearch = () => {
    let filteredProducts = [...products];

    // Filtro por consulta de texto
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      filteredProducts = filteredProducts.filter(product =>
        product.name.toLowerCase().includes(query) ||
        product.description.toLowerCase().includes(query) ||
        product.sku.toLowerCase().includes(query) ||
        product.barcode?.toLowerCase().includes(query) ||
        product.tags.some(tag => tag.toLowerCase().includes(query)) ||
        product.brand?.toLowerCase().includes(query)
      );
    }

    // Filtro por categorías
    if (filters.categoryIds && filters.categoryIds.length > 0) {
      filteredProducts = filteredProducts.filter(product =>
        filters.categoryIds!.includes(product.categoryId)
      );
    }

    // Filtro por estado
    if (filters.status && filters.status.length > 0) {
      filteredProducts = filteredProducts.filter(product =>
        filters.status!.includes(product.status)
      );
    }

    // Filtro por rango de precios
    if (filters.priceRange) {
      filteredProducts = filteredProducts.filter(product =>
        product.price >= filters.priceRange!.min &&
        product.price <= filters.priceRange!.max
      );
    }

    // Filtro por rango de stock
    if (filters.stockRange) {
      filteredProducts = filteredProducts.filter(product =>
        product.stock >= filters.stockRange!.min &&
        product.stock <= filters.stockRange!.max
      );
    }

    // Filtros booleanos
    if (filters.hasVariants !== undefined) {
      filteredProducts = filteredProducts.filter(product =>
        product.hasVariants === filters.hasVariants
      );
    }

    if (filters.isLowStock) {
      filteredProducts = filteredProducts.filter(product =>
        product.stock <= product.minStock
      );
    }

    if (filters.isOutOfStock) {
      filteredProducts = filteredProducts.filter(product =>
        product.stock === 0
      );
    }

    // Ordenamiento
    if (filters.sortBy) {
      filteredProducts.sort((a, b) => {
        let aValue: any;
        let bValue: any;

        switch (filters.sortBy) {
          case 'name':
            aValue = a.name.toLowerCase();
            bValue = b.name.toLowerCase();
            break;
          case 'price':
            aValue = a.price;
            bValue = b.price;
            break;
          case 'stock':
            aValue = a.stock;
            bValue = b.stock;
            break;
          case 'created':
            aValue = a.createdAt.getTime();
            bValue = b.createdAt.getTime();
            break;
          case 'sales':
            aValue = a.salesCount || 0;
            bValue = b.salesCount || 0;
            break;
          case 'margin':
            aValue = a.profitMargin;
            bValue = b.profitMargin;
            break;
          default:
            aValue = a.name.toLowerCase();
            bValue = b.name.toLowerCase();
        }

        if (filters.sortOrder === 'desc') {
          return aValue > bValue ? -1 : aValue < bValue ? 1 : 0;
        } else {
          return aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
        }
      });
    }

    // Paginación
    const totalCount = filteredProducts.length;
    const startIndex = filters.offset || 0;
    const endIndex = startIndex + (filters.limit || 20);
    const paginatedProducts = filteredProducts.slice(startIndex, endIndex);

    // Generar facetas
    const categoryFacets = categories.map(cat => ({
      id: cat.id,
      name: cat.name,
      count: products.filter(p => p.categoryId === cat.id).length
    }));

    const brands = [...new Set(products.map(p => p.brand).filter(Boolean))];
    const brandFacets = brands.map(brand => ({
      name: brand!,
      count: products.filter(p => p.brand === brand).length
    }));

    const priceRanges = [
      { range: '0-10', count: products.filter(p => p.price <= 10).length },
      { range: '10-50', count: products.filter(p => p.price > 10 && p.price <= 50).length },
      { range: '50-100', count: products.filter(p => p.price > 50 && p.price <= 100).length },
      { range: '100+', count: products.filter(p => p.price > 100).length }
    ];

    setSearchResults({
      products: paginatedProducts,
      totalCount,
      facets: {
        categories: categoryFacets,
        brands: brandFacets,
        priceRanges
      }
    });
  };

  // Función para buscar por código de barras
  const searchByBarcode = (barcode: string) => {
    // ✅ Emitir evento de escaneo
    eventBus.emit(SystemEvents.BARCODE_SCANNED, { barcode });
    
    const product = products.find(p => 
      p.barcode === barcode || 
      p.variants?.some(v => v.barcode === barcode)
    );

    if (product) {
      // ✅ Verificar si tiene sistema de lotes activado
      if (product.trackBatches) {
        const batches = advancedInventoryService.getBatchesByProduct(product.id);
        
        // ✅ Verificar lotes vencidos
        const expiredBatches = batches.filter(b => 
          b.expirationDate && b.expirationDate < new Date()
        );
        
        if (expiredBatches.length > 0) {
          toast({
            title: "⚠️ ADVERTENCIA: Lotes vencidos",
            description: `Este producto tiene ${expiredBatches.length} lote(s) vencido(s). Revisar inventario antes de vender.`,
            variant: "destructive"
          });
        }
        
        // ✅ Verificar lotes próximos a vencer (7 días)
        const soonToExpire = batches.filter(b => {
          if (!b.expirationDate) return false;
          const daysUntilExpiration = Math.ceil(
            (b.expirationDate.getTime() - new Date().getTime()) / (1000 * 60 * 60 * 24)
          );
          return daysUntilExpiration > 0 && daysUntilExpiration <= 7;
        });
        
        if (soonToExpire.length > 0) {
          toast({
            title: "⚠️ Próximo a vencer",
            description: `${soonToExpire.length} lote(s) vencen en menos de 7 días`,
            variant: "default"
          });
        }
        
        // ✅ Mostrar información de lotes disponibles
        const availableBatches = batches.filter(b => 
          b.status === 'active' && 
          (!b.expirationDate || b.expirationDate > new Date())
        );
        
        const totalAvailableStock = availableBatches.reduce((sum, b) => sum + b.quantity, 0);
        
        toast({
          title: "✅ Producto encontrado",
          description: `${product.name} - $${product.price}\nLotes disponibles: ${availableBatches.length} (${totalAvailableStock} unidades)`
        });
      } else {
        // Producto sin sistema de lotes
        toast({
          title: "✅ Producto encontrado",
          description: `${product.name} - $${product.price}\nStock: ${product.stock} unidades`
        });
      }
      
      onProductSelect(product);
    } else {
      toast({
        title: "❌ Producto no encontrado",
        description: `No se encontró ningún producto con el código: ${barcode}`,
        variant: "destructive"
      });
    }

    if (onBarcodeDetected) {
      onBarcodeDetected(barcode);
    }
  };

  // Simulador de escáner de código de barras
  const startBarcodeScanner = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ 
        video: { facingMode: 'environment' } 
      });
      
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        setIsScannerActive(true);
        
        // Simular detección de código después de 3 segundos
        setTimeout(() => {
          const mockBarcode = "1234567890123";
          setLastScanResult(mockBarcode);
          searchByBarcode(mockBarcode);
          stopBarcodeScanner();
        }, 3000);
      }
    } catch (error) {
      toast({
        title: "Error de cámara",
        description: "No se pudo acceder a la cámara",
        variant: "destructive"
      });
    }
  };

  const stopBarcodeScanner = () => {
    if (videoRef.current?.srcObject) {
      const tracks = (videoRef.current.srcObject as MediaStream).getTracks();
      tracks.forEach(track => track.stop());
    }
    setIsScannerActive(false);
  };

  // Renderizar producto en vista de grid
  const renderProductGrid = (product: Product) => (
    <Card 
      key={product.id} 
      className="glass cursor-pointer hover:shadow-lg transition-all duration-200"
      onClick={() => onProductSelect(product)}
    >
      <CardContent className="p-4">
        <div className="aspect-square bg-muted rounded-lg mb-3 flex items-center justify-center">
          {product.images && product.images.length > 0 ? (
            <img 
              src={product.images[0]} 
              alt={product.name}
              className="w-full h-full object-cover rounded-lg"
            />
          ) : (
            <Package className="w-12 h-12 text-muted-foreground" />
          )}
        </div>
        <div className="space-y-2">
          <div className="font-medium truncate">{product.name}</div>
          <div className="text-sm text-muted-foreground truncate">
            SKU: {product.sku}
          </div>
          <div className="flex items-center justify-between">
            <div className="font-bold text-lg">${product.price}</div>
            <Badge variant={product.stock > product.minStock ? "default" : "destructive"}>
              {product.stock}
            </Badge>
          </div>
          {product.hasVariants && (
            <Badge variant="outline" className="text-xs">
              {product.variants?.length || 0} variantes
            </Badge>
          )}
        </div>
      </CardContent>
    </Card>
  );

  // Renderizar producto en vista de lista
  const renderProductList = (product: Product) => (
    <div 
      key={product.id}
      className="flex items-center p-4 border rounded-lg glass cursor-pointer hover:bg-accent/50"
      onClick={() => onProductSelect(product)}
    >
      <div className="w-16 h-16 bg-muted rounded-lg flex items-center justify-center mr-4">
        {product.images && product.images.length > 0 ? (
          <img 
            src={product.images[0]} 
            alt={product.name}
            className="w-full h-full object-cover rounded-lg"
          />
        ) : (
          <Package className="w-8 h-8 text-muted-foreground" />
        )}
      </div>
      
      <div className="flex-1 grid grid-cols-6 gap-4 items-center">
        <div className="col-span-2">
          <div className="font-medium">{product.name}</div>
          <div className="text-sm text-muted-foreground">SKU: {product.sku}</div>
        </div>
        
        <div>
          <Badge variant="outline">{product.category?.name || 'Sin categoría'}</Badge>
        </div>
        
        <div className="font-bold">${product.price}</div>
        
        <div>
          <Badge variant={product.stock > product.minStock ? "default" : "destructive"}>
            {product.stock} unidades
          </Badge>
        </div>
        
        <div className="text-right">
          <div className="text-sm text-muted-foreground">
            Margen: {product.profitMargin.toFixed(1)}%
          </div>
          {product.hasVariants && (
            <div className="text-xs text-blue-500">
              {product.variants?.length || 0} variantes
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Barra de búsqueda principal */}
      <Card className="glass">
        <CardContent className="p-4">
          <div className="flex space-x-4">
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Buscar por nombre, SKU, código de barras, marca..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <Dialog open={scannerDialog} onOpenChange={setScannerDialog}>
              <DialogTrigger asChild>
                <Button variant="outline" className="glass">
                  <Scan className="w-4 h-4 mr-2" />
                  Escanear
                </Button>
              </DialogTrigger>
              <DialogContent className="max-w-md glass">
                <DialogHeader>
                  <DialogTitle>Escáner de Código de Barras</DialogTitle>
                  <DialogDescription>
                    Apunta la cámara hacia el código de barras
                  </DialogDescription>
                </DialogHeader>
                <div className="space-y-4">
                  <div className="aspect-video bg-black rounded-lg overflow-hidden">
                    <video
                      ref={videoRef}
                      autoPlay
                      playsInline
                      className="w-full h-full object-cover"
                    />
                    {!isScannerActive && (
                      <div className="flex items-center justify-center h-full bg-muted">
                        <Camera className="w-16 h-16 text-muted-foreground" />
                      </div>
                    )}
                  </div>
                  
                  <div className="flex space-x-2">
                    <Button
                      onClick={startBarcodeScanner}
                      disabled={isScannerActive}
                      className="flex-1 gradient-primary"
                    >
                      {isScannerActive ? (
                        <>
                          <Zap className="w-4 h-4 mr-2" />
                          Escaneando...
                        </>
                      ) : (
                        <>
                          <Camera className="w-4 h-4 mr-2" />
                          Iniciar Cámara
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      onClick={stopBarcodeScanner}
                      disabled={!isScannerActive}
                    >
                      Detener
                    </Button>
                  </div>

                  <div>
                    <Label>O ingresa el código manualmente:</Label>
                    <div className="flex space-x-2">
                      <Input
                        placeholder="Código de barras"
                        value={lastScanResult}
                        onChange={(e) => setLastScanResult(e.target.value)}
                      />
                      <Button
                        onClick={() => {
                          if (lastScanResult.trim()) {
                            searchByBarcode(lastScanResult.trim());
                            setScannerDialog(false);
                          }
                        }}
                      >
                        Buscar
                      </Button>
                    </div>
                  </div>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardContent>
      </Card>

      {/* Filtros avanzados */}
      <Tabs defaultValue="filters" className="w-full">
        <TabsList>
          <TabsTrigger value="filters">Filtros</TabsTrigger>
          <TabsTrigger value="results">
            Resultados ({searchResults.totalCount})
          </TabsTrigger>
        </TabsList>

        <TabsContent value="filters" className="space-y-4">
          <div className="grid lg:grid-cols-4 gap-6">
            {/* Categorías */}
            <Card className="glass">
              <CardHeader>
                <CardTitle className="text-sm">Categorías</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {searchResults.facets.categories.map(category => (
                  <div key={category.id} className="flex items-center space-x-2">
                    <Checkbox
                      checked={filters.categoryIds?.includes(category.id) || false}
                      onCheckedChange={(checked) => {
                        const newCategoryIds = filters.categoryIds || [];
                        if (checked) {
                          setFilters({
                            ...filters,
                            categoryIds: [...newCategoryIds, category.id]
                          });
                        } else {
                          setFilters({
                            ...filters,
                            categoryIds: newCategoryIds.filter(id => id !== category.id)
                          });
                        }
                      }}
                    />
                    <Label className="text-sm flex-1">
                      {category.name} ({category.count})
                    </Label>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Rango de precios */}
            <Card className="glass">
              <CardHeader>
                <CardTitle className="text-sm">Precio</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm">Rango: ${filters.priceRange?.min || 0} - ${filters.priceRange?.max || 1000}</Label>
                  <Slider
                    value={[filters.priceRange?.min || 0, filters.priceRange?.max || 1000]}
                    onValueChange={([min, max]) => {
                      setFilters({
                        ...filters,
                        priceRange: { min, max }
                      });
                    }}
                    max={1000}
                    step={5}
                    className="mt-2"
                  />
                </div>
              </CardContent>
            </Card>

            {/* Estado del producto */}
            <Card className="glass">
              <CardHeader>
                <CardTitle className="text-sm">Estado</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                {(['active', 'inactive', 'draft'] as const).map(status => (
                  <div key={status} className="flex items-center space-x-2">
                    <Checkbox
                      checked={filters.status?.includes(status) || false}
                      onCheckedChange={(checked) => {
                        const newStatus = filters.status || [];
                        if (checked) {
                          setFilters({
                            ...filters,
                            status: [...newStatus, status]
                          });
                        } else {
                          setFilters({
                            ...filters,
                            status: newStatus.filter(s => s !== status)
                          });
                        }
                      }}
                    />
                    <Label className="text-sm">
                      {status === 'active' ? 'Activo' : status === 'inactive' ? 'Inactivo' : 'Borrador'}
                    </Label>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Filtros adicionales */}
            <Card className="glass">
              <CardHeader>
                <CardTitle className="text-sm">Filtros Adicionales</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={filters.hasVariants || false}
                    onCheckedChange={(checked) => {
                      setFilters({
                        ...filters,
                        hasVariants: checked === true
                      });
                    }}
                  />
                  <Label className="text-sm">Con variantes</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={filters.isLowStock || false}
                    onCheckedChange={(checked) => {
                      setFilters({
                        ...filters,
                        isLowStock: checked === true
                      });
                    }}
                  />
                  <Label className="text-sm">Stock bajo</Label>
                </div>
                
                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={filters.isOutOfStock || false}
                    onCheckedChange={(checked) => {
                      setFilters({
                        ...filters,
                        isOutOfStock: checked === true
                      });
                    }}
                  />
                  <Label className="text-sm">Sin stock</Label>
                </div>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="results" className="space-y-4">
          {/* Controles de vista y ordenamiento */}
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-2">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" className="glass">
                    <SortAsc className="w-4 h-4 mr-2" />
                    Ordenar
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent>
                  <DropdownMenuLabel>Ordenar por</DropdownMenuLabel>
                  <DropdownMenuSeparator />
                  {[
                    { value: 'name', label: 'Nombre' },
                    { value: 'price', label: 'Precio' },
                    { value: 'stock', label: 'Stock' },
                    { value: 'created', label: 'Fecha de creación' },
                    { value: 'sales', label: 'Ventas' },
                    { value: 'margin', label: 'Margen' }
                  ].map(option => (
                    <DropdownMenuItem
                      key={option.value}
                      onClick={() => setFilters({
                        ...filters,
                        sortBy: option.value as any
                      })}
                    >
                      {option.label}
                    </DropdownMenuItem>
                  ))}
                </DropdownMenuContent>
              </DropdownMenu>

              <Button
                variant="outline"
                size="sm"
                onClick={() => setFilters({
                  ...filters,
                  sortOrder: filters.sortOrder === 'asc' ? 'desc' : 'asc'
                })}
              >
                {filters.sortOrder === 'asc' ? (
                  <SortAsc className="w-4 h-4" />
                ) : (
                  <SortDesc className="w-4 h-4" />
                )}
              </Button>
            </div>

            <div className="flex items-center space-x-2">
              <Button
                variant={viewMode === 'grid' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('grid')}
              >
                <Grid className="w-4 h-4" />
              </Button>
              <Button
                variant={viewMode === 'list' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setViewMode('list')}
              >
                <List className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Resultados */}
          {searchResults.products.length === 0 ? (
            <Card className="glass">
              <CardContent className="p-12 text-center">
                <Search className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                <h3 className="text-lg font-semibold mb-2">No se encontraron productos</h3>
                <p className="text-muted-foreground">
                  Intenta ajustar los filtros de búsqueda
                </p>
              </CardContent>
            </Card>
          ) : (
            <div>
              {viewMode === 'grid' ? (
                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                  {searchResults.products.map(renderProductGrid)}
                </div>
              ) : (
                <div className="space-y-3">
                  {searchResults.products.map(renderProductList)}
                </div>
              )}
            </div>
          )}

          {/* Paginación */}
          {searchResults.totalCount > (filters.limit || 20) && (
            <div className="flex justify-center">
              <div className="flex items-center space-x-2">
                <Button
                  variant="outline"
                  onClick={() => setFilters({
                    ...filters,
                    offset: Math.max(0, (filters.offset || 0) - (filters.limit || 20))
                  })}
                  disabled={(filters.offset || 0) === 0}
                >
                  Anterior
                </Button>
                <span className="text-sm text-muted-foreground">
                  {(filters.offset || 0) + 1} - {Math.min((filters.offset || 0) + (filters.limit || 20), searchResults.totalCount)} de {searchResults.totalCount}
                </span>
                <Button
                  variant="outline"
                  onClick={() => setFilters({
                    ...filters,
                    offset: (filters.offset || 0) + (filters.limit || 20)
                  })}
                  disabled={(filters.offset || 0) + (filters.limit || 20) >= searchResults.totalCount}
                >
                  Siguiente
                </Button>
              </div>
            </div>
          )}
        </TabsContent>
      </Tabs>
    </div>
  );
}
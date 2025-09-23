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
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";
import {
  Package,
  Plus,
  Search,
  Edit,
  Trash2,
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  BarChart3,
  Filter,
  Download,
  Upload,
  Image as ImageIcon,
  Loader2,
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { ProductImageManager } from "./ProductImageManager";
import { ProductProfitability } from "./ProductProfitability";
import { productsService } from "@/services/productsService";
import { type Product } from "@/types/inventory";

export function ProductsModule() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("Todas");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const { toast } = useToast();

  // Load products and categories on component mount
  useEffect(() => {
    loadProducts();
    loadCategories();
    
    // Set up real-time listener for products
    const unsubscribe = productsService.subscribeToProducts((updatedProducts) => {
      setProducts(updatedProducts);
    });

    return () => {
      unsubscribe();
      productsService.cleanup();
    };
  }, []);

  const loadProducts = async () => {
    try {
      setLoading(true);
      const productsData = await productsService.getProducts();
      setProducts(productsData);
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudieron cargar los productos",
        variant: "destructive",
      });
    } finally {
      setLoading(false);
    }
  };

  const loadCategories = async () => {
    try {
      const categoriesData = await productsService.getCategories();
      setCategories(["Todas", ...categoriesData]);
    } catch (error) {
      console.error("Error loading categories:", error);
      // Fallback to default categories
      setCategories([
        "Todas", 
        "Frutas y Verduras", 
        "Carnes y Embutidos", 
        "Lácteos y Huevos", 
        "Panadería y Pastelería", 
        "Bebidas", 
        "Congelados", 
        "Despensa", 
        "Limpieza e Higiene", 
        "Cuidado Personal"
      ]);
    }
  };

  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === "Todas" || product.categoryId === selectedCategory;
    const matchesSearch = 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const lowStockProducts = products.filter(p => p.stock <= p.minStock);
  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);

  const handleDeleteProduct = async (id: string) => {
    try {
      await productsService.deleteProduct(id);
      toast({
        title: "Producto eliminado",
        description: "El producto ha sido eliminado del inventario.",
      });
    } catch (error) {
      toast({
        title: "Error",
        description: "No se pudo eliminar el producto",
        variant: "destructive",
      });
    }
  };

  const ProductForm = ({ product, onSave, onCancel }: {
    product?: Product;
    onSave: (product: Partial<Product>) => void;
    onCancel: () => void;
  }) => {
    const [formData, setFormData] = useState({
      name: product?.name || "",
      description: product?.description || "",
      sku: product?.sku || "",
      barcode: product?.barcode || "",
      categoryId: product?.categoryId || "",
      tags: product?.tags || [],
      price: product?.price || 0,
      cost: product?.cost || 0,
      profitMargin: product?.profitMargin || 0,
      stock: product?.stock || 0,
      minStock: product?.minStock || 5,
      reorderPoint: product?.reorderPoint || 10,
      reorderQuantity: product?.reorderQuantity || 50,
      reservedStock: product?.reservedStock || 0,
      availableStock: product?.availableStock || 0,
      trackStock: product?.trackStock !== undefined ? product.trackStock : true,
      allowBackorder: product?.allowBackorder !== undefined ? product.allowBackorder : false,
      taxable: product?.taxable !== undefined ? product.taxable : true,
      isDigital: product?.isDigital !== undefined ? product.isDigital : false,
      requiresShipping: product?.requiresShipping !== undefined ? product.requiresShipping : false,
      hasVariants: product?.hasVariants !== undefined ? product.hasVariants : false,
      variants: product?.variants || [],
      alternativeSuppliers: product?.alternativeSuppliers || [],
      trackBatches: product?.trackBatches !== undefined ? product.trackBatches : false,
      batches: product?.batches || [],
      images: product?.images || [],
      searchKeywords: product?.searchKeywords || [],
      status: product?.status || "active" as const,
      isVisible: product?.isVisible !== undefined ? product.isVisible : true,
      isFeatured: product?.isFeatured !== undefined ? product.isFeatured : false,
      allowReviews: product?.allowReviews !== undefined ? product.allowReviews : true,
      viewCount: product?.viewCount || 0,
      salesCount: product?.salesCount || 0,
      reviewCount: product?.reviewCount || 0,
    });
    const [saving, setSaving] = useState(false);

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setSaving(true);
      
      try {
        // Calcular campos automáticos
        const profitMargin = formData.price > 0 ? (formData.price - formData.cost) / formData.price : 0;
        const availableStock = formData.stock - formData.reservedStock;
        const searchKeywords = [
          formData.name.toLowerCase(),
          formData.sku.toLowerCase(),
          ...(formData.tags || []).map(tag => tag.toLowerCase())
        ];

        const completeFormData = {
          ...formData,
          profitMargin,
          availableStock,
          searchKeywords,
          reorderPoint: formData.reorderPoint || Math.max(formData.minStock + 5, 10),
          reorderQuantity: formData.reorderQuantity || Math.max(formData.minStock * 5, 50),
        };

        if (product) {
          // Update existing product
          await productsService.updateProduct(product.id, completeFormData);
          toast({
            title: "Producto actualizado",
            description: "Los cambios han sido guardados.",
          });
        } else {
          // Create new product
          await productsService.createProduct(completeFormData);
          setIsAddingProduct(false);
          toast({
            title: "Producto agregado",
            description: "El producto ha sido agregado al inventario.",
          });
        }
        onSave(completeFormData);
      } catch (error) {
        toast({
          title: "Error",
          description: product ? "No se pudo actualizar el producto" : "No se pudo crear el producto",
          variant: "destructive",
        });
      } finally {
        setSaving(false);
      }
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="name">Nombre del Producto</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              required
            />
          </div>
          <div>
            <Label htmlFor="sku">SKU</Label>
            <Input
              id="sku"
              value={formData.sku}
              onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              required
            />
          </div>
        </div>

        <div>
          <Label htmlFor="description">Descripción</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="category">Categoría</Label>
            <Select value={formData.categoryId} onValueChange={(value) => setFormData({ ...formData, categoryId: value })}>
              <SelectTrigger>
                <SelectValue placeholder="Seleccionar categoría" />
              </SelectTrigger>
              <SelectContent>
                {categories.filter(c => c !== "Todas").map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div>
            <Label htmlFor="status">Estado</Label>
            <Select value={formData.status} onValueChange={(value: "active" | "inactive") => setFormData({ ...formData, status: value })}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="active">Activo</SelectItem>
                <SelectItem value="inactive">Inactivo</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="price">Precio de Venta ($)</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
              required
            />
          </div>
          <div>
            <Label htmlFor="cost">Costo ($)</Label>
            <Input
              id="cost"
              type="number"
              step="0.01"
              value={formData.cost}
              onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="stock">Stock Actual</Label>
            <Input
              id="stock"
              type="number"
              value={formData.stock}
              onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) })}
              required
            />
          </div>
          <div>
            <Label htmlFor="minStock">Stock Mínimo</Label>
            <Input
              id="minStock"
              type="number"
              value={formData.minStock}
              onChange={(e) => setFormData({ ...formData, minStock: parseInt(e.target.value) })}
              required
            />
          </div>
        </div>

        {/* Sección de Imágenes */}
        <div className="space-y-4">
          <h4 className="font-medium flex items-center">
            <ImageIcon className="w-4 h-4 mr-2" />
            Imágenes del Producto
          </h4>
          <div className="border rounded-lg p-4 glass">
            <ProductImageManager
              productId={product?.id || "new"}
              images={formData.images.map((url, index) => ({
                id: `img-${index}`,
                url,
                name: `Imagen ${index + 1}`,
                size: 0,
                type: 'image/jpeg',
                isPrimary: index === 0, // Primera imagen como principal
                uploadedAt: new Date()
              }))}
              onImagesChange={(images) => {
                const imageUrls = images.map(img => img.url);
                setFormData({ 
                  ...formData, 
                  images: imageUrls
                });
              }}
              maxImages={5}
              maxFileSize={3}
            />
          </div>
        </div>

        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" className="gradient-primary" disabled={saving}>
            {saving && <Loader2 className="w-4 h-4 mr-2 animate-spin" />}
            {product ? "Actualizar" : "Crear"} Producto
          </Button>
        </div>
      </form>
    );
  };

  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Loading State */}
      {loading && (
        <div className="flex items-center justify-center h-64">
          <div className="flex items-center space-x-2">
            <Loader2 className="w-6 h-6 animate-spin" />
            <span>Cargando productos...</span>
          </div>
        </div>
      )}

      {!loading && (
        <>
          {/* Header */}
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Gestión de Productos</h1>
              <p className="text-muted-foreground">
                Administra tu inventario y catálogo de productos
              </p>
            </div>
            <div className="flex items-center space-x-2">
              <Button variant="outline" className="glass">
                <Upload className="w-4 h-4 mr-2" />
                Importar
              </Button>
              <Button variant="outline" className="glass">
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
              <Dialog open={isAddingProduct} onOpenChange={setIsAddingProduct}>
                <DialogTrigger asChild>
                  <Button className="gradient-primary">
                    <Plus className="w-4 h-4 mr-2" />
                    Nuevo Producto
                  </Button>
                </DialogTrigger>
                <DialogContent className="max-w-4xl max-h-[90vh] glass overflow-hidden flex flex-col">
                  <DialogHeader className="flex-shrink-0">
                    <DialogTitle>Agregar Nuevo Producto</DialogTitle>
                    <DialogDescription>
                      Completa la información del producto para agregarlo al inventario.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="flex-1 overflow-y-auto scrollbar-sidebar pr-2">
                    <ProductForm
                      onSave={() => {
                        // Form handles the save logic now
                      }}
                      onCancel={() => setIsAddingProduct(false)}
                    />
                  </div>
                </DialogContent>
              </Dialog>
            </div>
          </div>

          {/* Tabs */}
          <Tabs defaultValue="inventory" className="w-full">
            <TabsList className="grid w-full grid-cols-2 glass">
              <TabsTrigger value="inventory" className="flex items-center space-x-2">
                <Package className="w-4 h-4" />
                <span>Inventario</span>
              </TabsTrigger>
              <TabsTrigger value="profitability" className="flex items-center space-x-2">
                <BarChart3 className="w-4 h-4" />
                <span>Rentabilidad</span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="inventory" className="space-y-6">
          {/* Stats */}
          <div className="grid gap-6 md:grid-cols-4">
        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Productos</CardTitle>
            <Package className="h-4 w-4 text-pos-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
            <BarChart3 className="h-4 w-4 text-pos-success" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalValue.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Bajo</CardTitle>
            <AlertTriangle className="h-4 w-4 text-pos-warning" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-pos-warning">{lowStockProducts.length}</div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categorías</CardTitle>
            <Filter className="h-4 w-4 text-pos-info" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length - 1}</div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts for Low Stock */}
      {lowStockProducts.length > 0 && (
        <Card className="glass border-pos-warning/20">
          <CardHeader>
            <CardTitle className="text-pos-warning flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              Productos con Stock Bajo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lowStockProducts.map((product) => (
                <div key={product.id} className="flex items-center justify-between p-2 rounded bg-pos-warning/10">
                  <div>
                    <span className="font-medium">{product.name}</span>
                    <span className="text-sm text-muted-foreground ml-2">({product.sku})</span>
                  </div>
                  <Badge variant="destructive">
                    Stock: {product.stock} / Mín: {product.minStock}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters and Search */}
      <div className="flex space-x-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar productos por nombre o SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 glass"
          />
        </div>
        <div className="flex space-x-2">
          {categories.map((category) => (
            <Button
              key={category}
              variant={selectedCategory === category ? "default" : "outline"}
              onClick={() => setSelectedCategory(category)}
              className={selectedCategory === category ? "gradient-primary" : "glass"}
            >
              {category}
            </Button>
          ))}
        </div>
      </div>

      {/* Products Table */}
      <Card className="glass">
        <CardContent className="p-0">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-4 font-medium">Producto</th>
                  <th className="text-left p-4 font-medium">SKU</th>
                  <th className="text-left p-4 font-medium">Categoría</th>
                  <th className="text-left p-4 font-medium">Precio</th>
                  <th className="text-left p-4 font-medium">Stock</th>
                  <th className="text-left p-4 font-medium">Margen</th>
                  <th className="text-left p-4 font-medium">Estado</th>
                  <th className="text-right p-4 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {filteredProducts.map((product) => {
                  const margin = product.profitMargin ? (product.profitMargin * 100) : 
                    (product.price > 0 ? ((product.price - product.cost) / product.price * 100) : 0);
                  const isLowStock = product.stock <= product.minStock;
                  
                  return (
                    <tr key={product.id} className="border-b border-border/25 hover:bg-accent/50">
                      <td className="p-4">
                        <div className="flex items-center space-x-3">
                          {/* Imagen del producto */}
                          <div className="w-12 h-12 rounded-lg overflow-hidden bg-muted flex-shrink-0">
                            <img
                              src={product.images[0] || "/placeholder.svg"}
                              alt={product.name}
                              className="w-full h-full object-cover"
                              onError={(e) => {
                                e.currentTarget.src = '/placeholder.svg';
                              }}
                            />
                          </div>
                          {/* Información del producto */}
                          <div>
                            <div className="font-medium">{product.name}</div>
                            <div className="text-sm text-muted-foreground">{product.description}</div>
                            {product.images.length > 1 && (
                              <div className="text-xs text-muted-foreground flex items-center mt-1">
                                <ImageIcon className="w-3 h-3 mr-1" />
                                {product.images.length} imagen{product.images.length > 1 ? 'es' : ''}
                              </div>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant="outline">{product.sku}</Badge>
                      </td>
                      <td className="p-4">{product.categoryId}</td>
                      <td className="p-4 font-medium">${product.price}</td>
                      <td className="p-4">
                        <Badge variant={isLowStock ? "destructive" : "default"}>
                          {product.stock}
                        </Badge>
                      </td>
                      <td className="p-4">
                        <div className="flex items-center">
                          {margin > 0 ? (
                            <TrendingUp className="w-4 h-4 text-pos-success mr-1" />
                          ) : (
                            <TrendingDown className="w-4 h-4 text-pos-danger mr-1" />
                          )}
                          <span className={margin > 0 ? "text-pos-success" : "text-pos-danger"}>
                            {margin.toFixed(1)}%
                          </span>
                        </div>
                      </td>
                      <td className="p-4">
                        <Badge variant={product.status === "active" ? "default" : "secondary"}>
                          {product.status === "active" ? "Activo" : "Inactivo"}
                        </Badge>
                      </td>
                      <td className="p-4 text-right">
                        <div className="flex justify-end space-x-1">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8">
                                <Edit className="h-4 w-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-4xl max-h-[90vh] glass overflow-hidden flex flex-col">
                              <DialogHeader className="flex-shrink-0">
                                <DialogTitle>Editar Producto</DialogTitle>
                                <DialogDescription>
                                  Modifica la información del producto.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="flex-1 overflow-y-auto scrollbar-sidebar pr-2">
                                <ProductForm
                                  product={product}
                                  onSave={() => {
                                    // Form handles the save logic now
                                  }}
                                  onCancel={() => {}}
                                />
                              </div>
                            </DialogContent>
                          </Dialog>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-pos-danger">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="glass">
                              <AlertDialogHeader>
                                <AlertDialogTitle>¿Eliminar producto?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Esta acción no se puede deshacer. El producto será eliminado permanentemente del inventario.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction onClick={() => handleDeleteProduct(product.id)}>
                                  Eliminar
                                </AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
            </TabsContent>

            <TabsContent value="profitability" className="space-y-6">
              <ProductProfitability products={products} />
            </TabsContent>
          </Tabs>
        </>
      )}
    </div>
  );
}
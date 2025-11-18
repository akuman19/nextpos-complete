import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { CATEGORIES_WITH_ALL, getMainCategories } from "@/config/categories";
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
import { ProductProfitability } from "./ProductProfitability";
import { productsService } from "@/services/productsService";
import { type Product } from "@/types/inventory";
import { usePagination } from "@/hooks/usePagination";
import { Pagination } from "@/components/ui/pagination";

export function ProductsModule() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState("Todas");
  const [searchQuery, setSearchQuery] = useState("");
  const [isAddingProduct, setIsAddingProduct] = useState(false);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  // Usar categorías predefinidas directamente
  const [categories] = useState<string[]>(getMainCategories());
  const { toast } = useToast();

  // Load products on component mount
  useEffect(() => {
    loadProducts();
    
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

  const filteredProducts = products.filter(product => {
    const matchesCategory = selectedCategory === "Todas" || product.categoryId === selectedCategory;
    const matchesSearch = 
      product.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      product.sku.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  // Paginación
  const {
    paginatedItems: paginatedProducts,
    pagination,
    goToPage,
    setPageSize
  } = usePagination({
    items: filteredProducts,
    initialPage: 1,
    initialPageSize: 20,
    autoReset: true
  });

  const lowStockProducts = products.filter(p => p.stock <= p.minStock);
  const totalProducts = products.length;
  const totalValue = products.reduce((sum, p) => sum + (p.price * p.stock), 0);

  // Productos próximos a vencer
  const expiringProducts = products.filter(product => {
    if (!product.hasExpirationDate || !product.expirationDate) return false;
    
    const daysUntilExpiration = Math.ceil(
      (new Date(product.expirationDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    );
    
    const alertDays = product.daysToExpireAlert || 7;
    return daysUntilExpiration > 0 && daysUntilExpiration <= alertDays;
  });

  // Productos vencidos
  const expiredProducts = products.filter(product => {
    if (!product.hasExpirationDate || !product.expirationDate) return false;
    return new Date(product.expirationDate) < new Date();
  });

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

  // Componente para subir imágenes
  const ImageUploader = ({ images, onImagesChange, maxImages = 5 }: {
    images: string[];
    onImagesChange: (images: string[]) => void;
    maxImages?: number;
  }) => {
    const [isDragging, setIsDragging] = useState(false);
    const [fileInputRef, setFileInputRef] = useState<HTMLInputElement | null>(null);

    const handleFileSelect = (files: FileList | null) => {
      if (!files) return;

      const newImages: string[] = [];
      const maxNewImages = maxImages - images.length;
      const filesToProcess = Math.min(files.length, maxNewImages);

      for (let i = 0; i < filesToProcess; i++) {
        const file = files[i];
        if (file.type.startsWith('image/')) {
          const reader = new FileReader();
          reader.onload = (e) => {
            const result = e.target?.result as string;
            if (result) {
              newImages.push(result);
              if (newImages.length === filesToProcess) {
                onImagesChange([...images, ...newImages]);
              }
            }
          };
          reader.readAsDataURL(file);
        }
      }
    };

    const handleDragOver = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(true);
    };

    const handleDragLeave = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
    };

    const handleDrop = (e: React.DragEvent) => {
      e.preventDefault();
      setIsDragging(false);
      handleFileSelect(e.dataTransfer.files);
    };

    const removeImage = (index: number) => {
      const newImages = images.filter((_, i) => i !== index);
      onImagesChange(newImages);
    };

    return (
      <div className="space-y-3">
        {/* Zona de drop */}
        <div
          className={`border-2 border-dashed rounded-lg p-6 text-center transition-colors ${
            isDragging
              ? 'border-primary bg-primary/10'
              : 'border-muted-foreground/25 hover:border-primary/50'
          }`}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <ImageIcon className="w-12 h-12 mx-auto text-muted-foreground mb-3" />
          <div className="space-y-2">
            <p className="text-sm font-medium">
              Arrastra imágenes aquí o{' '}
              <label className="text-primary hover:text-primary/80 cursor-pointer underline">
                selecciona archivos
                <input
                  ref={setFileInputRef}
                  type="file"
                  multiple
                  accept="image/*"
                  className="hidden"
                  onChange={(e) => handleFileSelect(e.target.files)}
                />
              </label>
            </p>
            <p className="text-xs text-muted-foreground">
              Máximo {maxImages} imágenes. Formatos: JPG, PNG, WebP
            </p>
          </div>
        </div>

        {/* Vista previa de imágenes */}
        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
            {images.map((image, index) => (
              <div key={index} className="relative group">
                <div className="aspect-square rounded-lg overflow-hidden border border-border">
                  <img
                    src={image}
                    alt={`Producto ${index + 1}`}
                    className="w-full h-full object-cover"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => removeImage(index)}
                  className="absolute -top-2 -right-2 w-6 h-6 bg-destructive text-destructive-foreground rounded-full flex items-center justify-center text-xs opacity-0 group-hover:opacity-100 transition-opacity hover:bg-destructive/90"
                >
                  ×
                </button>
                <div className="absolute bottom-1 left-1 bg-black/50 text-white text-xs px-1.5 py-0.5 rounded">
                  {index + 1}
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Información adicional */}
        {images.length > 0 && (
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>{images.length} de {maxImages} imágenes</span>
            <span>Primera imagen será la principal</span>
          </div>
        )}
      </div>
    );
  };

  const ProductForm = ({ product, onSave, onCancel, availableCategories }: {
    product?: Product;
    onSave: (product: Partial<Product>) => void;
    onCancel: () => void;
    availableCategories: string[];
  }) => {
    const [formData, setFormData] = useState({
      name: product?.name || "",
      description: product?.description || "",
      sku: product?.sku || `SKU-${Date.now()}`,
      barcode: product?.barcode || "",
      categoryId: product?.categoryId || "",
      tags: product?.tags || [],
      price: product?.price || 1,
      cost: product?.cost || 0.5,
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
      // Campos de vencimiento
      hasExpirationDate: product?.hasExpirationDate !== undefined ? product.hasExpirationDate : false,
      expirationDate: product?.expirationDate ? new Date(product.expirationDate).toISOString().split('T')[0] : "",
      manufacturingDate: product?.manufacturingDate ? new Date(product.manufacturingDate).toISOString().split('T')[0] : "",
      daysToExpireAlert: product?.daysToExpireAlert || 7,
      // Resto de campos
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
    const [errors, setErrors] = useState<Record<string, string>>({});
    const [hasAttemptedSubmit, setHasAttemptedSubmit] = useState(false);

    // Validación del formulario
    const validateForm = (): boolean => {
      const newErrors: Record<string, string> = {};
      
      if (!formData.name.trim()) {
        newErrors.name = "El nombre es requerido";
      }
      
      if (!formData.sku.trim()) {
        newErrors.sku = "El SKU es requerido";
      }
      
      if (!formData.categoryId) {
        newErrors.categoryId = "Debe seleccionar una categoría";
      }
      
      if (formData.price <= 0) {
        newErrors.price = "El precio debe ser mayor a 0";
      }
      
      if (formData.cost < 0) {
        newErrors.cost = "El costo no puede ser negativo";
      }
      
      if (formData.stock < 0) {
        newErrors.stock = "El stock no puede ser negativo";
      }
      
      setErrors(newErrors);
      return Object.keys(newErrors).length === 0;
    };

    const handleSubmit = async (e: React.FormEvent) => {
      e.preventDefault();
      setHasAttemptedSubmit(true);
      
      // Validar antes de enviar
      if (!validateForm()) {
        toast({
          title: "Errores en el formulario",
          description: "Por favor corrija los errores antes de continuar",
          variant: "destructive",
        });
        return;
      }
      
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
          // Convertir fechas de string a Date si existen
          expirationDate: formData.hasExpirationDate && formData.expirationDate 
            ? new Date(formData.expirationDate) 
            : undefined,
          manufacturingDate: formData.hasExpirationDate && formData.manufacturingDate 
            ? new Date(formData.manufacturingDate) 
            : undefined,
        };

        if (product) {
          // Update existing product
          await productsService.updateProduct(product.id, completeFormData);
          toast({
            title: "✅ Producto actualizado",
            description: "Los cambios han sido guardados exitosamente.",
          });
        } else {
          // Create new product
          await productsService.createProduct(completeFormData);
          toast({
            title: "✅ Producto agregado",
            description: "El producto ha sido agregado al inventario.",
          });
        }
        
        onSave(completeFormData);
        onCancel(); // Cerrar el modal después de guardar
        
      } catch (error: any) {
        console.error('Error saving product:', error);
        toast({
          title: "❌ Error",
          description: error?.message || (product ? "No se pudo actualizar el producto" : "No se pudo crear el producto"),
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
            <Label htmlFor="name">Nombre del Producto *</Label>
            <Input
              id="name"
              value={formData.name}
              onChange={(e) => {
                setFormData({ ...formData, name: e.target.value });
                if (errors.name) setErrors({ ...errors, name: "" });
              }}
              className={hasAttemptedSubmit && errors.name ? "border-red-500" : ""}
              placeholder="Ej: Coca-Cola 400ml"
            />
            {hasAttemptedSubmit && errors.name && <p className="text-sm text-red-500 mt-1">{errors.name}</p>}
          </div>
          <div>
            <Label htmlFor="sku">SKU *</Label>
            <Input
              id="sku"
              value={formData.sku}
              onChange={(e) => {
                setFormData({ ...formData, sku: e.target.value });
                if (errors.sku) setErrors({ ...errors, sku: "" });
              }}
              className={hasAttemptedSubmit && errors.sku ? "border-red-500" : ""}
              placeholder="Generado automáticamente"
            />
            {hasAttemptedSubmit && errors.sku && <p className="text-sm text-red-500 mt-1">{errors.sku}</p>}
          </div>
        </div>

        <div>
          <Label htmlFor="description">Descripción</Label>
          <Textarea
            id="description"
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Descripción detallada del producto"
            rows={3}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="category">Categoría *</Label>
            <Select 
              value={formData.categoryId} 
              onValueChange={(value) => {
                setFormData({ ...formData, categoryId: value });
                if (errors.categoryId) setErrors({ ...errors, categoryId: "" });
              }}
            >
              <SelectTrigger className={hasAttemptedSubmit && errors.categoryId ? "border-red-500" : ""}>
                <SelectValue placeholder="Seleccionar categoría" />
              </SelectTrigger>
              <SelectContent>
                {availableCategories.map((category) => (
                  <SelectItem key={category} value={category}>
                    {category}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {hasAttemptedSubmit && errors.categoryId && <p className="text-sm text-red-500 mt-1">{errors.categoryId}</p>}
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
            <Label htmlFor="price">Precio de Venta ($) *</Label>
            <Input
              id="price"
              type="number"
              step="0.01"
              min="0"
              value={formData.price}
              onChange={(e) => {
                setFormData({ ...formData, price: parseFloat(e.target.value) || 0 });
                if (errors.price) setErrors({ ...errors, price: "" });
              }}
              className={hasAttemptedSubmit && errors.price ? "border-red-500" : ""}
              placeholder="0.00"
            />
            {hasAttemptedSubmit && errors.price && <p className="text-sm text-red-500 mt-1">{errors.price}</p>}
          </div>
          <div>
            <Label htmlFor="cost">Costo ($) *</Label>
            <Input
              id="cost"
              type="number"
              step="0.01"
              min="0"
              value={formData.cost}
              onChange={(e) => {
                setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 });
                if (errors.cost) setErrors({ ...errors, cost: "" });
              }}
              className={hasAttemptedSubmit && errors.cost ? "border-red-500" : ""}
              placeholder="0.00"
            />
            {hasAttemptedSubmit && errors.cost && <p className="text-sm text-red-500 mt-1">{errors.cost}</p>}
            {formData.price > 0 && formData.cost > 0 && (
              <p className="text-xs text-muted-foreground mt-1">
                Margen: {(((formData.price - formData.cost) / formData.price) * 100).toFixed(1)}%
              </p>
            )}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label htmlFor="stock">Stock Actual *</Label>
            <Input
              id="stock"
              type="number"
              min="0"
              value={formData.stock}
              onChange={(e) => {
                setFormData({ ...formData, stock: parseInt(e.target.value) || 0 });
                if (errors.stock) setErrors({ ...errors, stock: "" });
              }}
              className={hasAttemptedSubmit && errors.stock ? "border-red-500" : ""}
              placeholder="0"
            />
            {hasAttemptedSubmit && errors.stock && <p className="text-sm text-red-500 mt-1">{errors.stock}</p>}
          </div>
          <div>
            <Label htmlFor="minStock">Stock Mínimo</Label>
            <Input
              id="minStock"
              type="number"
              min="0"
              value={formData.minStock}
              onChange={(e) => setFormData({ ...formData, minStock: parseInt(e.target.value) || 5 })}
              placeholder="5"
            />
          </div>
        </div>

        {/* Código de Barras */}
        <div>
          <Label htmlFor="barcode">Código de Barras</Label>
          <Input
            id="barcode"
            value={formData.barcode}
            onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
            placeholder="Escanee o ingrese el código de barras"
          />
          <p className="text-xs text-muted-foreground mt-1">
            Puede usar el escáner de códigos de barras
          </p>
        </div>

        {/* Control de Vencimiento */}
        <div className="border rounded-lg p-4 glass bg-accent/5 space-y-4">
          <div className="flex items-center space-x-2">
            <input
              type="checkbox"
              id="hasExpirationDate"
              checked={formData.hasExpirationDate}
              onChange={(e) => setFormData({ ...formData, hasExpirationDate: e.target.checked })}
              className="w-4 h-4 rounded border-gray-300"
              title="Activar fecha de vencimiento para este producto"
              aria-label="Este producto tiene fecha de vencimiento"
            />
            <Label htmlFor="hasExpirationDate" className="font-medium cursor-pointer">
              📅 Este producto tiene fecha de vencimiento
            </Label>
          </div>

          {formData.hasExpirationDate && (
            <div className="space-y-4 pt-2">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="manufacturingDate">Fecha de Fabricación</Label>
                  <Input
                    id="manufacturingDate"
                    type="date"
                    value={formData.manufacturingDate}
                    onChange={(e) => setFormData({ ...formData, manufacturingDate: e.target.value })}
                  />
                </div>
                <div>
                  <Label htmlFor="expirationDate">Fecha de Vencimiento</Label>
                  <Input
                    id="expirationDate"
                    type="date"
                    value={formData.expirationDate}
                    onChange={(e) => setFormData({ ...formData, expirationDate: e.target.value })}
                    className={!formData.expirationDate && formData.hasExpirationDate ? "border-yellow-500" : ""}
                  />
                  {!formData.expirationDate && formData.hasExpirationDate && (
                    <p className="text-xs text-yellow-600 mt-1">⚠️ Recomendado para productos perecederos</p>
                  )}
                </div>
              </div>

              <div>
                <Label htmlFor="daysToExpireAlert">Días de Alerta Anticipada</Label>
                <Input
                  id="daysToExpireAlert"
                  type="number"
                  min="1"
                  value={formData.daysToExpireAlert}
                  onChange={(e) => setFormData({ ...formData, daysToExpireAlert: parseInt(e.target.value) || 7 })}
                  placeholder="7"
                />
                <p className="text-xs text-muted-foreground mt-1">
                  Se mostrará alerta {formData.daysToExpireAlert} días antes del vencimiento
                </p>
              </div>

              {formData.expirationDate && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                  <p className="text-sm text-blue-800">
                    ℹ️ <strong>Días hasta vencimiento:</strong> {
                      Math.ceil((new Date(formData.expirationDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                    } días
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Sección de Imágenes */}
        <div className="space-y-2">
          <h4 className="font-medium flex items-center text-sm">
            <ImageIcon className="w-4 h-4 mr-2" />
            Imágenes del Producto (Opcional)
          </h4>
          <ImageUploader 
            images={formData.images}
            onImagesChange={(images) => setFormData({ ...formData, images })}
            maxImages={5}
          />
        </div>

        <div className="flex justify-end space-x-2 pt-4 border-t">
          <Button type="button" variant="outline" onClick={onCancel} disabled={saving}>
            Cancelar
          </Button>
          <Button type="submit" className="gradient-primary min-w-[120px]" disabled={saving}>
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                Guardando...
              </>
            ) : (
              <>
                {product ? "💾 Actualizar" : "✨ Crear"} Producto
              </>
            )}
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
                <DialogContent className="max-w-3xl max-h-[85vh] glass overflow-hidden">
                  <DialogHeader>
                    <DialogTitle>Agregar Nuevo Producto</DialogTitle>
                    <DialogDescription>
                      Completa la información básica del producto. Los campos marcados con * son obligatorios.
                    </DialogDescription>
                  </DialogHeader>
                  <div className="overflow-y-auto pr-2 -mr-2 max-h-[calc(85vh-140px)]">
                    <ProductForm
                      availableCategories={categories}
                      onSave={() => {
                        loadProducts();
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
            <Package className="h-4 w-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalProducts}</div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Valor Total</CardTitle>
            <BarChart3 className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalValue.toFixed(2)}</div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Stock Bajo</CardTitle>
            <AlertTriangle className="h-4 w-4 text-yellow-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-yellow-600">{lowStockProducts.length}</div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Categorías</CardTitle>
            <Filter className="h-4 w-4 text-blue-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{categories.length}</div>
          </CardContent>
        </Card>
      </div>

      {/* Alerts for Low Stock */}
      {lowStockProducts.length > 0 && (
        <Card className="glass border-yellow-500/20">
          <CardHeader>
            <CardTitle className="text-yellow-600 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              Productos con Stock Bajo
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {lowStockProducts.map((product) => (
                <div key={product.id} className="flex items-center justify-between p-2 rounded bg-yellow-100/50">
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

      {/* Alerts for Expired Products */}
      {expiredProducts.length > 0 && (
        <Card className="glass border-red-500/30 bg-red-50/50">
          <CardHeader>
            <CardTitle className="text-red-600 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              ⚠️ Productos VENCIDOS
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {expiredProducts.map((product) => {
                const daysExpired = Math.abs(
                  Math.ceil((new Date(product.expirationDate!).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
                );
                return (
                  <div key={product.id} className="flex items-center justify-between p-3 rounded bg-red-100 border border-red-200">
                    <div>
                      <div className="font-medium text-red-900">{product.name}</div>
                      <div className="text-sm text-red-700">
                        {product.sku} • Vencido hace {daysExpired} días
                      </div>
                    </div>
                    <Badge className="bg-red-600">
                      Vencido: {new Date(product.expirationDate!).toLocaleDateString()}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Alerts for Expiring Soon Products */}
      {expiringProducts.length > 0 && (
        <Card className="glass border-yellow-500/30 bg-yellow-50/50">
          <CardHeader>
            <CardTitle className="text-yellow-700 flex items-center">
              <AlertTriangle className="w-5 h-5 mr-2" />
              📅 Productos Próximos a Vencer
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-2">
              {expiringProducts.map((product) => {
                const daysUntilExpiration = Math.ceil(
                  (new Date(product.expirationDate!).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                );
                return (
                  <div key={product.id} className="flex items-center justify-between p-3 rounded bg-yellow-100 border border-yellow-200">
                    <div>
                      <div className="font-medium text-yellow-900">{product.name}</div>
                      <div className="text-sm text-yellow-700">
                        {product.sku} • Stock: {product.stock} unidades
                      </div>
                    </div>
                    <Badge className="bg-yellow-600">
                      {daysUntilExpiration} día{daysUntilExpiration !== 1 ? 's' : ''} restante{daysUntilExpiration !== 1 ? 's' : ''}
                    </Badge>
                  </div>
                );
              })}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Filters and Search */}
      <div className="flex flex-col space-y-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar productos por nombre o SKU..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 glass"
          />
        </div>
        <div className="flex flex-wrap gap-2">
          <Button
            variant={selectedCategory === "Todas" ? "default" : "outline"}
            onClick={() => setSelectedCategory("Todas")}
            className={selectedCategory === "Todas" ? "gradient-primary" : "glass"}
          >
            📦 Todas
          </Button>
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
                  <th className="text-left p-4 font-medium">Vencimiento</th>
                  <th className="text-left p-4 font-medium">Margen</th>
                  <th className="text-left p-4 font-medium">Estado</th>
                  <th className="text-right p-4 font-medium">Acciones</th>
                </tr>
              </thead>
              <tbody>
                {paginatedProducts.map((product) => {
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
                        {product.hasExpirationDate && product.expirationDate ? (
                          (() => {
                            const daysUntilExpiration = Math.ceil(
                              (new Date(product.expirationDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24)
                            );
                            const isExpired = daysUntilExpiration < 0;
                            const isExpiringSoon = daysUntilExpiration > 0 && daysUntilExpiration <= (product.daysToExpireAlert || 7);
                            
                            return (
                              <div className="flex flex-col gap-1">
                                <Badge 
                                  className={
                                    isExpired ? "bg-red-600" : 
                                    isExpiringSoon ? "bg-yellow-600" : 
                                    "bg-green-600"
                                  }
                                >
                                  {new Date(product.expirationDate).toLocaleDateString()}
                                </Badge>
                                {isExpired && (
                                  <span className="text-xs text-red-600 font-medium">⚠️ Vencido</span>
                                )}
                                {isExpiringSoon && (
                                  <span className="text-xs text-yellow-600 font-medium">
                                    📅 {Math.abs(daysUntilExpiration)}d
                                  </span>
                                )}
                              </div>
                            );
                          })()
                        ) : (
                          <span className="text-sm text-muted-foreground">-</span>
                        )}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center">
                          {margin > 0 ? (
                            <TrendingUp className="w-4 h-4 text-emerald-600 mr-1" />
                          ) : (
                            <TrendingDown className="w-4 h-4 text-red-600 mr-1" />
                          )}
                          <span className={margin > 0 ? "text-emerald-600" : "text-red-600"}>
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
                            <DialogContent className="max-w-3xl max-h-[85vh] glass overflow-hidden">
                              <DialogHeader>
                                <DialogTitle>Editar Producto</DialogTitle>
                                <DialogDescription>
                                  Modifica la información del producto. Los campos marcados con * son obligatorios.
                                </DialogDescription>
                              </DialogHeader>
                              <div className="overflow-y-auto pr-2 -mr-2 max-h-[calc(85vh-140px)]">
                                <ProductForm
                                  product={product}
                                  availableCategories={categories}
                                  onSave={() => {
                                    loadProducts();
                                  }}
                                  onCancel={() => {}}
                                />
                              </div>
                            </DialogContent>
                          </Dialog>
                          
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive">
                                <Trash2 className="h-4 w-4" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent className="glass">
                              <AlertDialogHeader>
                                <AlertDialogTitle>¿Eliminar producto?</AlertDialogTitle>
                                <AlertDialogDescription>
                                  Esta acción no se puede deshacer. El producto será marcado como inactivo en el inventario.
                                </AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>Cancelar</AlertDialogCancel>
                                <AlertDialogAction 
                                  onClick={() => handleDeleteProduct(product.id)}
                                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                                >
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
          {filteredProducts.length > 0 && (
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
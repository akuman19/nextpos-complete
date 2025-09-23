import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Switch } from "@/components/ui/switch";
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
  Network,
  Plus,
  Edit,
  Trash2,
  Package,
  Tag,
  FolderTree,
  ChevronRight,
  ChevronDown,
  Palette,
  Ruler,
  Shirt,
  Folder,
  FolderOpen
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { Category, Product, ProductVariant } from "@/types/inventory";

interface CategoryManagerProps {
  categories: Category[];
  products: Product[];
  onCategoryCreate: (category: Omit<Category, 'id' | 'createdAt' | 'updatedAt'>) => void;
  onCategoryUpdate: (categoryId: string, updates: Partial<Category>) => void;
  onCategoryDelete: (categoryId: string) => void;
  onProductUpdate: (productId: string, updates: Partial<Product>) => void;
}

export function CategoryAndVariantManager({
  categories,
  products,
  onCategoryCreate,
  onCategoryUpdate,
  onCategoryDelete,
  onProductUpdate
}: CategoryManagerProps) {
  const [selectedCategory, setSelectedCategory] = useState<Category | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [categoryDialog, setCategoryDialog] = useState(false);
  const [variantDialog, setVariantDialog] = useState(false);
  const [expandedCategories, setExpandedCategories] = useState<Set<string>>(new Set());
  const { toast } = useToast();

  // Construir jerarquía de categorías
  const buildCategoryTree = (categories: Category[], parentId?: string): Category[] => {
    return categories
      .filter(cat => cat.parentId === parentId)
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map(cat => ({
        ...cat,
        children: buildCategoryTree(categories, cat.id)
      }));
  };

  const categoryTree = buildCategoryTree(categories);

  // Contar productos por categoría
  const getProductCountByCategory = (categoryId: string): number => {
    return products.filter(p => p.categoryId === categoryId).length;
  };

  // Toggle expansión de categoría
  const toggleCategory = (categoryId: string) => {
    const newExpanded = new Set(expandedCategories);
    if (newExpanded.has(categoryId)) {
      newExpanded.delete(categoryId);
    } else {
      newExpanded.add(categoryId);
    }
    setExpandedCategories(newExpanded);
  };

  // Renderizar árbol de categorías
  const renderCategoryTree = (categories: Category[], level: number = 0) => {
    return categories.map(category => {
      const isExpanded = expandedCategories.has(category.id);
      const hasChildren = category.children && category.children.length > 0;
      const productCount = getProductCountByCategory(category.id);

      return (
        <div key={category.id} className="space-y-2">
          <div 
            className={`flex items-center justify-between p-3 rounded-lg cursor-pointer hover:bg-accent/50 ${
              selectedCategory?.id === category.id ? 'bg-accent' : ''
            }`}
            style={{ marginLeft: `${level * 20}px` }}
            onClick={() => setSelectedCategory(category)}
          >
            <div className="flex items-center space-x-2">
              {hasChildren && (
                <Button
                  variant="ghost"
                  size="sm"
                  className="h-6 w-6 p-0"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleCategory(category.id);
                  }}
                >
                  {isExpanded ? (
                    <ChevronDown className="h-4 w-4" />
                  ) : (
                    <ChevronRight className="h-4 w-4" />
                  )}
                </Button>
              )}
              <div className="flex items-center space-x-2">
                {hasChildren ? (
                  isExpanded ? <FolderOpen className="h-4 w-4" /> : <Folder className="h-4 w-4" />
                ) : (
                  <Tag className="h-4 w-4" />
                )}
                <span className="font-medium">{category.name}</span>
                {category.color && (
                  <div 
                    className="w-3 h-3 rounded-full border"
                    style={{ backgroundColor: category.color }}
                  />
                )}
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Badge variant="outline">{productCount}</Badge>
              <Badge variant={category.isActive ? "default" : "secondary"}>
                {category.isActive ? "Activa" : "Inactiva"}
              </Badge>
            </div>
          </div>
          
          {hasChildren && isExpanded && category.children && (
            <div>
              {renderCategoryTree(category.children, level + 1)}
            </div>
          )}
        </div>
      );
    });
  };

  // Formulario de categoría
  const CategoryForm = ({ category, onSave, onCancel }: {
    category?: Category;
    onSave: (data: any) => void;
    onCancel: () => void;
  }) => {
    const [formData, setFormData] = useState({
      name: category?.name || '',
      description: category?.description || '',
      parentId: category?.parentId || '',
      icon: category?.icon || '',
      color: category?.color || '#3B82F6',
      taxRate: category?.taxRate || 0,
      isActive: category?.isActive ?? true,
      displayOrder: category?.displayOrder || 0
    });

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onSave(formData);
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Nombre de la Categoría</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ej: Bebidas Calientes"
              required
            />
          </div>
          <div>
            <Label>Categoría Padre</Label>
            <Select
              value={formData.parentId}
              onValueChange={(value) => setFormData({ ...formData, parentId: value })}
            >
              <SelectTrigger>
                <SelectValue placeholder="Sin categoría padre" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="">Sin categoría padre</SelectItem>
                {categories
                  .filter(c => c.id !== category?.id)
                  .map(cat => (
                    <SelectItem key={cat.id} value={cat.id}>
                      {cat.name}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <div>
          <Label>Descripción</Label>
          <Textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            placeholder="Descripción de la categoría"
          />
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <Label>Color</Label>
            <Input
              type="color"
              value={formData.color}
              onChange={(e) => setFormData({ ...formData, color: e.target.value })}
            />
          </div>
          <div>
            <Label>Tasa de Impuesto (%)</Label>
            <Input
              type="number"
              step="0.01"
              value={formData.taxRate}
              onChange={(e) => setFormData({ ...formData, taxRate: parseFloat(e.target.value) || 0 })}
            />
          </div>
          <div>
            <Label>Orden de Visualización</Label>
            <Input
              type="number"
              value={formData.displayOrder}
              onChange={(e) => setFormData({ ...formData, displayOrder: parseInt(e.target.value) || 0 })}
            />
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <Switch
            checked={formData.isActive}
            onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
          />
          <Label>Categoría activa</Label>
        </div>

        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" className="gradient-primary">
            {category ? 'Actualizar' : 'Crear'} Categoría
          </Button>
        </div>
      </form>
    );
  };

  // Formulario de variante
  const VariantForm = ({ variant, onSave, onCancel }: {
    variant?: ProductVariant;
    onSave: (data: any) => void;
    onCancel: () => void;
  }) => {
    const [formData, setFormData] = useState({
      name: variant?.name || '',
      value: variant?.value || '',
      sku: variant?.sku || '',
      barcode: variant?.barcode || '',
      price: variant?.price || selectedProduct?.price || 0,
      cost: variant?.cost || selectedProduct?.cost || 0,
      stock: variant?.stock || 0,
      weight: variant?.weight || 0,
      isActive: variant?.isActive ?? true
    });

    const handleSubmit = (e: React.FormEvent) => {
      e.preventDefault();
      onSave(formData);
    };

    return (
      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Nombre de la Variante</Label>
            <Input
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Ej: Talla, Color"
              required
            />
          </div>
          <div>
            <Label>Valor</Label>
            <Input
              value={formData.value}
              onChange={(e) => setFormData({ ...formData, value: e.target.value })}
              placeholder="Ej: M, Rojo, 500ml"
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>SKU de la Variante</Label>
            <Input
              value={formData.sku}
              onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
              placeholder="SKU único para esta variante"
              required
            />
          </div>
          <div>
            <Label>Código de Barras</Label>
            <Input
              value={formData.barcode}
              onChange={(e) => setFormData({ ...formData, barcode: e.target.value })}
              placeholder="Código de barras específico"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-4">
          <div>
            <Label>Precio ($)</Label>
            <Input
              type="number"
              step="0.01"
              value={formData.price}
              onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) || 0 })}
              required
            />
          </div>
          <div>
            <Label>Costo ($)</Label>
            <Input
              type="number"
              step="0.01"
              value={formData.cost}
              onChange={(e) => setFormData({ ...formData, cost: parseFloat(e.target.value) || 0 })}
              required
            />
          </div>
          <div>
            <Label>Stock</Label>
            <Input
              type="number"
              value={formData.stock}
              onChange={(e) => setFormData({ ...formData, stock: parseInt(e.target.value) || 0 })}
              required
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <Label>Peso (kg)</Label>
            <Input
              type="number"
              step="0.01"
              value={formData.weight}
              onChange={(e) => setFormData({ ...formData, weight: parseFloat(e.target.value) || 0 })}
            />
          </div>
          <div className="flex items-center space-x-2 pt-8">
            <Switch
              checked={formData.isActive}
              onCheckedChange={(checked) => setFormData({ ...formData, isActive: checked })}
            />
            <Label>Variante activa</Label>
          </div>
        </div>

        <div className="flex justify-end space-x-2">
          <Button type="button" variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
          <Button type="submit" className="gradient-primary">
            {variant ? 'Actualizar' : 'Crear'} Variante
          </Button>
        </div>
      </form>
    );
  };

  return (
    <div className="space-y-6">
      <Tabs defaultValue="categories" className="w-full">
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="categories">Categorías</TabsTrigger>
          <TabsTrigger value="variants">Variantes de Productos</TabsTrigger>
        </TabsList>

        <TabsContent value="categories" className="space-y-4">
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Árbol de categorías */}
            <div className="lg:col-span-2">
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center">
                      <FolderTree className="w-5 h-5 mr-2" />
                      Árbol de Categorías
                    </div>
                    <Dialog open={categoryDialog} onOpenChange={setCategoryDialog}>
                      <DialogTrigger asChild>
                        <Button className="gradient-primary">
                          <Plus className="w-4 h-4 mr-2" />
                          Nueva Categoría
                        </Button>
                      </DialogTrigger>
                      <DialogContent className="max-w-2xl glass">
                        <DialogHeader>
                          <DialogTitle>
                            {selectedCategory ? 'Editar Categoría' : 'Nueva Categoría'}
                          </DialogTitle>
                          <DialogDescription>
                            Configure la información de la categoría
                          </DialogDescription>
                        </DialogHeader>
                        <CategoryForm
                          category={selectedCategory || undefined}
                          onSave={(data) => {
                            if (selectedCategory) {
                              onCategoryUpdate(selectedCategory.id, data);
                              toast({
                                title: "Categoría actualizada",
                                description: "Los cambios han sido guardados"
                              });
                            } else {
                              onCategoryCreate({
                                ...data,
                                children: []
                              });
                              toast({
                                title: "Categoría creada",
                                description: "La nueva categoría ha sido agregada"
                              });
                            }
                            setCategoryDialog(false);
                            setSelectedCategory(null);
                          }}
                          onCancel={() => {
                            setCategoryDialog(false);
                            setSelectedCategory(null);
                          }}
                        />
                      </DialogContent>
                    </Dialog>
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    {categoryTree.length === 0 ? (
                      <div className="text-center py-8">
                        <Network className="w-16 h-16 mx-auto mb-4 text-muted-foreground" />
                        <h3 className="text-lg font-semibold mb-2">No hay categorías</h3>
                        <p className="text-muted-foreground">
                          Crea tu primera categoría para organizar tus productos
                        </p>
                      </div>
                    ) : (
                      renderCategoryTree(categoryTree)
                    )}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Detalles de categoría seleccionada */}
            <div>
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Package className="w-5 h-5 mr-2" />
                    Detalles de Categoría
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedCategory ? (
                    <div className="space-y-4">
                      <div>
                        <h3 className="font-semibold text-lg flex items-center">
                          {selectedCategory.name}
                          {selectedCategory.color && (
                            <div 
                              className="w-4 h-4 rounded-full border ml-2"
                              style={{ backgroundColor: selectedCategory.color }}
                            />
                          )}
                        </h3>
                        {selectedCategory.description && (
                          <p className="text-muted-foreground text-sm">
                            {selectedCategory.description}
                          </p>
                        )}
                      </div>

                      <Separator />

                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Productos:</span>
                          <div className="font-medium">
                            {getProductCountByCategory(selectedCategory.id)}
                          </div>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Estado:</span>
                          <div>
                            <Badge variant={selectedCategory.isActive ? "default" : "secondary"}>
                              {selectedCategory.isActive ? "Activa" : "Inactiva"}
                            </Badge>
                          </div>
                        </div>
                        {selectedCategory.taxRate !== undefined && (
                          <div>
                            <span className="text-muted-foreground">Impuesto:</span>
                            <div className="font-medium">{selectedCategory.taxRate}%</div>
                          </div>
                        )}
                        <div>
                          <span className="text-muted-foreground">Orden:</span>
                          <div className="font-medium">{selectedCategory.displayOrder}</div>
                        </div>
                      </div>

                      <Separator />

                      <div className="flex space-x-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setCategoryDialog(true);
                          }}
                          className="flex-1"
                        >
                          <Edit className="w-4 h-4 mr-1" />
                          Editar
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            if (confirm('¿Estás seguro de eliminar esta categoría?')) {
                              onCategoryDelete(selectedCategory.id);
                              setSelectedCategory(null);
                              toast({
                                title: "Categoría eliminada",
                                description: "La categoría ha sido eliminada"
                              });
                            }
                          }}
                          className="text-red-500 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Network className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                      <p className="text-muted-foreground">
                        Selecciona una categoría para ver sus detalles
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        <TabsContent value="variants" className="space-y-4">
          <div className="grid lg:grid-cols-3 gap-6">
            {/* Lista de productos */}
            <div className="lg:col-span-2">
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Shirt className="w-5 h-5 mr-2" />
                    Productos con Variantes
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="space-y-3">
                    {products.map(product => (
                      <div 
                        key={product.id}
                        className={`p-4 border rounded-lg cursor-pointer hover:bg-accent/50 ${
                          selectedProduct?.id === product.id ? 'bg-accent' : ''
                        }`}
                        onClick={() => setSelectedProduct(product)}
                      >
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="font-medium">{product.name}</div>
                            <div className="text-sm text-muted-foreground">
                              SKU: {product.sku}
                            </div>
                          </div>
                          <div className="text-right">
                            <Badge variant="outline">
                              {product.variants?.length || 0} variantes
                            </Badge>
                            <div className="text-sm text-muted-foreground">
                              ${product.price}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Gestión de variantes */}
            <div>
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center justify-between">
                    <div className="flex items-center">
                      <Palette className="w-5 h-5 mr-2" />
                      Variantes
                    </div>
                    {selectedProduct && (
                      <Dialog open={variantDialog} onOpenChange={setVariantDialog}>
                        <DialogTrigger asChild>
                          <Button size="sm" className="gradient-primary">
                            <Plus className="w-4 h-4 mr-1" />
                            Nueva
                          </Button>
                        </DialogTrigger>
                        <DialogContent className="max-w-2xl glass">
                          <DialogHeader>
                            <DialogTitle>Nueva Variante</DialogTitle>
                            <DialogDescription>
                              Agregar variante a: {selectedProduct.name}
                            </DialogDescription>
                          </DialogHeader>
                          <VariantForm
                            onSave={(data) => {
                              const newVariant: ProductVariant = {
                                id: `var-${Date.now()}`,
                                productId: selectedProduct.id,
                                ...data,
                                createdAt: new Date(),
                                updatedAt: new Date()
                              };

                              const updatedVariants = [...(selectedProduct.variants || []), newVariant];
                              onProductUpdate(selectedProduct.id, {
                                variants: updatedVariants,
                                hasVariants: true
                              });

                              toast({
                                title: "Variante creada",
                                description: "La nueva variante ha sido agregada"
                              });
                              
                              setVariantDialog(false);
                            }}
                            onCancel={() => setVariantDialog(false)}
                          />
                        </DialogContent>
                      </Dialog>
                    )}
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {selectedProduct ? (
                    <div className="space-y-3">
                      <div className="text-sm text-muted-foreground mb-3">
                        Producto: {selectedProduct.name}
                      </div>
                      
                      {selectedProduct.variants && selectedProduct.variants.length > 0 ? (
                        selectedProduct.variants.map(variant => (
                          <div key={variant.id} className="p-3 border rounded-lg glass">
                            <div className="flex items-center justify-between">
                              <div>
                                <div className="font-medium">
                                  {variant.name}: {variant.value}
                                </div>
                                <div className="text-sm text-muted-foreground">
                                  SKU: {variant.sku}
                                </div>
                              </div>
                              <div className="text-right">
                                <div className="font-medium">${variant.price}</div>
                                <div className="text-sm text-muted-foreground">
                                  Stock: {variant.stock}
                                </div>
                              </div>
                            </div>
                          </div>
                        ))
                      ) : (
                        <div className="text-center py-6">
                          <Ruler className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                          <p className="text-muted-foreground text-sm">
                            Este producto no tiene variantes
                          </p>
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="text-center py-8">
                      <Shirt className="w-12 h-12 mx-auto mb-3 text-muted-foreground" />
                      <p className="text-muted-foreground">
                        Selecciona un producto para gestionar sus variantes
                      </p>
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}
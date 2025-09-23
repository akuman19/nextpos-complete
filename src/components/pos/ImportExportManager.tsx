import React, { useState, useCallback } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Checkbox } from "@/components/ui/checkbox";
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
  Upload,
  Download,
  FileSpreadsheet,
  FileText,
  CheckCircle,
  AlertTriangle,
  X,
  File,
  Database,
  Filter,
  MapPin,
  Package,
  DollarSign
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { 
  Product, 
  Category, 
  ImportResult, 
  ImportError, 
  ImportWarning, 
  ExportOptions 
} from "@/types/inventory";

interface ImportExportProps {
  products: Product[];
  categories: Category[];
  onProductsImported: (products: Product[]) => void;
  onProductsExported: (options: ExportOptions) => void;
}

interface ImportPreview {
  headers: string[];
  rows: any[][];
  mappings: Record<string, string>;
  validRows: number;
  invalidRows: number;
  warnings: ImportWarning[];
  errors: ImportError[];
}

export function ImportExportManager({
  products,
  categories,
  onProductsImported,
  onProductsExported
}: ImportExportProps) {
  const [importDialog, setImportDialog] = useState(false);
  const [exportDialog, setExportDialog] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [importPreview, setImportPreview] = useState<ImportPreview | null>(null);
  const [importProgress, setImportProgress] = useState(0);
  const [isImporting, setIsImporting] = useState(false);
  const [importResult, setImportResult] = useState<ImportResult | null>(null);
  
  const [exportOptions, setExportOptions] = useState<ExportOptions>({
    format: 'csv',
    includeVariants: true,
    includeImages: false,
    includeStock: true,
    includeSuppliers: false,
    categoryIds: []
  });
  
  const { toast } = useToast();

  // Plantilla de CSV para importación
  const csvTemplate = `name,description,sku,barcode,price,cost,stock,minStock,categoryId,brand,weight,status
Producto Ejemplo,Descripción del producto,SKU-001,1234567890123,10.50,5.25,100,10,cat-001,Marca A,0.5,active
Producto 2,Otra descripción,SKU-002,9876543210987,25.00,12.50,50,5,cat-002,Marca B,1.2,active`;

  // Mapeo de campos
  const fieldMappings = {
    name: 'Nombre del Producto',
    description: 'Descripción',
    sku: 'SKU',
    barcode: 'Código de Barras',
    price: 'Precio',
    cost: 'Costo',
    stock: 'Stock',
    minStock: 'Stock Mínimo',
    categoryId: 'ID de Categoría',
    brand: 'Marca',
    weight: 'Peso',
    status: 'Estado'
  };

  // Procesar archivo seleccionado
  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    setSelectedFile(file);
    
    const reader = new FileReader();
    reader.onload = (e) => {
      const text = e.target?.result as string;
      if (file.type === 'text/csv' || file.name.endsWith('.csv')) {
        parseCSV(text);
      } else {
        toast({
          title: "Formato no soportado",
          description: "Solo se admiten archivos CSV por ahora",
          variant: "destructive"
        });
      }
    };
    reader.readAsText(file);
  }, []);

  // Parsear CSV
  const parseCSV = (csvText: string) => {
    const lines = csvText.split('\n').filter(line => line.trim());
    if (lines.length < 2) {
      toast({
        title: "Archivo inválido",
        description: "El archivo debe tener al menos una fila de encabezados y una fila de datos",
        variant: "destructive"
      });
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
    const rows = lines.slice(1).map(line => 
      line.split(',').map(cell => cell.trim().replace(/"/g, ''))
    );

    // Crear mapeo inicial basado en nombres similares
    const mappings: Record<string, string> = {};
    Object.keys(fieldMappings).forEach(field => {
      const headerIndex = headers.findIndex(h => 
        h.toLowerCase().includes(field.toLowerCase()) ||
        fieldMappings[field as keyof typeof fieldMappings].toLowerCase().includes(h.toLowerCase())
      );
      if (headerIndex !== -1) {
        mappings[field] = headers[headerIndex];
      }
    });

    // Validar datos
    const warnings: ImportWarning[] = [];
    const errors: ImportError[] = [];
    let validRows = 0;

    rows.forEach((row, index) => {
      const rowNumber = index + 2; // +2 porque empezamos desde la fila 2 (después de headers)
      
      // Validar campos requeridos
      const nameIndex = headers.indexOf(mappings.name || '');
      const skuIndex = headers.indexOf(mappings.sku || '');
      const priceIndex = headers.indexOf(mappings.price || '');
      
      if (nameIndex === -1 || !row[nameIndex]) {
        errors.push({
          row: rowNumber,
          field: 'name',
          value: row[nameIndex],
          message: 'El nombre del producto es requerido',
          code: 'REQUIRED_FIELD'
        });
      }
      
      if (skuIndex === -1 || !row[skuIndex]) {
        errors.push({
          row: rowNumber,
          field: 'sku',
          value: row[skuIndex],
          message: 'El SKU es requerido',
          code: 'REQUIRED_FIELD'
        });
      } else {
        // Verificar SKU duplicado
        const existingProduct = products.find(p => p.sku === row[skuIndex]);
        if (existingProduct) {
          warnings.push({
            row: rowNumber,
            field: 'sku',
            value: row[skuIndex],
            message: `SKU ya existe: ${existingProduct.name}`,
            code: 'DUPLICATE_SKU'
          });
        }
      }
      
      if (priceIndex === -1 || !row[priceIndex] || isNaN(parseFloat(row[priceIndex]))) {
        errors.push({
          row: rowNumber,
          field: 'price',
          value: row[priceIndex],
          message: 'El precio debe ser un número válido',
          code: 'INVALID_NUMBER'
        });
      }

      // Validar categoría
      const categoryIndex = headers.indexOf(mappings.categoryId || '');
      if (categoryIndex !== -1 && row[categoryIndex]) {
        const categoryExists = categories.find(c => c.id === row[categoryIndex]);
        if (!categoryExists) {
          warnings.push({
            row: rowNumber,
            field: 'categoryId',
            value: row[categoryIndex],
            message: 'Categoría no encontrada, se asignará categoría por defecto',
            code: 'CATEGORY_NOT_FOUND'
          });
        }
      }

      if (errors.filter(e => e.row === rowNumber).length === 0) {
        validRows++;
      }
    });

    setImportPreview({
      headers,
      rows,
      mappings,
      validRows,
      invalidRows: rows.length - validRows,
      warnings,
      errors
    });
  };

  // Procesar importación
  const processImport = async () => {
    if (!importPreview) return;

    setIsImporting(true);
    setImportProgress(0);

    const newProducts: Product[] = [];
    const { rows, headers, mappings } = importPreview;

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const rowNumber = i + 2;

      // Verificar si la fila tiene errores
      const hasErrors = importPreview.errors.some(error => error.row === rowNumber);
      if (hasErrors) {
        setImportProgress(((i + 1) / rows.length) * 100);
        continue;
      }

      try {
        const getFieldValue = (field: string, defaultValue: any = '') => {
          const headerIndex = headers.indexOf(mappings[field] || '');
          return headerIndex !== -1 ? row[headerIndex] || defaultValue : defaultValue;
        };

        const newProduct: Product = {
          id: `imp-${Date.now()}-${i}`,
          name: getFieldValue('name'),
          description: getFieldValue('description'),
          sku: getFieldValue('sku'),
          barcode: getFieldValue('barcode'),
          price: parseFloat(getFieldValue('price', '0')),
          cost: parseFloat(getFieldValue('cost', '0')),
          stock: parseInt(getFieldValue('stock', '0')),
          minStock: parseInt(getFieldValue('minStock', '0')),
          maxStock: undefined,
          reorderPoint: parseInt(getFieldValue('minStock', '0')),
          reorderQuantity: parseInt(getFieldValue('minStock', '0')) * 2,
          reservedStock: 0,
          availableStock: parseInt(getFieldValue('stock', '0')),
          categoryId: getFieldValue('categoryId', categories[0]?.id || 'default'),
          brand: getFieldValue('brand'),
          weight: parseFloat(getFieldValue('weight', '0')) || undefined,
          status: getFieldValue('status', 'active') as Product['status'],
          
          // Campos calculados
          profitMargin: 0,
          
          // Configuraciones por defecto
          trackStock: true,
          allowBackorder: false,
          taxable: true,
          isDigital: false,
          requiresShipping: true,
          hasVariants: false,
          variants: [],
          trackBatches: false,
          batches: [],
          
          // Arrays vacíos por defecto
          tags: [],
          images: [],
          searchKeywords: [],
          alternativeSuppliers: [],
          
          // Estados por defecto
          isVisible: true,
          isFeatured: false,
          allowReviews: true,
          
          // Estadísticas por defecto
          viewCount: 0,
          salesCount: 0,
          reviewCount: 0,
          
          // Fechas
          createdAt: new Date(),
          updatedAt: new Date()
        };

        // Calcular margen de ganancia
        if (newProduct.price > 0 && newProduct.cost >= 0) {
          newProduct.profitMargin = ((newProduct.price - newProduct.cost) / newProduct.price) * 100;
        }

        newProducts.push(newProduct);
      } catch (error) {
        console.error(`Error processing row ${rowNumber}:`, error);
      }

      setImportProgress(((i + 1) / rows.length) * 100);
      
      // Simular delay para mostrar progreso
      await new Promise(resolve => setTimeout(resolve, 10));
    }

    const result: ImportResult = {
      totalRows: rows.length,
      successCount: newProducts.length,
      errorCount: rows.length - newProducts.length,
      errors: importPreview.errors,
      warnings: importPreview.warnings,
      processedAt: new Date()
    };

    setImportResult(result);
    setIsImporting(false);

    if (newProducts.length > 0) {
      onProductsImported(newProducts);
      toast({
        title: "Importación completada",
        description: `${newProducts.length} productos importados exitosamente`
      });
    }
  };

  // Exportar productos
  const handleExport = () => {
    let exportData = [...products];

    // Filtrar por categorías si se especifica
    if (exportOptions.categoryIds && exportOptions.categoryIds.length > 0) {
      exportData = exportData.filter(p => exportOptions.categoryIds!.includes(p.categoryId));
    }

    // Preparar datos para exportación
    const exportFields = [
      'name', 'description', 'sku', 'barcode', 'price', 'cost', 
      'stock', 'minStock', 'categoryId', 'brand', 'weight', 'status'
    ];

    if (exportOptions.includeStock) {
      exportFields.push('reservedStock', 'availableStock');
    }

    if (exportOptions.includeSuppliers) {
      exportFields.push('supplierId');
    }

    const csvHeaders = exportFields.join(',');
    const csvRows = exportData.map(product => {
      return exportFields.map(field => {
        const value = product[field as keyof Product];
        return typeof value === 'string' && value.includes(',') ? `"${value}"` : value;
      }).join(',');
    });

    const csvContent = [csvHeaders, ...csvRows].join('\n');
    
    // Crear y descargar archivo
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `productos_${new Date().toISOString().split('T')[0]}.csv`;
    a.click();
    window.URL.revokeObjectURL(url);

    onProductsExported(exportOptions);
    setExportDialog(false);
    
    toast({
      title: "Exportación completada",
      description: `${exportData.length} productos exportados`
    });
  };

  const downloadTemplate = () => {
    const blob = new Blob([csvTemplate], { type: 'text/csv' });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'plantilla_productos.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Acciones principales */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Importación y Exportación</h2>
          <p className="text-muted-foreground">
            Gestiona tu inventario mediante archivos CSV
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={downloadTemplate} className="glass">
            <Download className="w-4 h-4 mr-2" />
            Plantilla CSV
          </Button>
          <Dialog open={exportDialog} onOpenChange={setExportDialog}>
            <DialogTrigger asChild>
              <Button variant="outline" className="glass">
                <Download className="w-4 h-4 mr-2" />
                Exportar
              </Button>
            </DialogTrigger>
          </Dialog>
          <Dialog open={importDialog} onOpenChange={setImportDialog}>
            <DialogTrigger asChild>
              <Button className="gradient-primary">
                <Upload className="w-4 h-4 mr-2" />
                Importar
              </Button>
            </DialogTrigger>
          </Dialog>
        </div>
      </div>

      {/* Estadísticas */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <Package className="w-4 h-4 text-blue-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{products.length}</div>
                <div className="text-sm text-muted-foreground">Total Productos</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <Database className="w-4 h-4 text-green-500" />
              </div>
              <div>
                <div className="font-bold text-lg">{categories.length}</div>
                <div className="text-sm text-muted-foreground">Categorías</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <DollarSign className="w-4 h-4 text-purple-500" />
              </div>
              <div>
                <div className="font-bold text-lg">
                  ${products.reduce((sum, p) => sum + (p.price * p.stock), 0).toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground">Valor Total</div>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="glass">
          <CardContent className="p-4">
            <div className="flex items-center">
              <div className="p-2 rounded-lg glass mr-3">
                <MapPin className="w-4 h-4 text-orange-500" />
              </div>
              <div>
                <div className="font-bold text-lg">
                  {products.reduce((sum, p) => sum + p.stock, 0).toLocaleString()}
                </div>
                <div className="text-sm text-muted-foreground">Unidades</div>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Dialog de Importación */}
      <DialogContent className="max-w-4xl glass">
        <DialogHeader>
          <DialogTitle>Importar Productos</DialogTitle>
          <DialogDescription>
            Sube un archivo CSV para importar productos en lote
          </DialogDescription>
        </DialogHeader>
        
        <Tabs defaultValue="upload" className="w-full">
          <TabsList>
            <TabsTrigger value="upload">Subir Archivo</TabsTrigger>
            {importPreview && <TabsTrigger value="preview">Vista Previa</TabsTrigger>}
            {importResult && <TabsTrigger value="result">Resultados</TabsTrigger>}
          </TabsList>

          <TabsContent value="upload" className="space-y-4">
            <div className="border-2 border-dashed border-muted-foreground/25 rounded-lg p-8 text-center">
              <Upload className="w-12 h-12 mx-auto mb-4 text-muted-foreground" />
              <div className="space-y-2">
                <h3 className="font-medium">Subir archivo CSV</h3>
                <p className="text-sm text-muted-foreground">
                  Selecciona un archivo CSV con la información de productos
                </p>
                <Input
                  type="file"
                  accept=".csv"
                  onChange={handleFileSelect}
                  className="max-w-sm mx-auto"
                />
              </div>
            </div>

            {selectedFile && (
              <Card className="glass">
                <CardContent className="p-4">
                  <div className="flex items-center space-x-3">
                    <FileSpreadsheet className="w-6 h-6 text-green-500" />
                    <div>
                      <div className="font-medium">{selectedFile.name}</div>
                      <div className="text-sm text-muted-foreground">
                        {(selectedFile.size / 1024).toFixed(1)} KB
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )}
          </TabsContent>

          {importPreview && (
            <TabsContent value="preview" className="space-y-4">
              <div className="grid gap-4 md:grid-cols-3">
                <Card className="glass">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <CheckCircle className="w-5 h-5 text-green-500 mr-2" />
                      <div>
                        <div className="font-bold text-lg text-green-500">{importPreview.validRows}</div>
                        <div className="text-sm text-muted-foreground">Filas Válidas</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <AlertTriangle className="w-5 h-5 text-orange-500 mr-2" />
                      <div>
                        <div className="font-bold text-lg text-orange-500">{importPreview.warnings.length}</div>
                        <div className="text-sm text-muted-foreground">Advertencias</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>

                <Card className="glass">
                  <CardContent className="p-4">
                    <div className="flex items-center">
                      <X className="w-5 h-5 text-red-500 mr-2" />
                      <div>
                        <div className="font-bold text-lg text-red-500">{importPreview.errors.length}</div>
                        <div className="text-sm text-muted-foreground">Errores</div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              </div>

              {importPreview.errors.length > 0 && (
                <Card className="glass border-red-500/20">
                  <CardHeader>
                    <CardTitle className="text-red-500">Errores Encontrados</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {importPreview.errors.slice(0, 10).map((error, index) => (
                        <Alert key={index} className="border-red-500/20">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>Fila {error.row}:</strong> {error.message}
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {importPreview.warnings.length > 0 && (
                <Card className="glass border-orange-500/20">
                  <CardHeader>
                    <CardTitle className="text-orange-500">Advertencias</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2 max-h-40 overflow-y-auto">
                      {importPreview.warnings.slice(0, 10).map((warning, index) => (
                        <Alert key={index} className="border-orange-500/20">
                          <AlertTriangle className="h-4 w-4" />
                          <AlertDescription>
                            <strong>Fila {warning.row}:</strong> {warning.message}
                          </AlertDescription>
                        </Alert>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setImportDialog(false)}>
                  Cancelar
                </Button>
                <Button
                  onClick={processImport}
                  disabled={importPreview.validRows === 0 || isImporting}
                  className="gradient-primary"
                >
                  {isImporting ? 'Importando...' : `Importar ${importPreview.validRows} productos`}
                </Button>
              </div>

              {isImporting && (
                <div className="space-y-2">
                  <div className="flex justify-between text-sm">
                    <span>Progreso de importación</span>
                    <span>{Math.round(importProgress)}%</span>
                  </div>
                  <Progress value={importProgress} />
                </div>
              )}
            </TabsContent>
          )}

          {importResult && (
            <TabsContent value="result" className="space-y-4">
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center text-green-500">
                    <CheckCircle className="w-5 h-5 mr-2" />
                    Importación Completada
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-2">
                    <div>
                      <div className="text-2xl font-bold text-green-500">{importResult.successCount}</div>
                      <div className="text-sm text-muted-foreground">Productos Importados</div>
                    </div>
                    <div>
                      <div className="text-2xl font-bold">{importResult.totalRows}</div>
                      <div className="text-sm text-muted-foreground">Total Procesadas</div>
                    </div>
                  </div>
                  
                  <div className="mt-4">
                    <Button
                      onClick={() => {
                        setImportDialog(false);
                        setImportPreview(null);
                        setImportResult(null);
                        setSelectedFile(null);
                      }}
                      className="gradient-primary"
                    >
                      Finalizar
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          )}
        </Tabs>
      </DialogContent>

      {/* Dialog de Exportación */}
      <DialogContent className="max-w-2xl glass">
        <DialogHeader>
          <DialogTitle>Exportar Productos</DialogTitle>
          <DialogDescription>
            Configura las opciones de exportación
          </DialogDescription>
        </DialogHeader>
        
        <div className="space-y-4">
          <div>
            <Label>Formato de Archivo</Label>
            <Select 
              value={exportOptions.format} 
              onValueChange={(value: 'csv' | 'xlsx' | 'json') => 
                setExportOptions({ ...exportOptions, format: value })
              }
            >
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="csv">CSV (Recomendado)</SelectItem>
                <SelectItem value="xlsx">Excel (XLSX)</SelectItem>
                <SelectItem value="json">JSON</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div>
            <Label>Categorías a Exportar</Label>
            <div className="grid grid-cols-2 gap-2 mt-2 max-h-40 overflow-y-auto">
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={exportOptions.categoryIds?.length === 0}
                  onCheckedChange={(checked) => {
                    if (checked) {
                      setExportOptions({ ...exportOptions, categoryIds: [] });
                    }
                  }}
                />
                <Label className="text-sm">Todas las categorías</Label>
              </div>
              {categories.map(category => (
                <div key={category.id} className="flex items-center space-x-2">
                  <Checkbox
                    checked={exportOptions.categoryIds?.includes(category.id) || false}
                    onCheckedChange={(checked) => {
                      const currentIds = exportOptions.categoryIds || [];
                      if (checked) {
                        setExportOptions({
                          ...exportOptions,
                          categoryIds: [...currentIds, category.id]
                        });
                      } else {
                        setExportOptions({
                          ...exportOptions,
                          categoryIds: currentIds.filter(id => id !== category.id)
                        });
                      }
                    }}
                  />
                  <Label className="text-sm">{category.name}</Label>
                </div>
              ))}
            </div>
          </div>

          <div className="space-y-3">
            <Label>Datos a Incluir</Label>
            <div className="grid grid-cols-2 gap-3">
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={exportOptions.includeVariants}
                  onCheckedChange={(checked) => 
                    setExportOptions({ ...exportOptions, includeVariants: checked === true })
                  }
                />
                <Label className="text-sm">Variantes de Productos</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={exportOptions.includeStock}
                  onCheckedChange={(checked) => 
                    setExportOptions({ ...exportOptions, includeStock: checked === true })
                  }
                />
                <Label className="text-sm">Información de Stock</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={exportOptions.includeImages}
                  onCheckedChange={(checked) => 
                    setExportOptions({ ...exportOptions, includeImages: checked === true })
                  }
                />
                <Label className="text-sm">URLs de Imágenes</Label>
              </div>
              
              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={exportOptions.includeSuppliers}
                  onCheckedChange={(checked) => 
                    setExportOptions({ ...exportOptions, includeSuppliers: checked === true })
                  }
                />
                <Label className="text-sm">Información de Proveedores</Label>
              </div>
            </div>
          </div>

          <div className="flex justify-end space-x-2">
            <Button variant="outline" onClick={() => setExportDialog(false)}>
              Cancelar
            </Button>
            <Button onClick={handleExport} className="gradient-primary">
              <Download className="w-4 h-4 mr-2" />
              Exportar {exportOptions.categoryIds?.length === 0 ? products.length : 
                products.filter(p => exportOptions.categoryIds?.includes(p.categoryId) || false).length} productos
            </Button>
          </div>
        </div>
      </DialogContent>
    </div>
  );
}
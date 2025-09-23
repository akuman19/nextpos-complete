import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { ReceiptTemplate, thermalPrinterService } from "@/services/thermalPrinter";
import {
  Settings,
  FileText,
  Eye,
  Save,
  Upload,
  Download,
  Printer,
  AlertCircle,
  Check,
  Building2,
  Receipt,
  Palette,
  Image as ImageIcon
} from "lucide-react";

interface ReceiptTemplateConfiguratorProps {
  template?: ReceiptTemplate;
  onSave?: (template: ReceiptTemplate) => void;
  onCancel?: () => void;
}

export function ReceiptTemplateConfigurator({ 
  template, 
  onSave, 
  onCancel 
}: ReceiptTemplateConfiguratorProps) {
  const { toast } = useToast();
  const [currentTemplate, setCurrentTemplate] = useState<ReceiptTemplate>(
    template || thermalPrinterService.getDefaultReceiptTemplate()
  );
  const [previewData, setPreviewData] = useState(getPreviewSaleData());
  const [errors, setErrors] = useState<string[]>([]);

  // Actualizar template
  const updateTemplate = (path: string, value: any) => {
    const keys = path.split('.');
    const updated = { ...currentTemplate };
    let current: any = updated;
    
    for (let i = 0; i < keys.length - 1; i++) {
      current = current[keys[i]];
    }
    
    current[keys[keys.length - 1]] = value;
    setCurrentTemplate(updated);
    
    // Validar template
    const validationErrors = thermalPrinterService.validateTemplate(updated);
    setErrors(validationErrors);
  };

  // Guardar template
  const handleSave = () => {
    const validationErrors = thermalPrinterService.validateTemplate(currentTemplate);
    if (validationErrors.length > 0) {
      setErrors(validationErrors);
      toast({
        title: "Errores de validación",
        description: "Por favor corrige los errores antes de guardar",
        variant: "destructive"
      });
      return;
    }

    if (onSave) {
      onSave(currentTemplate);
    }
    
    toast({
      title: "Plantilla guardada",
      description: "La configuración del recibo se ha guardado correctamente"
    });
  };

  // Cargar logo
  const handleLogoUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        const logoData = e.target?.result as string;
        updateTemplate('companyInfo.logo', logoData);
      };
      reader.readAsDataURL(file);
    }
  };

  // Exportar configuración
  const exportTemplate = () => {
    const dataStr = JSON.stringify(currentTemplate, null, 2);
    const dataBlob = new Blob([dataStr], { type: 'application/json' });
    const url = URL.createObjectURL(dataBlob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `receipt-template-${currentTemplate.name.toLowerCase().replace(/\s+/g, '-')}.json`;
    link.click();
    URL.revokeObjectURL(url);
  };

  // Importar configuración
  const handleImportTemplate = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        try {
          const importedTemplate = JSON.parse(e.target?.result as string);
          setCurrentTemplate(importedTemplate);
          toast({
            title: "Plantilla importada",
            description: "La configuración se ha cargado correctamente"
          });
        } catch (error) {
          toast({
            title: "Error al importar",
            description: "El archivo no tiene un formato válido",
            variant: "destructive"
          });
        }
      };
      reader.readAsText(file);
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Configurar Recibo</h2>
          <p className="text-muted-foreground">
            Personaliza el formato y contenido de tus recibos de venta
          </p>
        </div>
        <div className="flex space-x-2">
          <Button variant="outline" onClick={exportTemplate}>
            <Download className="w-4 h-4 mr-2" />
            Exportar
          </Button>
          <div className="relative">
            <input
              type="file"
              accept=".json"
              onChange={handleImportTemplate}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              aria-label="Importar plantilla de recibo"
            />
            <Button variant="outline">
              <Upload className="w-4 h-4 mr-2" />
              Importar
            </Button>
          </div>
        </div>
      </div>

      {/* Errores de validación */}
      {errors.length > 0 && (
        <Alert variant="destructive">
          <AlertCircle className="h-4 w-4" />
          <AlertDescription>
            <ul className="list-disc ml-4">
              {errors.map((error, index) => (
                <li key={index}>{error}</li>
              ))}
            </ul>
          </AlertDescription>
        </Alert>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Configuración */}
        <div className="space-y-6">
          <Tabs defaultValue="company" className="w-full">
            <TabsList className="grid w-full grid-cols-4">
              <TabsTrigger value="company">
                <Building2 className="w-4 h-4 mr-1" />
                Empresa
              </TabsTrigger>
              <TabsTrigger value="content">
                <FileText className="w-4 h-4 mr-1" />
                Contenido
              </TabsTrigger>
              <TabsTrigger value="format">
                <Palette className="w-4 h-4 mr-1" />
                Formato
              </TabsTrigger>
              <TabsTrigger value="footer">
                <Receipt className="w-4 h-4 mr-1" />
                Pie
              </TabsTrigger>
            </TabsList>

            {/* Información de la empresa */}
            <TabsContent value="company" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center">
                    <Building2 className="w-5 h-5 mr-2" />
                    Información de la Empresa
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="template-name">Nombre de la Plantilla</Label>
                    <Input
                      id="template-name"
                      value={currentTemplate.name}
                      onChange={(e) => updateTemplate('name', e.target.value)}
                      placeholder="Ej: Plantilla Principal"
                    />
                  </div>

                  <div>
                    <Label htmlFor="company-name">Nombre de la Empresa</Label>
                    <Input
                      id="company-name"
                      value={currentTemplate.companyInfo.name}
                      onChange={(e) => updateTemplate('companyInfo.name', e.target.value)}
                      placeholder="Mi Negocio S.A."
                    />
                  </div>

                  <div>
                    <Label htmlFor="company-address">Dirección</Label>
                    <Textarea
                      id="company-address"
                      value={currentTemplate.companyInfo.address}
                      onChange={(e) => updateTemplate('companyInfo.address', e.target.value)}
                      placeholder="Calle Principal #123, Colonia Centro"
                      rows={2}
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="company-phone">Teléfono</Label>
                      <Input
                        id="company-phone"
                        value={currentTemplate.companyInfo.phone}
                        onChange={(e) => updateTemplate('companyInfo.phone', e.target.value)}
                        placeholder="+1 234 567 8900"
                      />
                    </div>
                    <div>
                      <Label htmlFor="company-email">Email (Opcional)</Label>
                      <Input
                        id="company-email"
                        value={currentTemplate.companyInfo.email || ''}
                        onChange={(e) => updateTemplate('companyInfo.email', e.target.value)}
                        placeholder="info@minegocio.com"
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="company-taxid">RFC/NIT (Opcional)</Label>
                    <Input
                      id="company-taxid"
                      value={currentTemplate.companyInfo.taxId || ''}
                      onChange={(e) => updateTemplate('companyInfo.taxId', e.target.value)}
                      placeholder="RFC123456789"
                    />
                  </div>

                  <div>
                    <Label>Logo de la Empresa</Label>
                    <div className="mt-2 space-y-2">
                      <div className="flex items-center space-x-2">
                        <div className="relative">
                          <input
                            type="file"
                            accept="image/*"
                            onChange={handleLogoUpload}
                            className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                            aria-label="Seleccionar logo de la empresa"
                          />
                          <Button variant="outline" size="sm">
                            <ImageIcon className="w-4 h-4 mr-2" />
                            Seleccionar Logo
                          </Button>
                        </div>
                        {currentTemplate.companyInfo.logo && (
                          <Badge variant="secondary">Logo cargado</Badge>
                        )}
                      </div>
                      {currentTemplate.companyInfo.logo && (
                        <div className="w-24 h-24 border rounded-lg overflow-hidden">
                          <img
                            src={currentTemplate.companyInfo.logo}
                            alt="Logo"
                            className="w-full h-full object-contain"
                          />
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Contenido del recibo */}
            <TabsContent value="content" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Encabezado del Recibo</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-datetime">Mostrar Fecha y Hora</Label>
                    <Switch
                      id="show-datetime"
                      checked={currentTemplate.header.showDateTime}
                      onCheckedChange={(checked) => updateTemplate('header.showDateTime', checked)}
                    />
                  </div>

                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-receipt-number">Mostrar Número de Recibo</Label>
                    <Switch
                      id="show-receipt-number"
                      checked={currentTemplate.header.showReceiptNumber}
                      onCheckedChange={(checked) => updateTemplate('header.showReceiptNumber', checked)}
                    />
                  </div>

                  <div>
                    <Label htmlFor="custom-header-text">Texto Personalizado del Encabezado</Label>
                    <Input
                      id="custom-header-text"
                      value={currentTemplate.header.customText || ''}
                      onChange={(e) => updateTemplate('header.customText', e.target.value)}
                      placeholder="Ej: Bienvenido a nuestro negocio"
                    />
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle>Detalles de Productos</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-item-code">Código de Producto</Label>
                      <Switch
                        id="show-item-code"
                        checked={currentTemplate.body.showItemCode}
                        onCheckedChange={(checked) => updateTemplate('body.showItemCode', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-quantity">Cantidad</Label>
                      <Switch
                        id="show-quantity"
                        checked={currentTemplate.body.showQuantity}
                        onCheckedChange={(checked) => updateTemplate('body.showQuantity', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-unit-price">Precio Unitario</Label>
                      <Switch
                        id="show-unit-price"
                        checked={currentTemplate.body.showUnitPrice}
                        onCheckedChange={(checked) => updateTemplate('body.showUnitPrice', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-subtotal">Subtotal</Label>
                      <Switch
                        id="show-subtotal"
                        checked={currentTemplate.body.showSubtotal}
                        onCheckedChange={(checked) => updateTemplate('body.showSubtotal', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-discounts">Descuentos</Label>
                      <Switch
                        id="show-discounts"
                        checked={currentTemplate.body.showDiscounts}
                        onCheckedChange={(checked) => updateTemplate('body.showDiscounts', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-taxes">Impuestos</Label>
                      <Switch
                        id="show-taxes"
                        checked={currentTemplate.body.showTaxes}
                        onCheckedChange={(checked) => updateTemplate('body.showTaxes', checked)}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Formato */}
            <TabsContent value="format" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Configuración de Formato</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div>
                    <Label htmlFor="paper-width">Ancho del Papel (mm)</Label>
                    <Select
                      value={currentTemplate.formatting.paperWidth.toString()}
                      onValueChange={(value) => updateTemplate('formatting.paperWidth', parseInt(value))}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="58">58mm (pequeño)</SelectItem>
                        <SelectItem value="80">80mm (estándar)</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="font-size">Tamaño de Fuente</Label>
                    <Select
                      value={currentTemplate.formatting.fontSize}
                      onValueChange={(value) => updateTemplate('formatting.fontSize', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="small">Pequeña</SelectItem>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="large">Grande</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div>
                    <Label htmlFor="alignment">Alineación Principal</Label>
                    <Select
                      value={currentTemplate.formatting.alignment}
                      onValueChange={(value) => updateTemplate('formatting.alignment', value)}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="left">Izquierda</SelectItem>
                        <SelectItem value="center">Centro</SelectItem>
                        <SelectItem value="right">Derecha</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="cut-paper">Cortar Papel</Label>
                      <Switch
                        id="cut-paper"
                        checked={currentTemplate.formatting.cutPaper}
                        onCheckedChange={(checked) => updateTemplate('formatting.cutPaper', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="open-drawer">Abrir Cajón</Label>
                      <Switch
                        id="open-drawer"
                        checked={currentTemplate.formatting.openDrawer}
                        onCheckedChange={(checked) => updateTemplate('formatting.openDrawer', checked)}
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>
            </TabsContent>

            {/* Pie de página */}
            <TabsContent value="footer" className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle>Pie del Recibo</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-payment-method">Método de Pago</Label>
                      <Switch
                        id="show-payment-method"
                        checked={currentTemplate.footer.showPaymentMethod}
                        onCheckedChange={(checked) => updateTemplate('footer.showPaymentMethod', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-change">Cambio</Label>
                      <Switch
                        id="show-change"
                        checked={currentTemplate.footer.showChange}
                        onCheckedChange={(checked) => updateTemplate('footer.showChange', checked)}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-cashier">Cajero</Label>
                      <Switch
                        id="show-cashier"
                        checked={currentTemplate.footer.showCashier}
                        onCheckedChange={(checked) => updateTemplate('footer.showCashier', checked)}
                      />
                    </div>
                  </div>

                  <div>
                    <Label htmlFor="thank-you-message">Mensaje de Agradecimiento</Label>
                    <Input
                      id="thank-you-message"
                      value={currentTemplate.footer.thankYouMessage}
                      onChange={(e) => updateTemplate('footer.thankYouMessage', e.target.value)}
                      placeholder="¡Gracias por su preferencia!"
                    />
                  </div>

                  <div>
                    <Label htmlFor="custom-footer-text">Texto Personalizado del Pie</Label>
                    <Textarea
                      id="custom-footer-text"
                      value={currentTemplate.footer.customText || ''}
                      onChange={(e) => updateTemplate('footer.customText', e.target.value)}
                      placeholder="Ej: Conserve su recibo para cambios"
                      rows={2}
                    />
                  </div>
                </CardContent>
              </Card>
            </TabsContent>
          </Tabs>
        </div>

        {/* Vista previa */}
        <div className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center">
                <Eye className="w-5 h-5 mr-2" />
                Vista Previa del Recibo
              </CardTitle>
              <CardDescription>
                Así se verá tu recibo con la configuración actual
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="bg-white text-black p-4 rounded-lg border font-mono text-xs overflow-x-auto">
                <ReceiptPreview template={currentTemplate} saleData={previewData} />
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Botones de acción */}
      <div className="flex justify-end space-x-2 pt-6 border-t">
        {onCancel && (
          <Button variant="outline" onClick={onCancel}>
            Cancelar
          </Button>
        )}
        <Button onClick={handleSave} disabled={errors.length > 0}>
          <Save className="w-4 h-4 mr-2" />
          Guardar Plantilla
        </Button>
      </div>
    </div>
  );
}

// Componente para mostrar vista previa del recibo
function ReceiptPreview({ template, saleData }: { template: ReceiptTemplate; saleData: any }) {
  const lines = [];

  // Header de empresa
  if (template.companyInfo.logo) {
    lines.push('[LOGO]');
  }
  lines.push(template.companyInfo.name.toUpperCase());
  lines.push(template.companyInfo.address);
  lines.push(`Tel: ${template.companyInfo.phone}`);
  if (template.companyInfo.email) {
    lines.push(`Email: ${template.companyInfo.email}`);
  }
  if (template.companyInfo.taxId) {
    lines.push(`RFC/NIT: ${template.companyInfo.taxId}`);
  }
  lines.push(''.padEnd(32, '='));

  // Header del recibo
  if (template.header.showReceiptNumber) {
    lines.push(`Recibo #: ${saleData.receiptNumber}`);
  }
  if (template.header.showDateTime) {
    lines.push(`Fecha: ${saleData.date.toLocaleDateString()}`);
    lines.push(`Hora: ${saleData.date.toLocaleTimeString()}`);
  }
  lines.push(`Cajero: ${saleData.cashier}`);
  if (template.header.customText) {
    lines.push(template.header.customText);
  }
  lines.push(''.padEnd(32, '='));

  // Items
  lines.push('CANT  DESCRIPCION         PRECIO    TOTAL');
  lines.push(''.padEnd(32, '-'));
  saleData.items.forEach((item: any) => {
    const qty = item.quantity.toString().padEnd(4);
    const desc = item.name.substring(0, 18).padEnd(18);
    const price = `$${item.unitPrice.toFixed(2)}`.padStart(8);
    const total = `$${item.subtotal.toFixed(2)}`.padStart(8);
    lines.push(`${qty} ${desc} ${price} ${total}`);
  });
  lines.push(''.padEnd(32, '-'));

  // Totales
  if (saleData.totals.discount > 0 && template.body.showDiscounts) {
    lines.push(`Descuento: -$${saleData.totals.discount.toFixed(2)}`.padStart(32));
  }
  if (saleData.totals.tax > 0 && template.body.showTaxes) {
    lines.push(`Impuestos: $${saleData.totals.tax.toFixed(2)}`.padStart(32));
  }
  lines.push(`TOTAL: $${saleData.totals.total.toFixed(2)}`.padStart(32));
  lines.push(''.padEnd(32, '='));

  // Footer
  if (template.footer.showPaymentMethod) {
    lines.push(`Método: ${saleData.payment.method}`);
    lines.push(`Pagado: $${saleData.payment.amount.toFixed(2)}`);
    if (saleData.payment.change > 0 && template.footer.showChange) {
      lines.push(`Cambio: $${saleData.payment.change.toFixed(2)}`);
    }
  }
  lines.push(''.padEnd(32, '='));
  if (template.footer.thankYouMessage) {
    lines.push(template.footer.thankYouMessage);
  }
  if (template.footer.customText) {
    lines.push(template.footer.customText);
  }

  return (
    <div className="whitespace-pre-line">
      {lines.join('\n')}
    </div>
  );
}

// Datos de ejemplo para la vista previa
function getPreviewSaleData() {
  return {
    id: 'preview',
    receiptNumber: 'R-001234',
    date: new Date(),
    cashier: 'Juan Pérez',
    customer: {
      name: 'Cliente Ejemplo',
      taxId: 'RFC123456789'
    },
    items: [
      {
        code: 'PROD001',
        name: 'Producto de Ejemplo',
        quantity: 2,
        unitPrice: 15.50,
        discount: 0,
        tax: 4.96,
        subtotal: 31.00
      },
      {
        code: 'PROD002',
        name: 'Otro Producto',
        quantity: 1,
        unitPrice: 25.00,
        discount: 2.50,
        tax: 3.60,
        subtotal: 22.50
      }
    ],
    totals: {
      subtotal: 53.50,
      discount: 2.50,
      tax: 8.56,
      total: 59.56
    },
    payment: {
      method: 'Efectivo',
      amount: 60.00,
      change: 0.44
    }
  };
}
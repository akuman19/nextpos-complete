import React, { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { thermalPrinterService, ReceiptTemplate, SaleData } from "@/services/thermalPrinter";
import { ReceiptTemplateConfigurator } from "./ReceiptTemplateConfigurator";
import { PrinterConfigurationModule } from "./PrinterConfigurationModule";
import {
  Eye,
  Settings,
  Printer,
  FileText,
  Play,
  Download,
  Upload
} from "lucide-react";

export function PrintingManagementModule() {
  const { toast } = useToast();
  const [currentTemplate, setCurrentTemplate] = useState<ReceiptTemplate>(
    thermalPrinterService.getDefaultReceiptTemplate()
  );
  const [isTemplateDialogOpen, setIsTemplateDialogOpen] = useState(false);
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false);
  const [isTesting, setIsTesting] = useState(false);

  // Datos de ejemplo para vista previa
  const getPreviewData = (): SaleData => ({
    id: 'PREVIEW-001',
    receiptNumber: 'R-000123',
    date: new Date(),
    cashier: 'Juan Pérez',
    customer: {
      name: 'Cliente Ejemplo',
      taxId: 'RFC123456789',
      address: 'Calle Principal #123'
    },
    items: [
      {
        code: 'PROD001',
        name: 'Producto de Ejemplo 1',
        quantity: 2,
        unitPrice: 25.50,
        discount: 1.00,
        tax: 8.16,
        subtotal: 50.00
      },
      {
        code: 'PROD002',
        name: 'Producto de Ejemplo 2',
        quantity: 1,
        unitPrice: 15.00,
        discount: 0,
        tax: 2.40,
        subtotal: 15.00
      }
    ],
    totals: {
      subtotal: 65.00,
      discount: 1.00,
      tax: 10.56,
      total: 74.56
    },
    payment: {
      method: 'Efectivo',
      amount: 80.00,
      change: 5.44
    }
  });

  // Probar impresión con datos de ejemplo
  const handleTestPrint = async () => {
    const activePrinter = thermalPrinterService.getActivePrinter();
    if (!activePrinter) {
      toast({
        title: "Sin impresora configurada",
        description: "Configure una impresora antes de realizar pruebas",
        variant: "destructive"
      });
      return;
    }

    setIsTesting(true);
    try {
      const success = await thermalPrinterService.printReceipt(getPreviewData(), currentTemplate);
      if (success) {
        toast({
          title: "Prueba exitosa",
          description: "El recibo de prueba se ha enviado a la impresora"
        });
      } else {
        toast({
          title: "Error en la prueba",
          description: "No se pudo imprimir el recibo de prueba",
          variant: "destructive"
        });
      }
    } catch (error) {
      toast({
        title: "Error de impresión",
        description: "Ocurrió un error al intentar imprimir",
        variant: "destructive"
      });
    } finally {
      setIsTesting(false);
    }
  };

  // Guardar plantilla personalizada
  const handleSaveTemplate = (template: ReceiptTemplate) => {
    setCurrentTemplate(template);
    setIsTemplateDialogOpen(false);
    toast({
      title: "Plantilla guardada",
      description: "La configuración del recibo se ha actualizado"
    });
  };

  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Gestión de Impresión</h1>
          <p className="text-muted-foreground">
            Configure impresoras, plantillas de recibo y opciones de impresión
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Dialog open={isPreviewDialogOpen} onOpenChange={setIsPreviewDialogOpen}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Eye className="w-4 h-4 mr-2" />
                Vista Previa
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl">
              <DialogHeader>
                <DialogTitle>Vista Previa del Recibo</DialogTitle>
                <DialogDescription>
                  Previsualización de cómo se verá el recibo con la configuración actual
                </DialogDescription>
              </DialogHeader>
              <div className="bg-white text-black p-6 rounded-lg border font-mono text-sm max-h-96 overflow-y-auto">
                <ReceiptPreview template={currentTemplate} saleData={getPreviewData()} />
              </div>
              <div className="flex justify-end space-x-2">
                <Button variant="outline" onClick={() => setIsPreviewDialogOpen(false)}>
                  Cerrar
                </Button>
                <Button onClick={handleTestPrint} disabled={isTesting}>
                  <Printer className="w-4 h-4 mr-2" />
                  {isTesting ? 'Imprimiendo...' : 'Imprimir Prueba'}
                </Button>
              </div>
            </DialogContent>
          </Dialog>

          <Button onClick={handleTestPrint} disabled={isTesting}>
            <Play className="w-4 h-4 mr-2" />
            {isTesting ? 'Probando...' : 'Probar Impresión'}
          </Button>
        </div>
      </div>

      {/* Estado actual */}
      <div className="grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Impresora Activa</CardTitle>
            <Printer className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {(() => {
              const activePrinter = thermalPrinterService.getActivePrinter();
              return activePrinter ? (
                <div>
                  <div className="text-lg font-bold">{activePrinter.name}</div>
                  <p className="text-xs text-muted-foreground">
                    {activePrinter.type.toUpperCase()} • {activePrinter.paperWidth}mm
                  </p>
                  <Badge variant="secondary" className="mt-1">Conectada</Badge>
                </div>
              ) : (
                <div>
                  <div className="text-lg font-bold text-muted-foreground">Sin configurar</div>
                  <p className="text-xs text-muted-foreground">No hay impresora activa</p>
                  <Badge variant="destructive" className="mt-1">Desconectada</Badge>
                </div>
              );
            })()}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Plantilla Actual</CardTitle>
            <FileText className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-lg font-bold">{currentTemplate.name}</div>
            <p className="text-xs text-muted-foreground">
              Papel {currentTemplate.formatting.paperWidth}mm • {currentTemplate.formatting.fontSize}
            </p>
            <Badge variant="secondary" className="mt-1">Configurada</Badge>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Estado del Sistema</CardTitle>
            <Settings className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            {(() => {
              const activePrinter = thermalPrinterService.getActivePrinter();
              const isReady = activePrinter && currentTemplate;
              return (
                <div>
                  <div className={`text-lg font-bold ${isReady ? 'text-green-600' : 'text-red-600'}`}>
                    {isReady ? 'Listo' : 'Requiere configuración'}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {isReady ? 'Sistema de impresión configurado' : 'Configure impresora y plantilla'}
                  </p>
                  <Badge variant={isReady ? 'default' : 'destructive'} className="mt-1">
                    {isReady ? 'Operativo' : 'Pendiente'}
                  </Badge>
                </div>
              );
            })()}
          </CardContent>
        </Card>
      </div>

      {/* Tabs principales */}
      <Tabs defaultValue="printers" className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="printers">
            <Printer className="w-4 h-4 mr-2" />
            Impresoras
          </TabsTrigger>
          <TabsTrigger value="templates">
            <FileText className="w-4 h-4 mr-2" />
            Plantillas
          </TabsTrigger>
          <TabsTrigger value="testing">
            <Play className="w-4 h-4 mr-2" />
            Pruebas
          </TabsTrigger>
        </TabsList>

        {/* Configuración de Impresoras */}
        <TabsContent value="printers">
          <PrinterConfigurationModule />
        </TabsContent>

        {/* Configuración de Plantillas */}
        <TabsContent value="templates">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Configuración de Plantillas</CardTitle>
                  <CardDescription>
                    Personaliza el formato y contenido de los recibos
                  </CardDescription>
                </div>
                <Dialog open={isTemplateDialogOpen} onOpenChange={setIsTemplateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button>
                      <Settings className="w-4 h-4 mr-2" />
                      Editar Plantilla
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-6xl max-h-[90vh] overflow-hidden">
                    <DialogHeader>
                      <DialogTitle>Configurar Plantilla de Recibo</DialogTitle>
                      <DialogDescription>
                        Personaliza todos los aspectos del recibo
                      </DialogDescription>
                    </DialogHeader>
                    <div className="overflow-y-auto max-h-[70vh]">
                      <ReceiptTemplateConfigurator
                        template={currentTemplate}
                        onSave={handleSaveTemplate}
                        onCancel={() => setIsTemplateDialogOpen(false)}
                      />
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid gap-4 md:grid-cols-2">
                <div className="space-y-3">
                  <h3 className="font-medium">Información de la Empresa</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Nombre:</span>
                      <span className="font-medium">{currentTemplate.companyInfo.name}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Teléfono:</span>
                      <span className="font-medium">{currentTemplate.companyInfo.phone}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Email:</span>
                      <span className="font-medium">{currentTemplate.companyInfo.email || 'No configurado'}</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-medium">Configuración de Formato</h3>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span>Ancho del papel:</span>
                      <span className="font-medium">{currentTemplate.formatting.paperWidth}mm</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Tamaño de fuente:</span>
                      <span className="font-medium capitalize">{currentTemplate.formatting.fontSize}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Cortar papel:</span>
                      <Badge variant={currentTemplate.formatting.cutPaper ? 'default' : 'secondary'}>
                        {currentTemplate.formatting.cutPaper ? 'Sí' : 'No'}
                      </Badge>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-4 border-t">
                <h3 className="font-medium mb-3">Vista Previa Rápida</h3>
                <div className="bg-gray-50 p-4 rounded-lg border text-xs font-mono max-h-48 overflow-y-auto">
                  <ReceiptPreview template={currentTemplate} saleData={getPreviewData()} />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Pruebas de Impresión */}
        <TabsContent value="testing">
          <Card>
            <CardHeader>
              <CardTitle>Pruebas de Impresión</CardTitle>
              <CardDescription>
                Realiza pruebas de impresión para verificar la configuración
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4 md:grid-cols-2">
                <Card className="p-4">
                  <h3 className="font-medium mb-3">Prueba Simple</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Imprime un recibo de prueba básico para verificar conectividad
                  </p>
                  <Button onClick={handleTestPrint} disabled={isTesting} className="w-full">
                    <Play className="w-4 h-4 mr-2" />
                    {isTesting ? 'Imprimiendo...' : 'Imprimir Prueba'}
                  </Button>
                </Card>

                <Card className="p-4">
                  <h3 className="font-medium mb-3">Vista Previa</h3>
                  <p className="text-sm text-muted-foreground mb-4">
                    Visualiza cómo se verá el recibo antes de imprimir
                  </p>
                  <Button 
                    variant="outline" 
                    onClick={() => setIsPreviewDialogOpen(true)}
                    className="w-full"
                  >
                    <Eye className="w-4 h-4 mr-2" />
                    Ver Vista Previa
                  </Button>
                </Card>
              </div>

              <div className="pt-4 border-t">
                <h3 className="font-medium mb-3">Historial de Pruebas</h3>
                <div className="space-y-2">
                  <div className="flex items-center justify-between p-3 border rounded-lg">
                    <div>
                      <div className="font-medium">Última prueba</div>
                      <div className="text-sm text-muted-foreground">
                        {new Date().toLocaleString()}
                      </div>
                    </div>
                    <Badge variant="secondary">Completada</Badge>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Componente para mostrar vista previa del recibo
function ReceiptPreview({ template, saleData }: { template: ReceiptTemplate; saleData: SaleData }) {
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
  lines.push(''.padEnd(template.formatting.paperWidth === 58 ? 32 : 48, '='));

  // Header del recibo
  if (template.header.showReceiptNumber) {
    lines.push(`Recibo #: ${saleData.receiptNumber}`);
  }
  if (template.header.showDateTime) {
    lines.push(`Fecha: ${saleData.date.toLocaleDateString()}`);
    lines.push(`Hora: ${saleData.date.toLocaleTimeString()}`);
  }
  lines.push(`Cajero: ${saleData.cashier}`);
  if (saleData.customer) {
    lines.push(`Cliente: ${saleData.customer.name}`);
    if (saleData.customer.taxId) {
      lines.push(`RFC/NIT: ${saleData.customer.taxId}`);
    }
  }
  if (template.header.customText) {
    lines.push(template.header.customText);
  }
  lines.push(''.padEnd(template.formatting.paperWidth === 58 ? 32 : 48, '='));

  // Items
  const width = template.formatting.paperWidth === 58 ? 32 : 48;
  lines.push('CANT  DESCRIPCION         PRECIO    TOTAL');
  lines.push(''.padEnd(width, '-'));
  
  saleData.items.forEach(item => {
    const qty = item.quantity.toString().padEnd(4);
    const maxDescLength = width - 20;
    const desc = item.name.substring(0, maxDescLength).padEnd(maxDescLength);
    const price = `$${item.unitPrice.toFixed(2)}`.padStart(8);
    const total = `$${item.subtotal.toFixed(2)}`.padStart(8);
    lines.push(`${qty} ${desc} ${price} ${total}`);
  });
  
  lines.push(''.padEnd(width, '-'));

  // Totales
  if (saleData.totals.discount > 0 && template.body.showDiscounts) {
    lines.push(`Descuento: -$${saleData.totals.discount.toFixed(2)}`.padStart(width));
  }
  if (saleData.totals.tax > 0 && template.body.showTaxes) {
    lines.push(`Impuestos: $${saleData.totals.tax.toFixed(2)}`.padStart(width));
  }
  lines.push(`TOTAL: $${saleData.totals.total.toFixed(2)}`.padStart(width));
  lines.push(''.padEnd(width, '='));

  // Footer
  if (template.footer.showPaymentMethod) {
    lines.push(`Método: ${saleData.payment.method}`);
    lines.push(`Pagado: $${saleData.payment.amount.toFixed(2)}`);
    if (saleData.payment.change > 0 && template.footer.showChange) {
      lines.push(`Cambio: $${saleData.payment.change.toFixed(2)}`);
    }
  }
  lines.push(''.padEnd(width, '='));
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
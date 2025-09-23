import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { ReceiptTemplate, thermalPrinterService, SaleData } from "@/services/thermalPrinter";
import {
  FileText,
  Plus,
  Eye,
  Save,
  Copy,
  Trash2,
  Settings,
  Image,
  AlertCircle,
  CheckCircle
} from "lucide-react";

export function ReceiptTemplateEditor() {
  const { toast } = useToast();
  const [templates, setTemplates] = useState<ReceiptTemplate[]>([]);
  const [activeTemplate, setActiveTemplate] = useState<ReceiptTemplate>(
    thermalPrinterService.getDefaultReceiptTemplate()
  );
  const [isEditing, setIsEditing] = useState(false);
  const [previewData, setPreviewData] = useState<SaleData | null>(null);
  const [showPreview, setShowPreview] = useState(false);

  useEffect(() => {
    loadTemplates();
    generatePreviewData();
  }, []);

  const loadTemplates = () => {
    // En un entorno real, cargarías desde localStorage o API
    const saved = localStorage.getItem('receiptTemplates');
    if (saved) {
      try {
        setTemplates(JSON.parse(saved));
      } catch (error) {
        console.error('Error loading templates:', error);
      }
    }
  };

  const saveTemplates = (updatedTemplates: ReceiptTemplate[]) => {
    localStorage.setItem('receiptTemplates', JSON.stringify(updatedTemplates));
    setTemplates(updatedTemplates);
  };

  const generatePreviewData = (): SaleData => {
    const sampleData: SaleData = {
      id: 'preview-001',
      receiptNumber: 'REC-2024-001',
      date: new Date(),
      cashier: 'María González',
      customer: {
        name: 'Juan Pérez',
        taxId: 'RFC123456789',
        address: 'Av. Principal 123, Col. Centro'
      },
      items: [
        {
          code: 'CAF-AME-GRA',
          name: 'Café Americano Grande',
          quantity: 2,
          unitPrice: 4.50,
          discount: 0,
          tax: 1.44,
          subtotal: 9.00
        },
        {
          code: 'PAN-CRO-MAN',
          name: 'Croissant de Mantequilla',
          quantity: 1,
          unitPrice: 3.00,
          discount: 0.30,
          tax: 0.43,
          subtotal: 2.70
        },
        {
          code: 'COM-SAN-CLU',
          name: 'Sandwich Club Premium',
          quantity: 1,
          unitPrice: 12.50,
          discount: 1.25,
          tax: 1.80,
          subtotal: 11.25
        }
      ],
      totals: {
        subtotal: 22.95,
        discount: 1.55,
        tax: 3.67,
        total: 25.07
      },
      payment: {
        method: 'Efectivo',
        amount: 30.00,
        change: 4.93
      }
    };
    setPreviewData(sampleData);
    return sampleData;
  };

  const handleSaveTemplate = () => {
    const errors = thermalPrinterService.validateTemplate(activeTemplate);
    if (errors.length > 0) {
      toast({
        title: "Error de validación",
        description: errors.join(', '),
        variant: "destructive"
      });
      return;
    }

    const updatedTemplates = [...templates];
    const existingIndex = updatedTemplates.findIndex(t => t.id === activeTemplate.id);
    
    if (existingIndex >= 0) {
      updatedTemplates[existingIndex] = activeTemplate;
    } else {
      updatedTemplates.push({
        ...activeTemplate,
        id: `template-${Date.now()}`
      });
    }

    saveTemplates(updatedTemplates);
    setIsEditing(false);
    
    toast({
      title: "Plantilla guardada",
      description: `La plantilla "${activeTemplate.name}" se ha guardado correctamente`
    });
  };

  const handleDeleteTemplate = (templateId: string) => {
    const updatedTemplates = templates.filter(t => t.id !== templateId);
    saveTemplates(updatedTemplates);
    
    toast({
      title: "Plantilla eliminada",
      description: "La plantilla se ha eliminado correctamente"
    });
  };

  const handleDuplicateTemplate = (template: ReceiptTemplate) => {
    const newTemplate = {
      ...template,
      id: `template-${Date.now()}`,
      name: `${template.name} (Copia)`
    };
    
    const updatedTemplates = [...templates, newTemplate];
    saveTemplates(updatedTemplates);
    
    toast({
      title: "Plantilla duplicada",
      description: `Se ha creado una copia de "${template.name}"`
    });
  };

  const updateTemplate = (path: string, value: any) => {
    const keys = path.split('.');
    const updated = { ...activeTemplate };
    let current: any = updated;
    
    for (let i = 0; i < keys.length - 1; i++) {
      if (!current[keys[i]]) current[keys[i]] = {};
      current = current[keys[i]];
    }
    
    current[keys[keys.length - 1]] = value;
    setActiveTemplate(updated);
  };

  const generatePreview = () => {
    if (!previewData) return;
    
    const commands = thermalPrinterService.generateReceiptCommands(previewData, activeTemplate);
    return commands;
  };

  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Editor de Plantillas de Recibo</h1>
          <p className="text-muted-foreground">
            Diseña y personaliza las plantillas de impresión para recibos
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Dialog open={showPreview} onOpenChange={setShowPreview}>
            <DialogTrigger asChild>
              <Button variant="outline">
                <Eye className="w-4 h-4 mr-2" />
                Vista Previa
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Vista Previa del Recibo</DialogTitle>
              </DialogHeader>
              <div className="bg-white border p-4 font-mono text-xs whitespace-pre-wrap max-h-96 overflow-y-auto">
                {generatePreview()}
              </div>
            </DialogContent>
          </Dialog>
          
          <Button onClick={handleSaveTemplate} disabled={!isEditing}>
            <Save className="w-4 h-4 mr-2" />
            Guardar Plantilla
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Lista de Plantillas */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center">
              <FileText className="w-5 h-5 mr-2" />
              Plantillas Guardadas
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {/* Plantilla por defecto */}
            <div 
              className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                activeTemplate.id === 'default' ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
              }`}
              onClick={() => {
                setActiveTemplate(thermalPrinterService.getDefaultReceiptTemplate());
                setIsEditing(false);
              }}
            >
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium">Plantilla Predeterminada</div>
                  <div className="text-sm text-muted-foreground">Configuración estándar</div>
                </div>
                {activeTemplate.id === 'default' && (
                  <CheckCircle className="w-4 h-4 text-blue-500" />
                )}
              </div>
            </div>

            {/* Plantillas personalizadas */}
            {templates.map((template) => (
              <div
                key={template.id}
                className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                  activeTemplate.id === template.id ? 'border-blue-500 bg-blue-50' : 'hover:bg-gray-50'
                }`}
                onClick={() => {
                  setActiveTemplate(template);
                  setIsEditing(false);
                }}
              >
                <div className="flex items-center justify-between">
                  <div>
                    <div className="font-medium">{template.name}</div>
                    <div className="text-sm text-muted-foreground">
                      {template.formatting.paperWidth}mm • {template.formatting.fontSize}
                    </div>
                  </div>
                  <div className="flex items-center space-x-1">
                    {activeTemplate.id === template.id && (
                      <CheckCircle className="w-4 h-4 text-blue-500" />
                    )}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDuplicateTemplate(template);
                      }}
                    >
                      <Copy className="w-3 h-3" />
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDeleteTemplate(template.id);
                      }}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              </div>
            ))}

            <Button
              variant="outline"
              className="w-full"
              onClick={() => {
                const newTemplate = {
                  ...thermalPrinterService.getDefaultReceiptTemplate(),
                  id: `template-${Date.now()}`,
                  name: 'Nueva Plantilla'
                };
                setActiveTemplate(newTemplate);
                setIsEditing(true);
              }}
            >
              <Plus className="w-4 h-4 mr-2" />
              Nueva Plantilla
            </Button>
          </CardContent>
        </Card>

        {/* Editor de Plantilla */}
        <div className="lg:col-span-2 space-y-6">
          {/* Configuración General */}
          <Card>
            <CardHeader>
              <CardTitle>Configuración General</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="template-name">Nombre de la Plantilla</Label>
                  <Input
                    id="template-name"
                    value={activeTemplate.name}
                    onChange={(e) => {
                      updateTemplate('name', e.target.value);
                      setIsEditing(true);
                    }}
                    placeholder="Ej: Plantilla Principal"
                  />
                </div>
                <div>
                  <Label htmlFor="paper-width">Ancho del Papel</Label>
                  <Select
                    value={activeTemplate.formatting.paperWidth.toString()}
                    onValueChange={(value) => {
                      updateTemplate('formatting.paperWidth', parseInt(value));
                      setIsEditing(true);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="58">58mm</SelectItem>
                      <SelectItem value="80">80mm</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Información de la Empresa */}
          <Card>
            <CardHeader>
              <CardTitle>Información de la Empresa</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <Label htmlFor="company-name">Nombre de la Empresa</Label>
                <Input
                  id="company-name"
                  value={activeTemplate.companyInfo.name}
                  onChange={(e) => {
                    updateTemplate('companyInfo.name', e.target.value);
                    setIsEditing(true);
                  }}
                />
              </div>
              <div>
                <Label htmlFor="company-address">Dirección</Label>
                <Textarea
                  id="company-address"
                  value={activeTemplate.companyInfo.address}
                  onChange={(e) => {
                    updateTemplate('companyInfo.address', e.target.value);
                    setIsEditing(true);
                  }}
                  rows={2}
                />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="company-phone">Teléfono</Label>
                  <Input
                    id="company-phone"
                    value={activeTemplate.companyInfo.phone}
                    onChange={(e) => {
                      updateTemplate('companyInfo.phone', e.target.value);
                      setIsEditing(true);
                    }}
                  />
                </div>
                <div>
                  <Label htmlFor="company-email">Email</Label>
                  <Input
                    id="company-email"
                    value={activeTemplate.companyInfo.email || ''}
                    onChange={(e) => {
                      updateTemplate('companyInfo.email', e.target.value);
                      setIsEditing(true);
                    }}
                  />
                </div>
              </div>
              <div>
                <Label htmlFor="company-taxid">RFC/NIT</Label>
                <Input
                  id="company-taxid"
                  value={activeTemplate.companyInfo.taxId || ''}
                  onChange={(e) => {
                    updateTemplate('companyInfo.taxId', e.target.value);
                    setIsEditing(true);
                  }}
                />
              </div>
            </CardContent>
          </Card>

          {/* Configuración de Elementos */}
          <Card>
            <CardHeader>
              <CardTitle>Elementos del Recibo</CardTitle>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Header */}
              <div>
                <h4 className="font-medium mb-3">Encabezado</h4>
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-datetime">Mostrar fecha y hora</Label>
                    <Switch
                      id="show-datetime"
                      checked={activeTemplate.header.showDateTime}
                      onCheckedChange={(checked) => {
                        updateTemplate('header.showDateTime', checked);
                        setIsEditing(true);
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-receipt-number">Mostrar número de recibo</Label>
                    <Switch
                      id="show-receipt-number"
                      checked={activeTemplate.header.showReceiptNumber}
                      onCheckedChange={(checked) => {
                        updateTemplate('header.showReceiptNumber', checked);
                        setIsEditing(true);
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="custom-header">Texto personalizado</Label>
                    <Input
                      id="custom-header"
                      value={activeTemplate.header.customText || ''}
                      onChange={(e) => {
                        updateTemplate('header.customText', e.target.value);
                        setIsEditing(true);
                      }}
                      placeholder="Texto adicional en el encabezado"
                    />
                  </div>
                </div>
              </div>

              {/* Body */}
              <div>
                <h4 className="font-medium mb-3">Cuerpo del Recibo</h4>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-item-code">Mostrar códigos</Label>
                    <Switch
                      id="show-item-code"
                      checked={activeTemplate.body.showItemCode}
                      onCheckedChange={(checked) => {
                        updateTemplate('body.showItemCode', checked);
                        setIsEditing(true);
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-discounts">Mostrar descuentos</Label>
                    <Switch
                      id="show-discounts"
                      checked={activeTemplate.body.showDiscounts}
                      onCheckedChange={(checked) => {
                        updateTemplate('body.showDiscounts', checked);
                        setIsEditing(true);
                      }}
                    />
                  </div>
                  <div className="flex items-center justify-between">
                    <Label htmlFor="show-taxes">Mostrar impuestos</Label>
                    <Switch
                      id="show-taxes"
                      checked={activeTemplate.body.showTaxes}
                      onCheckedChange={(checked) => {
                        updateTemplate('body.showTaxes', checked);
                        setIsEditing(true);
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* Footer */}
              <div>
                <h4 className="font-medium mb-3">Pie del Recibo</h4>
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-3">
                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-payment-method">Método de pago</Label>
                      <Switch
                        id="show-payment-method"
                        checked={activeTemplate.footer.showPaymentMethod}
                        onCheckedChange={(checked) => {
                          updateTemplate('footer.showPaymentMethod', checked);
                          setIsEditing(true);
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between">
                      <Label htmlFor="show-change">Mostrar cambio</Label>
                      <Switch
                        id="show-change"
                        checked={activeTemplate.footer.showChange}
                        onCheckedChange={(checked) => {
                          updateTemplate('footer.showChange', checked);
                          setIsEditing(true);
                        }}
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="thank-you-message">Mensaje de agradecimiento</Label>
                    <Input
                      id="thank-you-message"
                      value={activeTemplate.footer.thankYouMessage}
                      onChange={(e) => {
                        updateTemplate('footer.thankYouMessage', e.target.value);
                        setIsEditing(true);
                      }}
                    />
                  </div>
                  <div>
                    <Label htmlFor="custom-footer">Texto personalizado</Label>
                    <Textarea
                      id="custom-footer"
                      value={activeTemplate.footer.customText || ''}
                      onChange={(e) => {
                        updateTemplate('footer.customText', e.target.value);
                        setIsEditing(true);
                      }}
                      rows={2}
                      placeholder="Texto adicional en el pie"
                    />
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Configuración de Formato */}
          <Card>
            <CardHeader>
              <CardTitle>Configuración de Formato</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label htmlFor="font-size">Tamaño de Fuente</Label>
                  <Select
                    value={activeTemplate.formatting.fontSize}
                    onValueChange={(value: 'small' | 'normal' | 'large') => {
                      updateTemplate('formatting.fontSize', value);
                      setIsEditing(true);
                    }}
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
                  <Label htmlFor="alignment">Alineación</Label>
                  <Select
                    value={activeTemplate.formatting.alignment}
                    onValueChange={(value: 'left' | 'center' | 'right') => {
                      updateTemplate('formatting.alignment', value);
                      setIsEditing(true);
                    }}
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
              </div>
              
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="cut-paper">Cortar papel automáticamente</Label>
                  <Switch
                    id="cut-paper"
                    checked={activeTemplate.formatting.cutPaper}
                    onCheckedChange={(checked) => {
                      updateTemplate('formatting.cutPaper', checked);
                      setIsEditing(true);
                    }}
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="open-drawer">Abrir cajón automáticamente</Label>
                  <Switch
                    id="open-drawer"
                    checked={activeTemplate.formatting.openDrawer}
                    onCheckedChange={(checked) => {
                      updateTemplate('formatting.openDrawer', checked);
                      setIsEditing(true);
                    }}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
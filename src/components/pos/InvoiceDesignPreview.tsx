import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { Slider } from '@/components/ui/slider';
import {
  FileText,
  Printer,
  Download,
  Save,
  RotateCcw,
  Eye,
  Settings,
  Palette,
  Type,
  Image,
  Layout,
  Ruler,
  AlignLeft,
  AlignCenter,
  AlignRight,
  Bold,
  Italic,
  Underline,
  Plus,
  Minus,
  Copy,
  Trash2,
  Upload,
  Grid,
  Maximize,
  Minimize
} from 'lucide-react';

// Tipos para el diseñador de facturas
interface InvoiceTemplate {
  id: string;
  name: string;
  description: string;
  isDefault: boolean;
  settings: InvoiceSettings;
  layout: InvoiceLayout;
  styling: InvoiceStyling;
  fields: InvoiceField[];
  createdAt: Date;
  updatedAt: Date;
}

interface InvoiceSettings {
  paperSize: 'A4' | 'Letter' | 'A5' | 'Thermal80' | 'Thermal58';
  orientation: 'portrait' | 'landscape';
  margins: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
  units: 'mm' | 'inches';
  dpi: number;
}

interface InvoiceLayout {
  header: LayoutSection;
  body: LayoutSection;
  footer: LayoutSection;
  columns: number;
  spacing: number;
}

interface LayoutSection {
  height: number;
  visible: boolean;
  backgroundColor: string;
  padding: {
    top: number;
    right: number;
    bottom: number;
    left: number;
  };
}

interface InvoiceStyling {
  fonts: {
    primary: string;
    secondary: string;
    sizes: {
      title: number;
      subtitle: number;
      normal: number;
      small: number;
    };
  };
  colors: {
    primary: string;
    secondary: string;
    text: string;
    background: string;
    border: string;
    accent: string;
  };
  borders: {
    width: number;
    style: 'solid' | 'dashed' | 'dotted';
    radius: number;
  };
}

interface InvoiceField {
  id: string;
  type: 'text' | 'image' | 'table' | 'line' | 'barcode' | 'qr';
  name: string;
  content: string;
  position: {
    x: number;
    y: number;
    width: number;
    height: number;
  };
  styling: {
    fontSize: number;
    fontWeight: 'normal' | 'bold';
    fontStyle: 'normal' | 'italic';
    textAlign: 'left' | 'center' | 'right';
    color: string;
    backgroundColor: string;
    border: boolean;
    borderColor: string;
  };
  visible: boolean;
  required: boolean;
  dataSource?: string; // Campo de datos dinámico
}

interface SampleInvoiceData {
  invoiceNumber: string;
  date: string;
  dueDate: string;
  customer: {
    name: string;
    address: string;
    phone: string;
    email: string;
    taxId: string;
  };
  company: {
    name: string;
    address: string;
    phone: string;
    email: string;
    website: string;
    logo: string;
    taxId: string;
  };
  items: Array<{
    id: string;
    description: string;
    quantity: number;
    price: number;
    discount: number;
    tax: number;
    total: number;
  }>;
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  total: number;
  paymentMethod: string;
  notes: string;
}

export default function InvoiceDesignPreview() {
  const [templates, setTemplates] = useState<InvoiceTemplate[]>([]);
  const [selectedTemplate, setSelectedTemplate] = useState<InvoiceTemplate | null>(null);
  const [isDesigning, setIsDesigning] = useState(false);
  const [previewScale, setPreviewScale] = useState(1);
  const [showGrid, setShowGrid] = useState(true);
  const [showRulers, setShowRulers] = useState(true);
  const [selectedField, setSelectedField] = useState<InvoiceField | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  
  const previewRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLDivElement>(null);

  // Datos de muestra para la previsualización
  const sampleData: SampleInvoiceData = {
    invoiceNumber: 'INV-2025-001',
    date: '2025-09-20',
    dueDate: '2025-10-20',
    customer: {
      name: 'Juan Pérez García',
      address: 'Av. Principal 123, Centro\nCiudad, Estado 12345',
      phone: '+1 (555) 123-4567',
      email: 'juan.perez@email.com',
      taxId: 'RFC-PEGJ850101ABC'
    },
    company: {
      name: 'Mi Empresa S.A. de C.V.',
      address: 'Calle Comercio 456, Col. Industrial\nCiudad, Estado 67890',
      phone: '+1 (555) 987-6543',
      email: 'contacto@miempresa.com',
      website: 'www.miempresa.com',
      logo: '/company-logo.png',
      taxId: 'RFC-EMP950215XYZ'
    },
    items: [
      {
        id: '1',
        description: 'Producto Premium A',
        quantity: 2,
        price: 150.00,
        discount: 0,
        tax: 24.00,
        total: 324.00
      },
      {
        id: '2',
        description: 'Servicio de Consultoría',
        quantity: 5,
        price: 80.00,
        discount: 40.00,
        tax: 57.60,
        total: 417.60
      },
      {
        id: '3',
        description: 'Software de Gestión - Licencia Anual',
        quantity: 1,
        price: 500.00,
        discount: 50.00,
        tax: 72.00,
        total: 522.00
      }
    ],
    subtotal: 980.00,
    totalDiscount: 90.00,
    totalTax: 153.60,
    total: 1263.60,
    paymentMethod: 'Transferencia Bancaria',
    notes: 'Gracias por su preferencia. Términos de pago: 30 días.'
  };

  useEffect(() => {
    loadTemplates();
  }, []);

  const loadTemplates = () => {
    const saved = localStorage.getItem('invoiceTemplates');
    if (saved) {
      const parsedTemplates = JSON.parse(saved).map((t: any) => ({
        ...t,
        createdAt: new Date(t.createdAt),
        updatedAt: new Date(t.updatedAt)
      }));
      setTemplates(parsedTemplates);
      if (parsedTemplates.length > 0) {
        setSelectedTemplate(parsedTemplates.find((t: InvoiceTemplate) => t.isDefault) || parsedTemplates[0]);
      }
    } else {
      const defaultTemplates = createDefaultTemplates();
      setTemplates(defaultTemplates);
      setSelectedTemplate(defaultTemplates[0]);
      localStorage.setItem('invoiceTemplates', JSON.stringify(defaultTemplates));
    }
  };

  const createDefaultTemplates = (): InvoiceTemplate[] => {
    const classicTemplate: InvoiceTemplate = {
      id: 'classic',
      name: 'Diseño Clásico',
      description: 'Template tradicional para facturas formales',
      isDefault: true,
      settings: {
        paperSize: 'A4',
        orientation: 'portrait',
        margins: { top: 20, right: 20, bottom: 20, left: 20 },
        units: 'mm',
        dpi: 300
      },
      layout: {
        header: {
          height: 100,
          visible: true,
          backgroundColor: '#f8f9fa',
          padding: { top: 10, right: 10, bottom: 10, left: 10 }
        },
        body: {
          height: 600,
          visible: true,
          backgroundColor: '#ffffff',
          padding: { top: 20, right: 10, bottom: 10, left: 10 }
        },
        footer: {
          height: 80,
          visible: true,
          backgroundColor: '#f8f9fa',
          padding: { top: 10, right: 10, bottom: 10, left: 10 }
        },
        columns: 1,
        spacing: 10
      },
      styling: {
        fonts: {
          primary: 'Arial, sans-serif',
          secondary: 'Arial, sans-serif',
          sizes: {
            title: 24,
            subtitle: 18,
            normal: 12,
            small: 10
          }
        },
        colors: {
          primary: '#2563eb',
          secondary: '#64748b',
          text: '#1e293b',
          background: '#ffffff',
          border: '#e2e8f0',
          accent: '#3b82f6'
        },
        borders: {
          width: 1,
          style: 'solid',
          radius: 4
        }
      },
      fields: [
        {
          id: 'logo',
          type: 'image',
          name: 'Logo de la Empresa',
          content: sampleData.company.logo,
          position: { x: 20, y: 20, width: 100, height: 60 },
          styling: {
            fontSize: 12,
            fontWeight: 'normal',
            fontStyle: 'normal',
            textAlign: 'left',
            color: '#1e293b',
            backgroundColor: 'transparent',
            border: false,
            borderColor: '#e2e8f0'
          },
          visible: true,
          required: false,
          dataSource: 'company.logo'
        },
        {
          id: 'company_name',
          type: 'text',
          name: 'Nombre de la Empresa',
          content: sampleData.company.name,
          position: { x: 140, y: 20, width: 400, height: 30 },
          styling: {
            fontSize: 24,
            fontWeight: 'bold',
            fontStyle: 'normal',
            textAlign: 'left',
            color: '#2563eb',
            backgroundColor: 'transparent',
            border: false,
            borderColor: '#e2e8f0'
          },
          visible: true,
          required: true,
          dataSource: 'company.name'
        },
        {
          id: 'invoice_title',
          type: 'text',
          name: 'Título Factura',
          content: 'FACTURA',
          position: { x: 420, y: 20, width: 150, height: 40 },
          styling: {
            fontSize: 28,
            fontWeight: 'bold',
            fontStyle: 'normal',
            textAlign: 'right',
            color: '#2563eb',
            backgroundColor: 'transparent',
            border: false,
            borderColor: '#e2e8f0'
          },
          visible: true,
          required: true
        }
      ],
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const modernTemplate: InvoiceTemplate = {
      ...classicTemplate,
      id: 'modern',
      name: 'Diseño Moderno',
      description: 'Template contemporáneo con colores vibrantes',
      isDefault: false,
      styling: {
        ...classicTemplate.styling,
        colors: {
          primary: '#10b981',
          secondary: '#6b7280',
          text: '#111827',
          background: '#ffffff',
          border: '#d1d5db',
          accent: '#059669'
        }
      }
    };

    const minimalistTemplate: InvoiceTemplate = {
      ...classicTemplate,
      id: 'minimalist',
      name: 'Diseño Minimalista',
      description: 'Template simple y limpio',
      isDefault: false,
      styling: {
        ...classicTemplate.styling,
        colors: {
          primary: '#374151',
          secondary: '#9ca3af',
          text: '#1f2937',
          background: '#ffffff',
          border: '#e5e7eb',
          accent: '#6b7280'
        }
      }
    };

    return [classicTemplate, modernTemplate, minimalistTemplate];
  };

  const saveTemplate = () => {
    if (!selectedTemplate) return;

    const updatedTemplates = templates.map(t =>
      t.id === selectedTemplate.id
        ? { ...selectedTemplate, updatedAt: new Date() }
        : t
    );

    setTemplates(updatedTemplates);
    localStorage.setItem('invoiceTemplates', JSON.stringify(updatedTemplates));
  };

  const duplicateTemplate = () => {
    if (!selectedTemplate) return;

    const newTemplate: InvoiceTemplate = {
      ...selectedTemplate,
      id: `${selectedTemplate.id}_copy_${Date.now()}`,
      name: `${selectedTemplate.name} (Copia)`,
      isDefault: false,
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const updatedTemplates = [...templates, newTemplate];
    setTemplates(updatedTemplates);
    setSelectedTemplate(newTemplate);
    localStorage.setItem('invoiceTemplates', JSON.stringify(updatedTemplates));
  };

  const exportTemplate = () => {
    if (!selectedTemplate) return;

    const dataStr = JSON.stringify(selectedTemplate, null, 2);
    const dataUri = 'data:application/json;charset=utf-8,'+ encodeURIComponent(dataStr);
    
    const exportFileDefaultName = `template_${selectedTemplate.id}.json`;
    
    const linkElement = document.createElement('a');
    linkElement.setAttribute('href', dataUri);
    linkElement.setAttribute('download', exportFileDefaultName);
    linkElement.click();
  };

  const printPreview = () => {
    if (!previewRef.current) return;

    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const printContent = previewRef.current.innerHTML;
    
    printWindow.document.write(`
      <!DOCTYPE html>
      <html>
        <head>
          <title>Vista Previa - ${selectedTemplate?.name}</title>
          <style>
            body { margin: 0; padding: 20px; font-family: Arial, sans-serif; }
            .invoice-preview { background: white; box-shadow: none; }
            @media print {
              body { margin: 0; padding: 0; }
              .no-print { display: none; }
            }
          </style>
        </head>
        <body>
          ${printContent}
        </body>
      </html>
    `);
    
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
  };

  const addField = (type: InvoiceField['type']) => {
    if (!selectedTemplate) return;

    const newField: InvoiceField = {
      id: `field_${Date.now()}`,
      type,
      name: `Nuevo ${type}`,
      content: type === 'text' ? 'Texto de ejemplo' : '',
      position: { x: 50, y: 100, width: 200, height: 30 },
      styling: {
        fontSize: 12,
        fontWeight: 'normal',
        fontStyle: 'normal',
        textAlign: 'left',
        color: selectedTemplate.styling.colors.text,
        backgroundColor: 'transparent',
        border: false,
        borderColor: selectedTemplate.styling.colors.border
      },
      visible: true,
      required: false
    };

    const updatedTemplate = {
      ...selectedTemplate,
      fields: [...selectedTemplate.fields, newField]
    };

    setSelectedTemplate(updatedTemplate);
  };

  const updateField = (fieldId: string, updates: Partial<InvoiceField>) => {
    if (!selectedTemplate) return;

    const updatedTemplate = {
      ...selectedTemplate,
      fields: selectedTemplate.fields.map(field =>
        field.id === fieldId ? { ...field, ...updates } : field
      )
    };

    setSelectedTemplate(updatedTemplate);
  };

  const removeField = (fieldId: string) => {
    if (!selectedTemplate) return;

    const updatedTemplate = {
      ...selectedTemplate,
      fields: selectedTemplate.fields.filter(field => field.id !== fieldId)
    };

    setSelectedTemplate(updatedTemplate);
    setSelectedField(null);
  };

  const renderInvoicePreview = () => {
    if (!selectedTemplate) return null;

    const { settings, styling, fields } = selectedTemplate;
    
    return (
      <div
        ref={previewRef}
        className="invoice-preview bg-white shadow-lg mx-auto relative overflow-hidden"
        style={{
          width: settings.paperSize === 'A4' ? '210mm' : '216mm',
          height: settings.paperSize === 'A4' ? '297mm' : '279mm',
          transform: `scale(${previewScale})`,
          transformOrigin: 'top center',
          fontFamily: styling.fonts.primary,
          color: styling.colors.text
        }}
      >
        {/* Grid de fondo */}
        {showGrid && (
          <div
            className="absolute inset-0 opacity-20 pointer-events-none"
            style={{
              backgroundImage: `
                linear-gradient(${styling.colors.border} 1px, transparent 1px),
                linear-gradient(90deg, ${styling.colors.border} 1px, transparent 1px)
              `,
              backgroundSize: '20px 20px'
            }}
          />
        )}

        {/* Reglas */}
        {showRulers && (
          <>
            <div className="absolute top-0 left-0 right-0 h-4 bg-gray-100 border-b text-xs flex">
              {Array.from({ length: 21 }, (_, i) => (
                <div key={i} className="flex-1 border-r border-gray-300 text-center">
                  {i * 10}
                </div>
              ))}
            </div>
            <div className="absolute top-0 left-0 bottom-0 w-4 bg-gray-100 border-r text-xs">
              {Array.from({ length: 30 }, (_, i) => (
                <div key={i} className="h-10 border-b border-gray-300 text-center leading-10">
                  {i * 10}
                </div>
              ))}
            </div>
          </>
        )}

        {/* Contenido de la factura */}
        <div className="relative" style={{ marginTop: showRulers ? '16px' : '0', marginLeft: showRulers ? '16px' : '0' }}>
          {/* Header */}
          {selectedTemplate.layout.header.visible && (
            <div
              className="border-b"
              style={{
                height: `${selectedTemplate.layout.header.height}px`,
                backgroundColor: selectedTemplate.layout.header.backgroundColor,
                padding: `${selectedTemplate.layout.header.padding.top}px ${selectedTemplate.layout.header.padding.right}px ${selectedTemplate.layout.header.padding.bottom}px ${selectedTemplate.layout.header.padding.left}px`,
                borderColor: styling.colors.border
              }}
            >
              {/* Campos del header */}
              {fields.filter(field => field.position.y < selectedTemplate.layout.header.height).map(field => (
                <div
                  key={field.id}
                  className={`absolute cursor-pointer ${selectedField?.id === field.id ? 'ring-2 ring-blue-500' : ''}`}
                  style={{
                    left: `${field.position.x}px`,
                    top: `${field.position.y}px`,
                    width: `${field.position.width}px`,
                    height: `${field.position.height}px`,
                    fontSize: `${field.styling.fontSize}px`,
                    fontWeight: field.styling.fontWeight,
                    fontStyle: field.styling.fontStyle,
                    textAlign: field.styling.textAlign,
                    color: field.styling.color,
                    backgroundColor: field.styling.backgroundColor,
                    border: field.styling.border ? `1px ${styling.borders.style} ${field.styling.borderColor}` : 'none',
                    borderRadius: `${styling.borders.radius}px`
                  }}
                  onClick={() => setSelectedField(field)}
                >
                  {field.type === 'text' && field.content}
                  {field.type === 'image' && (
                    <img src={field.content || '/placeholder.svg'} alt={field.name} className="w-full h-full object-contain" />
                  )}
                </div>
              ))}
            </div>
          )}

          {/* Body - Datos del cliente e items */}
          <div
            className="p-4"
            style={{
              minHeight: `${selectedTemplate.layout.body.height}px`,
              backgroundColor: selectedTemplate.layout.body.backgroundColor
            }}
          >
            {/* Información del cliente */}
            <div className="grid grid-cols-2 gap-8 mb-6">
              <div>
                <h3 className="font-bold text-sm mb-2" style={{ color: styling.colors.primary }}>
                  FACTURAR A:
                </h3>
                <div className="text-sm space-y-1">
                  <div className="font-semibold">{sampleData.customer.name}</div>
                  <div className="whitespace-pre-line">{sampleData.customer.address}</div>
                  <div>Tel: {sampleData.customer.phone}</div>
                  <div>Email: {sampleData.customer.email}</div>
                  <div>RFC: {sampleData.customer.taxId}</div>
                </div>
              </div>
              <div className="text-right">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="grid grid-cols-2 gap-2 text-sm">
                    <div className="font-semibold">Factura #:</div>
                    <div>{sampleData.invoiceNumber}</div>
                    <div className="font-semibold">Fecha:</div>
                    <div>{new Date(sampleData.date).toLocaleDateString()}</div>
                    <div className="font-semibold">Vencimiento:</div>
                    <div>{new Date(sampleData.dueDate).toLocaleDateString()}</div>
                  </div>
                </div>
              </div>
            </div>

            {/* Tabla de productos */}
            <div className="mb-6">
              <table className="w-full border-collapse">
                <thead>
                  <tr style={{ backgroundColor: styling.colors.primary, color: 'white' }}>
                    <th className="border p-2 text-left">Descripción</th>
                    <th className="border p-2 text-center">Cant.</th>
                    <th className="border p-2 text-right">Precio</th>
                    <th className="border p-2 text-right">Descuento</th>
                    <th className="border p-2 text-right">Impuesto</th>
                    <th className="border p-2 text-right">Total</th>
                  </tr>
                </thead>
                <tbody>
                  {sampleData.items.map((item, index) => (
                    <tr key={item.id} className={index % 2 === 0 ? 'bg-gray-50' : 'bg-white'}>
                      <td className="border p-2">{item.description}</td>
                      <td className="border p-2 text-center">{item.quantity}</td>
                      <td className="border p-2 text-right">${item.price.toFixed(2)}</td>
                      <td className="border p-2 text-right">${item.discount.toFixed(2)}</td>
                      <td className="border p-2 text-right">${item.tax.toFixed(2)}</td>
                      <td className="border p-2 text-right font-semibold">${item.total.toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Totales */}
            <div className="flex justify-end mb-6">
              <div className="w-80">
                <div className="bg-gray-50 p-4 rounded-lg">
                  <div className="space-y-2">
                    <div className="flex justify-between">
                      <span>Subtotal:</span>
                      <span>${sampleData.subtotal.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Descuento:</span>
                      <span>-${sampleData.totalDiscount.toFixed(2)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span>Impuestos:</span>
                      <span>${sampleData.totalTax.toFixed(2)}</span>
                    </div>
                    <Separator />
                    <div className="flex justify-between font-bold text-lg" style={{ color: styling.colors.primary }}>
                      <span>TOTAL:</span>
                      <span>${sampleData.total.toFixed(2)}</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Footer */}
          {selectedTemplate.layout.footer.visible && (
            <div
              className="border-t p-4 text-center text-sm"
              style={{
                height: `${selectedTemplate.layout.footer.height}px`,
                backgroundColor: selectedTemplate.layout.footer.backgroundColor,
                borderColor: styling.colors.border,
                color: styling.colors.secondary
              }}
            >
              <div className="mb-2">
                <strong>Método de Pago:</strong> {sampleData.paymentMethod}
              </div>
              <div className="mb-2">{sampleData.notes}</div>
              <div>
                {sampleData.company.name} | {sampleData.company.phone} | {sampleData.company.email}
              </div>
            </div>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Diseñador de Facturas</h1>
          <p className="text-muted-foreground">
            Personaliza el diseño y vista previa de tus facturas
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Select value={selectedTemplate?.id || ''} onValueChange={(value) => {
            const template = templates.find(t => t.id === value);
            setSelectedTemplate(template || null);
          }}>
            <SelectTrigger className="w-48">
              <SelectValue placeholder="Seleccionar plantilla" />
            </SelectTrigger>
            <SelectContent>
              {templates.map(template => (
                <SelectItem key={template.id} value={template.id}>
                  {template.name}
                  {template.isDefault && <Badge variant="secondary" className="ml-2">Por defecto</Badge>}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button variant="outline" onClick={() => setIsFullscreen(!isFullscreen)}>
            {isFullscreen ? <Minimize className="h-4 w-4" /> : <Maximize className="h-4 w-4" />}
          </Button>
          <Button variant="outline" onClick={printPreview}>
            <Printer className="h-4 w-4 mr-2" />
            Imprimir
          </Button>
          <Button variant="outline" onClick={exportTemplate}>
            <Download className="h-4 w-4 mr-2" />
            Exportar
          </Button>
          <Button onClick={saveTemplate}>
            <Save className="h-4 w-4 mr-2" />
            Guardar
          </Button>
        </div>
      </div>

      <div className={`grid gap-6 ${isFullscreen ? 'grid-cols-1' : 'grid-cols-12'}`}>
        {/* Panel de herramientas */}
        {!isFullscreen && (
          <div className="md:col-span-3">
            <Tabs defaultValue="templates" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="templates">Plantillas</TabsTrigger>
                <TabsTrigger value="design">Diseño</TabsTrigger>
                <TabsTrigger value="fields">Campos</TabsTrigger>
              </TabsList>

              <TabsContent value="templates" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Plantillas</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    {templates.map(template => (
                      <div
                        key={template.id}
                        className={`p-3 border rounded-lg cursor-pointer hover:bg-gray-50 ${
                          selectedTemplate?.id === template.id ? 'border-blue-500 bg-blue-50' : ''
                        }`}
                        onClick={() => setSelectedTemplate(template)}
                      >
                        <div className="font-medium text-sm">{template.name}</div>
                        <div className="text-xs text-muted-foreground">{template.description}</div>
                        {template.isDefault && (
                          <Badge variant="secondary" className="mt-1">Por defecto</Badge>
                        )}
                      </div>
                    ))}
                    <Button variant="outline" className="w-full" onClick={duplicateTemplate}>
                      <Copy className="h-4 w-4 mr-2" />
                      Duplicar Actual
                    </Button>
                  </CardContent>
                </Card>
              </TabsContent>

              <TabsContent value="design" className="space-y-4">
                {selectedTemplate && (
                  <>
                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Configuración</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-4">
                        <div>
                          <Label>Tamaño de Papel</Label>
                          <Select 
                            value={selectedTemplate.settings.paperSize} 
                            onValueChange={(value: any) => {
                              setSelectedTemplate({
                                ...selectedTemplate,
                                settings: { ...selectedTemplate.settings, paperSize: value }
                              });
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="A4">A4</SelectItem>
                              <SelectItem value="Letter">Carta</SelectItem>
                              <SelectItem value="A5">A5</SelectItem>
                              <SelectItem value="Thermal80">Térmica 80mm</SelectItem>
                              <SelectItem value="Thermal58">Térmica 58mm</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div>
                          <Label>Orientación</Label>
                          <Select 
                            value={selectedTemplate.settings.orientation} 
                            onValueChange={(value: any) => {
                              setSelectedTemplate({
                                ...selectedTemplate,
                                settings: { ...selectedTemplate.settings, orientation: value }
                              });
                            }}
                          >
                            <SelectTrigger>
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent>
                              <SelectItem value="portrait">Vertical</SelectItem>
                              <SelectItem value="landscape">Horizontal</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>
                      </CardContent>
                    </Card>

                    <Card>
                      <CardHeader>
                        <CardTitle className="text-sm">Colores</CardTitle>
                      </CardHeader>
                      <CardContent className="space-y-3">
                        <div>
                          <Label>Color Primario</Label>
                          <Input
                            type="color"
                            value={selectedTemplate.styling.colors.primary}
                            onChange={(e) => {
                              setSelectedTemplate({
                                ...selectedTemplate,
                                styling: {
                                  ...selectedTemplate.styling,
                                  colors: { ...selectedTemplate.styling.colors, primary: e.target.value }
                                }
                              });
                            }}
                          />
                        </div>
                        <div>
                          <Label>Color Secundario</Label>
                          <Input
                            type="color"
                            value={selectedTemplate.styling.colors.secondary}
                            onChange={(e) => {
                              setSelectedTemplate({
                                ...selectedTemplate,
                                styling: {
                                  ...selectedTemplate.styling,
                                  colors: { ...selectedTemplate.styling.colors, secondary: e.target.value }
                                }
                              });
                            }}
                          />
                        </div>
                        <div>
                          <Label>Color de Texto</Label>
                          <Input
                            type="color"
                            value={selectedTemplate.styling.colors.text}
                            onChange={(e) => {
                              setSelectedTemplate({
                                ...selectedTemplate,
                                styling: {
                                  ...selectedTemplate.styling,
                                  colors: { ...selectedTemplate.styling.colors, text: e.target.value }
                                }
                              });
                            }}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  </>
                )}
              </TabsContent>

              <TabsContent value="fields" className="space-y-4">
                <Card>
                  <CardHeader>
                    <CardTitle className="text-sm">Agregar Elementos</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-2">
                    <Button 
                      variant="outline" 
                      className="w-full justify-start" 
                      onClick={() => addField('text')}
                    >
                      <Type className="h-4 w-4 mr-2" />
                      Texto
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full justify-start" 
                      onClick={() => addField('image')}
                    >
                      <Image className="h-4 w-4 mr-2" />
                      Imagen
                    </Button>
                    <Button 
                      variant="outline" 
                      className="w-full justify-start" 
                      onClick={() => addField('table')}
                    >
                      <Layout className="h-4 w-4 mr-2" />
                      Tabla
                    </Button>
                  </CardContent>
                </Card>

                {selectedField && (
                  <Card>
                    <CardHeader>
                      <CardTitle className="text-sm">Propiedades del Campo</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      <div>
                        <Label>Nombre</Label>
                        <Input
                          value={selectedField.name}
                          onChange={(e) => updateField(selectedField.id, { name: e.target.value })}
                        />
                      </div>
                      
                      <div>
                        <Label>Contenido</Label>
                        <Textarea
                          value={selectedField.content}
                          onChange={(e) => updateField(selectedField.id, { content: e.target.value })}
                          rows={3}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <Label>Tamaño de Fuente</Label>
                          <Input
                            type="number"
                            value={selectedField.styling.fontSize}
                            onChange={(e) => updateField(selectedField.id, {
                              styling: { ...selectedField.styling, fontSize: Number(e.target.value) }
                            })}
                          />
                        </div>
                        <div>
                          <Label>Alineación</Label>
                          <Select 
                            value={selectedField.styling.textAlign} 
                            onValueChange={(value: any) => updateField(selectedField.id, {
                              styling: { ...selectedField.styling, textAlign: value }
                            })}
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

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={selectedField.styling.fontWeight === 'bold'}
                          onCheckedChange={(checked) => updateField(selectedField.id, {
                            styling: { ...selectedField.styling, fontWeight: checked ? 'bold' : 'normal' }
                          })}
                        />
                        <Label>Negrita</Label>
                      </div>

                      <div className="flex items-center space-x-2">
                        <Checkbox
                          checked={selectedField.styling.fontStyle === 'italic'}
                          onCheckedChange={(checked) => updateField(selectedField.id, {
                            styling: { ...selectedField.styling, fontStyle: checked ? 'italic' : 'normal' }
                          })}
                        />
                        <Label>Cursiva</Label>
                      </div>

                      <Button 
                        variant="destructive" 
                        className="w-full"
                        onClick={() => removeField(selectedField.id)}
                      >
                        <Trash2 className="h-4 w-4 mr-2" />
                        Eliminar Campo
                      </Button>
                    </CardContent>
                  </Card>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}

        {/* Vista previa */}
        <div className={`${isFullscreen ? 'col-span-12' : 'md:col-span-9'}`}>
          <Card className="h-fit">
            <CardHeader>
              <div className="flex items-center justify-between">
                <CardTitle>Vista Previa - {selectedTemplate?.name}</CardTitle>
                <div className="flex items-center space-x-2">
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={showGrid}
                      onCheckedChange={setShowGrid}
                    />
                    <Label>Cuadrícula</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Checkbox
                      checked={showRulers}
                      onCheckedChange={setShowRulers}
                    />
                    <Label>Reglas</Label>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Label>Zoom:</Label>
                    <div className="flex items-center space-x-1">
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewScale(Math.max(0.25, previewScale - 0.25))}
                      >
                        <Minus className="h-3 w-3" />
                      </Button>
                      <span className="w-12 text-center text-sm">{Math.round(previewScale * 100)}%</span>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={() => setPreviewScale(Math.min(2, previewScale + 0.25))}
                      >
                        <Plus className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              <div className="overflow-auto max-h-screen">
                <div className="flex justify-center p-4">
                  {renderInvoicePreview()}
                </div>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
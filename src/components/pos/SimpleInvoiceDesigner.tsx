import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Separator } from '../ui/separator';
import { Badge } from '../ui/badge';
import { 
  Eye, 
  Download, 
  Palette, 
  QrCode, 
  FileText, 
  Save,
  RotateCcw,
  Printer,
  Settings
} from 'lucide-react';

interface SimpleInvoiceTemplate {
  id: string;
  name: string;
  showLogo: boolean;
  showQR: boolean;
  qrPosition: 'top-right' | 'bottom-left' | 'bottom-right' | 'bottom-center';
  headerColor: string;
  textColor: string;
  fontSize: 'small' | 'medium' | 'large';
  includeFooter: boolean;
  footerText: string;
  companyInfo: boolean;
  itemsFormat: 'simple' | 'detailed';
  style?: 'basic' | 'modern' | 'minimal' | 'professional';
}

interface QRSettings {
  enabled: boolean;
  position: 'top-right' | 'bottom-left' | 'bottom-right' | 'bottom-center';
  size: 'small' | 'medium' | 'large';
  content: 'invoice-url' | 'payment-link' | 'company-info' | 'custom';
  customText: string;
}

const SimpleInvoiceDesigner: React.FC = () => {
  const [activeTab, setActiveTab] = useState('design');
  const [selectedTemplate, setSelectedTemplate] = useState<string>('basic');
  
  const [template, setTemplate] = useState<SimpleInvoiceTemplate>({
    id: 'basic',
    name: 'Factura Básica',
    showLogo: true,
    showQR: true,
    qrPosition: 'bottom-right',
    headerColor: '#2563eb',
    textColor: '#1f2937',
    fontSize: 'medium',
    includeFooter: true,
    footerText: 'Gracias por su compra',
    companyInfo: true,
    itemsFormat: 'simple',
    style: 'basic'
  });

  const [qrSettings, setQrSettings] = useState<QRSettings>({
    enabled: true,
    position: 'bottom-right',
    size: 'medium',
    content: 'invoice-url',
    customText: ''
  });

  const [previewData] = useState({
    invoiceNumber: 'INV-2024-001',
    date: new Date().toLocaleDateString(),
    customer: {
      name: 'Cliente Ejemplo',
      address: 'Calle Principal 123',
      phone: '+1 234 567 8900'
    },
    items: [
      { name: 'Producto A', quantity: 2, price: 25.00, total: 50.00 },
      { name: 'Producto B', quantity: 1, price: 15.00, total: 15.00 },
      { name: 'Servicio C', quantity: 1, price: 30.00, total: 30.00 }
    ],
    subtotal: 95.00,
    tax: 9.50,
    total: 104.50
  });

  const templates = [
    { id: 'basic', name: 'Básica', description: 'Diseño simple y limpio' },
    { id: 'modern', name: 'Moderna', description: 'Diseño contemporáneo con colores' },
    { id: 'minimal', name: 'Minimalista', description: 'Solo lo esencial' },
    { id: 'professional', name: 'Profesional', description: 'Para empresas establecidas' }
  ];

  // Plantillas predefinidas
  const templatePresets: Record<string, Partial<SimpleInvoiceTemplate>> = {
    basic: {
      headerColor: '#000000',
      textColor: '#000000',
      fontSize: 'medium',
      showLogo: true,
      companyInfo: true,
      includeFooter: true,
      footerText: 'Gracias por su compra',
      itemsFormat: 'list',
      showQR: false,
      style: 'basic'
    },
    modern: {
      headerColor: '#2563eb',
      textColor: '#1f2937',
      fontSize: 'medium',
      showLogo: true,
      companyInfo: true,
      includeFooter: true,
      footerText: '¡Gracias por elegirnos!',
      itemsFormat: 'detailed',
      showQR: true,
      style: 'modern'
    },
    minimal: {
      headerColor: '#6b7280',
      textColor: '#374151',
      fontSize: 'small',
      showLogo: false,
      companyInfo: false,
      includeFooter: false,
      footerText: '',
      itemsFormat: 'simple',
      showQR: false,
      style: 'minimal'
    },
    professional: {
      headerColor: '#059669',
      textColor: '#111827',
      fontSize: 'large',
      showLogo: true,
      companyInfo: true,
      includeFooter: true,
      footerText: 'Empresa certificada - Todos los derechos reservados',
      itemsFormat: 'detailed',
      showQR: true,
      style: 'professional'
    }
  };

  // Función para aplicar plantilla predefinida
  const applyTemplate = (templateId: string) => {
    const preset = templatePresets[templateId];
    if (preset) {
      setTemplate(prev => ({ ...prev, ...preset }));
    }
    setSelectedTemplate(templateId);
  };

  // Aplicar plantilla básica al inicializar
  useEffect(() => {
    applyTemplate('basic');
  }, []);

  const qrContentOptions = [
    { value: 'invoice-url', label: 'URL de la factura' },
    { value: 'payment-link', label: 'Enlace de pago' },
    { value: 'company-info', label: 'Información de la empresa' },
    { value: 'custom', label: 'Texto personalizado' }
  ];

  const generateQRContent = () => {
    switch (qrSettings.content) {
      case 'invoice-url':
        return `https://mipyme.com/invoice/${previewData.invoiceNumber}`;
      case 'payment-link':
        return `https://mipyme.com/pay/${previewData.invoiceNumber}`;
      case 'company-info':
        return 'Mi Empresa S.A.\\nTeléfono: +1 234 567 8900\\nEmail: info@miempresa.com';
      case 'custom':
        return qrSettings.customText || 'Código QR personalizado';
      default:
        return `Factura: ${previewData.invoiceNumber}`;
    }
  };

  const QRCodePlaceholder = ({ size = 'medium' }: { size: string }) => {
    const sizeClasses = {
      small: 'w-16 h-16',
      medium: 'w-20 h-20',
      large: 'w-24 h-24'
    };

    return (
      <div className={`${sizeClasses[size as keyof typeof sizeClasses]} bg-gray-100 border-2 border-dashed border-gray-300 flex items-center justify-center rounded`}>
        <QrCode className="h-6 w-6 text-gray-400" />
      </div>
    );
  };

  const InvoicePreview = () => {
    const fontSizeClasses = {
      small: 'text-sm',
      medium: 'text-base',
      large: 'text-lg'
    };

    return (
      <div className="bg-white p-6 shadow-lg rounded-lg min-h-[600px] font-mono" style={{ color: template.textColor }}>
        {/* Header */}
        <div className="flex justify-between items-start mb-6">
          <div className="flex-1">
            {template.showLogo && (
              <div className="w-20 h-20 bg-gray-200 border-2 border-dashed border-gray-300 flex items-center justify-center mb-4 rounded">
                <span className="text-xs text-gray-500">LOGO</span>
              </div>
            )}
            {template.companyInfo && (
              <div className={fontSizeClasses[template.fontSize]}>
                <h2 className="font-bold" style={{ color: template.headerColor }}>MI EMPRESA S.A.</h2>
                <p>Calle Principal 123</p>
                <p>Tel: +1 234 567 8900</p>
                <p>NIT: 123456789-0</p>
              </div>
            )}
          </div>
          
          <div className="text-right">
            {template.showQR && qrSettings.position === 'top-right' && (
              <div className="mb-4">
                <QRCodePlaceholder size={qrSettings.size} />
              </div>
            )}
            <div className={fontSizeClasses[template.fontSize]}>
              <h1 className="font-bold text-xl mb-2" style={{ color: template.headerColor }}>FACTURA</h1>
              <p><strong>No:</strong> {previewData.invoiceNumber}</p>
              <p><strong>Fecha:</strong> {previewData.date}</p>
            </div>
          </div>
        </div>

        <Separator className="my-4" />

        {/* Cliente */}
        <div className={`mb-6 ${fontSizeClasses[template.fontSize]}`}>
          <h3 className="font-semibold mb-2" style={{ color: template.headerColor }}>FACTURAR A:</h3>
          <p><strong>{previewData.customer.name}</strong></p>
          <p>{previewData.customer.address}</p>
          <p>{previewData.customer.phone}</p>
        </div>

        {/* Productos */}
        <div className={`mb-6 ${fontSizeClasses[template.fontSize]}`}>
          <h3 className="font-semibold mb-3" style={{ color: template.headerColor }}>PRODUCTOS/SERVICIOS:</h3>
          
          {template.itemsFormat === 'simple' ? (
            // Formato simple sin tabla
            <div className="space-y-2">
              {previewData.items.map((item, index) => (
                <div key={index} className="flex justify-between items-center py-1 border-b border-gray-200">
                  <div className="flex-1">
                    <span className="font-medium">{item.name}</span>
                    <span className="text-gray-600 ml-2">(x{item.quantity})</span>
                  </div>
                  <div className="text-right font-medium">
                    ${item.total.toFixed(2)}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            // Formato detallado
            <div>
              <div className="grid grid-cols-4 gap-2 font-semibold mb-2 pb-2 border-b-2" style={{ borderColor: template.headerColor }}>
                <div>Descripción</div>
                <div className="text-center">Cant.</div>
                <div className="text-right">Precio</div>
                <div className="text-right">Total</div>
              </div>
              {previewData.items.map((item, index) => (
                <div key={index} className="grid grid-cols-4 gap-2 py-1">
                  <div>{item.name}</div>
                  <div className="text-center">{item.quantity}</div>
                  <div className="text-right">${item.price.toFixed(2)}</div>
                  <div className="text-right font-medium">${item.total.toFixed(2)}</div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Totales */}
        <div className={`ml-auto max-w-xs ${fontSizeClasses[template.fontSize]}`}>
          <div className="space-y-1">
            <div className="flex justify-between">
              <span>Subtotal:</span>
              <span>${previewData.subtotal.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>IVA (10%):</span>
              <span>${previewData.tax.toFixed(2)}</span>
            </div>
            <Separator />
            <div className="flex justify-between font-bold text-lg" style={{ color: template.headerColor }}>
              <span>TOTAL:</span>
              <span>${previewData.total.toFixed(2)}</span>
            </div>
          </div>
        </div>

        {/* Footer con QR */}
        <div className="mt-8 flex justify-between items-end">
          <div className="flex-1">
            {template.includeFooter && (
              <div className={`text-center ${fontSizeClasses[template.fontSize]}`}>
                <p className="text-gray-600">{template.footerText}</p>
              </div>
            )}
          </div>
          
          {template.showQR && qrSettings.position !== 'top-right' && (
            <div className={`
              ${qrSettings.position === 'bottom-center' ? 'mx-auto' : ''}
              ${qrSettings.position === 'bottom-left' ? 'mr-auto' : ''}
              ${qrSettings.position === 'bottom-right' ? 'ml-auto' : ''}
            `}>
              <QRCodePlaceholder size={qrSettings.size} />
              <p className="text-xs text-gray-500 mt-1 text-center">
                {qrSettings.content === 'invoice-url' && 'Ver factura online'}
                {qrSettings.content === 'payment-link' && 'Pagar online'}
                {qrSettings.content === 'company-info' && 'Info empresa'}
                {qrSettings.content === 'custom' && 'Código personalizado'}
              </p>
            </div>
          )}
        </div>
      </div>
    );
  };

  const handleSaveTemplate = () => {
    console.log('Guardando plantilla:', template);
    // Aquí implementarías la lógica para guardar la plantilla
  };

  const handleExportPDF = () => {
    console.log('Exportando a PDF...');
    // Aquí implementarías la lógica de exportación
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="w-full space-y-6">
      <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="design" className="flex items-center gap-2">
            <Palette className="h-4 w-4" />
            Diseño
          </TabsTrigger>
          <TabsTrigger value="qr" className="flex items-center gap-2">
            <QrCode className="h-4 w-4" />
            Código QR
          </TabsTrigger>
          <TabsTrigger value="preview" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Vista Previa
          </TabsTrigger>
        </TabsList>

        {/* Tab de Diseño */}
        <TabsContent value="design" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Configuración */}
            <div className="space-y-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Plantillas</CardTitle>
                  <CardDescription>Selecciona una plantilla base</CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="grid grid-cols-2 gap-3">
                    {templates.map((tmpl) => (
                      <div
                        key={tmpl.id}
                        className={`p-3 border rounded-lg cursor-pointer transition-colors ${
                          selectedTemplate === tmpl.id
                            ? 'border-blue-500 bg-blue-50'
                            : 'border-gray-200 hover:border-gray-300'
                        }`}
                        onClick={() => applyTemplate(tmpl.id)}
                      >
                        <h4 className="font-medium">{tmpl.name}</h4>
                        <p className="text-xs text-gray-600">{tmpl.description}</p>
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Personalización</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-2">
                      <Label htmlFor="headerColor">Color Principal</Label>
                      <input
                        id="headerColor"
                        type="color"
                        value={template.headerColor}
                        onChange={(e) => setTemplate({...template, headerColor: e.target.value})}
                        className="w-full h-10 border rounded"
                      />
                    </div>
                    <div className="space-y-2">
                      <Label htmlFor="textColor">Color del Texto</Label>
                      <input
                        id="textColor"
                        type="color"
                        value={template.textColor}
                        onChange={(e) => setTemplate({...template, textColor: e.target.value})}
                        className="w-full h-10 border rounded"
                      />
                    </div>
                  </div>

                  <div className="space-y-2">
                    <Label htmlFor="fontSize">Tamaño de Letra</Label>
                    <select
                      id="fontSize"
                      value={template.fontSize}
                      onChange={(e) => setTemplate({...template, fontSize: e.target.value as any})}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      <option value="small">Pequeño</option>
                      <option value="medium">Mediano</option>
                      <option value="large">Grande</option>
                    </select>
                  </div>

                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label>Mostrar Logo</Label>
                      <Switch
                        checked={template.showLogo}
                        onCheckedChange={(checked) => setTemplate({...template, showLogo: checked})}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label>Información de Empresa</Label>
                      <Switch
                        checked={template.companyInfo}
                        onCheckedChange={(checked) => setTemplate({...template, companyInfo: checked})}
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label>Incluir Pie de Página</Label>
                      <Switch
                        checked={template.includeFooter}
                        onCheckedChange={(checked) => setTemplate({...template, includeFooter: checked})}
                      />
                    </div>
                  </div>

                  {template.includeFooter && (
                    <div className="space-y-2">
                      <Label htmlFor="footerText">Texto del Pie</Label>
                      <Input
                        id="footerText"
                        value={template.footerText}
                        onChange={(e) => setTemplate({...template, footerText: e.target.value})}
                        placeholder="Gracias por su compra"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="itemsFormat">Formato de Productos</Label>
                    <select
                      id="itemsFormat"
                      value={template.itemsFormat}
                      onChange={(e) => setTemplate({...template, itemsFormat: e.target.value as any})}
                      className="w-full px-3 py-2 border rounded-md"
                    >
                      <option value="simple">Simple (sin tabla)</option>
                      <option value="detailed">Detallado (con tabla)</option>
                    </select>
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Vista previa pequeña */}
            <div className="lg:sticky lg:top-4">
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Vista Previa</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="transform scale-50 origin-top-left w-[200%] h-[400px] overflow-hidden">
                    <InvoicePreview />
                  </div>
                </CardContent>
              </Card>
            </div>
          </div>
        </TabsContent>

        {/* Tab de QR */}
        <TabsContent value="qr" className="space-y-4">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Configuración del Código QR</CardTitle>
                <CardDescription>Personaliza el código QR de tus facturas</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Habilitar Código QR</Label>
                  <Switch
                    checked={qrSettings.enabled}
                    onCheckedChange={(checked) => setQrSettings({...qrSettings, enabled: checked})}
                  />
                </div>

                {qrSettings.enabled && (
                  <>
                    <div className="space-y-2">
                      <Label htmlFor="qrPosition">Posición</Label>
                      <select
                        id="qrPosition"
                        value={qrSettings.position}
                        onChange={(e) => setQrSettings({...qrSettings, position: e.target.value as any})}
                        className="w-full px-3 py-2 border rounded-md"
                      >
                        <option value="top-right">Superior Derecha</option>
                        <option value="bottom-left">Inferior Izquierda</option>
                        <option value="bottom-right">Inferior Derecha</option>
                        <option value="bottom-center">Inferior Centro</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="qrSize">Tamaño</Label>
                      <select
                        id="qrSize"
                        value={qrSettings.size}
                        onChange={(e) => setQrSettings({...qrSettings, size: e.target.value as any})}
                        className="w-full px-3 py-2 border rounded-md"
                      >
                        <option value="small">Pequeño</option>
                        <option value="medium">Mediano</option>
                        <option value="large">Grande</option>
                      </select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="qrContent">Contenido del QR</Label>
                      <select
                        id="qrContent"
                        value={qrSettings.content}
                        onChange={(e) => setQrSettings({...qrSettings, content: e.target.value as any})}
                        className="w-full px-3 py-2 border rounded-md"
                      >
                        {qrContentOptions.map((option) => (
                          <option key={option.value} value={option.value}>
                            {option.label}
                          </option>
                        ))}
                      </select>
                    </div>

                    {qrSettings.content === 'custom' && (
                      <div className="space-y-2">
                        <Label htmlFor="customText">Texto Personalizado</Label>
                        <Textarea
                          id="customText"
                          value={qrSettings.customText}
                          onChange={(e) => setQrSettings({...qrSettings, customText: e.target.value})}
                          placeholder="Ingrese el texto que aparecerá en el código QR"
                          rows={3}
                        />
                      </div>
                    )}

                    <div className="p-4 bg-gray-50 rounded-lg">
                      <h4 className="font-medium mb-2">Contenido actual del QR:</h4>
                      <code className="text-sm bg-white p-2 rounded border block">
                        {generateQRContent()}
                      </code>
                    </div>
                  </>
                )}
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Ejemplo del QR</CardTitle>
              </CardHeader>
              <CardContent className="flex flex-col items-center space-y-4">
                {qrSettings.enabled ? (
                  <>
                    <QRCodePlaceholder size={qrSettings.size} />
                    <p className="text-sm text-gray-600 text-center">
                      Posición: {qrSettings.position.replace('-', ' ')}
                    </p>
                    <p className="text-xs text-gray-500 text-center max-w-xs">
                      {generateQRContent()}
                    </p>
                  </>
                ) : (
                  <div className="text-center text-gray-500">
                    <QrCode className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Código QR deshabilitado</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        {/* Tab de Vista Previa */}
        <TabsContent value="preview" className="space-y-4">
          <div className="flex justify-between items-center">
            <h3 className="text-lg font-semibold">Vista Previa Completa</h3>
            <div className="flex gap-2">
              <Button variant="outline" onClick={handlePrint}>
                <Printer className="h-4 w-4 mr-2" />
                Imprimir
              </Button>
              <Button variant="outline" onClick={handleExportPDF}>
                <Download className="h-4 w-4 mr-2" />
                Exportar PDF
              </Button>
              <Button onClick={handleSaveTemplate}>
                <Save className="h-4 w-4 mr-2" />
                Guardar Plantilla
              </Button>
            </div>
          </div>

          <Card>
            <CardContent className="p-6">
              <InvoicePreview />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
};

export default SimpleInvoiceDesigner;
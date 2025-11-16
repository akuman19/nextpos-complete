import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { ScrollArea } from '../ui/scroll-area';
import { Alert, AlertDescription } from '../ui/alert';
import {
  HelpCircle,
  Book,
  MessageCircle,
  Video,
  FileText,
  Search,
  ChevronRight,
  ExternalLink,
  Download,
  Mail,
  Phone,
  Globe,
  Clock,
  CheckCircle,
  AlertCircle,
  Info,
  Keyboard,
  Settings,
  ShoppingCart,
  Package,
  Users,
  CreditCard,
  BarChart3,
  Receipt,
  Printer,
  Zap,
  Shield,
  Database,
  RefreshCw,
  PlayCircle,
  BookOpen,
  Lightbulb,
  Star,
  Wrench,
  FileText as FileTextIcon
} from 'lucide-react';

interface HelpSection {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
  content: string;
  category: 'getting-started' | 'features' | 'troubleshooting' | 'advanced';
}

interface FAQItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  tags: string[];
}

const helpSections: HelpSection[] = [
  {
    id: 'getting-started',
    title: 'Primeros Pasos',
    description: 'Guía rápida para comenzar a usar el sistema',
    icon: <Zap className="w-5 h-5" />,
    category: 'getting-started',
    content: `
# Primeros Pasos con NextPOS

## Configuración Inicial

1. **Configurar Empresa**: Ve a Configuración > Empresa y completa los datos de tu negocio
2. **Configurar Impresora**: Ve a Hardware > Impresoras para configurar tu impresora térmica
3. **Agregar Productos**: Ve a Productos para comenzar a agregar tu inventario
4. **Configurar Métodos de Pago**: Ve a Configuración > Pagos para habilitar métodos de pago

## Realizar tu Primera Venta

1. Ve a la sección de Ventas
2. Busca o escanea un producto
3. Agrega productos al carrito
4. Selecciona un cliente (opcional)
5. Procesa el pago
6. Imprime el recibo

## Atajos de Teclado

- **Ctrl+T**: Nuevo ticket
- **Ctrl+1-9**: Cambiar entre tickets
- **Ctrl+W**: Cerrar ticket actual
- **F1**: Abrir ayuda
- **Esc**: Cerrar diálogos
    `
  },
  {
    id: 'sales',
    title: 'Módulo de Ventas',
    description: 'Aprende a usar el sistema de ventas',
    icon: <ShoppingCart className="w-5 h-5" />,
    category: 'features',
    content: `
# Módulo de Ventas

## Características Principales

### Sistema de Tickets Múltiples
- Puedes tener hasta 9 tickets abiertos simultáneamente
- Cambia entre tickets usando Ctrl+1-9
- Cada ticket mantiene su propio carrito y cliente

### Búsqueda de Productos
- Busca por nombre, SKU o código de barras
- Usa el escáner para agregar productos rápidamente
- Filtra por categorías

### Gestión de Clientes
- Selecciona un cliente existente o crea uno nuevo
- Activa "Venta rápida" para omitir la selección de cliente
- Los clientes se guardan para futuras compras

### Procesamiento de Pagos
- Soporte para pagos múltiples (efectivo + tarjeta)
- Cálculo automático de cambio
- Impresión automática de recibos
- Apertura automática del cajón de dinero
    `
  },
  {
    id: 'inventory',
    title: 'Gestión de Inventario',
    description: 'Administra tus productos y stock',
    icon: <Package className="w-5 h-5" />,
    category: 'features',
    content: `
# Gestión de Inventario

## Gestión de Productos

### Agregar Productos
1. Ve a Productos > Nuevo Producto
2. Completa la información básica (nombre, precio, SKU)
3. Agrega código de barras si lo tienes
4. Configura el stock mínimo y punto de reorden
5. Guarda el producto

### Control de Stock
- El sistema rastrea el stock automáticamente
- Recibe alertas cuando el stock está bajo
- Usa la recepción para agregar productos al inventario

### Categorías y Variantes
- Organiza productos por categorías
- Crea variantes de productos (tallas, colores, etc.)
- Usa etiquetas para búsquedas rápidas
    `
  },
  {
    id: 'reports',
    title: 'Reportes y Análisis',
    description: 'Genera reportes detallados de tu negocio',
    icon: <BarChart3 className="w-5 h-5" />,
    category: 'features',
    content: `
# Reportes y Análisis

## Tipos de Reportes Disponibles

### Reportes de Ventas
- Ventas por período
- Ventas por producto
- Ventas por cliente
- Ventas por vendedor

### Reportes de Inventario
- Productos más vendidos
- Productos con stock bajo
- Movimientos de inventario
- Valor de inventario

### Reportes Financieros
- Ingresos y egresos
- Métodos de pago utilizados
- Análisis de rentabilidad
- Proyecciones de ventas

## Exportar Reportes
- Exporta a PDF, Excel o CSV
- Programa reportes automáticos
- Comparte reportes por email
    `
  },
  {
    id: 'troubleshooting',
    title: 'Solución de Problemas',
    description: 'Resuelve problemas comunes',
    icon: <AlertCircle className="w-5 h-5" />,
    category: 'troubleshooting',
    content: `
# Solución de Problemas

## Problemas Comunes

### La Impresora No Imprime
1. Verifica que la impresora esté encendida y conectada
2. Revisa la configuración en Hardware > Impresoras
3. Realiza una prueba de impresión
4. Verifica que el papel esté correctamente cargado

### El Cajón de Dinero No Se Abre
1. Verifica la conexión del cajón
2. Revisa la configuración en Hardware
3. Prueba abrir el cajón manualmente
4. Verifica que el comando de apertura sea correcto

### Los Productos No Aparecen
1. Verifica que los productos estén activos
2. Revisa los filtros de búsqueda
3. Verifica que la categoría esté correcta
4. Revisa el stock disponible

### Error al Procesar Pago
1. Verifica la conexión a internet
2. Revisa la configuración del método de pago
3. Verifica que el monto sea correcto
4. Intenta con otro método de pago

### Errores del Sistema
1. Ve a Mantenimiento > Registros para ver los logs de errores
2. Revisa los logs para identificar el problema específico
3. Si el error persiste, contacta al soporte con los logs
4. Puedes descargar los logs desde el módulo de Mantenimiento
    `
  },
  {
    id: 'maintenance',
    title: 'Mantenimiento del Sistema',
    description: 'Guía de mantenimiento y optimización',
    icon: <Wrench className="w-5 h-5" />,
    category: 'advanced',
    content: `
# Mantenimiento del Sistema

## Tareas de Mantenimiento Recomendadas

### Limpieza Regular
- **Limpiar Datos Antiguos**: Elimina registros antiguos para liberar espacio
- **Limpiar Caché**: Elimina archivos temporales y caché del sistema
- **Frecuencia**: Mensual

### Optimización
- **Optimizar Base de Datos**: Reorganiza la estructura para mejorar rendimiento
- **Reindexar Datos**: Reconstruye índices para acelerar búsquedas
- **Frecuencia**: Semanal o cuando notes lentitud

### Respaldos
- **Crear Respaldos**: Realiza copias de seguridad regulares
- **Frecuencia**: Diaria o semanal según volumen de datos
- **Ubicación**: Guarda respaldos en ubicación segura

### Verificación
- **Verificar Integridad**: Detecta inconsistencias en los datos
- **Frecuencia**: Semanal

## Logs de Errores

El sistema registra automáticamente todos los errores en archivos de log:
- **Ubicación**: Carpeta de datos de la aplicación/logs/
- **Formato**: JSON estructurado
- **Retención**: 7 días (se limpian automáticamente)

Puedes ver y descargar los logs desde:
- **Mantenimiento > Registros > Logs de Errores del Sistema**

## Estado del Sistema

Monitorea el estado del sistema desde:
- **Mantenimiento > Estado del Sistema**

Aquí puedes ver:
- Estado de la base de datos
- Uso de almacenamiento
- Rendimiento (CPU, Memoria)
- Integridad de los datos
    `
  }
];

const faqItems: FAQItem[] = [
  {
    id: '1',
    question: '¿Cómo puedo hacer una copia de seguridad de mis datos?',
    answer: 'Ve a Configuración > Respaldos. Desde allí puedes crear respaldos manuales o programar respaldos automáticos. Los respaldos incluyen todos tus datos: productos, clientes, ventas y configuraciones.',
    category: 'configuracion',
    tags: ['respaldo', 'seguridad', 'datos']
  },
  {
    id: '2',
    question: '¿Puedo usar el sistema sin conexión a internet?',
    answer: 'Sí, el sistema funciona completamente sin conexión a internet. Sin embargo, algunas funciones como sincronización en la nube y pagos en línea requieren conexión.',
    category: 'general',
    tags: ['internet', 'offline', 'conexion']
  },
  {
    id: '3',
    question: '¿Cómo agrego un descuento a una venta?',
    answer: 'En el módulo de ventas, puedes agregar un descuento global en el panel del carrito. También puedes agregar descuentos individuales a cada producto. Además, puedes aplicar promociones automáticas desde el botón "Verificar Promociones".',
    category: 'ventas',
    tags: ['descuento', 'promocion', 'venta']
  },
  {
    id: '4',
    question: '¿Cómo configuro una impresora térmica?',
    answer: 'Ve a Hardware > Impresoras. Haz clic en "Agregar Impresora" y selecciona el tipo de conexión (USB, Red, Bluetooth). El sistema detectará automáticamente las impresoras disponibles. Luego configura el ancho de papel y realiza una prueba de impresión.',
    category: 'hardware',
    tags: ['impresora', 'configuracion', 'hardware']
  },
  {
    id: '5',
    question: '¿Puedo tener múltiples usuarios en el sistema?',
    answer: 'Sí, ve a Configuración > Gestión de Usuarios para crear y gestionar usuarios. Puedes asignar diferentes roles y permisos a cada usuario según sus responsabilidades.',
    category: 'usuarios',
    tags: ['usuarios', 'permisos', 'roles']
  },
  {
    id: '6',
    question: '¿Cómo genero una factura?',
    answer: 'Después de completar una venta, puedes generar una factura desde el módulo de Facturas. También puedes crear facturas directamente desde el módulo de ventas seleccionando la opción "Facturar" antes de procesar el pago.',
    category: 'facturacion',
    tags: ['factura', 'venta', 'documento']
  },
  {
    id: '7',
    question: '¿El sistema soporta códigos de barras?',
    answer: 'Sí, el sistema tiene soporte completo para códigos de barras. Puedes escanear códigos de barras para agregar productos rápidamente, y también puedes generar códigos de barras para tus productos desde el módulo de Productos.',
    category: 'productos',
    tags: ['codigo-barras', 'escaner', 'productos']
  },
  {
    id: '8',
    question: '¿Cómo configuro los impuestos?',
    answer: 'Ve a Configuración > Impuestos. Puedes configurar diferentes tasas de impuestos según tu país y tipo de producto. El sistema calculará automáticamente los impuestos en cada venta.',
    category: 'configuracion',
    tags: ['impuestos', 'iva', 'configuracion']
  }
];

export default function HelpModule() {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [expandedFAQ, setExpandedFAQ] = useState<string | null>(null);

  const filteredFAQ = faqItems.filter(item => {
    const matchesSearch = item.question.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.answer.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         item.tags.some(tag => tag.toLowerCase().includes(searchQuery.toLowerCase()));
    const matchesCategory = selectedCategory === 'all' || item.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const categories = Array.from(new Set(faqItems.map(item => item.category)));

  return (
    <div className="flex flex-col h-full p-6 space-y-6">
      {/* Header */}
      <div className="glass rounded-lg p-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold tracking-tight flex items-center gap-3">
              <HelpCircle className="w-8 h-8 text-pos-primary" />
              Centro de Ayuda
            </h1>
            <p className="text-muted-foreground mt-2">
              Encuentra respuestas, guías y documentación para usar NextPOS
            </p>
          </div>
        </div>

        {/* Búsqueda rápida */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Buscar en la ayuda..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10 glass"
          />
        </div>
      </div>

      <Tabs defaultValue="guides" className="flex-1 flex flex-col overflow-hidden">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="guides" className="flex items-center gap-2">
            <Book className="w-4 h-4" />
            Guías
          </TabsTrigger>
          <TabsTrigger value="faq" className="flex items-center gap-2">
            <MessageCircle className="w-4 h-4" />
            Preguntas Frecuentes
          </TabsTrigger>
          <TabsTrigger value="shortcuts" className="flex items-center gap-2">
            <Keyboard className="w-4 h-4" />
            Atajos de Teclado
          </TabsTrigger>
          <TabsTrigger value="contact" className="flex items-center gap-2">
            <Mail className="w-4 h-4" />
            Contacto
          </TabsTrigger>
        </TabsList>

        {/* Guías */}
        <TabsContent value="guides" className="flex-1 overflow-hidden mt-4">
          <ScrollArea className="h-full">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {helpSections.map((section) => (
                <Card key={section.id} className="glass hover:shadow-elevated transition-all">
                  <CardHeader>
                    <div className="flex items-center gap-3 mb-2">
                      <div className="p-2 rounded-lg bg-pos-primary/10 text-pos-primary">
                        {section.icon}
                      </div>
                      <CardTitle className="text-lg">{section.title}</CardTitle>
                    </div>
                    <CardDescription>{section.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-2">
                      <div className="text-sm text-muted-foreground whitespace-pre-line">
                        {section.content.split('\n').slice(0, 5).join('\n')}
                        {section.content.split('\n').length > 5 && '...'}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
            
            {/* Sección de Logs (solo en Electron) */}
            {typeof window !== 'undefined' && (window as any).electronAPI && (
              <Card className="glass mt-4 border-l-4 border-l-pos-primary">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <FileTextIcon className="w-5 h-5" />
                    Logs de Errores del Sistema
                  </CardTitle>
                  <CardDescription>
                    Accede a los logs de errores desde el módulo de Mantenimiento
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2">
                    <p className="text-sm text-muted-foreground">
                      El sistema registra automáticamente todos los errores en archivos de log estructurados.
                      Puedes ver y descargar estos logs desde:
                    </p>
                    <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                      <li>Mantenimiento {'>'} Registros {'>'} Logs de Errores del Sistema</li>
                      <li>Los logs se guardan automáticamente por fecha</li>
                      <li>Se limpian automáticamente después de 7 días</li>
                    </ul>
                    <Button variant="outline" className="w-full" asChild>
                      <a href="#/mantenimiento">
                        Ir a Mantenimiento
                        <ChevronRight className="w-4 h-4 ml-2" />
                      </a>
                    </Button>
                  </div>
                </CardContent>
              </Card>
            )}
          </ScrollArea>
        </TabsContent>

        {/* FAQ */}
        <TabsContent value="faq" className="flex-1 overflow-hidden mt-4">
          <div className="space-y-4">
            {/* Filtros */}
            <div className="flex gap-2 flex-wrap">
              <Button
                variant={selectedCategory === 'all' ? 'default' : 'outline'}
                size="sm"
                onClick={() => setSelectedCategory('all')}
              >
                Todas
              </Button>
              {categories.map((category) => (
                <Button
                  key={category}
                  variant={selectedCategory === category ? 'default' : 'outline'}
                  size="sm"
                  onClick={() => setSelectedCategory(category)}
                >
                  {category.charAt(0).toUpperCase() + category.slice(1)}
                </Button>
              ))}
            </div>

            {/* Lista de FAQ */}
            <ScrollArea className="h-[calc(100vh-300px)]">
              <div className="space-y-3">
                {filteredFAQ.length === 0 ? (
                  <Alert>
                    <AlertCircle className="h-4 w-4" />
                    <AlertDescription>
                      No se encontraron preguntas que coincidan con tu búsqueda.
                    </AlertDescription>
                  </Alert>
                ) : (
                  filteredFAQ.map((item) => (
                    <Card
                      key={item.id}
                      className="glass cursor-pointer hover:shadow-elevated transition-all"
                      onClick={() => setExpandedFAQ(expandedFAQ === item.id ? null : item.id)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1">
                            <div className="flex items-center gap-2 mb-2">
                              <h3 className="font-semibold">{item.question}</h3>
                              <Badge variant="secondary" className="text-xs">
                                {item.category}
                              </Badge>
                            </div>
                            {expandedFAQ === item.id && (
                              <p className="text-sm text-muted-foreground mt-2">
                                {item.answer}
                              </p>
                            )}
                            <div className="flex gap-1 mt-2 flex-wrap">
                              {item.tags.map((tag) => (
                                <Badge key={tag} variant="outline" className="text-xs">
                                  {tag}
                                </Badge>
                              ))}
                            </div>
                          </div>
                          <ChevronRight
                            className={`w-5 h-5 text-muted-foreground transition-transform ${
                              expandedFAQ === item.id ? 'rotate-90' : ''
                            }`}
                          />
                        </div>
                      </CardContent>
                    </Card>
                  ))
                )}
              </div>
            </ScrollArea>
          </div>
        </TabsContent>

        {/* Atajos de Teclado */}
        <TabsContent value="shortcuts" className="flex-1 overflow-hidden mt-4">
          <ScrollArea className="h-full">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ShoppingCart className="w-5 h-5" />
                    Ventas
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Nuevo ticket</span>
                    <Badge variant="outline">Ctrl + T</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Cambiar ticket (1-9)</span>
                    <Badge variant="outline">Ctrl + 1-9</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Cerrar ticket</span>
                    <Badge variant="outline">Ctrl + W</Badge>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Settings className="w-5 h-5" />
                    General
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Abrir ayuda</span>
                    <Badge variant="outline">F1</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Cerrar diálogo</span>
                    <Badge variant="outline">Esc</Badge>
                  </div>
                  <div className="flex justify-between items-center">
                    <span className="text-sm">Buscar</span>
                    <Badge variant="outline">Ctrl + F</Badge>
                  </div>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Contacto */}
        <TabsContent value="contact" className="flex-1 overflow-hidden mt-4">
          <ScrollArea className="h-full">
            <div className="space-y-4">
              <Card className="glass">
                <CardHeader>
                  <CardTitle>¿Necesitas más ayuda?</CardTitle>
                  <CardDescription>
                    Contáctanos a través de cualquiera de estos canales
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="flex items-center gap-3 p-4 glass rounded-lg">
                    <Mail className="w-5 h-5 text-pos-primary" />
                    <div>
                      <p className="font-semibold">Email de Soporte</p>
                      <p className="text-sm text-muted-foreground">soporte@nextpos.com</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 glass rounded-lg">
                    <Phone className="w-5 h-5 text-pos-primary" />
                    <div>
                      <p className="font-semibold">Teléfono</p>
                      <p className="text-sm text-muted-foreground">+52 55 1234 5678</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 glass rounded-lg">
                    <Globe className="w-5 h-5 text-pos-primary" />
                    <div>
                      <p className="font-semibold">Sitio Web</p>
                      <p className="text-sm text-muted-foreground">www.nextpos.com</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 glass rounded-lg">
                    <Clock className="w-5 h-5 text-pos-primary" />
                    <div>
                      <p className="font-semibold">Horario de Atención</p>
                      <p className="text-sm text-muted-foreground">Lun - Vie: 9:00 AM - 6:00 PM</p>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <Card className="glass">
                <CardHeader>
                  <CardTitle>Recursos Adicionales</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <Button variant="outline" className="w-full justify-start">
                    <Video className="w-4 h-4 mr-2" />
                    Video Tutoriales
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <BookOpen className="w-4 h-4 mr-2" />
                    Documentación Completa
                  </Button>
                  <Button variant="outline" className="w-full justify-start">
                    <Download className="w-4 h-4 mr-2" />
                    Descargar Manual PDF
                  </Button>
                </CardContent>
              </Card>
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}


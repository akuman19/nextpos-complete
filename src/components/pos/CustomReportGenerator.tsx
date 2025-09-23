import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Textarea } from '@/components/ui/textarea';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import {
  FileText,
  Plus,
  Settings,
  Download,
  Eye,
  Edit,
  Trash2,
  Copy,
  Save,
  Filter,
  Calendar,
  BarChart3,
  PieChart,
  LineChart,
  Table,
  Users,
  Package,
  DollarSign,
  TrendingUp,
  AlertCircle,
  CheckCircle,
  Clock,
  Tag
} from 'lucide-react';
import {
  ResponsiveContainer,
  LineChart as RechartsLineChart,
  BarChart as RechartsBarChart,
  PieChart as RechartsPieChart,
  Line,
  Bar,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend
} from 'recharts';
import { analyticsService } from '@/services/analyticsService';
import { reportExportService } from '@/services/reportExportService';

// Tipos para el generador de reportes
interface ReportField {
  id: string;
  name: string;
  type: 'metric' | 'dimension' | 'filter';
  category: string;
  description: string;
  format?: 'currency' | 'percentage' | 'number' | 'date' | 'text';
  aggregation?: 'sum' | 'avg' | 'count' | 'max' | 'min';
}

interface ReportFilter {
  field: string;
  operator: 'equals' | 'contains' | 'greater_than' | 'less_than' | 'between' | 'in';
  value: string | number | Date | Array<string | number>;
  label: string;
}

interface ReportVisualization {
  type: 'table' | 'line_chart' | 'bar_chart' | 'pie_chart' | 'metric_cards';
  title: string;
  fields: string[];
  config: {
    xAxis?: string;
    yAxis?: string;
    groupBy?: string;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
    limit?: number;
    showLegend?: boolean;
    showGrid?: boolean;
    colors?: string[];
  };
}

interface CustomReport {
  id: string;
  name: string;
  description: string;
  category: string;
  fields: string[];
  filters: ReportFilter[];
  visualizations: ReportVisualization[];
  schedule?: {
    frequency: 'daily' | 'weekly' | 'monthly';
    time: string;
    email: string[];
  };
  createdAt: Date;
  updatedAt: Date;
  isTemplate: boolean;
  tags: string[];
}

interface ReportData {
  data: any[];
  metadata: {
    totalRecords: number;
    generatedAt: Date;
    executionTime: number;
    filters: ReportFilter[];
  };
}

export default function CustomReportGenerator() {
  const [reports, setReports] = useState<CustomReport[]>([]);
  const [selectedReport, setSelectedReport] = useState<CustomReport | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [previewMode, setPreviewMode] = useState(false);

  // Estados del formulario
  const [reportForm, setReportForm] = useState<Partial<CustomReport>>({
    name: '',
    description: '',
    category: 'sales',
    fields: [],
    filters: [],
    visualizations: [],
    tags: [],
    isTemplate: false
  });

  // Campos disponibles
  const availableFields: ReportField[] = [
    // Métricas de ventas
    { id: 'total_sales', name: 'Ventas Totales', type: 'metric', category: 'sales', description: 'Suma total de ventas', format: 'currency', aggregation: 'sum' },
    { id: 'transaction_count', name: 'Número de Transacciones', type: 'metric', category: 'sales', description: 'Cantidad de transacciones', aggregation: 'count' },
    { id: 'average_ticket', name: 'Ticket Promedio', type: 'metric', category: 'sales', description: 'Valor promedio por transacción', format: 'currency', aggregation: 'avg' },
    { id: 'gross_profit', name: 'Ganancia Bruta', type: 'metric', category: 'sales', description: 'Ganancia antes de gastos', format: 'currency', aggregation: 'sum' },
    { id: 'profit_margin', name: 'Margen de Ganancia', type: 'metric', category: 'sales', description: 'Porcentaje de ganancia', format: 'percentage', aggregation: 'avg' },
    
    // Métricas de productos
    { id: 'units_sold', name: 'Unidades Vendidas', type: 'metric', category: 'products', description: 'Cantidad de productos vendidos', aggregation: 'sum' },
    { id: 'product_revenue', name: 'Ingresos por Producto', type: 'metric', category: 'products', description: 'Ingresos generados por producto', format: 'currency', aggregation: 'sum' },
    { id: 'inventory_value', name: 'Valor de Inventario', type: 'metric', category: 'products', description: 'Valor total del inventario', format: 'currency', aggregation: 'sum' },
    { id: 'stock_turnover', name: 'Rotación de Inventario', type: 'metric', category: 'products', description: 'Veces que rota el inventario', aggregation: 'avg' },
    
    // Métricas de clientes
    { id: 'customer_count', name: 'Número de Clientes', type: 'metric', category: 'customers', description: 'Cantidad de clientes únicos', aggregation: 'count' },
    { id: 'customer_ltv', name: 'Valor de Vida del Cliente', type: 'metric', category: 'customers', description: 'Valor promedio del cliente', format: 'currency', aggregation: 'avg' },
    { id: 'repeat_customers', name: 'Clientes Recurrentes', type: 'metric', category: 'customers', description: 'Clientes que compraron más de una vez', aggregation: 'count' },
    
    // Dimensiones
    { id: 'date', name: 'Fecha', type: 'dimension', category: 'time', description: 'Fecha de la transacción', format: 'date' },
    { id: 'product_name', name: 'Nombre del Producto', type: 'dimension', category: 'products', description: 'Nombre del producto' },
    { id: 'product_category', name: 'Categoría del Producto', type: 'dimension', category: 'products', description: 'Categoría del producto' },
    { id: 'customer_name', name: 'Nombre del Cliente', type: 'dimension', category: 'customers', description: 'Nombre del cliente' },
    { id: 'payment_method', name: 'Método de Pago', type: 'dimension', category: 'payments', description: 'Método utilizado para el pago' },
    { id: 'sales_rep', name: 'Representante de Ventas', type: 'dimension', category: 'sales', description: 'Persona que realizó la venta' },
    { id: 'store_location', name: 'Ubicación de Tienda', type: 'dimension', category: 'sales', description: 'Ubicación donde se realizó la venta' }
  ];

  // Plantillas predefinidas
  const reportTemplates: Partial<CustomReport>[] = [
    {
      name: 'Reporte de Ventas Diarias',
      description: 'Análisis detallado de ventas por día',
      category: 'sales',
      fields: ['date', 'total_sales', 'transaction_count', 'average_ticket'],
      visualizations: [
        {
          type: 'line_chart',
          title: 'Tendencia de Ventas',
          fields: ['date', 'total_sales'],
          config: { xAxis: 'date', yAxis: 'total_sales', showGrid: true }
        },
        {
          type: 'metric_cards',
          title: 'KPIs Principales',
          fields: ['total_sales', 'transaction_count', 'average_ticket'],
          config: {}
        }
      ],
      tags: ['ventas', 'diario', 'kpi'],
      isTemplate: true
    },
    {
      name: 'Análisis de Productos',
      description: 'Rendimiento de productos y categorías',
      category: 'products',
      fields: ['product_name', 'product_category', 'units_sold', 'product_revenue', 'profit_margin'],
      visualizations: [
        {
          type: 'bar_chart',
          title: 'Top Productos por Ventas',
          fields: ['product_name', 'product_revenue'],
          config: { xAxis: 'product_name', yAxis: 'product_revenue', limit: 10 }
        },
        {
          type: 'pie_chart',
          title: 'Ventas por Categoría',
          fields: ['product_category', 'product_revenue'],
          config: { groupBy: 'product_category' }
        }
      ],
      tags: ['productos', 'inventario', 'categorías'],
      isTemplate: true
    },
    {
      name: 'Reporte de Clientes',
      description: 'Análisis del comportamiento de clientes',
      category: 'customers',
      fields: ['customer_name', 'customer_ltv', 'transaction_count', 'total_sales'],
      visualizations: [
        {
          type: 'table',
          title: 'Top Clientes',
          fields: ['customer_name', 'customer_ltv', 'transaction_count'],
          config: { sortBy: 'customer_ltv', sortOrder: 'desc', limit: 20 }
        }
      ],
      tags: ['clientes', 'ltv', 'fidelización'],
      isTemplate: true
    }
  ];

  useEffect(() => {
    loadSavedReports();
  }, []);

  const loadSavedReports = () => {
    const saved = localStorage.getItem('customReports');
    if (saved) {
      const parsedReports = JSON.parse(saved).map((r: any) => ({
        ...r,
        createdAt: new Date(r.createdAt),
        updatedAt: new Date(r.updatedAt)
      }));
      setReports(parsedReports);
    } else {
      // Cargar plantillas por defecto
      const defaultReports = reportTemplates.map((template, index) => ({
        id: `template_${index}`,
        ...template,
        createdAt: new Date(),
        updatedAt: new Date(),
        filters: []
      } as CustomReport));
      setReports(defaultReports);
      localStorage.setItem('customReports', JSON.stringify(defaultReports));
    }
  };

  const saveReport = () => {
    if (!reportForm.name) return;

    const report: CustomReport = {
      id: selectedReport?.id || `report_${Date.now()}`,
      name: reportForm.name!,
      description: reportForm.description || '',
      category: reportForm.category || 'sales',
      fields: reportForm.fields || [],
      filters: reportForm.filters || [],
      visualizations: reportForm.visualizations || [],
      schedule: reportForm.schedule,
      createdAt: selectedReport?.createdAt || new Date(),
      updatedAt: new Date(),
      isTemplate: reportForm.isTemplate || false,
      tags: reportForm.tags || []
    };

    const updatedReports = selectedReport
      ? reports.map(r => r.id === selectedReport.id ? report : r)
      : [...reports, report];

    setReports(updatedReports);
    localStorage.setItem('customReports', JSON.stringify(updatedReports));
    
    setSelectedReport(report);
    setIsEditing(false);
  };

  const deleteReport = (reportId: string) => {
    const updatedReports = reports.filter(r => r.id !== reportId);
    setReports(updatedReports);
    localStorage.setItem('customReports', JSON.stringify(updatedReports));
    
    if (selectedReport?.id === reportId) {
      setSelectedReport(null);
    }
  };

  const generateReportData = async (report: CustomReport): Promise<ReportData> => {
    const startTime = Date.now();
    
    // Simular generación de datos basada en los campos seleccionados
    let data: any[] = [];
    
    // Obtener datos del servicio de analytics
    const filter = { dateRange: { start: new Date(Date.now() - 90 * 24 * 60 * 60 * 1000), end: new Date() } };
    
    if (report.fields.includes('total_sales') || report.fields.includes('date')) {
      const timeSeriesData = analyticsService.getTimeSeriesData(filter, 'day');
      data = timeSeriesData.map(item => ({
        date: item.timestamp.toISOString().split('T')[0],
        total_sales: item.sales,
        transaction_count: item.transactions,
        average_ticket: item.averageTicket,
        customer_count: item.customers
      }));
    }
    
    if (report.fields.some(f => f.startsWith('product_'))) {
      const productMetrics = analyticsService.getProductMetrics(filter);
      const productData = productMetrics.slice(0, 50).map(product => ({
        product_name: product.name,
        product_category: product.category || 'General',
        units_sold: product.unitsSold,
        product_revenue: product.revenue,
        profit_margin: (product.profit / product.revenue) * 100,
        inventory_value: product.stock * product.price
      }));
      
      if (data.length === 0) {
        data = productData;
      }
    }
    
    // Aplicar filtros
    let filteredData = data;
    report.filters.forEach(filter => {
      filteredData = applyFilter(filteredData, filter);
    });
    
    const executionTime = Date.now() - startTime;
    
    return {
      data: filteredData,
      metadata: {
        totalRecords: filteredData.length,
        generatedAt: new Date(),
        executionTime,
        filters: report.filters
      }
    };
  };

  const applyFilter = (data: any[], filter: ReportFilter): any[] => {
    return data.filter(item => {
      const value = item[filter.field];
      const filterValue = filter.value;
      
      switch (filter.operator) {
        case 'equals':
          return value === filterValue;
        case 'contains':
          return String(value).toLowerCase().includes(String(filterValue).toLowerCase());
        case 'greater_than':
          return Number(value) > Number(filterValue);
        case 'less_than':
          return Number(value) < Number(filterValue);
        case 'between':
          if (Array.isArray(filterValue) && filterValue.length === 2) {
            return Number(value) >= Number(filterValue[0]) && Number(value) <= Number(filterValue[1]);
          }
          return true;
        case 'in':
          if (Array.isArray(filterValue)) {
            return filterValue.includes(value);
          }
          return true;
        default:
          return true;
      }
    });
  };

  const runReport = async (report: CustomReport) => {
    setIsGenerating(true);
    try {
      const data = await generateReportData(report);
      setReportData(data);
      setPreviewMode(true);
    } catch (error) {
      console.error('Error generating report:', error);
    } finally {
      setIsGenerating(false);
    }
  };

  const exportReport = async (format: 'pdf' | 'excel' | 'csv') => {
    if (!selectedReport || !reportData) return;
    
    try {
      switch (format) {
        case 'pdf':
          await reportExportService.exportToPDF(
            selectedReport.name,
            reportData.data,
            selectedReport.visualizations
          );
          break;
        case 'excel':
          await reportExportService.exportToExcel(
            selectedReport.name,
            reportData.data,
            selectedReport.visualizations
          );
          break;
        case 'csv':
          reportExportService.exportToCSV(selectedReport.name, reportData.data);
          break;
      }
    } catch (error) {
      console.error('Error exporting report:', error);
    }
  };

  const renderVisualization = (viz: ReportVisualization, data: any[]) => {
    const chartData = data.slice(0, viz.config.limit || 50);
    
    switch (viz.type) {
      case 'line_chart':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <RechartsLineChart data={chartData}>
              {viz.config.showGrid && <CartesianGrid strokeDasharray="3 3" />}
              <XAxis dataKey={viz.config.xAxis} />
              <YAxis />
              <Tooltip />
              {viz.config.showLegend && <Legend />}
              <Line
                type="monotone"
                dataKey={viz.config.yAxis}
                stroke="#8884d8"
                strokeWidth={2}
              />
            </RechartsLineChart>
          </ResponsiveContainer>
        );
      
      case 'bar_chart':
        return (
          <ResponsiveContainer width="100%" height={300}>
            <RechartsBarChart data={chartData}>
              {viz.config.showGrid && <CartesianGrid strokeDasharray="3 3" />}
              <XAxis dataKey={viz.config.xAxis} />
              <YAxis />
              <Tooltip />
              {viz.config.showLegend && <Legend />}
              <Bar dataKey={viz.config.yAxis} fill="#8884d8" />
            </RechartsBarChart>
          </ResponsiveContainer>
        );
      
      case 'pie_chart':
        const pieData = chartData.map((item, index) => ({
          ...item,
          fill: viz.config.colors?.[index % (viz.config.colors?.length || 1)] || `hsl(${index * 45}, 70%, 50%)`
        }));
        
        return (
          <ResponsiveContainer width="100%" height={300}>
            <RechartsPieChart>
              <Pie
                data={pieData}
                dataKey={viz.config.yAxis}
                nameKey={viz.config.xAxis}
                cx="50%"
                cy="50%"
                outerRadius={80}
                label
              >
                {pieData.map((entry, index) => (
                  <Cell key={`cell-${index}`} fill={entry.fill} />
                ))}
              </Pie>
              <Tooltip />
              {viz.config.showLegend && <Legend />}
            </RechartsPieChart>
          </ResponsiveContainer>
        );
      
      case 'table':
        const sortedData = viz.config.sortBy 
          ? [...chartData].sort((a, b) => {
              const aVal = a[viz.config.sortBy!];
              const bVal = b[viz.config.sortBy!];
              const order = viz.config.sortOrder === 'desc' ? -1 : 1;
              return aVal > bVal ? order : aVal < bVal ? -order : 0;
            })
          : chartData;
        
        return (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse border border-gray-300">
              <thead>
                <tr className="bg-gray-50">
                  {viz.fields.map(field => (
                    <th key={field} className="border border-gray-300 px-4 py-2 text-left">
                      {availableFields.find(f => f.id === field)?.name || field}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {sortedData.map((row, index) => (
                  <tr key={index} className={index % 2 === 0 ? 'bg-white' : 'bg-gray-50'}>
                    {viz.fields.map(field => (
                      <td key={field} className="border border-gray-300 px-4 py-2">
                        {formatFieldValue(row[field], availableFields.find(f => f.id === field)?.format)}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      
      case 'metric_cards':
        return (
          <div className="grid gap-4 md:grid-cols-3">
            {viz.fields.map(field => {
              const fieldDef = availableFields.find(f => f.id === field);
              const value = calculateMetricValue(data, field, fieldDef?.aggregation);
              
              return (
                <Card key={field}>
                  <CardHeader className="pb-2">
                    <CardTitle className="text-sm font-medium">
                      {fieldDef?.name || field}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">
                      {formatFieldValue(value, fieldDef?.format)}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        );
      
      default:
        return <div>Tipo de visualización no soportado</div>;
    }
  };

  const calculateMetricValue = (data: any[], field: string, aggregation?: string): number => {
    if (data.length === 0) return 0;
    
    const values = data.map(item => Number(item[field]) || 0);
    
    switch (aggregation) {
      case 'sum':
        return values.reduce((sum, val) => sum + val, 0);
      case 'avg':
        return values.reduce((sum, val) => sum + val, 0) / values.length;
      case 'count':
        return values.length;
      case 'max':
        return Math.max(...values);
      case 'min':
        return Math.min(...values);
      default:
        return values[0] || 0;
    }
  };

  const formatFieldValue = (value: any, format?: string): string => {
    if (value == null) return '-';
    
    switch (format) {
      case 'currency':
        return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'USD' }).format(Number(value));
      case 'percentage':
        return `${Number(value).toFixed(1)}%`;
      case 'number':
        return Number(value).toLocaleString();
      case 'date':
        return new Date(value).toLocaleDateString();
      default:
        return String(value);
    }
  };

  const newReport = () => {
    setReportForm({
      name: '',
      description: '',
      category: 'sales',
      fields: [],
      filters: [],
      visualizations: [],
      tags: [],
      isTemplate: false
    });
    setSelectedReport(null);
    setIsEditing(true);
    setPreviewMode(false);
  };

  const editReport = (report: CustomReport) => {
    setReportForm({ ...report });
    setSelectedReport(report);
    setIsEditing(true);
    setPreviewMode(false);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Generador de Reportes</h1>
          <p className="text-muted-foreground">
            Crea reportes personalizados con visualizaciones avanzadas
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button variant="outline" onClick={newReport}>
            <Plus className="h-4 w-4 mr-2" />
            Nuevo Reporte
          </Button>
          {selectedReport && (
            <>
              <Button variant="outline" onClick={() => editReport(selectedReport)}>
                <Edit className="h-4 w-4 mr-2" />
                Editar
              </Button>
              <Button onClick={() => runReport(selectedReport)} disabled={isGenerating}>
                <Eye className="h-4 w-4 mr-2" />
                {isGenerating ? 'Generando...' : 'Ver Reporte'}
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-12">
        {/* Lista de Reportes */}
        <div className="md:col-span-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <FileText className="h-5 w-5" />
                Mis Reportes
              </CardTitle>
            </CardHeader>
            <CardContent className="p-0">
              <div className="space-y-1">
                {reports.map(report => (
                  <div
                    key={report.id}
                    className={`p-3 cursor-pointer hover:bg-gray-50 border-l-4 ${
                      selectedReport?.id === report.id ? 'border-blue-500 bg-blue-50' : 'border-transparent'
                    }`}
                    onClick={() => setSelectedReport(report)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex-1 min-w-0">
                        <h3 className="font-medium truncate">{report.name}</h3>
                        <p className="text-sm text-muted-foreground truncate">
                          {report.description}
                        </p>
                        <div className="flex items-center gap-2 mt-2">
                          <Badge variant="outline" className="text-xs">
                            {report.category}
                          </Badge>
                          {report.isTemplate && (
                            <Badge variant="secondary" className="text-xs">
                              Plantilla
                            </Badge>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center space-x-1">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            editReport(report);
                          }}
                        >
                          <Edit className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={(e) => {
                            e.stopPropagation();
                            deleteReport(report.id);
                          }}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Contenido Principal */}
        <div className="md:col-span-8">
          {isEditing ? (
            /* Editor de Reportes */
            <Card>
              <CardHeader>
                <CardTitle>
                  {selectedReport ? 'Editar Reporte' : 'Nuevo Reporte'}
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Información Básica */}
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <Label htmlFor="name">Nombre del Reporte</Label>
                    <Input
                      id="name"
                      value={reportForm.name || ''}
                      onChange={(e) => setReportForm({ ...reportForm, name: e.target.value })}
                      placeholder="Ej: Ventas Mensuales"
                    />
                  </div>
                  <div>
                    <Label htmlFor="category">Categoría</Label>
                    <Select value={reportForm.category} onValueChange={(value) => setReportForm({ ...reportForm, category: value })}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="sales">Ventas</SelectItem>
                        <SelectItem value="products">Productos</SelectItem>
                        <SelectItem value="customers">Clientes</SelectItem>
                        <SelectItem value="inventory">Inventario</SelectItem>
                        <SelectItem value="financial">Financiero</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div>
                  <Label htmlFor="description">Descripción</Label>
                  <Textarea
                    id="description"
                    value={reportForm.description || ''}
                    onChange={(e) => setReportForm({ ...reportForm, description: e.target.value })}
                    placeholder="Describe el propósito de este reporte..."
                  />
                </div>

                {/* Selección de Campos */}
                <div>
                  <Label>Campos del Reporte</Label>
                  <div className="border rounded-lg p-4 space-y-3 max-h-60 overflow-y-auto">
                    {availableFields.map(field => (
                      <div key={field.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={field.id}
                          checked={reportForm.fields?.includes(field.id) || false}
                          onCheckedChange={(checked) => {
                            const currentFields = reportForm.fields || [];
                            const newFields = checked
                              ? [...currentFields, field.id]
                              : currentFields.filter(f => f !== field.id);
                            setReportForm({ ...reportForm, fields: newFields });
                          }}
                        />
                        <div className="flex-1">
                          <label htmlFor={field.id} className="text-sm font-medium cursor-pointer">
                            {field.name}
                          </label>
                          <p className="text-xs text-muted-foreground">
                            {field.description}
                          </p>
                        </div>
                        <Badge variant="outline" className="text-xs">
                          {field.category}
                        </Badge>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Acciones */}
                <div className="flex justify-between">
                  <Button variant="outline" onClick={() => setIsEditing(false)}>
                    Cancelar
                  </Button>
                  <Button onClick={saveReport} disabled={!reportForm.name}>
                    <Save className="h-4 w-4 mr-2" />
                    Guardar Reporte
                  </Button>
                </div>
              </CardContent>
            </Card>
          ) : previewMode && reportData ? (
            /* Vista de Reporte */
            <div className="space-y-6">
              {/* Header del Reporte */}
              <Card>
                <CardHeader>
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle>{selectedReport?.name}</CardTitle>
                      <CardDescription>
                        {selectedReport?.description}
                      </CardDescription>
                    </div>
                    <div className="flex items-center space-x-2">
                      <Button variant="outline" onClick={() => exportReport('csv')}>
                        <Download className="h-4 w-4 mr-2" />
                        CSV
                      </Button>
                      <Button variant="outline" onClick={() => exportReport('excel')}>
                        <Download className="h-4 w-4 mr-2" />
                        Excel
                      </Button>
                      <Button variant="outline" onClick={() => exportReport('pdf')}>
                        <Download className="h-4 w-4 mr-2" />
                        PDF
                      </Button>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-4 md:grid-cols-3">
                    <div className="flex items-center gap-2">
                      <Clock className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        Generado: {reportData.metadata.generatedAt.toLocaleString()}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Table className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {reportData.metadata.totalRecords} registros
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-muted-foreground" />
                      <span className="text-sm">
                        {reportData.metadata.executionTime}ms
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Visualizaciones */}
              {selectedReport?.visualizations.map((viz, index) => (
                <Card key={index}>
                  <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                      {viz.type === 'line_chart' && <LineChart className="h-5 w-5" />}
                      {viz.type === 'bar_chart' && <BarChart3 className="h-5 w-5" />}
                      {viz.type === 'pie_chart' && <PieChart className="h-5 w-5" />}
                      {viz.type === 'table' && <Table className="h-5 w-5" />}
                      {viz.type === 'metric_cards' && <DollarSign className="h-5 w-5" />}
                      {viz.title}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    {renderVisualization(viz, reportData.data)}
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : selectedReport ? (
            /* Vista de Detalles del Reporte */
            <Card>
              <CardHeader>
                <CardTitle>{selectedReport.name}</CardTitle>
                <CardDescription>{selectedReport.description}</CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="grid gap-4 md:grid-cols-2">
                  <div>
                    <h3 className="font-medium mb-2">Información General</h3>
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span>Categoría:</span>
                        <Badge variant="outline">{selectedReport.category}</Badge>
                      </div>
                      <div className="flex justify-between">
                        <span>Campos:</span>
                        <span>{selectedReport.fields.length} campos</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Visualizaciones:</span>
                        <span>{selectedReport.visualizations.length} gráficos</span>
                      </div>
                      <div className="flex justify-between">
                        <span>Última actualización:</span>
                        <span>{selectedReport.updatedAt.toLocaleDateString()}</span>
                      </div>
                    </div>
                  </div>
                  
                  <div>
                    <h3 className="font-medium mb-2">Campos Incluidos</h3>
                    <div className="space-y-1">
                      {selectedReport.fields.map(fieldId => {
                        const field = availableFields.find(f => f.id === fieldId);
                        return (
                          <div key={fieldId} className="text-sm flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {field?.category}
                            </Badge>
                            {field?.name || fieldId}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {selectedReport.tags.length > 0 && (
                  <div>
                    <h3 className="font-medium mb-2">Etiquetas</h3>
                    <div className="flex flex-wrap gap-2">
                      {selectedReport.tags.map(tag => (
                        <Badge key={tag} variant="secondary">
                          <Tag className="h-3 w-3 mr-1" />
                          {tag}
                        </Badge>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>
          ) : (
            /* Estado Vacío */
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <FileText className="h-12 w-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-medium mb-2">No hay reporte seleccionado</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Selecciona un reporte de la lista o crea uno nuevo para comenzar
                </p>
                <Button onClick={newReport}>
                  <Plus className="h-4 w-4 mr-2" />
                  Crear Nuevo Reporte
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
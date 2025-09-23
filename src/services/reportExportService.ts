import { analyticsService, SalesMetrics, ProductMetrics, CustomerMetrics, PaymentMethodMetrics, TimeSeriesData } from './analyticsService';

// Tipos para exportación
export interface ExportOptions {
  format: 'pdf' | 'excel' | 'csv';
  title: string;
  subtitle?: string;
  includeCharts?: boolean;
  includeHeader?: boolean;
  includeFooter?: boolean;
  orientation?: 'portrait' | 'landscape';
  pageSize?: 'A4' | 'letter' | 'legal';
  templateType?: 'sales' | 'products' | 'customers' | 'payments' | 'comprehensive';
}

export interface ExportData {
  metrics?: SalesMetrics;
  products?: ProductMetrics[];
  customers?: CustomerMetrics[];
  paymentMethods?: PaymentMethodMetrics[];
  timeSeries?: TimeSeriesData[];
  customData?: any[];
  charts?: ChartData[];
}

export interface ChartData {
  type: 'line' | 'bar' | 'pie' | 'doughnut';
  title: string;
  data: any[];
  labels: string[];
  options?: any;
}

export class ReportExportService {
  
  // Exportar a PDF usando jsPDF
  async exportToPDF(data: ExportData, options: ExportOptions): Promise<void> {
    try {
      // Verificar si las librerías están disponibles
      let jsPDF: any, autoTable: any;
      
      try {
        const jsPDFModule = await import('jspdf');
        jsPDF = jsPDFModule.jsPDF;
        const autoTableModule = await import('jspdf-autotable');
        autoTable = autoTableModule.default;
      } catch (importError) {
        console.warn('PDF libraries not available, falling back to simple text export');
        this.exportToTextFile(data, options, 'pdf');
        return;
      }

      const doc = new jsPDF({
        orientation: options.orientation || 'portrait',
        unit: 'mm',
        format: options.pageSize || 'A4'
      });

      let yPosition = 20;

      // Header
      if (options.includeHeader !== false) {
        yPosition = this.addPDFHeader(doc, options, yPosition);
      }

      // Contenido según el tipo de template
      switch (options.templateType) {
        case 'sales':
          yPosition = await this.addSalesDataToPDF(doc, data, yPosition);
          break;
        case 'products':
          yPosition = await this.addProductsDataToPDF(doc, data, yPosition);
          break;
        case 'customers':
          yPosition = await this.addCustomersDataToPDF(doc, data, yPosition);
          break;
        case 'payments':
          yPosition = await this.addPaymentsDataToPDF(doc, data, yPosition);
          break;
        case 'comprehensive':
          yPosition = await this.addComprehensiveDataToPDF(doc, data, yPosition);
          break;
        default:
          yPosition = await this.addSalesDataToPDF(doc, data, yPosition);
      }

      // Footer
      if (options.includeFooter !== false) {
        this.addPDFFooter(doc);
      }

      // Descargar archivo
      const fileName = `${options.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.pdf`;
      doc.save(fileName);

    } catch (error) {
      console.error('Error exporting to PDF:', error);
      throw new Error('Error al exportar a PDF');
    }
  }

  // Exportar a Excel usando SheetJS
  async exportToExcel(data: ExportData, options: ExportOptions): Promise<void> {
    try {
      // Verificar si la librería está disponible
      let XLSX: any;
      
      try {
        XLSX = await import('xlsx');
      } catch (importError) {
        console.warn('Excel library not available, falling back to CSV export');
        await this.exportToCSV(data, { ...options, format: 'csv' });
        return;
      }

      const workbook = XLSX.utils.book_new();

      // Hoja de resumen si hay métricas
      if (data.metrics) {
        const summaryData = this.prepareSummaryDataForExcel(data.metrics);
        const summarySheet = XLSX.utils.json_to_sheet(summaryData);
        XLSX.utils.book_append_sheet(workbook, summarySheet, 'Resumen');
      }

      // Hoja de productos
      if (data.products && data.products.length > 0) {
        const productsSheet = XLSX.utils.json_to_sheet(
          data.products.map(p => ({
            'Código': p.id,
            'Nombre': p.name,
            'Categoría': p.category,
            'Cantidad Vendida': p.quantitySold,
            'Ingresos': p.revenue,
            'Ganancia': p.profit,
            'Margen (%)': p.profitMargin.toFixed(2),
            'Costo': p.costOfGoods,
            'Precio Promedio': p.averagePrice,
            'Stock Actual': p.stockLevel,
            'Popularidad': p.popularity.toFixed(1)
          }))
        );
        XLSX.utils.book_append_sheet(workbook, productsSheet, 'Productos');
      }

      // Hoja de clientes
      if (data.customers && data.customers.length > 0) {
        const customersSheet = XLSX.utils.json_to_sheet(
          data.customers.map(c => ({
            'ID': c.id,
            'Nombre': c.name,
            'Total Compras': c.totalPurchases,
            'Total Gastado': c.totalSpent,
            'Ticket Promedio': c.averageOrderValue,
            'Última Compra': c.lastPurchase.toLocaleDateString(),
            'Frecuencia (días)': c.frequency.toFixed(1),
            'Segmento': c.segment,
            'Límite Crédito': c.creditLimit || 0,
            'Crédito Usado': c.creditUsed || 0
          }))
        );
        XLSX.utils.book_append_sheet(workbook, customersSheet, 'Clientes');
      }

      // Hoja de métodos de pago
      if (data.paymentMethods && data.paymentMethods.length > 0) {
        const paymentsSheet = XLSX.utils.json_to_sheet(
          data.paymentMethods.map(p => ({
            'Método': p.method,
            'Total': p.totalAmount,
            'Transacciones': p.transactionCount,
            'Promedio': p.averageAmount,
            'Porcentaje (%)': p.percentage.toFixed(2),
            'Comisiones': p.fees,
            'Neto': p.netAmount,
            'Tiempo Proceso (s)': p.processingTime.toFixed(2),
            'Tasa Éxito (%)': p.successRate.toFixed(2)
          }))
        );
        XLSX.utils.book_append_sheet(workbook, paymentsSheet, 'Métodos de Pago');
      }

      // Hoja de series temporales
      if (data.timeSeries && data.timeSeries.length > 0) {
        const timeSeriesSheet = XLSX.utils.json_to_sheet(
          data.timeSeries.map(t => ({
            'Fecha': t.timestamp.toLocaleDateString(),
            'Ventas': t.sales,
            'Transacciones': t.transactions,
            'Clientes': t.customers,
            'Ticket Promedio': t.averageTicket,
            'Ganancia': t.profit
          }))
        );
        XLSX.utils.book_append_sheet(workbook, timeSeriesSheet, 'Series Temporales');
      }

      // Descargar archivo
      const fileName = `${options.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.xlsx`;
      XLSX.writeFile(workbook, fileName);

    } catch (error) {
      console.error('Error exporting to Excel:', error);
      throw new Error('Error al exportar a Excel');
    }
  }

  // Exportar a CSV
  async exportToCSV(data: ExportData, options: ExportOptions): Promise<void> {
    try {
      let csvContent = '';
      
      // Agregar título
      csvContent += `${options.title}\n`;
      if (options.subtitle) {
        csvContent += `${options.subtitle}\n`;
      }
      csvContent += `Generado el: ${new Date().toLocaleDateString()}\n\n`;

      // Procesar datos según el tipo
      switch (options.templateType) {
        case 'sales':
          if (data.metrics) {
            csvContent += this.prepareSalesCSV(data.metrics);
          }
          break;
        case 'products':
          if (data.products) {
            csvContent += this.prepareProductsCSV(data.products);
          }
          break;
        case 'customers':
          if (data.customers) {
            csvContent += this.prepareCustomersCSV(data.customers);
          }
          break;
        case 'payments':
          if (data.paymentMethods) {
            csvContent += this.preparePaymentsCSV(data.paymentMethods);
          }
          break;
        default:
          csvContent += this.prepareGenericCSV(data);
      }

      // Descargar archivo
      const fileName = `${options.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.csv`;
      this.downloadCSV(csvContent, fileName);

    } catch (error) {
      console.error('Error exporting to CSV:', error);
      throw new Error('Error al exportar a CSV');
    }
  }

  // Métodos privados para PDF
  private addPDFHeader(doc: any, options: ExportOptions, yPosition: number): number {
    // Título principal
    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text(options.title, 20, yPosition);
    yPosition += 10;

    // Subtítulo
    if (options.subtitle) {
      doc.setFontSize(14);
      doc.setFont('helvetica', 'normal');
      doc.text(options.subtitle, 20, yPosition);
      yPosition += 8;
    }

    // Fecha de generación
    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Generado el: ${new Date().toLocaleDateString()} a las ${new Date().toLocaleTimeString()}`, 20, yPosition);
    yPosition += 15;

    return yPosition;
  }

  private addPDFFooter(doc: any): void {
    const pageCount = doc.internal.getNumberOfPages();
    const pageSize = doc.internal.pageSize;
    const pageHeight = pageSize.height || pageSize.getHeight();

    for (let i = 1; i <= pageCount; i++) {
      doc.setPage(i);
      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.text(`Página ${i} de ${pageCount}`, 20, pageHeight - 10);
      doc.text(`NextPOS - ${new Date().getFullYear()}`, pageSize.width - 80, pageHeight - 10);
    }
  }

  private async addSalesDataToPDF(doc: any, data: ExportData, yPosition: number): Promise<number> {
    if (!data.metrics) return yPosition;

    const metrics = data.metrics;

    // Título de sección
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Métricas de Ventas', 20, yPosition);
    yPosition += 10;

    // Tabla de métricas principales
    const metricsData = [
      ['Total de Ventas', `$${metrics.totalSales.toLocaleString()}`],
      ['Total de Transacciones', metrics.totalTransactions.toLocaleString()],
      ['Ticket Promedio', `$${metrics.averageTicket.toFixed(2)}`],
      ['Total de Artículos', metrics.totalItems.toLocaleString()],
      ['Clientes Únicos', metrics.totalCustomers.toLocaleString()],
      ['Tasa de Conversión', `${metrics.conversionRate.toFixed(2)}%`],
      ['Ganancia Bruta', `$${metrics.grossProfit.toLocaleString()}`],
      ['Ganancia Neta', `$${metrics.netProfit.toLocaleString()}`],
      ['Margen de Ganancia', `${metrics.profitMargin.toFixed(2)}%`]
    ];

    const { default: autoTable } = await import('jspdf-autotable');
    
    (doc as any).autoTable({
      startY: yPosition,
      head: [['Métrica', 'Valor']],
      body: metricsData,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [66, 66, 66] },
      margin: { left: 20 }
    });

    return (doc as any).lastAutoTable.finalY + 10;
  }

  private async addProductsDataToPDF(doc: any, data: ExportData, yPosition: number): Promise<number> {
    if (!data.products || data.products.length === 0) return yPosition;

    // Título de sección
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Reporte de Productos', 20, yPosition);
    yPosition += 10;

    // Preparar datos para la tabla
    const productsData = data.products.slice(0, 20).map(p => [
      p.name.substring(0, 20),
      p.quantitySold.toString(),
      `$${p.revenue.toLocaleString()}`,
      `$${p.profit.toFixed(0)}`,
      `${p.profitMargin.toFixed(1)}%`,
      p.stockLevel.toString()
    ]);

    const { default: autoTable } = await import('jspdf-autotable');
    
    (doc as any).autoTable({
      startY: yPosition,
      head: [['Producto', 'Vendido', 'Ingresos', 'Ganancia', 'Margen', 'Stock']],
      body: productsData,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [66, 66, 66] },
      margin: { left: 20 },
      columnStyles: {
        0: { cellWidth: 40 },
        1: { cellWidth: 20 },
        2: { cellWidth: 25 },
        3: { cellWidth: 25 },
        4: { cellWidth: 20 },
        5: { cellWidth: 20 }
      }
    });

    return (doc as any).lastAutoTable.finalY + 10;
  }

  private async addCustomersDataToPDF(doc: any, data: ExportData, yPosition: number): Promise<number> {
    if (!data.customers || data.customers.length === 0) return yPosition;

    // Título de sección
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Reporte de Clientes', 20, yPosition);
    yPosition += 10;

    // Preparar datos para la tabla
    const customersData = data.customers.slice(0, 20).map(c => [
      c.name.substring(0, 25),
      c.totalPurchases.toString(),
      `$${c.totalSpent.toLocaleString()}`,
      `$${c.averageOrderValue.toFixed(0)}`,
      c.segment,
      c.lastPurchase.toLocaleDateString()
    ]);

    const { default: autoTable } = await import('jspdf-autotable');
    
    (doc as any).autoTable({
      startY: yPosition,
      head: [['Cliente', 'Compras', 'Total Gastado', 'Ticket Prom.', 'Segmento', 'Última Compra']],
      body: customersData,
      styles: { fontSize: 8 },
      headStyles: { fillColor: [66, 66, 66] },
      margin: { left: 20 }
    });

    return (doc as any).lastAutoTable.finalY + 10;
  }

  private async addPaymentsDataToPDF(doc: any, data: ExportData, yPosition: number): Promise<number> {
    if (!data.paymentMethods || data.paymentMethods.length === 0) return yPosition;

    // Título de sección
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('Reporte de Métodos de Pago', 20, yPosition);
    yPosition += 10;

    // Preparar datos para la tabla
    const paymentsData = data.paymentMethods.map(p => [
      p.method,
      p.transactionCount.toString(),
      `$${p.totalAmount.toLocaleString()}`,
      `${p.percentage.toFixed(1)}%`,
      `$${p.fees.toFixed(0)}`,
      `${p.successRate.toFixed(1)}%`
    ]);

    const { default: autoTable } = await import('jspdf-autotable');
    
    (doc as any).autoTable({
      startY: yPosition,
      head: [['Método', 'Transacciones', 'Total', 'Porcentaje', 'Comisiones', 'Éxito']],
      body: paymentsData,
      styles: { fontSize: 10 },
      headStyles: { fillColor: [66, 66, 66] },
      margin: { left: 20 }
    });

    return (doc as any).lastAutoTable.finalY + 10;
  }

  private async addComprehensiveDataToPDF(doc: any, data: ExportData, yPosition: number): Promise<number> {
    // Agregar todas las secciones
    yPosition = await this.addSalesDataToPDF(doc, data, yPosition);
    
    if (yPosition > 200) {
      doc.addPage();
      yPosition = 20;
    }
    
    yPosition = await this.addProductsDataToPDF(doc, data, yPosition);
    
    if (yPosition > 200) {
      doc.addPage();
      yPosition = 20;
    }
    
    yPosition = await this.addPaymentsDataToPDF(doc, data, yPosition);

    return yPosition;
  }

  // Métodos privados para Excel
  private prepareSummaryDataForExcel(metrics: SalesMetrics): any[] {
    return [
      { Métrica: 'Total de Ventas', Valor: metrics.totalSales },
      { Métrica: 'Total de Transacciones', Valor: metrics.totalTransactions },
      { Métrica: 'Ticket Promedio', Valor: metrics.averageTicket },
      { Métrica: 'Total de Artículos', Valor: metrics.totalItems },
      { Métrica: 'Clientes Únicos', Valor: metrics.totalCustomers },
      { Métrica: 'Tasa de Conversión (%)', Valor: metrics.conversionRate },
      { Métrica: 'Ganancia Bruta', Valor: metrics.grossProfit },
      { Métrica: 'Ganancia Neta', Valor: metrics.netProfit },
      { Métrica: 'Margen de Ganancia (%)', Valor: metrics.profitMargin }
    ];
  }

  // Métodos privados para CSV
  private prepareSalesCSV(metrics: SalesMetrics): string {
    return `Métricas de Ventas\n` +
           `Total de Ventas,$${metrics.totalSales.toLocaleString()}\n` +
           `Total de Transacciones,${metrics.totalTransactions}\n` +
           `Ticket Promedio,$${metrics.averageTicket.toFixed(2)}\n` +
           `Total de Artículos,${metrics.totalItems}\n` +
           `Clientes Únicos,${metrics.totalCustomers}\n` +
           `Tasa de Conversión,${metrics.conversionRate.toFixed(2)}%\n` +
           `Ganancia Bruta,$${metrics.grossProfit.toLocaleString()}\n` +
           `Ganancia Neta,$${metrics.netProfit.toLocaleString()}\n` +
           `Margen de Ganancia,${metrics.profitMargin.toFixed(2)}%\n\n`;
  }

  private prepareProductsCSV(products: ProductMetrics[]): string {
    let csv = 'Reporte de Productos\n';
    csv += 'Nombre,Categoría,Cantidad Vendida,Ingresos,Ganancia,Margen (%),Stock\n';
    
    products.forEach(p => {
      csv += `"${p.name}","${p.category}",${p.quantitySold},$${p.revenue.toFixed(2)},$${p.profit.toFixed(2)},${p.profitMargin.toFixed(2)},${p.stockLevel}\n`;
    });
    
    return csv + '\n';
  }

  private prepareCustomersCSV(customers: CustomerMetrics[]): string {
    let csv = 'Reporte de Clientes\n';
    csv += 'Nombre,Total Compras,Total Gastado,Ticket Promedio,Segmento,Última Compra\n';
    
    customers.forEach(c => {
      csv += `"${c.name}",${c.totalPurchases},$${c.totalSpent.toFixed(2)},$${c.averageOrderValue.toFixed(2)},"${c.segment}",${c.lastPurchase.toLocaleDateString()}\n`;
    });
    
    return csv + '\n';
  }

  private preparePaymentsCSV(payments: PaymentMethodMetrics[]): string {
    let csv = 'Reporte de Métodos de Pago\n';
    csv += 'Método,Transacciones,Total,Porcentaje (%),Comisiones,Tasa de Éxito (%)\n';
    
    payments.forEach(p => {
      csv += `"${p.method}",${p.transactionCount},$${p.totalAmount.toFixed(2)},${p.percentage.toFixed(2)},$${p.fees.toFixed(2)},${p.successRate.toFixed(2)}\n`;
    });
    
    return csv + '\n';
  }

  private prepareGenericCSV(data: ExportData): string {
    let csv = '';
    
    if (data.metrics) {
      csv += this.prepareSalesCSV(data.metrics);
    }
    
    if (data.products) {
      csv += this.prepareProductsCSV(data.products);
    }
    
    if (data.customers) {
      csv += this.prepareCustomersCSV(data.customers);
    }
    
    if (data.paymentMethods) {
      csv += this.preparePaymentsCSV(data.paymentMethods);
    }
    
    return csv;
  }

  private downloadCSV(content: string, fileName: string): void {
    const BOM = '\uFEFF'; // Byte Order Mark para UTF-8
    const blob = new Blob([BOM + content], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', fileName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  }

  // Método de fallback para exportación de texto
  private exportToTextFile(data: ExportData, options: ExportOptions, extension: string): void {
    let content = '';
    content += `${options.title}\n`;
    content += `${'='.repeat(options.title.length)}\n\n`;
    
    if (options.subtitle) {
      content += `${options.subtitle}\n\n`;
    }
    
    content += `Generado el: ${new Date().toLocaleDateString()} a las ${new Date().toLocaleTimeString()}\n\n`;

    // Agregar datos según el tipo
    if (data.metrics) {
      content += this.formatMetricsAsText(data.metrics);
    }
    
    if (data.products && data.products.length > 0) {
      content += this.formatProductsAsText(data.products);
    }
    
    if (data.customers && data.customers.length > 0) {
      content += this.formatCustomersAsText(data.customers);
    }
    
    if (data.paymentMethods && data.paymentMethods.length > 0) {
      content += this.formatPaymentMethodsAsText(data.paymentMethods);
    }

    const fileName = `${options.title.replace(/\s+/g, '_')}_${new Date().toISOString().split('T')[0]}.txt`;
    this.downloadTextFile(content, fileName);
  }

  private formatMetricsAsText(metrics: SalesMetrics): string {
    return `MÉTRICAS DE VENTAS\n` +
           `-----------------\n` +
           `Total de Ventas: $${metrics.totalSales.toLocaleString()}\n` +
           `Total de Transacciones: ${metrics.totalTransactions.toLocaleString()}\n` +
           `Ticket Promedio: $${metrics.averageTicket.toFixed(2)}\n` +
           `Total de Artículos: ${metrics.totalItems.toLocaleString()}\n` +
           `Clientes Únicos: ${metrics.totalCustomers.toLocaleString()}\n` +
           `Tasa de Conversión: ${metrics.conversionRate.toFixed(2)}%\n` +
           `Ganancia Bruta: $${metrics.grossProfit.toLocaleString()}\n` +
           `Ganancia Neta: $${metrics.netProfit.toLocaleString()}\n` +
           `Margen de Ganancia: ${metrics.profitMargin.toFixed(2)}%\n\n`;
  }

  private formatProductsAsText(products: ProductMetrics[]): string {
    let text = `PRODUCTOS MÁS VENDIDOS\n` +
               `---------------------\n`;
    
    products.slice(0, 10).forEach((product, index) => {
      text += `${index + 1}. ${product.name}\n` +
              `   Vendidos: ${product.quantitySold} | Ingresos: $${product.revenue.toLocaleString()} | ` +
              `Ganancia: $${product.profit.toFixed(0)} (${product.profitMargin.toFixed(1)}%)\n`;
    });
    
    return text + '\n';
  }

  private formatCustomersAsText(customers: CustomerMetrics[]): string {
    let text = `MEJORES CLIENTES\n` +
               `---------------\n`;
    
    customers.slice(0, 10).forEach((customer, index) => {
      text += `${index + 1}. ${customer.name}\n` +
              `   Compras: ${customer.totalPurchases} | Total: $${customer.totalSpent.toLocaleString()} | ` +
              `Promedio: $${customer.averageOrderValue.toFixed(0)} | Segmento: ${customer.segment}\n`;
    });
    
    return text + '\n';
  }

  private formatPaymentMethodsAsText(methods: PaymentMethodMetrics[]): string {
    let text = `MÉTODOS DE PAGO\n` +
               `--------------\n`;
    
    methods.forEach((method, index) => {
      text += `${index + 1}. ${method.method}\n` +
              `   Transacciones: ${method.transactionCount} | Total: $${method.totalAmount.toLocaleString()} | ` +
              `Porcentaje: ${method.percentage.toFixed(1)}% | Éxito: ${method.successRate.toFixed(1)}%\n`;
    });
    
    return text + '\n';
  }

  private downloadTextFile(content: string, fileName: string): void {
    const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
    const link = document.createElement('a');
    
    if (link.download !== undefined) {
      const url = URL.createObjectURL(blob);
      link.setAttribute('href', url);
      link.setAttribute('download', fileName);
      link.style.visibility = 'hidden';
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    }
  }
}

// Instancia singleton del servicio
export const reportExportService = new ReportExportService();
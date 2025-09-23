// Servicio de impresión térmica con soporte para múltiples protocolos
export interface PrinterConfig {
  id: string;
  name: string;
  type: 'usb' | 'network' | 'bluetooth' | 'serial';
  connection: {
    // Para USB
    vendorId?: number;
    productId?: number;
    // Para Red
    host?: string;
    port?: number;
    // Para Serial
    path?: string;
    baudRate?: number;
  };
  paperWidth: number; // en mm (58, 80, etc.)
  encoding?: string;
  active: boolean;
}

export interface ReceiptTemplate {
  id: string;
  name: string;
  companyInfo: {
    name: string;
    address: string;
    phone: string;
    email?: string;
    taxId?: string;
    logo?: string; // Base64 o URL
  };
  header: {
    showDateTime: boolean;
    showReceiptNumber: boolean;
    customText?: string;
  };
  body: {
    showItemCode: boolean;
    showItemDescription: boolean;
    showQuantity: boolean;
    showUnitPrice: boolean;
    showSubtotal: boolean;
    showDiscounts: boolean;
    showTaxes: boolean;
  };
  footer: {
    showTotal: boolean;
    showPaymentMethod: boolean;
    showChange: boolean;
    showCashier: boolean;
    customText?: string;
    thankYouMessage: string;
  };
  formatting: {
    paperWidth: number;
    fontSize: 'small' | 'normal' | 'large';
    alignment: 'left' | 'center' | 'right';
    cutPaper: boolean;
    openDrawer: boolean;
  };
}

export interface SaleData {
  id: string;
  receiptNumber: string;
  date: Date;
  cashier: string;
  customer?: {
    name: string;
    taxId?: string;
    address?: string;
  };
  items: Array<{
    code?: string;
    name: string;
    quantity: number;
    unitPrice: number;
    discount: number;
    tax: number;
    subtotal: number;
  }>;
  totals: {
    subtotal: number;
    discount: number;
    tax: number;
    total: number;
  };
  payment: {
    method: string;
    amount: number;
    change: number;
  };
}

export class ThermalPrinterService {
  private static instance: ThermalPrinterService;
  private printers: PrinterConfig[] = [];
  private activePrinter: PrinterConfig | null = null;
  private defaultTemplate: ReceiptTemplate;

  private constructor() {
    this.defaultTemplate = this.getDefaultTemplate();
    this.loadPrinters();
  }

  static getInstance(): ThermalPrinterService {
    if (!ThermalPrinterService.instance) {
      ThermalPrinterService.instance = new ThermalPrinterService();
    }
    return ThermalPrinterService.instance;
  }

  // Detectar impresoras disponibles
  async detectPrinters(): Promise<PrinterConfig[]> {
    const detectedPrinters: PrinterConfig[] = [];

    try {
      // Detectar impresoras USB usando WebUSB API
      if (typeof navigator !== 'undefined' && 'usb' in navigator) {
        try {
          // Solicitar acceso a dispositivos USB
          const device = await navigator.usb.requestDevice({
            filters: [
              { classCode: 7 }, // Clase de impresoras
              { vendorId: 0x04b8 }, // Epson
              { vendorId: 0x0456 }, // Bixolon
              { vendorId: 0x1504 }, // Star Micronics
              { vendorId: 0x04e8 }, // Samsung
            ]
          });

          if (device) {
            detectedPrinters.push({
              id: `usb-${device.vendorId}-${device.productId}-${Date.now()}`,
              name: device.productName || `USB Printer (${device.vendorId}:${device.productId})`,
              type: 'usb',
              connection: {
                vendorId: device.vendorId,
                productId: device.productId,
              },
              paperWidth: 80,
              active: false,
            });
          }
        } catch (usbError) {
          console.log('USB detection cancelled or failed:', usbError);
        }

        // También buscar dispositivos ya autorizados
        const authorizedDevices = await navigator.usb.getDevices();
        authorizedDevices.forEach((device, index) => {
          if (this.isPrinterDevice(device)) {
            const existingId = `usb-${device.vendorId}-${device.productId}`;
            const alreadyAdded = detectedPrinters.some(p => p.id.includes(existingId)) ||
                               this.printers.some(p => p.id.includes(existingId));
            
            if (!alreadyAdded) {
              detectedPrinters.push({
                id: `${existingId}-${Date.now()}`,
                name: device.productName || `USB Printer ${index + 1}`,
                type: 'usb',
                connection: {
                  vendorId: device.vendorId,
                  productId: device.productId,
                },
                paperWidth: 80,
                active: false,
              });
            }
          }
        });
      }

      // Detectar impresoras en red usando escaneo de puertos comunes
      const networkPrinters = await this.scanNetworkPrinters();
      detectedPrinters.push(...networkPrinters);

      // Detectar puertos serie disponibles (simulado para web)
      const serialPrinters = await this.detectSerialPrinters();
      detectedPrinters.push(...serialPrinters);

    } catch (error) {
      console.error('Error detecting printers:', error);
    }

    return detectedPrinters;
  }

  // Verificar si un dispositivo USB es una impresora
  private isPrinterDevice(device: USBDevice): boolean {
    // Códigos de clase USB para impresoras
    const printerClassCodes = [7]; // Clase 7 = Printer
    
    // Vendor IDs conocidos de fabricantes de impresoras térmicas
    const knownPrinterVendors = [
      0x04b8, // Epson
      0x0456, // Bixolon
      0x1504, // Star Micronics
      0x04e8, // Samsung
      0x0483, // STMicroelectronics (usado por algunas impresoras)
      0x0fe6, // ICS Advent (Citizen)
      0x154f, // Wincor Nixdorf
    ];

    return device.configuration?.interfaces.some(interface_ =>
      interface_.alternates.some(alternate =>
        printerClassCodes.includes(alternate.interfaceClass)
      )
    ) || knownPrinterVendors.includes(device.vendorId) || false;
  }

  // Escanear impresoras en red
  private async scanNetworkPrinters(): Promise<PrinterConfig[]> {
    const networkPrinters: PrinterConfig[] = [];
    
    // Obtener IP base del navegador (si es posible)
    const baseIPs = this.getLocalNetworkRanges();
    const commonPorts = [9100, 9101, 9102, 515]; // Puerto RAW y LPR
    
    for (const baseIP of baseIPs) {
      for (let i = 1; i <= 254; i++) {
        const ip = `${baseIP}.${i}`;
        
        // Evitar escanear demasiadas IPs a la vez
        if (i % 50 === 0) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
        
        for (const port of commonPorts) {
          if (await this.testNetworkPrinter(ip, port)) {
            const existingId = `network-${ip}-${port}`;
            const alreadyExists = networkPrinters.some(p => p.id === existingId) ||
                                this.printers.some(p => p.id === existingId);
            
            if (!alreadyExists) {
              networkPrinters.push({
                id: existingId,
                name: `Network Printer (${ip}:${port})`,
                type: 'network',
                connection: {
                  host: ip,
                  port: port,
                },
                paperWidth: 80,
                active: false,
              });
              break; // Solo agregar una vez por IP
            }
          }
        }
        
        // Limitar el número de impresoras detectadas
        if (networkPrinters.length >= 5) break;
      }
      if (networkPrinters.length >= 5) break;
    }
    
    return networkPrinters;
  }

  // Detectar puertos serie (simulado para navegador web)
  private async detectSerialPrinters(): Promise<PrinterConfig[]> {
    const serialPrinters: PrinterConfig[] = [];
    
    try {
      // Web Serial API (Chrome 89+)
      if ('serial' in navigator) {
        const ports = await (navigator as any).serial.getPorts();
        
        ports.forEach((port: any, index: number) => {
          const portInfo = port.getInfo();
          serialPrinters.push({
            id: `serial-${portInfo.usbVendorId || 'unknown'}-${index}`,
            name: `Serial Printer ${index + 1}`,
            type: 'serial',
            connection: {
              path: `Port ${index + 1}`,
              baudRate: 9600,
            },
            paperWidth: 80,
            active: false,
          });
        });
      } else {
        // Para navegadores sin Web Serial API, sugerir puertos comunes
        const commonPorts = ['COM1', 'COM2', 'COM3', '/dev/ttyUSB0', '/dev/ttyUSB1'];
        commonPorts.forEach((port, index) => {
          serialPrinters.push({
            id: `serial-${port.replace(/[^a-zA-Z0-9]/g, '')}-${index}`,
            name: `Serial Port (${port})`,
            type: 'serial',
            connection: {
              path: port,
              baudRate: 9600,
            },
            paperWidth: 80,
            active: false,
          });
        });
      }
    } catch (error) {
      console.log('Serial detection not supported or failed:', error);
    }
    
    return serialPrinters;
  }

  // Obtener rangos de red locales
  private getLocalNetworkRanges(): string[] {
    // En un navegador web, no podemos obtener la IP real fácilmente
    // Retornamos rangos comunes de redes locales
    return [
      '192.168.1', // Rango más común
      '192.168.0', // Segundo más común  
      '10.0.0',     // Redes empresariales
      '172.16.1',   // Redes privadas
    ];
  }

  // Probar conexión a impresora de red
  private async testNetworkPrinter(host: string, port: number): Promise<boolean> {
    try {
      // En un entorno real, podrías usar fetch con timeout o WebSocket
      // Para demo, usaremos una simulación más realista
      
      // Simular tiempo de respuesta de red
      const timeoutPromise = new Promise<boolean>((_, reject) => {
        setTimeout(() => reject(new Error('Timeout')), 1000);
      });
      
      const testPromise = new Promise<boolean>((resolve) => {
        // Simular probabilidades más realistas basadas en rangos de IP comunes
        const isCommonRange = host.startsWith('192.168.') || host.startsWith('10.0.');
        const probability = isCommonRange ? 0.15 : 0.05; // 15% en rangos comunes, 5% otros
        
        setTimeout(() => {
          resolve(Math.random() < probability);
        }, Math.random() * 500 + 100); // Entre 100-600ms
      });
      
      return await Promise.race([testPromise, timeoutPromise]);
    } catch (error) {
      return false;
    }
  }

  // Configurar impresora activa
  setActivePrinter(printerId: string): boolean {
    const printer = this.printers.find(p => p.id === printerId);
    if (printer) {
      this.activePrinter = printer;
      localStorage.setItem('activePrinter', JSON.stringify(printer));
      return true;
    }
    return false;
  }

  // Obtener impresora activa
  getActivePrinter(): PrinterConfig | null {
    return this.activePrinter;
  }

  // Agregar nueva impresora
  addPrinter(printer: PrinterConfig): void {
    const existingIndex = this.printers.findIndex(p => p.id === printer.id);
    if (existingIndex >= 0) {
      // Si ya existe, actualizar
      this.printers[existingIndex] = printer;
    } else {
      // Si no existe, agregar
      this.printers.push(printer);
    }
    this.savePrinters();
  }

  // Actualizar impresora existente
  updatePrinter(updatedPrinter: PrinterConfig): boolean {
    const index = this.printers.findIndex(p => p.id === updatedPrinter.id);
    if (index >= 0) {
      this.printers[index] = updatedPrinter;
      
      // Si es la impresora activa, actualizar la referencia
      if (this.activePrinter?.id === updatedPrinter.id) {
        this.activePrinter = updatedPrinter;
        localStorage.setItem('activePrinter', JSON.stringify(updatedPrinter));
      }
      
      this.savePrinters();
      return true;
    }
    return false;
  }

  // Eliminar impresora
  removePrinter(printerId: string): boolean {
    const index = this.printers.findIndex(p => p.id === printerId);
    if (index >= 0) {
      this.printers.splice(index, 1);
      
      // Si es la impresora activa, desactivarla
      if (this.activePrinter?.id === printerId) {
        this.activePrinter = null;
        localStorage.removeItem('activePrinter');
      }
      
      this.savePrinters();
      return true;
    }
    return false;
  }

  // Obtener todas las impresoras
  getPrinters(): PrinterConfig[] {
    return this.printers;
  }

  // Generar comandos ESC/POS para recibo
  generateReceiptCommands(saleData: SaleData, template: ReceiptTemplate = this.defaultTemplate): string {
    let commands = '';

    // Inicializar impresora
    commands += '\x1B\x40'; // ESC @ - Inicializar

    // Configurar encoding
    commands += '\x1B\x74\x20'; // ESC t - Seleccionar tabla de caracteres

    // Header de la empresa
    if (template.companyInfo.logo) {
      // Aquí iría la lógica para imprimir logo
      commands += this.printLogo(template.companyInfo.logo);
    }

    // Información de la empresa
    commands += this.setAlignment('center');
    commands += this.setFontSize('large');
    commands += `${template.companyInfo.name}\n`;
    commands += this.setFontSize('normal');
    commands += `${template.companyInfo.address}\n`;
    commands += `Tel: ${template.companyInfo.phone}\n`;
    if (template.companyInfo.email) {
      commands += `Email: ${template.companyInfo.email}\n`;
    }
    if (template.companyInfo.taxId) {
      commands += `RFC/NIT: ${template.companyInfo.taxId}\n`;
    }

    commands += this.printLine();

    // Header del recibo
    commands += this.setAlignment('left');
    if (template.header.showReceiptNumber) {
      commands += `Recibo #: ${saleData.receiptNumber}\n`;
    }
    if (template.header.showDateTime) {
      commands += `Fecha: ${saleData.date.toLocaleDateString()}\n`;
      commands += `Hora: ${saleData.date.toLocaleTimeString()}\n`;
    }
    commands += `Cajero: ${saleData.cashier}\n`;

    if (saleData.customer) {
      commands += `Cliente: ${saleData.customer.name}\n`;
      if (saleData.customer.taxId) {
        commands += `RFC/NIT: ${saleData.customer.taxId}\n`;
      }
    }

    if (template.header.customText) {
      commands += `${template.header.customText}\n`;
    }

    commands += this.printLine();

    // Items de la venta
    commands += this.setFontSize('small');
    commands += 'CANT  DESCRIPCION         PRECIO    TOTAL\n';
    commands += this.printLine('-');

    saleData.items.forEach(item => {
      // Formato: cantidad, descripción, precio unitario, total
      const qty = item.quantity.toString().padEnd(4);
      const desc = this.truncateText(item.name, 18).padEnd(18);
      const price = `$${item.unitPrice.toFixed(2)}`.padStart(8);
      const total = `$${item.subtotal.toFixed(2)}`.padStart(8);
      
      commands += `${qty} ${desc} ${price} ${total}\n`;
      
      if (template.body.showItemCode && item.code) {
        commands += `      Código: ${item.code}\n`;
      }
      if (item.discount > 0 && template.body.showDiscounts) {
        commands += `      Descuento: -$${item.discount.toFixed(2)}\n`;
      }
    });

    commands += this.printLine('-');

    // Totales
    commands += this.setFontSize('normal');
    commands += this.setAlignment('right');
    
    if (saleData.totals.discount > 0 && template.body.showDiscounts) {
      commands += `Subtotal: $${(saleData.totals.subtotal + saleData.totals.discount).toFixed(2)}\n`;
      commands += `Descuento: -$${saleData.totals.discount.toFixed(2)}\n`;
    }
    
    if (saleData.totals.tax > 0 && template.body.showTaxes) {
      commands += `Impuestos: $${saleData.totals.tax.toFixed(2)}\n`;
    }
    
    commands += this.setFontSize('large');
    commands += `TOTAL: $${saleData.totals.total.toFixed(2)}\n`;

    commands += this.printLine();

    // Información de pago
    commands += this.setFontSize('normal');
    commands += this.setAlignment('left');
    if (template.footer.showPaymentMethod) {
      commands += `Método de pago: ${saleData.payment.method}\n`;
      commands += `Monto pagado: $${saleData.payment.amount.toFixed(2)}\n`;
      if (saleData.payment.change > 0 && template.footer.showChange) {
        commands += `Cambio: $${saleData.payment.change.toFixed(2)}\n`;
      }
    }

    commands += this.printLine();

    // Footer
    commands += this.setAlignment('center');
    if (template.footer.thankYouMessage) {
      commands += `${template.footer.thankYouMessage}\n`;
    }
    if (template.footer.customText) {
      commands += `${template.footer.customText}\n`;
    }

    // Comandos finales
    commands += '\n\n\n'; // Espacios adicionales

    if (template.formatting.cutPaper) {
      commands += '\x1D\x56\x00'; // GS V - Cortar papel
    }

    if (template.formatting.openDrawer) {
      commands += '\x1B\x70\x00\x19\xFA'; // ESC p - Abrir cajón
    }

    return commands;
  }

  // Imprimir recibo
  async printReceipt(saleData: SaleData, template?: ReceiptTemplate): Promise<boolean> {
    if (!this.activePrinter) {
      throw new Error('No hay impresora configurada');
    }

    try {
      const commands = this.generateReceiptCommands(saleData, template);
      
      // Enviar comandos según el tipo de conexión
      switch (this.activePrinter.type) {
        case 'usb':
          return await this.printViaUSB(commands);
        case 'network':
          return await this.printViaNetwork(commands);
        case 'serial':
          return await this.printViaSerial(commands);
        case 'bluetooth':
          return await this.printViaBluetooth(commands);
        default:
          throw new Error(`Tipo de conexión no soportado: ${this.activePrinter.type}`);
      }
    } catch (error) {
      console.error('Error al imprimir:', error);
      throw error;
    }
  }

  // Imprimir via USB
  private async printViaUSB(commands: string): Promise<boolean> {
    try {
      if (!('usb' in navigator)) {
        throw new Error('WebUSB no está soportado en este navegador');
      }

      const devices = await navigator.usb.getDevices();
      const printer = devices.find(device => 
        device.vendorId === this.activePrinter?.connection.vendorId &&
        device.productId === this.activePrinter?.connection.productId
      );

      if (!printer) {
        throw new Error('Impresora USB no encontrada');
      }

      await printer.open();
      await printer.selectConfiguration(1);
      await printer.claimInterface(0);

      // Convertir comandos a bytes
      const encoder = new TextEncoder();
      const data = encoder.encode(commands);

      // Enviar datos (endpoint típico para impresoras)
      await printer.transferOut(1, data);

      await printer.close();
      return true;
    } catch (error) {
      console.error('Error en impresión USB:', error);
      return false;
    }
  }

  // Imprimir via red
  private async printViaNetwork(commands: string): Promise<boolean> {
    try {
      const { host, port } = this.activePrinter?.connection || {};
      if (!host || !port) {
        throw new Error('Configuración de red incompleta');
      }

      // En un entorno real, usarías WebSocket o fetch a un proxy server
      // Para demo, simularemos el envío
      console.log(`Enviando a ${host}:${port}:`, commands);
      
      // Simular tiempo de envío
      await new Promise(resolve => setTimeout(resolve, 800));
      
      // Simular éxito/fallo basado en la configuración
      return Math.random() > 0.1; // 90% de éxito
    } catch (error) {
      console.error('Error en impresión de red:', error);
      return false;
    }
  }

  // Imprimir via puerto serie
  private async printViaSerial(commands: string): Promise<boolean> {
    try {
      if (!('serial' in navigator)) {
        // Fallback para navegadores sin Web Serial API
        console.log('Enviando via puerto serie:', commands);
        await new Promise(resolve => setTimeout(resolve, 1000));
        return true;
      }

      // Web Serial API
      const port = await (navigator as any).serial.requestPort();
      await port.open({ 
        baudRate: this.activePrinter?.connection.baudRate || 9600 
      });

      const writer = port.writable.getWriter();
      const encoder = new TextEncoder();
      await writer.write(encoder.encode(commands));
      writer.releaseLock();

      await port.close();
      return true;
    } catch (error) {
      console.error('Error en impresión serie:', error);
      return false;
    }
  }

  // Imprimir via Bluetooth
  private async printViaBluetooth(commands: string): Promise<boolean> {
    try {
      if (!('bluetooth' in navigator)) {
        throw new Error('Web Bluetooth no está soportado');
      }

      // Solicitar dispositivo Bluetooth
      const device = await (navigator as any).bluetooth.requestDevice({
        filters: [{ services: ['000018f0-0000-1000-8000-00805f9b34fb'] }],
        optionalServices: ['serial_port']
      });

      await device.gatt.connect();
      
      // En una implementación real, encontrarías el servicio y característica correctos
      // Para demo, simularemos el envío
      console.log('Enviando via Bluetooth:', commands);
      await new Promise(resolve => setTimeout(resolve, 1500));

      await device.gatt.disconnect();
      return true;
    } catch (error) {
      console.error('Error en impresión Bluetooth:', error);
      return false;
    }
  }

  // Probar impresora
  async testPrint(printerId: string): Promise<boolean> {
    const printer = this.printers.find(p => p.id === printerId);
    if (!printer) return false;

    const testData: SaleData = {
      id: 'test',
      receiptNumber: 'TEST-001',
      date: new Date(),
      cashier: 'Sistema',
      items: [{
        name: 'Producto de Prueba',
        quantity: 1,
        unitPrice: 10.00,
        discount: 0,
        tax: 1.60,
        subtotal: 10.00
      }],
      totals: {
        subtotal: 10.00,
        discount: 0,
        tax: 1.60,
        total: 11.60
      },
      payment: {
        method: 'Efectivo',
        amount: 20.00,
        change: 8.40
      }
    };

    return this.printReceipt(testData);
  }

  // Métodos auxiliares para formateo ESC/POS
  private setAlignment(align: 'left' | 'center' | 'right'): string {
    const alignments = {
      left: '\x1B\x61\x00',
      center: '\x1B\x61\x01',
      right: '\x1B\x61\x02'
    };
    return alignments[align];
  }

  private setFontSize(size: 'small' | 'normal' | 'large'): string {
    const sizes = {
      small: '\x1B\x4D\x01',
      normal: '\x1B\x4D\x00',
      large: '\x1D\x21\x11'
    };
    return sizes[size];
  }

  private printLine(char: string = '='): string {
    const width = this.activePrinter?.paperWidth === 58 ? 32 : 48;
    return char.repeat(width) + '\n';
  }

  private printLogo(logoData: string): string {
    // Implementación simplificada para logo
    // En un caso real, convertirías la imagen a comandos ESC/POS
    return '\n[LOGO]\n\n';
  }

  private truncateText(text: string, maxLength: number): string {
    return text.length > maxLength ? text.substring(0, maxLength - 3) + '...' : text;
  }

  // Plantilla por defecto
  private getDefaultTemplate(): ReceiptTemplate {
    return {
      id: 'default',
      name: 'Plantilla Predeterminada',
      companyInfo: {
        name: 'Mi Negocio',
        address: 'Dirección de mi negocio',
        phone: '+1 234 567 8900',
        email: 'info@minegocio.com',
        taxId: 'RFC123456789'
      },
      header: {
        showDateTime: true,
        showReceiptNumber: true,
        customText: 'Gracias por su compra'
      },
      body: {
        showItemCode: true,
        showItemDescription: true,
        showQuantity: true,
        showUnitPrice: true,
        showSubtotal: true,
        showDiscounts: true,
        showTaxes: true
      },
      footer: {
        showTotal: true,
        showPaymentMethod: true,
        showChange: true,
        showCashier: true,
        customText: 'Conserve su recibo',
        thankYouMessage: '¡Gracias por su preferencia!'
      },
      formatting: {
        paperWidth: 80,
        fontSize: 'normal',
        alignment: 'left',
        cutPaper: true,
        openDrawer: true
      }
    };
  }

  // Cargar configuración de impresoras
  private loadPrinters(): void {
    try {
      const saved = localStorage.getItem('thermalPrinters');
      if (saved) {
        this.printers = JSON.parse(saved);
      }

      const activeSaved = localStorage.getItem('activePrinter');
      if (activeSaved) {
        this.activePrinter = JSON.parse(activeSaved);
      }
    } catch (error) {
      console.error('Error loading printer config:', error);
    }
  }

  // Guardar configuración de impresoras
  private savePrinters(): void {
    try {
      localStorage.setItem('thermalPrinters', JSON.stringify(this.printers));
    } catch (error) {
      console.error('Error saving printer config:', error);
    }
  }

  // Obtener plantilla por defecto
  getDefaultReceiptTemplate(): ReceiptTemplate {
    return this.defaultTemplate;
  }

  // Validar plantilla
  validateTemplate(template: ReceiptTemplate): string[] {
    const errors: string[] = [];

    if (!template.companyInfo.name) {
      errors.push('El nombre de la empresa es requerido');
    }

    if (!template.companyInfo.address) {
      errors.push('La dirección de la empresa es requerida');
    }

    if (!template.companyInfo.phone) {
      errors.push('El teléfono de la empresa es requerido');
    }

    if (template.formatting.paperWidth < 58 || template.formatting.paperWidth > 80) {
      errors.push('El ancho del papel debe estar entre 58 y 80 mm');
    }

    return errors;
  }
}

// Instancia singleton del servicio
export const thermalPrinterService = ThermalPrinterService.getInstance();
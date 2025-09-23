// Servicio completo de gestión avanzada de inventario

export interface Batch {
  id: string;
  productId: string;
  batchNumber: string;
  manufacturingDate: Date;
  expirationDate?: Date;
  quantity: number;
  initialQuantity: number;
  cost: number;
  supplier: string;
  location: string;
  status: 'active' | 'expired' | 'recalled' | 'sold';
  notes?: string;
}

export interface Product {
  id: string;
  name: string;
  sku: string;
  barcode?: string;
  category: string;
  description?: string;
  price: number;
  cost: number;
  stock: number;
  minStock: number;
  maxStock: number;
  reorderPoint: number;
  leadTimeDays: number;
  hasExpiration: boolean;
  trackBatches: boolean;
  barcodeFormat: 'EAN13' | 'CODE128' | 'QR' | 'AUTO';
  location: string;
  supplier: string;
  batches?: Batch[];
  lastUpdated: Date;
}

export interface StockMovement {
  id: string;
  productId: string;
  batchId?: string;
  type: 'in' | 'out' | 'transfer' | 'adjustment' | 'expired' | 'damaged';
  quantity: number;
  previousStock: number;
  newStock: number;
  date: Date;
  reason: string;
  userId: string;
  userName: string;
  reference?: string;
  fromLocation?: string;
  toLocation?: string;
}

export interface ReorderAlert {
  id: string;
  productId: string;
  productName: string;
  currentStock: number;
  reorderPoint: number;
  suggestedQuantity: number;
  priority: 'low' | 'medium' | 'high' | 'critical';
  estimatedStockoutDate?: Date;
  supplier: string;
  leadTime: number;
  lastOrderDate?: Date;
  status: 'pending' | 'ordered' | 'received' | 'dismissed';
  createdAt: Date;
}

export interface TransferRequest {
  id: string;
  fromLocation: string;
  toLocation: string;
  requestedBy: string;
  approvedBy?: string;
  status: 'pending' | 'approved' | 'in_transit' | 'completed' | 'cancelled';
  items: TransferItem[];
  requestDate: Date;
  approvalDate?: Date;
  completionDate?: Date;
  notes?: string;
  trackingNumber?: string;
}

export interface TransferItem {
  productId: string;
  productName: string;
  batchId?: string;
  requestedQuantity: number;
  approvedQuantity?: number;
  transferredQuantity?: number;
  receivedQuantity?: number;
  cost: number;
}

export interface ExpirationAlert {
  id: string;
  productId: string;
  productName: string;
  batchId: string;
  batchNumber: string;
  expirationDate: Date;
  quantity: number;
  daysUntilExpiration: number;
  alertLevel: 'warning' | 'critical' | 'expired';
  location: string;
  suggestedAction: string;
}

export interface BarcodeConfig {
  format: 'EAN13' | 'CODE128' | 'QR';
  prefix: string;
  autoGenerate: boolean;
  includeCheckDigit: boolean;
  printOptions: {
    width: number;
    height: number;
    fontSize: number;
    showText: boolean;
  };
}

export class AdvancedInventoryService {
  private static instance: AdvancedInventoryService;
  private products: Product[] = [];
  private batches: Batch[] = [];
  private stockMovements: StockMovement[] = [];
  private reorderAlerts: ReorderAlert[] = [];
  private transferRequests: TransferRequest[] = [];
  private expirationAlerts: ExpirationAlert[] = [];
  private barcodeConfig: BarcodeConfig;
  private locations: string[] = ['Almacén Principal', 'Sucursal Centro', 'Sucursal Norte', 'Sucursal Sur'];

  private constructor() {
    this.barcodeConfig = this.getDefaultBarcodeConfig();
    this.loadSampleData();
    this.startPeriodicChecks();
  }

  static getInstance(): AdvancedInventoryService {
    if (!AdvancedInventoryService.instance) {
      AdvancedInventoryService.instance = new AdvancedInventoryService();
    }
    return AdvancedInventoryService.instance;
  }

  // === CONFIGURACIÓN ===

  private getDefaultBarcodeConfig(): BarcodeConfig {
    return {
      format: 'EAN13',
      prefix: '123',
      autoGenerate: true,
      includeCheckDigit: true,
      printOptions: {
        width: 100,
        height: 50,
        fontSize: 12,
        showText: true
      }
    };
  }

  // === GESTIÓN DE LOTES ===

  createBatch(batch: Omit<Batch, 'id' | 'status'>): Batch {
    const newBatch: Batch = {
      ...batch,
      id: `batch_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      status: 'active'
    };

    this.batches.push(newBatch);
    this.updateProductStock(batch.productId);
    this.logStockMovement({
      productId: batch.productId,
      batchId: newBatch.id,
      type: 'in',
      quantity: batch.quantity,
      reason: `Nuevo lote: ${batch.batchNumber}`,
      userId: 'system',
      userName: 'Sistema'
    });

    this.saveBatches();
    return newBatch;
  }

  getBatchesByProduct(productId: string): Batch[] {
    return this.batches.filter(batch => 
      batch.productId === productId && batch.status === 'active'
    ).sort((a, b) => {
      // FIFO por defecto - lotes más antiguos primero
      return a.manufacturingDate.getTime() - b.manufacturingDate.getTime();
    });
  }

  consumeBatch(productId: string, quantity: number, method: 'FIFO' | 'LIFO' = 'FIFO'): {
    consumed: { batchId: string; quantity: number }[];
    remaining: number;
  } {
    const availableBatches = this.getBatchesByProduct(productId);
    
    if (method === 'LIFO') {
      availableBatches.reverse();
    }

    const consumed: { batchId: string; quantity: number }[] = [];
    let remainingToConsume = quantity;

    for (const batch of availableBatches) {
      if (remainingToConsume <= 0) break;
      
      const consumeFromBatch = Math.min(batch.quantity, remainingToConsume);
      
      if (consumeFromBatch > 0) {
        batch.quantity -= consumeFromBatch;
        remainingToConsume -= consumeFromBatch;
        
        consumed.push({
          batchId: batch.id,
          quantity: consumeFromBatch
        });

        if (batch.quantity === 0) {
          batch.status = 'sold';
        }

        this.logStockMovement({
          productId: productId,
          batchId: batch.id,
          type: 'out',
          quantity: -consumeFromBatch,
          reason: 'Venta',
          userId: 'system',
          userName: 'Sistema'
        });
      }
    }

    this.updateProductStock(productId);
    this.saveBatches();

    return {
      consumed,
      remaining: remainingToConsume
    };
  }

  // === GESTIÓN DE VENCIMIENTOS ===

  checkExpirations(): ExpirationAlert[] {
    const alerts: ExpirationAlert[] = [];
    const today = new Date();

    this.batches
      .filter(batch => batch.status === 'active' && batch.expirationDate)
      .forEach(batch => {
        const product = this.products.find(p => p.id === batch.productId);
        if (!product) return;

        const expirationDate = batch.expirationDate!;
        const daysUntilExpiration = Math.ceil(
          (expirationDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
        );

        let alertLevel: 'warning' | 'critical' | 'expired';
        let suggestedAction: string;

        if (daysUntilExpiration < 0) {
          alertLevel = 'expired';
          suggestedAction = 'Retirar del inventario inmediatamente';
        } else if (daysUntilExpiration <= 7) {
          alertLevel = 'critical';
          suggestedAction = 'Vender con descuento o donar';
        } else if (daysUntilExpiration <= 30) {
          alertLevel = 'warning';
          suggestedAction = 'Priorizar en ventas';
        } else {
          return; // No generar alerta
        }

        alerts.push({
          id: `exp_${batch.id}_${Date.now()}`,
          productId: batch.productId,
          productName: product.name,
          batchId: batch.id,
          batchNumber: batch.batchNumber,
          expirationDate,
          quantity: batch.quantity,
          daysUntilExpiration,
          alertLevel,
          location: batch.location,
          suggestedAction
        });
      });

    this.expirationAlerts = alerts;
    return alerts;
  }

  markBatchAsExpired(batchId: string): void {
    const batch = this.batches.find(b => b.id === batchId);
    if (batch) {
      batch.status = 'expired';
      
      this.logStockMovement({
        productId: batch.productId,
        batchId: batch.id,
        type: 'expired',
        quantity: -batch.quantity,
        reason: 'Producto vencido',
        userId: 'system',
        userName: 'Sistema'
      });

      batch.quantity = 0;
      this.updateProductStock(batch.productId);
      this.saveBatches();
    }
  }

  // === CÓDIGOS DE BARRAS ===

  generateBarcode(productId: string, format?: 'EAN13' | 'CODE128' | 'QR'): string {
    const product = this.products.find(p => p.id === productId);
    if (!product) throw new Error('Producto no encontrado');

    const barcodeFormat = format || this.barcodeConfig.format;
    
    switch (barcodeFormat) {
      case 'EAN13':
        return this.generateEAN13(product);
      case 'CODE128':
        return this.generateCODE128(product);
      case 'QR':
        return this.generateQR(product);
      default:
        return this.generateEAN13(product);
    }
  }

  private generateEAN13(product: Product): string {
    // Generar EAN-13: Prefijo (3) + Código de producto (9) + Dígito de control (1)
    const prefix = this.barcodeConfig.prefix.padStart(3, '0');
    const productCode = product.id.replace(/[^0-9]/g, '').padStart(9, '0').substr(0, 9);
    const code = prefix + productCode;
    
    // Calcular dígito de control
    const checkDigit = this.calculateEAN13CheckDigit(code);
    
    return code + checkDigit;
  }

  private calculateEAN13CheckDigit(code: string): string {
    let sum = 0;
    for (let i = 0; i < 12; i++) {
      const digit = parseInt(code[i]);
      sum += i % 2 === 0 ? digit : digit * 3;
    }
    const checkDigit = (10 - (sum % 10)) % 10;
    return checkDigit.toString();
  }

  private generateCODE128(product: Product): string {
    // Simplificado - en producción usar librería específica
    return `CODE128_${product.sku}_${Date.now()}`;
  }

  private generateQR(product: Product): string {
    // Generar datos para QR Code
    const qrData = {
      id: product.id,
      name: product.name,
      sku: product.sku,
      price: product.price,
      generated: new Date().toISOString()
    };
    return btoa(JSON.stringify(qrData));
  }

  assignBarcodeToProduct(productId: string, barcode?: string): string {
    const product = this.products.find(p => p.id === productId);
    if (!product) throw new Error('Producto no encontrado');

    const newBarcode = barcode || this.generateBarcode(productId);
    product.barcode = newBarcode;
    product.lastUpdated = new Date();
    
    this.saveProducts();
    return newBarcode;
  }

  // === ALERTAS DE REORDEN ===

  checkReorderAlerts(): ReorderAlert[] {
    const alerts: ReorderAlert[] = [];
    const today = new Date();

    this.products.forEach(product => {
      if (product.stock <= product.reorderPoint) {
        // Calcular prioridad basada en stock actual vs punto de reorden
        const stockRatio = product.stock / product.reorderPoint;
        let priority: 'low' | 'medium' | 'high' | 'critical';
        
        if (stockRatio <= 0) {
          priority = 'critical';
        } else if (stockRatio <= 0.25) {
          priority = 'high';
        } else if (stockRatio <= 0.5) {
          priority = 'medium';
        } else {
          priority = 'low';
        }

        // Calcular cantidad sugerida (hasta stock máximo)
        const suggestedQuantity = Math.max(
          product.maxStock - product.stock,
          product.reorderPoint * 2
        );

        // Estimar fecha de agotamiento basada en ventas promedio
        const estimatedStockoutDate = this.estimateStockoutDate(product.id);

        alerts.push({
          id: `reorder_${product.id}_${Date.now()}`,
          productId: product.id,
          productName: product.name,
          currentStock: product.stock,
          reorderPoint: product.reorderPoint,
          suggestedQuantity,
          priority,
          estimatedStockoutDate,
          supplier: product.supplier,
          leadTime: product.leadTimeDays,
          status: 'pending',
          createdAt: today
        });
      }
    });

    // Actualizar alertas existentes y agregar nuevas
    alerts.forEach(newAlert => {
      const existingIndex = this.reorderAlerts.findIndex(
        alert => alert.productId === newAlert.productId && alert.status === 'pending'
      );
      
      if (existingIndex >= 0) {
        this.reorderAlerts[existingIndex] = { ...this.reorderAlerts[existingIndex], ...newAlert };
      } else {
        this.reorderAlerts.push(newAlert);
      }
    });

    this.saveReorderAlerts();
    return this.reorderAlerts.filter(alert => alert.status === 'pending');
  }

  private estimateStockoutDate(productId: string): Date | undefined {
    // Calcular ventas promedio de los últimos 30 días
    const thirtyDaysAgo = new Date();
    thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

    const recentMovements = this.stockMovements.filter(
      movement => 
        movement.productId === productId && 
        movement.type === 'out' &&
        movement.date >= thirtyDaysAgo
    );

    if (recentMovements.length === 0) return undefined;

    const totalSold = recentMovements.reduce((sum, movement) => sum + Math.abs(movement.quantity), 0);
    const dailyAverage = totalSold / 30;

    if (dailyAverage <= 0) return undefined;

    const product = this.products.find(p => p.id === productId);
    if (!product) return undefined;

    const daysUntilStockout = product.stock / dailyAverage;
    
    const stockoutDate = new Date();
    stockoutDate.setDate(stockoutDate.getDate() + Math.ceil(daysUntilStockout));
    
    return stockoutDate;
  }

  updateReorderAlertStatus(alertId: string, status: ReorderAlert['status']): void {
    const alert = this.reorderAlerts.find(a => a.id === alertId);
    if (alert) {
      alert.status = status;
      this.saveReorderAlerts();
    }
  }

  // === TRANSFERENCIAS ENTRE SUCURSALES ===

  createTransferRequest(request: Omit<TransferRequest, 'id' | 'requestDate' | 'status'>): TransferRequest {
    const newRequest: TransferRequest = {
      ...request,
      id: `transfer_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      requestDate: new Date(),
      status: 'pending'
    };

    this.transferRequests.push(newRequest);
    this.saveTransferRequests();
    return newRequest;
  }

  approveTransferRequest(requestId: string, approvedBy: string, approvedItems?: TransferItem[]): void {
    const request = this.transferRequests.find(r => r.id === requestId);
    if (!request || request.status !== 'pending') {
      throw new Error('Solicitud no válida para aprobación');
    }

    request.status = 'approved';
    request.approvedBy = approvedBy;
    request.approvalDate = new Date();

    if (approvedItems) {
      // Actualizar cantidades aprobadas
      request.items.forEach((item, index) => {
        const approvedItem = approvedItems.find(ai => ai.productId === item.productId);
        if (approvedItem) {
          item.approvedQuantity = approvedItem.approvedQuantity;
        }
      });
    } else {
      // Aprobar todas las cantidades solicitadas
      request.items.forEach(item => {
        item.approvedQuantity = item.requestedQuantity;
      });
    }

    this.saveTransferRequests();
  }

  executeTransfer(requestId: string): void {
    const request = this.transferRequests.find(r => r.id === requestId);
    if (!request || request.status !== 'approved') {
      throw new Error('Solicitud no válida para transferencia');
    }

    request.status = 'in_transit';
    request.trackingNumber = `TRK${Date.now()}`;

    // Procesar transferencias de stock
    request.items.forEach(item => {
      if (item.approvedQuantity && item.approvedQuantity > 0) {
        // Reducir stock en ubicación origen
        this.logStockMovement({
          productId: item.productId,
          type: 'transfer',
          quantity: -item.approvedQuantity,
          reason: `Transferencia a ${request.toLocation}`,
          userId: request.approvedBy || 'system',
          userName: request.approvedBy || 'Sistema',
          reference: requestId,
          fromLocation: request.fromLocation,
          toLocation: request.toLocation
        });

        item.transferredQuantity = item.approvedQuantity;
      }
    });

    this.saveTransferRequests();
  }

  completeTransfer(requestId: string, receivedItems: { productId: string; receivedQuantity: number }[]): void {
    const request = this.transferRequests.find(r => r.id === requestId);
    if (!request || request.status !== 'in_transit') {
      throw new Error('Solicitud no válida para completar');
    }

    request.status = 'completed';
    request.completionDate = new Date();

    // Actualizar stock en ubicación destino
    request.items.forEach(item => {
      const receivedItem = receivedItems.find(ri => ri.productId === item.productId);
      const receivedQty = receivedItem ? receivedItem.receivedQuantity : 0;
      
      item.receivedQuantity = receivedQty;

      if (receivedQty > 0) {
        this.logStockMovement({
          productId: item.productId,
          type: 'transfer',
          quantity: receivedQty,
          reason: `Recepción de transferencia desde ${request.fromLocation}`,
          userId: 'system',
          userName: 'Sistema',
          reference: requestId,
          fromLocation: request.fromLocation,
          toLocation: request.toLocation
        });
      }
    });

    this.saveTransferRequests();
  }

  // === MÉTODOS AUXILIARES ===

  private updateProductStock(productId: string): void {
    const product = this.products.find(p => p.id === productId);
    if (!product) return;

    if (product.trackBatches) {
      // Calcular stock basado en lotes activos
      const activeBatches = this.batches.filter(
        batch => batch.productId === productId && batch.status === 'active'
      );
      product.stock = activeBatches.reduce((sum, batch) => sum + batch.quantity, 0);
    }

    product.lastUpdated = new Date();
    this.saveProducts();
  }

  private logStockMovement(movement: Omit<StockMovement, 'id' | 'date' | 'previousStock' | 'newStock'>): void {
    const product = this.products.find(p => p.id === movement.productId);
    if (!product) return;

    const previousStock = product.stock;
    const newStock = previousStock + movement.quantity;

    const stockMovement: StockMovement = {
      ...movement,
      id: `movement_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`,
      date: new Date(),
      previousStock,
      newStock
    };

    this.stockMovements.push(stockMovement);
    
    // Mantener solo los últimos 1000 movimientos
    if (this.stockMovements.length > 1000) {
      this.stockMovements = this.stockMovements.slice(-1000);
    }
    
    this.saveStockMovements();
  }

  private startPeriodicChecks(): void {
    // Revisar vencimientos y reorden cada hora
    setInterval(() => {
      this.checkExpirations();
      this.checkReorderAlerts();
    }, 60 * 60 * 1000); // 1 hora

    // Ejecución inicial
    this.checkExpirations();
    this.checkReorderAlerts();
  }

  // === MÉTODOS PÚBLICOS DE ACCESO ===

  getProducts(): Product[] {
    return [...this.products];
  }

  getProduct(productId: string): Product | undefined {
    return this.products.find(p => p.id === productId);
  }

  getBatches(): Batch[] {
    return [...this.batches];
  }

  getStockMovements(productId?: string): StockMovement[] {
    if (productId) {
      return this.stockMovements.filter(m => m.productId === productId);
    }
    return [...this.stockMovements];
  }

  getReorderAlerts(): ReorderAlert[] {
    return this.reorderAlerts.filter(alert => alert.status === 'pending');
  }

  getTransferRequests(): TransferRequest[] {
    return [...this.transferRequests];
  }

  getExpirationAlerts(): ExpirationAlert[] {
    return [...this.expirationAlerts];
  }

  getLocations(): string[] {
    return [...this.locations];
  }

  getBarcodeConfig(): BarcodeConfig {
    return { ...this.barcodeConfig };
  }

  updateBarcodeConfig(config: Partial<BarcodeConfig>): void {
    this.barcodeConfig = { ...this.barcodeConfig, ...config };
    this.saveBarcodeConfig();
  }

  // === DATOS DE MUESTRA ===

  private loadSampleData(): void {
    // Cargar datos de muestra si no existen
    this.loadProducts();
    this.loadBatches();
    this.loadStockMovements();
    this.loadReorderAlerts();
    this.loadTransferRequests();
    this.loadBarcodeConfig();

    if (this.products.length === 0) {
      this.createSampleData();
    }
  }

  private createSampleData(): void {
    const sampleProducts: Product[] = [
      {
        id: 'prod_001',
        name: 'Leche Entera 1L',
        sku: 'LECHE001',
        category: 'Lácteos',
        price: 2.50,
        cost: 1.80,
        stock: 45,
        minStock: 20,
        maxStock: 100,
        reorderPoint: 30,
        leadTimeDays: 3,
        hasExpiration: true,
        trackBatches: true,
        barcodeFormat: 'EAN13',
        location: 'Almacén Principal',
        supplier: 'Lácteos del Valle',
        lastUpdated: new Date()
      },
      {
        id: 'prod_002',
        name: 'Pan Integral 500g',
        sku: 'PAN002',
        category: 'Panadería',
        price: 3.20,
        cost: 2.10,
        stock: 25,
        minStock: 15,
        maxStock: 80,
        reorderPoint: 20,
        leadTimeDays: 1,
        hasExpiration: true,
        trackBatches: true,
        barcodeFormat: 'EAN13',
        location: 'Almacén Principal',
        supplier: 'Panadería Central',
        lastUpdated: new Date()
      },
      {
        id: 'prod_003',
        name: 'Arroz Blanco 1kg',
        sku: 'ARROZ003',
        category: 'Granos',
        price: 4.50,
        cost: 3.20,
        stock: 120,
        minStock: 50,
        maxStock: 200,
        reorderPoint: 75,
        leadTimeDays: 7,
        hasExpiration: false,
        trackBatches: false,
        barcodeFormat: 'CODE128',
        location: 'Almacén Principal',
        supplier: 'Distribuidora de Granos',
        lastUpdated: new Date()
      }
    ];

    this.products = sampleProducts;

    // Crear lotes de muestra
    const sampleBatches: Batch[] = [
      {
        id: 'batch_001',
        productId: 'prod_001',
        batchNumber: 'LT2024001',
        manufacturingDate: new Date('2024-09-01'),
        expirationDate: new Date('2024-09-25'),
        quantity: 25,
        initialQuantity: 30,
        cost: 1.80,
        supplier: 'Lácteos del Valle',
        location: 'Almacén Principal',
        status: 'active'
      },
      {
        id: 'batch_002',
        productId: 'prod_001',
        batchNumber: 'LT2024002',
        manufacturingDate: new Date('2024-09-10'),
        expirationDate: new Date('2024-10-05'),
        quantity: 20,
        initialQuantity: 25,
        cost: 1.80,
        supplier: 'Lácteos del Valle',
        location: 'Almacén Principal',
        status: 'active'
      },
      {
        id: 'batch_003',
        productId: 'prod_002',
        batchNumber: 'PN2024001',
        manufacturingDate: new Date('2024-09-15'),
        expirationDate: new Date('2024-09-20'),
        quantity: 25,
        initialQuantity: 30,
        cost: 2.10,
        supplier: 'Panadería Central',
        location: 'Almacén Principal',
        status: 'active'
      }
    ];

    this.batches = sampleBatches;

    // Asignar códigos de barras automáticamente
    this.products.forEach(product => {
      if (!product.barcode) {
        product.barcode = this.generateBarcode(product.id);
      }
    });

    this.saveProducts();
    this.saveBatches();
  }

  // === PERSISTENCIA ===

  private saveProducts(): void {
    localStorage.setItem('advanced_inventory_products', JSON.stringify(this.products));
  }

  private loadProducts(): void {
    const saved = localStorage.getItem('advanced_inventory_products');
    if (saved) {
      this.products = JSON.parse(saved).map((p: any) => ({
        ...p,
        lastUpdated: new Date(p.lastUpdated)
      }));
    }
  }

  private saveBatches(): void {
    localStorage.setItem('advanced_inventory_batches', JSON.stringify(this.batches));
  }

  private loadBatches(): void {
    const saved = localStorage.getItem('advanced_inventory_batches');
    if (saved) {
      this.batches = JSON.parse(saved).map((b: any) => ({
        ...b,
        manufacturingDate: new Date(b.manufacturingDate),
        expirationDate: b.expirationDate ? new Date(b.expirationDate) : undefined
      }));
    }
  }

  private saveStockMovements(): void {
    localStorage.setItem('advanced_inventory_movements', JSON.stringify(this.stockMovements));
  }

  private loadStockMovements(): void {
    const saved = localStorage.getItem('advanced_inventory_movements');
    if (saved) {
      this.stockMovements = JSON.parse(saved).map((m: any) => ({
        ...m,
        date: new Date(m.date)
      }));
    }
  }

  private saveReorderAlerts(): void {
    localStorage.setItem('advanced_inventory_reorder_alerts', JSON.stringify(this.reorderAlerts));
  }

  private loadReorderAlerts(): void {
    const saved = localStorage.getItem('advanced_inventory_reorder_alerts');
    if (saved) {
      this.reorderAlerts = JSON.parse(saved).map((a: any) => ({
        ...a,
        createdAt: new Date(a.createdAt),
        estimatedStockoutDate: a.estimatedStockoutDate ? new Date(a.estimatedStockoutDate) : undefined,
        lastOrderDate: a.lastOrderDate ? new Date(a.lastOrderDate) : undefined
      }));
    }
  }

  private saveTransferRequests(): void {
    localStorage.setItem('advanced_inventory_transfers', JSON.stringify(this.transferRequests));
  }

  private loadTransferRequests(): void {
    const saved = localStorage.getItem('advanced_inventory_transfers');
    if (saved) {
      this.transferRequests = JSON.parse(saved).map((t: any) => ({
        ...t,
        requestDate: new Date(t.requestDate),
        approvalDate: t.approvalDate ? new Date(t.approvalDate) : undefined,
        completionDate: t.completionDate ? new Date(t.completionDate) : undefined
      }));
    }
  }

  private saveBarcodeConfig(): void {
    localStorage.setItem('advanced_inventory_barcode_config', JSON.stringify(this.barcodeConfig));
  }

  private loadBarcodeConfig(): void {
    const saved = localStorage.getItem('advanced_inventory_barcode_config');
    if (saved) {
      this.barcodeConfig = { ...this.barcodeConfig, ...JSON.parse(saved) };
    }
  }
}

// Instancia singleton
export const advancedInventoryService = AdvancedInventoryService.getInstance();
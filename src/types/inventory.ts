// Tipos mejorados para el sistema de inventario
export interface Category {
  id: string;
  name: string;
  description?: string;
  parentId?: string; // Para categorías jerárquicas
  icon?: string;
  color?: string;
  taxRate?: number; // Tasa de impuesto específica por categoría
  isActive: boolean;
  displayOrder: number;
  children?: Category[]; // Subcategorías
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductVariant {
  id: string;
  productId: string;
  name: string; // ej: "Talla", "Color"
  value: string; // ej: "M", "Rojo"
  sku: string; // SKU específico de la variante
  barcode?: string;
  price: number;
  cost: number;
  stock: number;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  images?: string[];
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface Supplier {
  id: string;
  name: string;
  contactName: string;
  email: string;
  phone: string;
  address: string;
  paymentTerms: number; // días
  isActive: boolean;
  rating: number; // 1-5
  createdAt: Date;
  updatedAt: Date;
}

export interface ProductBatch {
  id: string;
  productId: string;
  variantId?: string;
  batchNumber: string;
  quantity: number;
  remainingQuantity: number;
  costPerUnit: number;
  expirationDate?: Date;
  receivedDate: Date;
  supplierId: string;
  notes?: string;
  status: 'active' | 'expired' | 'recalled' | 'sold';
}

export interface StockMovement {
  id: string;
  productId: string;
  variantId?: string;
  batchId?: string;
  type: 'in' | 'out' | 'adjustment' | 'transfer' | 'return' | 'damage';
  quantity: number;
  reason: string;
  orderId?: string; // Relacionado con venta
  purchaseOrderId?: string; // Relacionado con compra
  userId: string; // Usuario que realizó el movimiento
  costPerUnit?: number;
  totalCost?: number;
  notes?: string;
  createdAt: Date;
}

export interface Product {
  id: string;
  name: string;
  description: string;
  shortDescription?: string;
  sku: string;
  barcode?: string;
  qrCode?: string;
  
  // Categorización
  categoryId: string;
  category?: Category;
  tags: string[];
  brand?: string;
  
  // Precios y costos
  price: number;
  cost: number;
  wholesalePrice?: number;
  compareAtPrice?: number; // Precio antes de descuento
  profitMargin: number; // Calculado automáticamente
  
  // Inventario
  stock: number;
  minStock: number;
  maxStock?: number;
  reorderPoint: number;
  reorderQuantity: number;
  reservedStock: number; // Stock reservado para órdenes
  availableStock: number; // stock - reservedStock
  
  // Información física
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  
  // Configuraciones
  trackStock: boolean;
  allowBackorder: boolean;
  taxable: boolean;
  isDigital: boolean; // Producto digital
  requiresShipping: boolean;
  
  // Variantes
  hasVariants: boolean;
  variants: ProductVariant[];
  
  // Proveedores
  supplierId?: string;
  supplier?: Supplier;
  alternativeSuppliers: string[];
  
  // Lotes y seguimiento
  trackBatches: boolean;
  batches: ProductBatch[];
  
  // Fechas de vencimiento (agregado para control simple)
  hasExpirationDate: boolean;
  expirationDate?: Date;
  manufacturingDate?: Date;
  daysToExpireAlert?: number; // Días antes de vencer para mostrar alerta (default: 7)
  
  // Imágenes y multimedia
  images: string[];
  thumbnail?: string;
  
  // SEO y marketing
  metaTitle?: string;
  metaDescription?: string;
  searchKeywords: string[];
  
  // Estado y configuración
  status: 'active' | 'inactive' | 'draft' | 'archived';
  isVisible: boolean; // Visible en catálogo
  isFeatured: boolean;
  allowReviews: boolean;
  
  // Estadísticas
  viewCount: number;
  salesCount: number;
  averageRating?: number;
  reviewCount: number;
  
  // Fechas
  createdAt: Date;
  updatedAt: Date;
  lastSoldAt?: Date;
  lastReceivedAt?: Date;
}

export interface InventoryAlert {
  id: string;
  type: 'low_stock' | 'out_of_stock' | 'expiring_soon' | 'negative_stock' | 'overstock';
  productId: string;
  variantId?: string;
  batchId?: string;
  message: string;
  priority: 'low' | 'medium' | 'high' | 'critical';
  isRead: boolean;
  isResolved: boolean;
  resolvedBy?: string;
  resolvedAt?: Date;
  createdAt: Date;
}

export interface StockAdjustment {
  id: string;
  productId: string;
  variantId?: string;
  batchId?: string;
  adjustmentType: 'count' | 'damage' | 'theft' | 'return' | 'promotion' | 'other';
  quantityBefore: number;
  quantityAfter: number;
  adjustmentQuantity: number;
  reason: string;
  notes?: string;
  userId: string;
  approvedBy?: string;
  approvedAt?: Date;
  createdAt: Date;
}

export interface PurchaseOrder {
  id: string;
  orderNumber: string;
  supplierId: string;
  supplier?: Supplier;
  status: 'draft' | 'sent' | 'confirmed' | 'partial' | 'received' | 'cancelled';
  orderDate: Date;
  expectedDate?: Date;
  receivedDate?: Date;
  items: PurchaseOrderItem[];
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
  notes?: string;
  createdBy: string;
  approvedBy?: string;
  approvedAt?: Date;
  createdAt: Date;
  updatedAt: Date;
}

export interface PurchaseOrderItem {
  id: string;
  productId: string;
  variantId?: string;
  quantity: number;
  receivedQuantity: number;
  costPerUnit: number;
  totalCost: number;
  notes?: string;
}

export interface InventoryReport {
  id: string;
  type: 'valuation' | 'movement' | 'abc_analysis' | 'turnover' | 'aging';
  title: string;
  description: string;
  parameters: Record<string, any>;
  data: any;
  generatedAt: Date;
  generatedBy: string;
}

export interface InventoryValuation {
  productId: string;
  productName: string;
  sku: string;
  quantity: number;
  averageCost: number;
  totalValue: number;
  method: 'fifo' | 'lifo' | 'average' | 'specific';
  asOfDate: Date;
}

export interface ProductTurnover {
  productId: string;
  productName: string;
  sku: string;
  averageStock: number;
  soldQuantity: number;
  turnoverRate: number;
  daysSales: number;
  classification: 'fast' | 'medium' | 'slow' | 'dead';
  period: {
    startDate: Date;
    endDate: Date;
  };
}

export interface StockReservation {
  id: string;
  productId: string;
  variantId?: string;
  quantity: number;
  orderId?: string;
  customerId?: string;
  reason: string;
  expiresAt: Date;
  status: 'active' | 'fulfilled' | 'expired' | 'cancelled';
  createdBy: string;
  createdAt: Date;
  updatedAt: Date;
}

export interface InventorySettings {
  defaultReorderPoint: number;
  defaultReorderQuantity: number;
  lowStockThresholdDays: number;
  enableAutomaticReorder: boolean;
  enableBatchTracking: boolean;
  enableExpirationTracking: boolean;
  defaultCostingMethod: 'fifo' | 'lifo' | 'average' | 'specific';
  enableNegativeStock: boolean;
  enableStockReservations: boolean;
  alertSettings: {
    lowStock: boolean;
    outOfStock: boolean;
    expiringItems: boolean;
    negativeStock: boolean;
    overstock: boolean;
  };
  autoGenerateSKU: boolean;
  skuPrefix: string;
  barcodeFormat: 'ean13' | 'ean8' | 'upc' | 'code128';
}

// Tipos para importación/exportación
export interface ImportResult {
  totalRows: number;
  successCount: number;
  errorCount: number;
  errors: ImportError[];
  warnings: ImportWarning[];
  processedAt: Date;
}

export interface ImportError {
  row: number;
  field: string;
  value: any;
  message: string;
  code: string;
}

export interface ImportWarning {
  row: number;
  field: string;
  value: any;
  message: string;
  code: string;
}

export interface ExportOptions {
  format: 'csv' | 'xlsx' | 'json';
  includeVariants: boolean;
  includeImages: boolean;
  includeStock: boolean;
  includeSuppliers: boolean;
  categoryIds?: string[];
  dateRange?: {
    startDate: Date;
    endDate: Date;
  };
}

// Tipos para búsqueda avanzada
export interface SearchFilters {
  query?: string;
  categoryIds?: string[];
  brandIds?: string[];
  supplierIds?: string[];
  tags?: string[];
  priceRange?: {
    min: number;
    max: number;
  };
  stockRange?: {
    min: number;
    max: number;
  };
  status?: Product['status'][];
  hasVariants?: boolean;
  isLowStock?: boolean;
  isOutOfStock?: boolean;
  sortBy?: 'name' | 'price' | 'stock' | 'created' | 'sales' | 'margin';
  sortOrder?: 'asc' | 'desc';
  limit?: number;
  offset?: number;
}

export interface SearchResult {
  products: Product[];
  totalCount: number;
  facets: {
    categories: Array<{ id: string; name: string; count: number }>;
    brands: Array<{ name: string; count: number }>;
    priceRanges: Array<{ range: string; count: number }>;
  };
}
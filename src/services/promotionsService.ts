import { eventBus, SystemEvents } from './eventBus';

export interface Promotion {
  id: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed_amount' | 'buy_x_get_y' | 'combo' | 'time_based' | 'customer_based';
  status: 'active' | 'inactive' | 'scheduled' | 'expired';
  priority: number;
  startDate: Date;
  endDate: Date;
  conditions: PromotionConditions;
  discountValue: number;
  applicableProducts: string[];
  applicableCustomers: string[];
  usageLimit?: number;
  usageCount: number;
  combinable: boolean;
  autoApply: boolean;
  requireCode: boolean;
  promoCode?: string;
  minimumPurchase?: number;
  maximumDiscount?: number;
  buyXGetY?: BuyXGetYConfig;
  combo?: ComboConfig;
  createdAt: Date;
  createdBy: string;
}

export interface PromotionConditions {
  minimumItems?: number;
  minimumAmount?: number;
  specificDays?: string[];
  specificHours?: { start: string; end: string }[];
  customerTypes?: string[];
  paymentMethods?: string[];
}

export interface BuyXGetYConfig {
  buyQuantity: number;
  getQuantity: number;
  sameProduct: boolean;
  getProducts?: string[];
  maxApplications?: number;
}

export interface ComboConfig {
  products: { productId: string; quantity: number; required: boolean }[];
  comboPrice: number;
  allowSubstitution: boolean;
}

export interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  categoryId: string;
  sku: string;
  discount: number;
  taxable: boolean;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  type?: 'individual' | 'business' | 'vip' | 'premium' | 'regular';
}

export interface AppliedPromotion extends Promotion {
  discountAmount: number;
  affectedItems: string[];
  canApply: boolean;
  reason?: string;
}

class PromotionsService {
  private static instance: PromotionsService;
  private promotions: Promotion[] = [];

  private constructor() {
    this.initializeMockPromotions();
  }

  public static getInstance(): PromotionsService {
    if (!PromotionsService.instance) {
      PromotionsService.instance = new PromotionsService();
    }
    return PromotionsService.instance;
  }

  private initializeMockPromotions() {
    this.promotions = [
      {
        id: "PROMO-001",
        name: "Descuento Black Friday",
        description: "20% de descuento en toda la tienda",
        type: "percentage",
        status: "active",
        priority: 1,
        startDate: new Date("2025-09-16T00:00:00"),
        endDate: new Date("2025-12-31T23:59:59"),
        conditions: {
          minimumAmount: 50
        },
        discountValue: 20,
        applicableProducts: [],
        applicableCustomers: [],
        usageLimit: 1000,
        usageCount: 245,
        combinable: false,
        autoApply: true,
        requireCode: false,
        maximumDiscount: 100,
        createdAt: new Date("2025-09-10T10:00:00"),
        createdBy: "admin"
      },
      {
        id: "PROMO-002",
        name: "Lleva 3 Paga 2",
        description: "En productos seleccionados",
        type: "buy_x_get_y",
        status: "active",
        priority: 2,
        startDate: new Date("2025-09-01T00:00:00"),
        endDate: new Date("2025-12-31T23:59:59"),
        conditions: {
          minimumItems: 3
        },
        discountValue: 0,
        applicableProducts: ["1", "2"], // IDs de productos aplicables
        applicableCustomers: [],
        usageCount: 89,
        combinable: true,
        autoApply: true,
        requireCode: false,
        buyXGetY: {
          buyQuantity: 3,
          getQuantity: 1,
          sameProduct: true,
          maxApplications: 5
        },
        createdAt: new Date("2025-08-25T14:30:00"),
        createdBy: "manager1"
      },
      {
        id: "PROMO-003",
        name: "Happy Hour Bebidas",
        description: "15% descuento en bebidas de 3PM a 6PM",
        type: "time_based",
        status: "active",
        priority: 3,
        startDate: new Date("2025-09-01T00:00:00"),
        endDate: new Date("2025-12-31T23:59:59"),
        conditions: {
          specificHours: [{ start: "15:00", end: "18:00" }]
        },
        discountValue: 15,
        applicableProducts: [], // Se aplicaría a productos de categoría "Bebidas"
        applicableCustomers: [],
        usageCount: 156,
        combinable: true,
        autoApply: true,
        requireCode: false,
        createdAt: new Date("2025-08-30T09:00:00"),
        createdBy: "admin"
      },
      {
        id: "PROMO-004",
        name: "Cliente VIP",
        description: "10% descuento para clientes premium",
        type: "customer_based",
        status: "active",
        priority: 4,
        startDate: new Date("2025-01-01T00:00:00"),
        endDate: new Date("2025-12-31T23:59:59"),
        conditions: {
          customerTypes: ["premium", "vip"]
        },
        discountValue: 10,
        applicableProducts: [],
        applicableCustomers: [],
        usageCount: 234,
        combinable: true,
        autoApply: true,
        requireCode: false,
        maximumDiscount: 50,
        createdAt: new Date("2025-01-01T00:00:00"),
        createdBy: "admin"
      },
      {
        id: "PROMO-005",
        name: "Descuento con Código",
        description: "15% con código SAVE15",
        type: "percentage",
        status: "active",
        priority: 5,
        startDate: new Date("2025-10-01T00:00:00"),
        endDate: new Date("2025-11-30T23:59:59"),
        conditions: {
          minimumAmount: 30
        },
        discountValue: 15,
        applicableProducts: [],
        applicableCustomers: [],
        usageCount: 78,
        combinable: true,
        autoApply: false,
        requireCode: true,
        promoCode: "SAVE15",
        createdAt: new Date("2025-10-01T00:00:00"),
        createdBy: "admin"
      }
    ];
  }

  /**
   * Obtiene todas las promociones activas
   */
  public getActivePromotions(): Promotion[] {
    return this.promotions.filter(promo => 
      promo.status === 'active' && 
      new Date() >= promo.startDate && 
      new Date() <= promo.endDate
    );
  }

  /**
   * Evalúa qué promociones son aplicables para un carrito y cliente específicos
   */
  public evaluateApplicablePromotions(
    cart: CartItem[], 
    customer?: Customer | null, 
    subtotal: number = 0,
    promoCode?: string
  ): AppliedPromotion[] {
    const now = new Date();
    const currentTime = now.getHours() * 100 + now.getMinutes();
    const currentDay = now.toLocaleDateString('en-US', { weekday: 'long' }).toLowerCase();

    return this.getActivePromotions().map(promo => {
      const applied: AppliedPromotion = {
        ...promo,
        discountAmount: 0,
        affectedItems: [],
        canApply: true,
        reason: undefined
      };

      // Verificar condiciones de tiempo
      if (promo.conditions.specificHours && promo.conditions.specificHours.length > 0) {
        const hourMatches = promo.conditions.specificHours.some(timeRange => {
          const startTime = parseInt(timeRange.start.replace(':', ''));
          const endTime = parseInt(timeRange.end.replace(':', ''));
          return currentTime >= startTime && currentTime <= endTime;
        });
        
        if (!hourMatches) {
          applied.canApply = false;
          applied.reason = `Solo válida de ${promo.conditions.specificHours[0].start} a ${promo.conditions.specificHours[0].end}`;
        }
      }

      // Verificar días específicos
      if (promo.conditions.specificDays && promo.conditions.specificDays.length > 0) {
        if (!promo.conditions.specificDays.includes(currentDay)) {
          applied.canApply = false;
          applied.reason = "Solo válida en días específicos";
        }
      }

      // Verificar cliente
      if (promo.type === 'customer_based' || (promo.conditions.customerTypes && promo.conditions.customerTypes.length > 0)) {
        if (!customer) {
          applied.canApply = false;
          applied.reason = "Requiere cliente seleccionado";
        } else if (promo.conditions.customerTypes && !promo.conditions.customerTypes.includes(customer.type || 'regular')) {
          applied.canApply = false;
          applied.reason = `Solo para clientes ${promo.conditions.customerTypes.join(', ')}`;
        }
      }

      // Verificar monto mínimo
      if (promo.conditions.minimumAmount && subtotal < promo.conditions.minimumAmount) {
        applied.canApply = false;
        applied.reason = `Compra mínima de $${promo.conditions.minimumAmount}`;
      }

      // Verificar cantidad mínima de items
      if (promo.conditions.minimumItems && cart.reduce((sum, item) => sum + item.quantity, 0) < promo.conditions.minimumItems) {
        applied.canApply = false;
        applied.reason = `Mínimo ${promo.conditions.minimumItems} productos`;
      }

      // Verificar código promocional
      if (promo.requireCode && !promo.autoApply) {
        if (!promoCode || promoCode !== promo.promoCode) {
          applied.canApply = false;
          applied.reason = "Requiere código promocional";
        }
      }

      // Verificar límite de usos
      if (promo.usageLimit && promo.usageCount >= promo.usageLimit) {
        applied.canApply = false;
        applied.reason = "Límite de usos alcanzado";
      }

      // Calcular descuento si es aplicable
      if (applied.canApply) {
        applied.discountAmount = this.calculatePromotionDiscount(promo, cart, subtotal);
        applied.affectedItems = this.getAffectedItems(promo, cart);
      }

      return applied;
    }).sort((a, b) => a.priority - b.priority);
  }

  /**
   * Calcula el descuento de una promoción específica
   */
  private calculatePromotionDiscount(promo: Promotion, cart: CartItem[], subtotal: number): number {
    let discount = 0;

    switch (promo.type) {
      case 'percentage':
        discount = subtotal * (promo.discountValue / 100);
        if (promo.maximumDiscount) {
          discount = Math.min(discount, promo.maximumDiscount);
        }
        break;

      case 'fixed_amount':
        discount = Math.min(promo.discountValue, subtotal);
        break;

      case 'buy_x_get_y':
        if (promo.buyXGetY) {
          const applicableItems = cart.filter(item => 
            promo.applicableProducts.length === 0 || 
            promo.applicableProducts.includes(item.id)
          );
          
          applicableItems.forEach(item => {
            const setsOfX = Math.floor(item.quantity / promo.buyXGetY!.buyQuantity);
            const freeItems = Math.min(
              setsOfX * promo.buyXGetY!.getQuantity,
              promo.buyXGetY!.maxApplications || Infinity
            );
            discount += freeItems * item.price;
          });
        }
        break;

      case 'time_based':
      case 'customer_based':
        discount = subtotal * (promo.discountValue / 100);
        if (promo.maximumDiscount) {
          discount = Math.min(discount, promo.maximumDiscount);
        }
        break;

      case 'combo':
        if (promo.combo) {
          const hasAllRequired = promo.combo.products
            .filter(p => p.required)
            .every(requiredProduct => 
              cart.some(item => item.id === requiredProduct.productId && item.quantity >= requiredProduct.quantity)
            );
          
          if (hasAllRequired) {
            const originalPrice = promo.combo.products.reduce((sum, comboProduct) => {
              const cartItem = cart.find(item => item.id === comboProduct.productId);
              return sum + (cartItem ? cartItem.price * comboProduct.quantity : 0);
            }, 0);
            discount = Math.max(0, originalPrice - promo.combo.comboPrice);
          }
        }
        break;
    }

    return Math.max(0, discount);
  }

  /**
   * Obtiene los items afectados por una promoción
   */
  private getAffectedItems(promo: Promotion, cart: CartItem[]): string[] {
    if (promo.applicableProducts.length > 0) {
      return cart
        .filter(item => promo.applicableProducts.includes(item.id))
        .map(item => item.id);
    }
    
    // Si no hay productos específicos, afecta a todos (excepto en combos)
    if (promo.type === 'combo' && promo.combo) {
      return promo.combo.products.map(p => p.productId);
    }
    
    return cart.map(item => item.id);
  }

  /**
   * Aplica promociones y actualiza los contadores de uso
   */
  public applyPromotions(appliedPromotions: AppliedPromotion[]): void {
    appliedPromotions.forEach(appliedPromo => {
      const promo = this.promotions.find(p => p.id === appliedPromo.id);
      if (promo) {
        promo.usageCount += 1;
        
        // Emitir evento de promoción aplicada
        eventBus.emit(SystemEvents.PROMOTION_APPLIED, {
          promotion: promo,
          discountAmount: appliedPromo.discountAmount,
          timestamp: new Date()
        });
      }
    });
  }

  /**
   * Valida un código promocional
   */
  public validatePromotionCode(code: string): Promotion | null {
    return this.promotions.find(promo => 
      promo.requireCode && 
      promo.promoCode === code && 
      promo.status === 'active' &&
      new Date() >= promo.startDate && 
      new Date() <= promo.endDate
    ) || null;
  }

  /**
   * Obtiene estadísticas de promociones
   */
  public getPromotionStats() {
    const active = this.promotions.filter(p => p.status === 'active').length;
    const totalUsage = this.promotions.reduce((sum, p) => sum + p.usageCount, 0);
    const averageDiscount = this.promotions.reduce((sum, p) => sum + p.discountValue, 0) / this.promotions.length;
    
    return {
      activePromotions: active,
      totalUsage,
      averageDiscount,
      totalPromotions: this.promotions.length
    };
  }

  /**
   * Obtiene todas las promociones (para gestión)
   */
  public getAllPromotions(): Promotion[] {
    return [...this.promotions];
  }

  /**
   * Crea una nueva promoción
   */
  public createPromotion(promotionData: Omit<Promotion, 'id' | 'usageCount' | 'createdAt'>): Promotion {
    const newPromotion: Promotion = {
      ...promotionData,
      id: `PROMO-${Date.now().toString().slice(-6)}`,
      usageCount: 0,
      createdAt: new Date()
    };

    this.promotions.push(newPromotion);
    
    eventBus.emit(SystemEvents.PROMOTION_CREATED, {
      promotion: newPromotion,
      timestamp: new Date()
    });

    return newPromotion;
  }

  /**
   * Actualiza una promoción existente
   */
  public updatePromotion(id: string, updates: Partial<Promotion>): boolean {
    const index = this.promotions.findIndex(p => p.id === id);
    if (index === -1) return false;

    this.promotions[index] = { ...this.promotions[index], ...updates };
    
    eventBus.emit(SystemEvents.PROMOTION_UPDATED, {
      promotion: this.promotions[index],
      timestamp: new Date()
    });

    return true;
  }

  /**
   * Elimina una promoción
   */
  public deletePromotion(id: string): boolean {
    const index = this.promotions.findIndex(p => p.id === id);
    if (index === -1) return false;

    const deletedPromotion = this.promotions.splice(index, 1)[0];
    
    eventBus.emit(SystemEvents.PROMOTION_DELETED, {
      promotion: deletedPromotion,
      timestamp: new Date()
    });

    return true;
  }
}

// Eventos del sistema relacionados con promociones
export const PromotionEvents = {
  PROMOTION_APPLIED: 'promotion:applied',
  PROMOTION_CREATED: 'promotion:created',
  PROMOTION_UPDATED: 'promotion:updated',
  PROMOTION_DELETED: 'promotion:deleted',
  PROMOTION_EXPIRED: 'promotion:expired',
} as const;

// Instancia singleton
export const promotionsService = PromotionsService.getInstance();
export default promotionsService;
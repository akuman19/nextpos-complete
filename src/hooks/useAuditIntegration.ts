// Integración automática del servicio de auditoría con todos los módulos
import { auditService } from '@/services/auditService';
import { useAuth } from '@/hooks/useAuth';

// Hook personalizado para usar auditoría en cualquier componente
export const useAudit = () => {
  const { user } = useAuth();

  const logEvent = async (
    module: string,
    action: 'create' | 'read' | 'update' | 'delete' | 'login' | 'logout' | 'export' | 'import' | 'backup' | 'restore' | 'config' | 'error',
    entityType: string,
    description: string,
    options?: {
      entityId?: string;
      entityName?: string;
      oldValues?: Record<string, any>;
      newValues?: Record<string, any>;
      severity?: 'low' | 'medium' | 'high' | 'critical';
      metadata?: Record<string, any>;
      tags?: string[];
      riskLevel?: 'none' | 'low' | 'medium' | 'high' | 'critical';
    }
  ) => {
    if (!user) return;

    try {
      await auditService.logEvent({
        userId: user.uid,
        userName: user.displayName || user.email || 'Usuario',
        userRole: user.role || 'user',
        userEmail: user.email,
        module,
        action,
        entityType,
        description,
        entityId: options?.entityId,
        entityName: options?.entityName,
        oldValues: options?.oldValues,
        newValues: options?.newValues,
        severity: options?.severity || 'low',
        status: 'success',
        metadata: options?.metadata,
        tags: options?.tags,
        riskLevel: options?.riskLevel || 'none'
      });
    } catch (error) {
      console.error('Error logging audit event:', error);
    }
  };

  const logError = async (
    module: string,
    error: Error | string,
    context?: Record<string, any>
  ) => {
    if (!user) return;

    const errorMessage = typeof error === 'string' ? error : error.message;
    const errorStack = typeof error === 'string' ? undefined : error.stack;

    try {
      await auditService.logEvent({
        userId: user.uid,
        userName: user.displayName || user.email || 'Usuario',
        userRole: user.role || 'user',
        userEmail: user.email,
        module,
        action: 'error',
        entityType: 'Error',
        description: `Error en ${module}: ${errorMessage}`,
        severity: 'high',
        status: 'error',
        metadata: {
          error: errorMessage,
          stack: errorStack,
          context,
          timestamp: new Date().toISOString()
        },
        tags: ['error', module],
        riskLevel: 'medium'
      });
    } catch (auditError) {
      console.error('Error logging audit error:', auditError);
    }
  };

  const logBusinessOperation = async (
    module: string,
    operation: 'sale' | 'inventory_update' | 'user_management' | 'promotion_apply' | 'report_generate',
    details: {
      description: string;
      entityId?: string;
      entityName?: string;
      amount?: number;
      quantity?: number;
      oldValues?: Record<string, any>;
      newValues?: Record<string, any>;
      metadata?: Record<string, any>;
    }
  ) => {
    if (!user) return;

    try {
      await auditService.logEvent({
        userId: user.uid,
        userName: user.displayName || user.email || 'Usuario',
        userRole: user.role || 'user',
        userEmail: user.email,
        module,
        action: 'create',
        entityType: operation,
        entityId: details.entityId,
        entityName: details.entityName,
        description: details.description,
        oldValues: details.oldValues,
        newValues: details.newValues,
        severity: 'low',
        status: 'success',
        metadata: {
          ...details.metadata,
          amount: details.amount,
          quantity: details.quantity,
          operation
        },
        tags: [module, operation],
        riskLevel: 'none'
      });
    } catch (error) {
      console.error('Error logging business operation:', error);
    }
  };

  return {
    logEvent,
    logError,
    logBusinessOperation
  };
};

// Interceptor global para capturar errores de la aplicación
export const setupGlobalAuditInterceptors = () => {
  // Interceptor para errores de JavaScript no capturados
  window.addEventListener('error', async (event) => {
    try {
      await auditService.logSystemEvent(
        'error',
        `Error no capturado: ${event.message}`,
        {
          filename: event.filename,
          lineno: event.lineno,
          colno: event.colno,
          stack: event.error?.stack,
          timestamp: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Error logging uncaught error:', error);
    }
  });

  // Interceptor para promesas rechazadas no capturadas
  window.addEventListener('unhandledrejection', async (event) => {
    try {
      await auditService.logSystemEvent(
        'error',
        `Promise rechazada no capturada: ${event.reason}`,
        {
          reason: event.reason,
          timestamp: new Date().toISOString()
        }
      );
    } catch (error) {
      console.error('Error logging unhandled rejection:', error);
    }
  });

  // Interceptor para cambios de navegación
  const originalPushState = history.pushState;
  history.pushState = function(...args) {
    originalPushState.apply(this, args);
    
    // Log navigation
    auditService.logSystemEvent(
      'navigation',
      `Navegación a: ${args[2]}`,
      {
        url: args[2],
        timestamp: new Date().toISOString()
      }
    ).catch(error => console.error('Error logging navigation:', error));
  };

  console.log('🔍 Interceptores de auditoría globales configurados');
};

// Funciones específicas para diferentes módulos

// Auditoría para módulo de ventas
export const auditSales = {
  async logSale(saleData: {
    saleId: string;
    total: number;
    items: any[];
    paymentMethod: string;
    customer?: string;
    discount?: number;
  }) {
    const { user } = useAuth();
    if (!user) return;

    await auditService.logBusinessEvent(
      user.uid,
      user.displayName || 'Usuario',
      user.role || 'cashier',
      'ventas',
      'create',
      'Venta',
      saleData.saleId,
      `Venta ${saleData.saleId}`,
      undefined,
      {
        total: saleData.total,
        itemCount: saleData.items.length,
        paymentMethod: saleData.paymentMethod,
        customer: saleData.customer || 'Anónimo',
        discount: saleData.discount || 0,
        items: saleData.items.map(item => ({
          name: item.name,
          quantity: item.quantity,
          price: item.price
        }))
      }
    );
  },

  async logRefund(refundData: {
    originalSaleId: string;
    refundAmount: number;
    reason: string;
  }) {
    const { user } = useAuth();
    if (!user) return;

    await auditService.logEvent({
      userId: user.uid,
      userName: user.displayName || 'Usuario',
      userRole: user.role || 'cashier',
      userEmail: user.email,
      module: 'ventas',
      action: 'delete',
      entityType: 'Devolución',
      entityId: `REFUND-${refundData.originalSaleId}`,
      entityName: `Devolución de ${refundData.originalSaleId}`,
      description: `Devolución procesada: $${refundData.refundAmount} - Razón: ${refundData.reason}`,
      severity: 'medium',
      status: 'success',
      metadata: {
        originalSaleId: refundData.originalSaleId,
        refundAmount: refundData.refundAmount,
        reason: refundData.reason
      },
      tags: ['refund', 'ventas'],
      riskLevel: 'low'
    });
  }
};

// Auditoría para módulo de inventario
export const auditInventory = {
  async logStockUpdate(productData: {
    productId: string;
    productName: string;
    oldStock: number;
    newStock: number;
    reason: 'sale' | 'purchase' | 'adjustment' | 'damaged' | 'expired';
  }) {
    const { user } = useAuth();
    if (!user) return;

    const severity = productData.newStock < 5 ? 'high' : 
                    productData.newStock < 20 ? 'medium' : 'low';

    await auditService.logBusinessEvent(
      user.uid,
      user.displayName || 'Usuario',
      user.role || 'inventory',
      'inventario',
      'update',
      'Producto',
      productData.productId,
      productData.productName,
      { stock: productData.oldStock },
      { stock: productData.newStock }
    );

    // Alerta de stock bajo
    if (productData.newStock < 5) {
      await auditService.logEvent({
        userId: 'SYSTEM',
        userName: 'Sistema',
        userRole: 'system',
        module: 'inventario',
        action: 'warning',
        entityType: 'Alerta',
        entityId: `STOCK-ALERT-${productData.productId}`,
        entityName: `Stock Bajo: ${productData.productName}`,
        description: `⚠️ Stock crítico: ${productData.productName} tiene solo ${productData.newStock} unidades`,
        severity: 'high',
        status: 'warning',
        tags: ['stock-alert', 'inventory', 'critical'],
        riskLevel: 'medium'
      });
    }
  },

  async logPriceChange(productData: {
    productId: string;
    productName: string;
    oldPrice: number;
    newPrice: number;
  }) {
    const { user } = useAuth();
    if (!user) return;

    const changePercent = ((productData.newPrice - productData.oldPrice) / productData.oldPrice) * 100;
    const severity = Math.abs(changePercent) > 50 ? 'high' : 
                    Math.abs(changePercent) > 20 ? 'medium' : 'low';

    await auditService.logBusinessEvent(
      user.uid,
      user.displayName || 'Usuario',
      user.role || 'manager',
      'inventario',
      'update',
      'Precio',
      productData.productId,
      productData.productName,
      { price: productData.oldPrice },
      { price: productData.newPrice }
    );
  }
};

// Auditoría para módulo de usuarios
export const auditUsers = {
  async logUserLogin(userId: string, userName: string, success: boolean, failureReason?: string) {
    await auditService.logSecurityEvent(
      userId,
      userName,
      success ? 'login' : 'failed_login',
      success ? `Login exitoso de ${userName}` : `Login fallido: ${failureReason}`,
      success ? 'none' : 'medium'
    );
  },

  async logUserLogout(userId: string, userName: string) {
    await auditService.logSecurityEvent(
      userId,
      userName,
      'logout',
      `Logout de ${userName}`,
      'none'
    );
  },

  async logUserCreation(newUserData: {
    userId: string;
    userName: string;
    userRole: string;
    createdBy: string;
    createdByName: string;
  }) {
    await auditService.logBusinessEvent(
      newUserData.createdBy,
      newUserData.createdByName,
      'admin',
      'usuarios',
      'create',
      'Usuario',
      newUserData.userId,
      newUserData.userName,
      undefined,
      {
        role: newUserData.userRole,
        status: 'active',
        createdAt: new Date().toISOString()
      }
    );
  },

  async logRoleChange(userData: {
    userId: string;
    userName: string;
    oldRole: string;
    newRole: string;
    changedBy: string;
    changedByName: string;
  }) {
    await auditService.logEvent({
      userId: userData.changedBy,
      userName: userData.changedByName,
      userRole: 'admin',
      module: 'usuarios',
      action: 'update',
      entityType: 'RolUsuario',
      entityId: userData.userId,
      entityName: userData.userName,
      description: `Cambio de rol: ${userData.userName} de ${userData.oldRole} a ${userData.newRole}`,
      oldValues: { role: userData.oldRole },
      newValues: { role: userData.newRole },
      severity: 'medium',
      status: 'success',
      tags: ['role-change', 'security', 'users'],
      riskLevel: 'medium'
    });
  }
};

// Auditoría para módulo de promociones
export const auditPromotions = {
  async logPromotionApplied(promotionData: {
    promotionId: string;
    promotionName: string;
    saleId: string;
    discountAmount: number;
    originalAmount: number;
  }) {
    const { user } = useAuth();
    if (!user) return;

    await auditService.logEvent({
      userId: user.uid,
      userName: user.displayName || 'Usuario',
      userRole: user.role || 'cashier',
      userEmail: user.email,
      module: 'promociones',
      action: 'update',
      entityType: 'PromocionAplicada',
      entityId: promotionData.promotionId,
      entityName: promotionData.promotionName,
      description: `Promoción aplicada: ${promotionData.promotionName} - Descuento: $${promotionData.discountAmount}`,
      severity: 'low',
      status: 'success',
      metadata: {
        saleId: promotionData.saleId,
        discountAmount: promotionData.discountAmount,
        originalAmount: promotionData.originalAmount,
        savings: promotionData.discountAmount,
        discountPercent: (promotionData.discountAmount / promotionData.originalAmount) * 100
      },
      tags: ['promotion', 'discount', 'sale'],
      riskLevel: 'none'
    });
  }
};

// Inicialización automática cuando se importa el módulo
if (typeof window !== 'undefined') {
  setupGlobalAuditInterceptors();
}

export default {
  useAudit,
  auditSales,
  auditInventory,
  auditUsers,
  auditPromotions,
  setupGlobalAuditInterceptors
};
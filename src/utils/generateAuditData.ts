// Script para generar eventos de auditoría de prueba realistas
import { auditService } from '@/services/auditService';

// Datos de usuarios ficticios pero realistas
const mockUsers = [
  { id: 'user1', name: 'María González', role: 'admin', email: 'maria.gonzalez@empresa.com' },
  { id: 'user2', name: 'Carlos Rodríguez', role: 'manager', email: 'carlos.rodriguez@empresa.com' },
  { id: 'user3', name: 'Ana Martínez', role: 'cashier', email: 'ana.martinez@empresa.com' },
  { id: 'user4', name: 'José López', role: 'inventory', email: 'jose.lopez@empresa.com' },
  { id: 'user5', name: 'Laura Sánchez', role: 'cashier', email: 'laura.sanchez@empresa.com' },
  { id: 'user6', name: 'Miguel Torres', role: 'supervisor', email: 'miguel.torres@empresa.com' },
  { id: 'user7', name: 'Carmen Ruiz', role: 'accountant', email: 'carmen.ruiz@empresa.com' },
  { id: 'user8', name: 'Roberto Silva', role: 'technician', email: 'roberto.silva@empresa.com' }
];

// Productos ficticios
const mockProducts = [
  'Coca-Cola 500ml', 'Pan Integral', 'Leche Entera 1L', 'Yogurt Natural', 'Café Instantáneo',
  'Arroz 1kg', 'Aceite Vegetal', 'Detergente', 'Champú', 'Pasta Dental',
  'Galletas María', 'Atún en Lata', 'Papel Higiénico', 'Cerveza Corona', 'Queso Fresco',
  'Jamón York', 'Huevos Docena', 'Azúcar 1kg', 'Sal Marina', 'Vinagre Blanco'
];

// Categorías de productos
const categories = [
  'Bebidas', 'Panadería', 'Lácteos', 'Despensa', 'Limpieza', 
  'Higiene Personal', 'Carnes Frías', 'Condimentos', 'Alcoholes'
];

// Proveedores ficticios
const suppliers = [
  'Distribuidora Nacional S.A.', 'Alimentos del Valle', 'Comercial Andina',
  'Productos Frescos Ltda.', 'Importadora Central', 'Bebidas y Más S.A.S.'
];

// Métodos de pago
const paymentMethods = ['Efectivo', 'Tarjeta Débito', 'Tarjeta Crédito', 'Transferencia', 'QR Code'];

// Promociones
const promotions = [
  '2x1 en Bebidas', 'Descuento 20% Lácteos', '3x2 Productos Limpieza',
  'Combo Desayuno', 'Happy Hour Cerveza', 'Descuento Estudiantes'
];

class AuditDataGenerator {
  private getRandomUser() {
    return mockUsers[Math.floor(Math.random() * mockUsers.length)];
  }

  private getRandomProduct() {
    return mockProducts[Math.floor(Math.random() * mockProducts.length)];
  }

  private getRandomCategory() {
    return categories[Math.floor(Math.random() * categories.length)];
  }

  private getRandomSupplier() {
    return suppliers[Math.floor(Math.random() * suppliers.length)];
  }

  private getRandomPaymentMethod() {
    return paymentMethods[Math.floor(Math.random() * paymentMethods.length)];
  }

  private getRandomPromotion() {
    return promotions[Math.floor(Math.random() * promotions.length)];
  }

  private getRandomDateInRange(daysBack: number) {
    const now = new Date();
    const pastTime = now.getTime() - (daysBack * 24 * 60 * 60 * 1000);
    const randomTime = pastTime + Math.random() * (now.getTime() - pastTime);
    return new Date(randomTime);
  }

  private getRandomAmount() {
    return Math.floor(Math.random() * 100000) + 1000; // Entre $1,000 y $101,000
  }

  private getRandomQuantity() {
    return Math.floor(Math.random() * 50) + 1;
  }

  // Generar eventos de ventas
  async generateSalesEvents(count: number = 50) {
    console.log(`Generando ${count} eventos de ventas...`);
    
    for (let i = 0; i < count; i++) {
      const user = this.getRandomUser();
      const products = Array.from({ length: Math.floor(Math.random() * 5) + 1 }, () => this.getRandomProduct());
      const total = this.getRandomAmount();
      const paymentMethod = this.getRandomPaymentMethod();
      const saleId = `SALE-${Date.now()}-${Math.random().toString(36).substr(2, 6)}`;

      await auditService.logEvent({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        userEmail: user.email,
        module: 'ventas',
        action: 'create',
        entityType: 'Venta',
        entityId: saleId,
        entityName: `Venta ${saleId}`,
        description: `Venta procesada por $${total.toLocaleString()} - ${products.length} productos - ${paymentMethod}`,
        newValues: {
          total,
          paymentMethod,
          products: products.join(', '),
          items: products.length,
          discount: Math.random() > 0.7 ? Math.floor(total * 0.1) : 0
        },
        severity: 'low',
        status: Math.random() > 0.95 ? 'error' : 'success',
        duration: Math.floor(Math.random() * 5000) + 1000,
        tags: ['sale', 'transaction', paymentMethod.toLowerCase().replace(' ', '-')],
        metadata: {
          terminal: `POS-${Math.floor(Math.random() * 5) + 1}`,
          customer: Math.random() > 0.3 ? `Cliente-${Math.floor(Math.random() * 1000)}` : 'Anónimo',
          change: paymentMethod === 'Efectivo' ? Math.floor(Math.random() * 5000) : 0
        }
      });

      // Simular tiempo real
      await new Promise(resolve => setTimeout(resolve, 100));
    }
  }

  // Generar eventos de inventario
  async generateInventoryEvents(count: number = 30) {
    console.log(`Generando ${count} eventos de inventario...`);
    
    for (let i = 0; i < count; i++) {
      const user = this.getRandomUser();
      const product = this.getRandomProduct();
      const category = this.getRandomCategory();
      const actions = ['create', 'update', 'delete'];
      const action = actions[Math.floor(Math.random() * actions.length)] as any;
      const productId = `PROD-${Math.random().toString(36).substr(2, 8)}`;
      
      const oldStock = Math.floor(Math.random() * 100);
      const newStock = action === 'delete' ? 0 : Math.floor(Math.random() * 200);
      const price = Math.floor(Math.random() * 50000) + 1000;

      await auditService.logEvent({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        userEmail: user.email,
        module: 'inventario',
        action,
        entityType: 'Producto',
        entityId: productId,
        entityName: product,
        description: `${action === 'create' ? 'Nuevo producto registrado' : 
                     action === 'update' ? 'Producto actualizado' : 
                     'Producto eliminado'}: ${product}`,
        oldValues: action !== 'create' ? {
          stock: oldStock,
          price: price - 1000,
          category: category,
          supplier: this.getRandomSupplier()
        } : undefined,
        newValues: action !== 'delete' ? {
          stock: newStock,
          price: price,
          category: category,
          supplier: this.getRandomSupplier(),
          minStock: Math.floor(Math.random() * 20) + 5,
          maxStock: Math.floor(Math.random() * 200) + 100
        } : undefined,
        changes: action === 'update' ? [
          `Stock: ${oldStock} → ${newStock}`,
          `Precio: $${(price - 1000).toLocaleString()} → $${price.toLocaleString()}`
        ] : undefined,
        severity: action === 'delete' ? 'medium' : newStock < 10 ? 'high' : 'low',
        status: 'success',
        tags: ['inventory', action, category.toLowerCase()],
        metadata: {
          barcode: `${Math.floor(Math.random() * 9000000000000) + 1000000000000}`,
          location: `Pasillo ${Math.floor(Math.random() * 10) + 1} - Estante ${Math.floor(Math.random() * 5) + 1}`,
          expiration: action !== 'delete' ? new Date(Date.now() + Math.random() * 365 * 24 * 60 * 60 * 1000) : undefined
        }
      });

      await new Promise(resolve => setTimeout(resolve, 150));
    }
  }

  // Generar eventos de usuarios
  async generateUserEvents(count: number = 20) {
    console.log(`Generando ${count} eventos de usuarios...`);
    
    for (let i = 0; i < count; i++) {
      const admin = mockUsers.find(u => u.role === 'admin') || mockUsers[0];
      const targetUser = this.getRandomUser();
      const actions = ['login', 'logout', 'create', 'update', 'delete'];
      const action = actions[Math.floor(Math.random() * actions.length)] as any;
      
      let description = '';
      let severity: 'low' | 'medium' | 'high' | 'critical' = 'low';
      let status: 'success' | 'error' | 'warning' | 'info' = 'success';

      switch (action) {
        case 'login':
          description = `Inicio de sesión de ${targetUser.name}`;
          severity = Math.random() > 0.9 ? 'medium' : 'low'; // Logins sospechosos
          status = Math.random() > 0.95 ? 'error' : 'success';
          break;
        case 'logout':
          description = `Cierre de sesión de ${targetUser.name}`;
          break;
        case 'create':
          description = `Nuevo usuario creado: ${targetUser.name} (${targetUser.role})`;
          severity = 'medium';
          break;
        case 'update':
          description = `Usuario actualizado: ${targetUser.name} - Cambio de rol a ${targetUser.role}`;
          severity = 'medium';
          break;
        case 'delete':
          description = `Usuario eliminado: ${targetUser.name}`;
          severity = 'high';
          break;
      }

      await auditService.logEvent({
        userId: action === 'login' || action === 'logout' ? targetUser.id : admin.id,
        userName: action === 'login' || action === 'logout' ? targetUser.name : admin.name,
        userRole: action === 'login' || action === 'logout' ? targetUser.role : admin.role,
        userEmail: action === 'login' || action === 'logout' ? targetUser.email : admin.email,
        module: 'usuarios',
        action,
        entityType: 'Usuario',
        entityId: targetUser.id,
        entityName: targetUser.name,
        description,
        oldValues: action === 'update' ? {
          role: ['cashier', 'manager', 'admin'][Math.floor(Math.random() * 3)],
          status: 'active',
          lastLogin: this.getRandomDateInRange(7)
        } : undefined,
        newValues: action !== 'delete' && action !== 'logout' ? {
          role: targetUser.role,
          status: 'active',
          lastLogin: new Date(),
          permissions: action === 'create' || action === 'update' ? 
            ['read', 'write', targetUser.role === 'admin' ? 'admin' : 'basic'] : undefined
        } : undefined,
        severity,
        status,
        tags: ['user', action, targetUser.role],
        metadata: {
          ipAddress: `192.168.1.${Math.floor(Math.random() * 254) + 1}`,
          browser: ['Chrome', 'Firefox', 'Safari', 'Edge'][Math.floor(Math.random() * 4)],
          device: ['Desktop', 'Tablet', 'Mobile'][Math.floor(Math.random() * 3)],
          location: ['Sucursal Centro', 'Sucursal Norte', 'Sucursal Sur'][Math.floor(Math.random() * 3)]
        },
        riskLevel: severity === 'critical' ? 'high' : severity === 'high' ? 'medium' : 'low'
      });

      await new Promise(resolve => setTimeout(resolve, 200));
    }
  }

  // Generar eventos de sistema
  async generateSystemEvents(count: number = 15) {
    console.log(`Generando ${count} eventos de sistema...`);
    
    const systemEvents = [
      { type: 'startup', desc: 'Sistema iniciado correctamente', severity: 'low' },
      { type: 'backup', desc: 'Respaldo automático completado', severity: 'low' },
      { type: 'update', desc: 'Actualización del sistema aplicada', severity: 'medium' },
      { type: 'error', desc: 'Error en conexión a base de datos', severity: 'high' },
      { type: 'warning', desc: 'Espacio en disco bajo (15% restante)', severity: 'medium' },
      { type: 'maintenance', desc: 'Mantenimiento programado ejecutado', severity: 'low' },
      { type: 'security', desc: 'Intento de acceso no autorizado detectado', severity: 'critical' },
      { type: 'performance', desc: 'Rendimiento del sistema por debajo del umbral', severity: 'medium' },
      { type: 'integration', desc: 'Sincronización con servicio externo fallida', severity: 'high' },
      { type: 'config', desc: 'Configuración del sistema modificada', severity: 'medium' }
    ];

    for (let i = 0; i < count; i++) {
      const event = systemEvents[Math.floor(Math.random() * systemEvents.length)];
      const admin = mockUsers.find(u => u.role === 'admin') || mockUsers[0];

      await auditService.logEvent({
        userId: event.type === 'startup' || event.type === 'error' ? 'SYSTEM' : admin.id,
        userName: event.type === 'startup' || event.type === 'error' ? 'Sistema' : admin.name,
        userRole: event.type === 'startup' || event.type === 'error' ? 'system' : admin.role,
        userEmail: event.type === 'startup' || event.type === 'error' ? undefined : admin.email,
        module: 'sistema',
        action: event.type as any,
        entityType: 'Sistema',
        entityId: 'SYS-001',
        entityName: 'NextPOS System',
        description: event.desc,
        severity: event.severity as any,
        status: event.type === 'error' ? 'error' : event.type === 'warning' ? 'warning' : 'success',
        duration: Math.floor(Math.random() * 10000) + 500,
        tags: ['system', event.type],
        metadata: {
          version: '2.1.0',
          environment: 'production',
          server: `SRV-${Math.floor(Math.random() * 3) + 1}`,
          memory: `${Math.floor(Math.random() * 8) + 4}GB`,
          cpu: `${Math.floor(Math.random() * 50) + 25}%`,
          disk: `${Math.floor(Math.random() * 40) + 60}%`
        },
        riskLevel: event.severity === 'critical' ? 'critical' : 
                  event.severity === 'high' ? 'high' : 
                  event.severity === 'medium' ? 'medium' : 'low'
      });

      await new Promise(resolve => setTimeout(resolve, 300));
    }
  }

  // Generar eventos de promociones
  async generatePromotionEvents(count: number = 10) {
    console.log(`Generando ${count} eventos de promociones...`);
    
    for (let i = 0; i < count; i++) {
      const user = mockUsers.find(u => u.role === 'manager' || u.role === 'admin') || mockUsers[0];
      const promotion = this.getRandomPromotion();
      const actions = ['create', 'update', 'delete', 'activate', 'deactivate'];
      const action = actions[Math.floor(Math.random() * actions.length)] as any;
      const promoId = `PROMO-${Math.random().toString(36).substr(2, 6)}`;

      await auditService.logEvent({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        userEmail: user.email,
        module: 'promociones',
        action,
        entityType: 'Promoción',
        entityId: promoId,
        entityName: promotion,
        description: `${action === 'create' ? 'Nueva promoción creada' :
                     action === 'update' ? 'Promoción actualizada' :
                     action === 'delete' ? 'Promoción eliminada' :
                     action === 'activate' ? 'Promoción activada' :
                     'Promoción desactivada'}: ${promotion}`,
        newValues: {
          name: promotion,
          discount: Math.floor(Math.random() * 50) + 10, // 10-60% descuento
          startDate: new Date(),
          endDate: new Date(Date.now() + Math.random() * 30 * 24 * 60 * 60 * 1000),
          active: action === 'activate' || action === 'create',
          category: this.getRandomCategory(),
          minAmount: Math.floor(Math.random() * 50000) + 10000
        },
        severity: 'low',
        status: 'success',
        tags: ['promotion', action, 'marketing'],
        metadata: {
          usage: Math.floor(Math.random() * 100),
          savings: Math.floor(Math.random() * 500000) + 50000,
          customers: Math.floor(Math.random() * 50) + 10
        }
      });

      await new Promise(resolve => setTimeout(resolve, 250));
    }
  }

  // Generar eventos de reportes
  async generateReportEvents(count: number = 8) {
    console.log(`Generando ${count} eventos de reportes...`);
    
    const reportTypes = [
      'Ventas Diarias', 'Inventario Actual', 'Usuarios Activos', 'Promociones Efectividad',
      'Análisis Financiero', 'Productos Más Vendidos', 'Clientes Frecuentes', 'Auditoria Sistema'
    ];

    for (let i = 0; i < count; i++) {
      const user = mockUsers.find(u => u.role === 'manager' || u.role === 'admin' || u.role === 'accountant') || mockUsers[0];
      const reportType = reportTypes[Math.floor(Math.random() * reportTypes.length)];
      const reportId = `REP-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`;

      await auditService.logEvent({
        userId: user.id,
        userName: user.name,
        userRole: user.role,
        userEmail: user.email,
        module: 'reportes',
        action: 'export',
        entityType: 'Reporte',
        entityId: reportId,
        entityName: reportType,
        description: `Reporte generado: ${reportType}`,
        newValues: {
          type: reportType,
          format: ['PDF', 'Excel', 'CSV'][Math.floor(Math.random() * 3)],
          records: Math.floor(Math.random() * 10000) + 100,
          dateRange: '30 días',
          size: `${Math.floor(Math.random() * 5) + 1}MB`
        },
        severity: 'low',
        status: 'success',
        duration: Math.floor(Math.random() * 5000) + 2000,
        tags: ['report', 'export', 'analytics'],
        metadata: {
          filters: Math.floor(Math.random() * 5) + 1,
          charts: Math.floor(Math.random() * 8) + 2,
          tables: Math.floor(Math.random() * 10) + 3
        }
      });

      await new Promise(resolve => setTimeout(resolve, 400));
    }
  }

  // Generar todos los eventos
  async generateAllEvents() {
    console.log('🚀 Iniciando generación de eventos de auditoría...\n');
    
    try {
      await this.generateSalesEvents(60);
      await this.generateInventoryEvents(40);
      await this.generateUserEvents(25);
      await this.generateSystemEvents(20);
      await this.generatePromotionEvents(15);
      await this.generateReportEvents(12);
      
      console.log('\n✅ Generación de eventos completada!');
      console.log('📊 Total de eventos generados: ~172');
      console.log('🔍 Los eventos están disponibles en el módulo de auditoría');
      
      // Mostrar estadísticas
      setTimeout(async () => {
        try {
          const stats = await auditService.getStats('month');
          console.log('\n📈 Estadísticas de auditoría:');
          console.log(`- Total eventos: ${stats.totalEvents}`);
          console.log(`- Eventos hoy: ${stats.todayEvents}`);
          console.log(`- Eventos críticos: ${stats.criticalEvents}`);
          console.log(`- Eventos con error: ${stats.errorEvents}`);
          console.log(`- Usuarios activos: ${stats.activeUsers}`);
          console.log(`- Módulo más activo: ${stats.mostActiveModule}`);
        } catch (error) {
          console.log('Error obteniendo estadísticas:', error);
        }
      }, 2000);
      
    } catch (error) {
      console.error('❌ Error generando eventos:', error);
    }
  }

  // Generar eventos históricos (para tendencias)
  async generateHistoricalEvents(days: number = 30) {
    console.log(`📅 Generando eventos históricos para ${days} días...`);
    
    const eventsPerDay = 15;
    
    for (let day = days; day > 0; day--) {
      console.log(`Día -${day}...`);
      
      // Generar algunos eventos para este día específico
      for (let i = 0; i < eventsPerDay; i++) {
        const user = this.getRandomUser();
        const modules = ['ventas', 'inventario', 'usuarios', 'sistema', 'promociones'];
        const module = modules[Math.floor(Math.random() * modules.length)];
        
        // Simular fecha histórica
        const eventDate = new Date(Date.now() - day * 24 * 60 * 60 * 1000);
        eventDate.setHours(
          Math.floor(Math.random() * 14) + 8, // 8 AM - 10 PM
          Math.floor(Math.random() * 60),
          Math.floor(Math.random() * 60)
        );

        await auditService.logEvent({
          userId: user.id,
          userName: user.name,
          userRole: user.role,
          userEmail: user.email,
          module,
          action: 'read',
          entityType: 'Histórico',
          entityId: `HIST-${day}-${i}`,
          entityName: `Evento histórico día ${day}`,
          description: `Actividad histórica en ${module}`,
          severity: 'low',
          status: Math.random() > 0.9 ? 'error' : 'success',
          tags: ['historical', module],
          metadata: {
            generatedDate: eventDate.toISOString(),
            synthetic: true
          }
        });

        // Pequeña pausa para no saturar
        if (i % 5 === 0) {
          await new Promise(resolve => setTimeout(resolve, 100));
        }
      }
    }
    
    console.log(`✅ Eventos históricos generados para ${days} días`);
  }
}

// Función principal para ejecutar la generación
export async function generateAuditData() {
  const generator = new AuditDataGenerator();
  
  // Generar eventos actuales
  await generator.generateAllEvents();
  
  // Generar eventos históricos para tendencias
  await generator.generateHistoricalEvents(30);
  
  console.log('\n🎉 ¡Generación completa de datos de auditoría finalizada!');
  console.log('🔗 Dirígete al módulo de Auditoría para ver todos los eventos');
}

// Si se ejecuta directamente
if (typeof window !== 'undefined' && window.location?.pathname?.includes('audit')) {
  // Auto-ejecutar si estamos en la página de auditoría
  setTimeout(() => {
    console.log('🔄 Auto-generando datos de auditoría...');
    generateAuditData();
  }, 3000);
}

export { AuditDataGenerator };
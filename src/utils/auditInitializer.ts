// Script de inicialización automática de auditoría
// Se ejecuta automáticamente al cargar la aplicación
import { auditService } from '@/services/auditService';
import { generateAuditData } from '@/utils/generateAuditData';

let isInitialized = false;

// Función para verificar si ya existen datos de auditoría
async function checkAuditData(): Promise<boolean> {
  try {
    const events = await auditService.getEvents({ limit: 1 });
    return events.length > 0;
  } catch (error) {
    console.error('Error checking audit data:', error);
    return false;
  }
}

// Función de inicialización automática
export async function initializeAuditSystem(): Promise<void> {
  if (isInitialized) return;
  
  try {
    console.log('🔍 Inicializando sistema de auditoría...');
    
    // Verificar si ya hay datos
    const hasData = await checkAuditData();
    
    if (!hasData) {
      console.log('📊 No se encontraron datos de auditoría. Generando datos iniciales...');
      
      // Generar eventos iniciales de manera silenciosa
      await generateEventsInBackground();
      
      console.log('✅ Sistema de auditoría inicializado con datos de ejemplo');
    } else {
      console.log('✅ Sistema de auditoría ya contiene datos');
    }
    
    // Configurar eventos de sistema
    await logSystemStartup();
    
    isInitialized = true;
    
  } catch (error) {
    console.error('❌ Error inicializando sistema de auditoría:', error);
  }
}

// Generar eventos en segundo plano sin mostrar toast
async function generateEventsInBackground(): Promise<void> {
  try {
    // Generar algunos eventos básicos sin tanto ruido
    const basicEvents = [
      // Eventos de sistema
      {
        userId: 'SYSTEM',
        userName: 'Sistema',
        userRole: 'system',
        module: 'sistema',
        action: 'config' as const,
        entityType: 'Sistema',
        entityId: 'SYS-001',
        entityName: 'NextPOS',
        description: 'Sistema NextPOS iniciado correctamente',
        severity: 'low' as const,
        status: 'success' as const,
        tags: ['system', 'startup'],
        riskLevel: 'none' as const
      },
      
      // Eventos de usuario de ejemplo
      {
        userId: 'admin-001',
        userName: 'Administrador',
        userRole: 'admin',
        userEmail: 'admin@nextpos.com',
        module: 'usuarios',
        action: 'login' as const,
        entityType: 'Sesión',
        entityId: 'SESSION-001',
        entityName: 'Login Administrador',
        description: 'Inicio de sesión del administrador',
        severity: 'low' as const,
        status: 'success' as const,
        tags: ['login', 'admin'],
        riskLevel: 'none' as const,
        metadata: {
          ipAddress: '192.168.1.100',
          browser: 'Chrome',
          device: 'Desktop'
        }
      },
      
      // Eventos de configuración inicial
      {
        userId: 'admin-001',
        userName: 'Administrador',
        userRole: 'admin',
        userEmail: 'admin@nextpos.com',
        module: 'sistema',
        action: 'config' as const,
        entityType: 'Configuración',
        entityId: 'CONFIG-001',
        entityName: 'Configuración Inicial',
        description: 'Configuración inicial del sistema completada',
        severity: 'low' as const,
        status: 'success' as const,
        tags: ['config', 'setup'],
        riskLevel: 'none' as const
      }
    ];
    
    // Agregar eventos básicos
    for (const event of basicEvents) {
      await auditService.logEvent(event);
      // Pequeña pausa para simular actividad natural
      await new Promise(resolve => setTimeout(resolve, 100));
    }
    
    // Generar algunos eventos adicionales de manera más silenciosa
    await generateRecentActivity();
    
  } catch (error) {
    console.error('Error generando eventos en segundo plano:', error);
  }
}

// Generar actividad reciente realista
async function generateRecentActivity(): Promise<void> {
  const activities = [
    // Ventas de hoy
    {
      module: 'ventas',
      action: 'create' as const,
      entityType: 'Venta',
      description: 'Venta procesada: $45,000 - 3 productos - Efectivo',
      severity: 'low' as const,
      tags: ['sale', 'cash']
    },
    {
      module: 'ventas', 
      action: 'create' as const,
      entityType: 'Venta',
      description: 'Venta procesada: $78,500 - 5 productos - Tarjeta',
      severity: 'low' as const,
      tags: ['sale', 'card']
    },
    
    // Actualizaciones de inventario
    {
      module: 'inventario',
      action: 'update' as const,
      entityType: 'Producto',
      description: 'Stock actualizado: Coca-Cola 500ml - Stock: 50 → 45',
      severity: 'low' as const,
      tags: ['inventory', 'stock-update']
    },
    {
      module: 'inventario',
      action: 'update' as const,
      entityType: 'Producto', 
      description: 'Precio actualizado: Pan Integral - $2,500 → $2,800',
      severity: 'low' as const,
      tags: ['inventory', 'price-update']
    },
    
    // Promociones
    {
      module: 'promociones',
      action: 'update' as const,
      entityType: 'Promoción',
      description: 'Promoción aplicada: 2x1 en Bebidas - Descuento: $12,000',
      severity: 'low' as const,
      tags: ['promotion', 'discount']
    },
    
    // Reportes
    {
      module: 'reportes',
      action: 'export' as const,
      entityType: 'Reporte',
      description: 'Reporte generado: Ventas Diarias - PDF',
      severity: 'low' as const,
      tags: ['report', 'export']
    }
  ];
  
  const users = [
    { id: 'cashier-001', name: 'María González', role: 'cashier', email: 'maria@nextpos.com' },
    { id: 'manager-001', name: 'Carlos Rodríguez', role: 'manager', email: 'carlos@nextpos.com' },
    { id: 'inventory-001', name: 'Ana Martínez', role: 'inventory', email: 'ana@nextpos.com' }
  ];
  
  for (let i = 0; i < activities.length; i++) {
    const activity = activities[i];
    const user = users[i % users.length];
    
    await auditService.logEvent({
      userId: user.id,
      userName: user.name,
      userRole: user.role,
      userEmail: user.email,
      ...activity,
      entityId: `${activity.module.toUpperCase()}-${Date.now()}-${i}`,
      entityName: `${activity.entityType} ${i + 1}`,
      status: 'success' as const,
      riskLevel: 'none' as const
    });
    
    await new Promise(resolve => setTimeout(resolve, 150));
  }
}

// Log del inicio del sistema
async function logSystemStartup(): Promise<void> {
  try {
    await auditService.logSystemEvent(
      'startup',
      'Sistema NextPOS iniciado - Versión 2.1.0',
      {
        version: '2.1.0',
        environment: 'production',
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href
      }
    );
  } catch (error) {
    console.error('Error logging system startup:', error);
  }
}

// Configurar limpieza periódica de eventos antiguos
function setupPeriodicCleanup(): void {
  // Ejecutar limpieza cada 24 horas
  setInterval(async () => {
    try {
      const cleanedCount = await auditService.cleanupOldEvents(90); // Mantener 90 días
      if (cleanedCount > 0) {
        console.log(`🧹 Limpieza automática: ${cleanedCount} eventos antiguos marcados para limpieza`);
      }
    } catch (error) {
      console.error('Error en limpieza automática:', error);
    }
  }, 24 * 60 * 60 * 1000); // 24 horas
}

// Inicialización automática cuando se carga el módulo
if (typeof window !== 'undefined') {
  // Esperar un poco para que la aplicación se inicialice
  setTimeout(() => {
    initializeAuditSystem();
    setupPeriodicCleanup();
  }, 2000);
}

export { checkAuditData };
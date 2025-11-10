# 🎯 Sistema de Metas de Ventas

Sistema completo para configurar, rastrear y alcanzar objetivos de ventas diarios y mensuales con notificaciones y análisis de progreso.

## 📋 Tabla de Contenidos

- [Características](#características)
- [Configuración](#configuración)
- [Uso en Componentes](#uso-en-componentes)
- [API del Servicio](#api-del-servicio)
- [Eventos](#eventos)
- [Ejemplos](#ejemplos)

## ✨ Características

### Configuración de Metas
- ✅ **Metas Diarias**: Define objetivos de ventas por día
- ✅ **Metas Mensuales**: Establece objetivos mensuales
- ✅ **Múltiples Monedas**: Soporte para diferentes monedas
- ✅ **Habilitar/Deshabilitar**: Activar o desactivar el sistema de metas
- ✅ **Validación**: Validación automática de metas consistentes

### Seguimiento de Progreso
- 📊 **Progreso en Tiempo Real**: Actualización automática del progreso
- 🎯 **Porcentaje Completado**: Visualización clara del avance
- 📈 **Proyecciones**: Cálculo de ventas proyectadas al final del mes
- 🚦 **Indicador de Ritmo**: Alerta si vas por debajo del objetivo
- 🏆 **Hitos**: Reconocimiento al alcanzar 50%, 75%, 90% y 100%

### Notificaciones
- 🔔 **Notificación al Alcanzar Meta**: Alerta cuando se logra el objetivo
- 🎉 **Notificaciones de Hitos**: Avisos en puntos clave del progreso
- ⚙️ **Configurables**: Activar/desactivar notificaciones individualmente

### Análisis Avanzado
- 📅 **Días Transcurridos**: Seguimiento de días trabajados en el mes
- 💰 **Promedio Diario**: Cálculo del promedio de ventas por día
- 🎯 **Requerido por Día**: Cantidad necesaria diaria para alcanzar la meta
- 📊 **Proyección Mensual**: Estimación de ventas totales del mes

## ⚙️ Configuración

### Acceder a la Configuración

1. Navega a **Configuración** en el menú principal
2. Selecciona la pestaña **Metas**
3. Activa el switch **Habilitar Metas**

### Configurar Metas

```typescript
// En el componente SalesGoalsConfiguration
{
  daily: 1000000,              // 1 millón COP por día
  monthly: 30000000,           // 30 millones COP por mes
  currency: 'COP',             // Moneda
  enabled: true,               // Habilitado
  notifyOnAchievement: true,   // Notificar al alcanzar
  notifyOnMilestone: true      // Notificar en hitos
}
```

### Validaciones Automáticas

El sistema valida que:
- ✅ Las metas sean mayores o iguales a 0
- ✅ La moneda exista en el sistema
- ✅ La meta mensual sea consistente con la diaria (al menos 15x la meta diaria)

## 🔧 Uso en Componentes

### Hook `useSalesGoals`

El hook personalizado proporciona toda la funcionalidad necesaria:

```typescript
import { useSalesGoals } from '@/hooks/useSalesGoals';

function MyComponent() {
  // Obtener ventas actuales (de tu fuente de datos)
  const dailySales = 750000;
  const monthlySales = 18500000;
  
  const {
    goals,              // Configuración de metas
    isEnabled,          // Si las metas están habilitadas
    dailyProgress,      // Progreso diario
    monthlyProgress,    // Progreso mensual
    updateGoals,        // Función para actualizar metas
    toggleGoals,        // Función para habilitar/deshabilitar
    refreshProgress     // Función para recalcular progreso
  } = useSalesGoals(dailySales, monthlySales);

  return (
    <div>
      <h2>Progreso Diario: {dailyProgress.percentage.toFixed(1)}%</h2>
      <h2>Progreso Mensual: {monthlyProgress.percentage.toFixed(1)}%</h2>
    </div>
  );
}
```

### Widget de Metas

Componente visual listo para usar:

```typescript
import SalesGoalsWidget from '@/components/pos/SalesGoalsWidget';

// Versión completa (para dashboard principal)
<SalesGoalsWidget 
  dailySales={750000} 
  monthlySales={18500000}
/>

// Versión compacta (para sidebar)
<SalesGoalsWidget 
  dailySales={750000} 
  monthlySales={18500000}
  compact={true}
/>
```

## 📡 API del Servicio

### Obtener Metas

```typescript
import { currencyService } from '@/services/currencyService';

const goals = currencyService.getSalesGoals();
// {
//   daily: 1000000,
//   monthly: 30000000,
//   currency: 'COP',
//   enabled: true,
//   notifyOnAchievement: true,
//   notifyOnMilestone: true,
//   lastUpdated: Date
// }
```

### Actualizar Metas

```typescript
currencyService.updateSalesGoals({
  daily: 1500000,
  monthly: 45000000
});
```

### Habilitar/Deshabilitar

```typescript
currencyService.toggleSalesGoals(true);  // Habilitar
currencyService.toggleSalesGoals(false); // Deshabilitar
```

### Calcular Progreso Diario

```typescript
const dailySales = 750000; // Ventas del día
const progress = currencyService.calculateDailyGoalProgress(dailySales);

console.log(progress);
// {
//   current: 750000,
//   goal: 1000000,
//   percentage: 75,
//   remaining: 250000,
//   achieved: false,
//   milestone: '75%'
// }
```

### Calcular Progreso Mensual

```typescript
const monthlySales = 18500000; // Ventas del mes
const progress = currencyService.calculateMonthlyGoalProgress(monthlySales);

console.log(progress);
// {
//   current: 18500000,
//   goal: 30000000,
//   percentage: 61.67,
//   remaining: 11500000,
//   achieved: false,
//   milestone: '50%',
//   daysInMonth: 30,
//   daysElapsed: 15,
//   averagePerDay: 1233333,
//   requiredPerDay: 766666,
//   projectedTotal: 37000000,
//   onTrack: true
// }
```

### Validar Metas

```typescript
const errors = currencyService.validateSalesGoals({
  daily: -1000,     // Error: debe ser >= 0
  monthly: 5000000, // Error: inconsistente con meta diaria
  currency: 'XYZ'   // Error: moneda no existe
});

console.log(errors);
// [
//   'La meta diaria debe ser mayor o igual a 0',
//   'La meta mensual parece inconsistente con la meta diaria',
//   'La moneda especificada no existe'
// ]
```

## 📢 Eventos

El sistema emite eventos que puedes escuchar:

### Eventos Disponibles

```typescript
import { eventBus, SystemEvents } from '@/services/eventBus';

// Meta actualizada
eventBus.on(SystemEvents.SALES_GOAL_UPDATED, (data) => {
  console.log('Metas actualizadas:', data.goals);
});

// Meta alcanzada (diaria)
eventBus.on(SystemEvents.DAILY_GOAL_ACHIEVED, (data) => {
  console.log('¡Meta diaria alcanzada!', data);
  // data: { goal: 1000000, achieved: 1050000 }
});

// Meta alcanzada (mensual)
eventBus.on(SystemEvents.MONTHLY_GOAL_ACHIEVED, (data) => {
  console.log('¡Meta mensual alcanzada!', data);
  // data: { goal: 30000000, achieved: 31000000 }
});

// Hito alcanzado
eventBus.on(SystemEvents.SALES_GOAL_MILESTONE, (data) => {
  console.log('Hito alcanzado:', data);
  // data: { type: 'daily', milestone: '75%', progress: 75 }
});

// Configuración actualizada
eventBus.on(SystemEvents.CONFIG_UPDATED, (data) => {
  if (data.type === 'sales_goals') {
    console.log('Configuración de metas cambiada');
  }
});
```

## 📚 Ejemplos

### Ejemplo 1: Dashboard con Metas

```typescript
import { useSalesGoals } from '@/hooks/useSalesGoals';
import SalesGoalsWidget from '@/components/pos/SalesGoalsWidget';

function Dashboard() {
  // Obtener ventas reales (de tu base de datos)
  const [dailySales, setDailySales] = useState(0);
  const [monthlySales, setMonthlySales] = useState(0);
  
  useEffect(() => {
    // Cargar ventas reales
    loadSalesData().then(data => {
      setDailySales(data.today);
      setMonthlySales(data.thisMonth);
    });
  }, []);

  return (
    <div className="p-6">
      <h1>Dashboard de Ventas</h1>
      
      {/* Widget de metas */}
      <SalesGoalsWidget 
        dailySales={dailySales}
        monthlySales={monthlySales}
      />
    </div>
  );
}
```

### Ejemplo 2: Notificaciones Personalizadas

```typescript
import { useEffect } from 'react';
import { eventBus, SystemEvents } from '@/services/eventBus';
import { toast } from '@/hooks/use-toast';

function SalesNotifications() {
  useEffect(() => {
    // Escuchar meta diaria alcanzada
    const unsubDaily = eventBus.on(SystemEvents.DAILY_GOAL_ACHIEVED, (data) => {
      toast({
        title: "🎉 ¡Meta Diaria Alcanzada!",
        description: `Has logrado ${currencyService.formatCurrency(data.achieved)}`,
        duration: 5000,
      });
    });

    // Escuchar hitos
    const unsubMilestone = eventBus.on(SystemEvents.SALES_GOAL_MILESTONE, (data) => {
      toast({
        title: `🎯 Hito ${data.milestone} Alcanzado`,
        description: `${data.type === 'daily' ? 'Meta diaria' : 'Meta mensual'} al ${data.progress.toFixed(1)}%`,
        duration: 3000,
      });
    });

    // Limpiar suscripciones
    return () => {
      unsubDaily();
      unsubMilestone();
    };
  }, []);

  return null;
}
```

### Ejemplo 3: Configuración Programática

```typescript
import { currencyService } from '@/services/currencyService';

function setupSalesGoals() {
  // Configurar metas según el rol del usuario
  const userRole = getCurrentUserRole();
  
  if (userRole === 'manager') {
    // Metas más altas para gerentes
    currencyService.updateSalesGoals({
      daily: 2000000,
      monthly: 60000000,
      enabled: true,
      notifyOnAchievement: true,
      notifyOnMilestone: true
    });
  } else {
    // Metas estándar para vendedores
    currencyService.updateSalesGoals({
      daily: 1000000,
      monthly: 30000000,
      enabled: true,
      notifyOnAchievement: true,
      notifyOnMilestone: true
    });
  }
}
```

### Ejemplo 4: Análisis de Progreso

```typescript
import { currencyService } from '@/services/currencyService';

function analyzeSalesProgress(dailySales: number, monthlySales: number) {
  const dailyProgress = currencyService.calculateDailyGoalProgress(dailySales);
  const monthlyProgress = currencyService.calculateMonthlyGoalProgress(monthlySales);

  // Verificar si va en buen ritmo
  if (!monthlyProgress.onTrack) {
    console.warn('⚠️ Ventas por debajo del objetivo mensual');
    console.log(`Necesitas vender ${currencyService.formatCurrency(monthlyProgress.requiredPerDay)} por día`);
  }

  // Verificar hitos
  if (dailyProgress.milestone) {
    console.log(`✨ Hito diario: ${dailyProgress.milestone}`);
  }

  // Proyección
  console.log(`📊 Proyección mensual: ${currencyService.formatCurrency(monthlyProgress.projectedTotal)}`);
}
```

## 🎨 Personalización

### Cambiar Colores del Widget

Puedes personalizar los colores editando el componente `SalesGoalsWidget.tsx`:

```tsx
// Colores para meta diaria
className="bg-gradient-to-br from-blue-50 to-blue-100"

// Colores para meta mensual
className="bg-gradient-to-br from-green-50 to-green-100"
```

### Agregar Campos Personalizados

Puedes extender la interfaz `SalesGoals`:

```typescript
export interface SalesGoals {
  daily: number;
  monthly: number;
  weekly?: number;        // Nueva: meta semanal
  quarterly?: number;     // Nueva: meta trimestral
  currency: string;
  enabled: boolean;
  notifyOnAchievement: boolean;
  notifyOnMilestone: boolean;
  customThresholds?: number[];  // Nueva: umbrales personalizados
  lastUpdated?: Date;
}
```

## 🚀 Integración con Firebase

Para integrar con datos reales de Firebase:

```typescript
import { collection, query, where, getDocs, Timestamp } from 'firebase/firestore';
import { db } from '@/config/firebase';

async function getRealSalesData() {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  
  const startOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
  
  // Ventas del día
  const dailyQuery = query(
    collection(db, 'sales'),
    where('date', '>=', Timestamp.fromDate(today))
  );
  
  const dailySnapshot = await getDocs(dailyQuery);
  const dailySales = dailySnapshot.docs.reduce((sum, doc) => 
    sum + doc.data().total, 0
  );
  
  // Ventas del mes
  const monthlyQuery = query(
    collection(db, 'sales'),
    where('date', '>=', Timestamp.fromDate(startOfMonth))
  );
  
  const monthlySnapshot = await getDocs(monthlyQuery);
  const monthlySales = monthlySnapshot.docs.reduce((sum, doc) => 
    sum + doc.data().total, 0
  );
  
  return { dailySales, monthlySales };
}
```

## 📝 Notas Importantes

1. **Persistencia**: Las metas se guardan en `localStorage` y persisten entre sesiones
2. **Moneda**: Las metas siempre usan la moneda configurada (por defecto COP)
3. **Validación**: El sistema valida automáticamente la consistencia de las metas
4. **Eventos**: Todos los cambios emiten eventos que puedes escuchar
5. **Performance**: El cálculo de progreso es instantáneo y no afecta el rendimiento

## 🔄 Próximas Mejoras

- [ ] Metas semanales y trimestrales
- [ ] Comparación con períodos anteriores
- [ ] Metas por empleado
- [ ] Metas por categoría de producto
- [ ] Exportar reporte de progreso
- [ ] Historial de metas alcanzadas
- [ ] Gráficas de tendencias
- [ ] Integración con sistema de bonificaciones

## 📞 Soporte

Si tienes preguntas o necesitas ayuda:
- 📧 Revisa la documentación del sistema
- 🐛 Reporta bugs en el sistema de issues
- 💡 Sugiere mejoras o nuevas características

---

**Última actualización**: Octubre 2025
**Versión**: 1.0.0

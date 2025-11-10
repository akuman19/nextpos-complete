# 🏗️ Arquitectura del Sistema de Sincronización

```
┌─────────────────────────────────────────────────────────────────┐
│                          CAPA DE UI                              │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ CountryConfig│  │ CurrencyMod  │  │  SalesModule │          │
│  │   Module     │  │     ule      │  │              │          │
│  └──────┬───────┘  └──────┬───────┘  └──────┬───────┘          │
│         │                  │                  │                  │
│         │ useEventListener │ useEventListener │                  │
│         └──────────┬───────┴─────────┬────────┘                 │
└────────────────────┼─────────────────┼──────────────────────────┘
                     │                 │
                     ▼                 ▼
┌─────────────────────────────────────────────────────────────────┐
│                      EVENT BUS (Centro)                          │
│  ┌──────────────────────────────────────────────────────────┐   │
│  │  on(event, callback)  → Suscribirse a un evento          │   │
│  │  emit(event, data)    → Emitir evento a todos            │   │
│  │  once(event, callback)→ Escuchar una sola vez            │   │
│  │  off(event)           → Desuscribirse                    │   │
│  └──────────────────────────────────────────────────────────┘   │
│                                                                  │
│  Eventos Disponibles:                                           │
│  • CURRENCY_CHANGED, CURRENCY_ADDED, CURRENCY_UPDATED          │
│  • PRODUCT_ADDED, PRODUCT_UPDATED, PRODUCT_DELETED             │
│  • STOCK_UPDATED, STOCK_LOW                                    │
│  • SALE_COMPLETED, SALE_CANCELLED                              │
│  • COUNTRY_CHANGED, CONFIG_UPDATED                             │
│  • TAX_SETTINGS_UPDATED                                        │
└────────────┬───────────────────────┬──────────────────────────┘
             │                       │
             │ emit()                │ emit()
             ▼                       ▼
┌─────────────────────────────────────────────────────────────────┐
│                     CAPA DE SERVICIOS                            │
│  ┌────────────────┐  ┌────────────────┐  ┌─────────────────┐   │
│  │CurrencyService │  │ProductsService │  │  SalesService   │   │
│  │                │  │                │  │                 │   │
│  │ • setDefault() │  │ • create()     │  │ • createSale()  │   │
│  │ • setBase()    │  │ • update()     │  │ • updateSale()  │   │
│  │ • updateRates()│  │ • delete()     │  │ • cancelSale()  │   │
│  │   ↓ emit()     │  │   ↓ emit()     │  │   ↓ emit()      │   │
│  └────────────────┘  └────────────────┘  └─────────────────┘   │
│                                                                  │
│  ┌────────────────┐  ┌────────────────┐  ┌─────────────────┐   │
│  │ TaxService     │  │CustomersService│  │PrinterService   │   │
│  │ (🔄 pendiente) │  │ (🔄 pendiente) │  │ (🔄 pendiente)  │   │
│  └────────────────┘  └────────────────┘  └─────────────────┘   │
└────────────┬─────────────────────────────────────────────────┘
             │
             │ Persiste
             ▼
┌─────────────────────────────────────────────────────────────────┐
│                  CAPA DE PERSISTENCIA                            │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐          │
│  │ localStorage │  │   Firebase   │  │  IndexedDB   │          │
│  │              │  │  Firestore   │  │  (offline)   │          │
│  └──────────────┘  └──────────────┘  └──────────────┘          │
└─────────────────────────────────────────────────────────────────┘
```

---

## 🔄 Flujo Completo de un Cambio

### Ejemplo: Usuario cambia de Colombia a México

```
1️⃣ USUARIO ACTÚA
   CountryConfigModule
   └─> handleApplyCountryPreset('MX')

2️⃣ SERVICIO ACTUALIZA
   ├─> currencyService.setDefaultCurrency('MXN')
   │   └─> localStorage.setItem('currency', 'MXN')
   │
   └─> currencyService.setBaseCurrency('MXN')
       └─> Recalcula todas las tasas de cambio

3️⃣ SERVICIO EMITE EVENTO
   eventBus.emit(CURRENCY_CHANGED, {
     currencyCode: 'MXN',
     type: 'default',
     currency: { ...data }
   })

4️⃣ MÓDULOS ESCUCHAN
   ┌─────────────────────┐
   │ CurrencyModule      │ ← on(CURRENCY_CHANGED)
   │ ├─> loadCurrencies()│
   │ └─> showNotification│
   └─────────────────────┘
   
   ┌─────────────────────┐
   │ SalesModule         │ ← on(CURRENCY_CHANGED)
   │ ├─> recalculatePrices()
   │ └─> updateDisplay   │
   └─────────────────────┘
   
   ┌─────────────────────┐
   │ ReportsModule       │ ← on(CURRENCY_CHANGED)
   │ ├─> refreshCharts() │
   │ └─> updateLabels    │
   └─────────────────────┘

5️⃣ UI SE ACTUALIZA (< 100ms)
   ✅ Monedas actualizadas
   ✅ Precios en MXN
   ✅ Gráficas en pesos mexicanos
   ✅ Símbolo $ actualizado
```

---

## 🎯 Patrones de Uso

### Patrón 1: Servicio Emite → Componentes Reaccionan
```typescript
// ✅ SERVICIO
class ProductsService {
  async createProduct(product) {
    await saveToDatabase(product);
    eventBus.emit(SystemEvents.PRODUCT_ADDED, { product });
    return product;
  }
}

// ✅ COMPONENTE A
function InventoryModule() {
  useEventListener(SystemEvents.PRODUCT_ADDED, (data) => {
    addToList(data.product);
    updateTotal();
  });
}

// ✅ COMPONENTE B
function SalesModule() {
  useEventListener(SystemEvents.PRODUCT_ADDED, (data) => {
    addToAvailableProducts(data.product);
  });
}
```

### Patrón 2: Componente Emite → Servicios Procesan
```typescript
// ✅ COMPONENTE
function ConfigModule() {
  const { emit } = useEventEmitter();
  
  const saveSettings = () => {
    localStorage.setItem('settings', data);
    emit(SystemEvents.CONFIG_UPDATED, { type: 'company', data });
  };
}

// ✅ SERVICIO A
class CurrencyService {
  constructor() {
    eventBus.on(SystemEvents.CONFIG_UPDATED, (data) => {
      if (data.type === 'company') {
        this.reloadCurrency();
      }
    });
  }
}
```

### Patrón 3: Hook Personalizado
```typescript
// ✅ USO SIMPLE
function MyComponent() {
  useConfigEvents({
    onCurrencyChanged: () => refresh(),
    onCountryChanged: () => reload(),
    onTaxSettingsUpdated: () => recalculate()
  });
}
```

---

## 🧩 Componentes del Sistema

### 1. EventBus (Singleton)
- **Responsabilidad**: Centro de comunicación
- **Métodos**: `on`, `emit`, `once`, `off`, `listenerCount`
- **Ubicación**: `src/services/eventBus.ts`

### 2. SystemEvents (Constantes)
- **Responsabilidad**: Nombres de eventos tipados
- **Categorías**: Config, Currency, Product, Stock, Sale, User, System
- **Ubicación**: `src/services/eventBus.ts`

### 3. Hooks Personalizados
- **useEventListener**: Escuchar un evento
- **useEventEmitter**: Emitir eventos
- **useConfigEvents**: Eventos de configuración
- **useInventoryEvents**: Eventos de inventario
- **Ubicación**: `src/hooks/useEventBus.ts`

### 4. Servicios con Eventos
- ✅ CurrencyService
- ✅ ProductsService
- ✅ SalesService
- ✅ ConfigurationModule
- 🔄 TaxService (pendiente)
- 🔄 CustomersService (pendiente)
- 🔄 ThermalPrinterService (pendiente)

---

## 📡 Tipos de Eventos

### Eventos de Datos (CRUD)
```typescript
PRODUCT_ADDED      // Nuevo registro creado
PRODUCT_UPDATED    // Registro modificado
PRODUCT_DELETED    // Registro eliminado
```

### Eventos de Estado
```typescript
STOCK_LOW          // Alerta de condición
SALE_COMPLETED     // Proceso terminado
PRINTER_CONNECTED  // Cambio de estado
```

### Eventos de Configuración
```typescript
CONFIG_UPDATED           // Configuración cambiada
CURRENCY_CHANGED         // Configuración específica
TAX_SETTINGS_UPDATED    // Configuración de impuestos
```

---

## ⚠️ Consideraciones Importantes

### 1. Limpieza de Suscripciones
```typescript
// ✅ CORRECTO
useEffect(() => {
  const unsubscribe = eventBus.on('event', callback);
  return () => unsubscribe(); // Limpieza
}, []);

// ❌ INCORRECTO
useEffect(() => {
  eventBus.on('event', callback);
  // Memory leak - sin limpieza
}, []);
```

### 2. Evitar Bucles Infinitos
```typescript
// ❌ PELIGRO: Bucle infinito
useEffect(() => {
  eventBus.on('DATA_CHANGED', () => {
    updateData();
    eventBus.emit('DATA_CHANGED'); // ⚠️ Bucle!
  });
}, []);

// ✅ SOLUCIÓN: Flag o condición
let isUpdating = false;
useEffect(() => {
  eventBus.on('DATA_CHANGED', () => {
    if (!isUpdating) {
      isUpdating = true;
      updateData();
      isUpdating = false;
    }
  });
}, []);
```

### 3. Performance con Muchos Eventos
```typescript
// ✅ Debouncing para eventos frecuentes
import { debounce } from 'lodash';

const handleStockUpdate = debounce((data) => {
  refreshInventory();
}, 300);

useEventListener(SystemEvents.STOCK_UPDATED, handleStockUpdate);
```

---

## 🎯 Beneficios del Sistema

### Antes (Sin EventBus)
```typescript
// ❌ Acoplamiento directo
function CountryModule() {
  const changeCountry = () => {
    // Debe conocer y actualizar TODOS los módulos
    currencyModule.updateCurrency();
    salesModule.refreshPrices();
    reportsModule.regenerateCharts();
    inventoryModule.reloadData();
    // ... más código duplicado
  };
}
```

### Ahora (Con EventBus)
```typescript
// ✅ Desacoplado y limpio
function CountryModule() {
  const changeCountry = () => {
    currencyService.setDefaultCurrency(currency);
    // Automáticamente notifica a TODOS los interesados
    // Sin conocer quiénes son
  };
}

// Los otros módulos reaccionan por su cuenta
function CurrencyModule() {
  useEventListener(CURRENCY_CHANGED, () => refresh());
}
function SalesModule() {
  useEventListener(CURRENCY_CHANGED, () => recalculate());
}
```

---

## 🚀 Roadmap de Implementación

### Fase 1: ✅ Completada (Actual)
- [x] EventBus implementado
- [x] Hooks personalizados
- [x] CurrencyService con eventos
- [x] ProductsService con eventos
- [x] SalesService con eventos
- [x] CountryConfigModule sin recargas

### Fase 2: 🔄 En Progreso
- [ ] TaxService con eventos
- [ ] CustomersService con eventos
- [ ] ThermalPrinterService con eventos
- [ ] Migrar NotificationService a EventBus

### Fase 3: 📋 Planificada
- [ ] BackupService con eventos
- [ ] AuthService eventos de sesión
- [ ] Middleware para logging
- [ ] Panel de debug en desarrollo
- [ ] Tests unitarios de eventos

---

## 📚 Documentación Relacionada

- `SINCRONIZACION_MODULOS.md` - Guía completa del sistema
- `EJEMPLO_SINCRONIZACION.md` - Ejemplos prácticos de uso
- `ESTADO_SINCRONIZACION.md` - Estado actual de implementación
- `src/services/eventBus.ts` - Código fuente del EventBus
- `src/hooks/useEventBus.ts` - Hooks personalizados

---

**¿Necesitas agregar eventos a un servicio?** 
Sigue la guía en `ESTADO_SINCRONIZACION.md` sección "Guía Rápida" 📖

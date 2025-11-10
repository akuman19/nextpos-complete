# Sistema de Sincronización entre Módulos 🔄

## Problema Solucionado

Antes, los módulos **NO se actualizaban automáticamente** cuando cambiabas configuraciones en otros módulos:

### ❌ ANTES (Problemas)
- `CountryConfigModule` recargaba toda la página al cambiar país
- `CurrencyModule` usaba polling cada segundo para detectar cambios
- Los cambios NO se reflejaban en tiempo real entre módulos
- Duplicación de datos sin sincronización

### ✅ AHORA (Solución)
- **Sistema de eventos global** (`EventBus`)
- Los cambios se propagan **automáticamente** entre módulos
- **Sin recargas** de página
- **Sin polling** ineficiente
- Comunicación reactiva en tiempo real

---

## Cómo Funciona

### 1. **EventBus** - Centro de Comunicación

```typescript
// services/eventBus.ts
export class EventBus {
  on(event: string, callback: Function)  // Escuchar evento
  emit(event: string, data?: any)        // Emitir evento
  once(event: string, callback: Function) // Escuchar una sola vez
  off(event: string)                      // Desuscribirse
}
```

### 2. **Servicios Emiten Eventos**

```typescript
// Ejemplo: currencyService.ts
setDefaultCurrency(currencyCode: string) {
  // ... lógica de cambio ...
  
  // 🔔 Emitir evento
  eventBus.emit(SystemEvents.CURRENCY_CHANGED, { 
    currencyCode, 
    currency 
  });
}
```

### 3. **Componentes Escuchan Eventos**

```typescript
// Ejemplo: CurrencyModule.tsx
useEffect(() => {
  // Suscribirse al evento
  const unsubscribe = eventBus.on(
    SystemEvents.CURRENCY_CHANGED, 
    () => {
      loadCurrencies(); // Recargar datos
      showNotification('Moneda actualizada');
    }
  );

  // Limpieza al desmontar
  return () => unsubscribe();
}, []);
```

---

## Eventos Disponibles

### **Configuración**
- `CONFIG_UPDATED` - Configuración general actualizada
- `CONFIG_RESET` - Configuración restaurada a valores por defecto

### **Monedas**
- `CURRENCY_CHANGED` - Moneda por defecto o base cambiada
- `CURRENCY_ADDED` - Nueva moneda agregada
- `CURRENCY_UPDATED` - Moneda existente modificada
- `CURRENCY_DELETED` - Moneda eliminada
- `CURRENCY_RATES_UPDATED` - Tasas de cambio actualizadas

### **País/Región**
- `COUNTRY_CHANGED` - País configurado
- `REGION_SETTINGS_UPDATED` - Configuración regional actualizada

### **Impuestos**
- `TAX_SETTINGS_UPDATED` - Configuración de impuestos modificada

### **Productos**
- `PRODUCT_ADDED` - Nuevo producto agregado
- `PRODUCT_UPDATED` - Producto modificado
- `PRODUCT_DELETED` - Producto eliminado

### **Inventario**
- `STOCK_UPDATED` - Stock actualizado
- `STOCK_LOW` - Stock bajo (alerta)

---

## Ejemplos de Uso

### **Ejemplo 1: Cambiar País → Actualiza Monedas**

```typescript
// CountryConfigModule.tsx
const handleApplyCountryPreset = (countryCode: string) => {
  currencyService.setDefaultCurrency(preset.currency);
  
  // Emitir evento
  eventBus.emit(SystemEvents.COUNTRY_CHANGED, { 
    countryCode, 
    currency: preset.currency 
  });
  
  // ✅ NO necesita window.location.reload()
};

// CurrencyModule.tsx (se actualiza automáticamente)
useEffect(() => {
  const unsubscribe = eventBus.on(
    SystemEvents.COUNTRY_CHANGED, 
    () => {
      loadCurrencies();
      loadConfiguration();
      showNotification('Sistema actualizado por cambio de país');
    }
  );
  
  return () => unsubscribe();
}, []);
```

### **Ejemplo 2: Agregar Producto → Notificar Inventario**

```typescript
// ProductsModule.tsx
const handleAddProduct = (product: Product) => {
  productsService.addProduct(product);
  
  // El servicio emite el evento automáticamente
  // eventBus.emit(SystemEvents.PRODUCT_ADDED, { product });
};

// InventoryModule.tsx (se actualiza automáticamente)
useInventoryEvents({
  onProductAdded: (data) => {
    console.log('Nuevo producto:', data.product);
    refreshInventory();
    showNotification(`Producto ${data.product.name} agregado`);
  }
});
```

### **Ejemplo 3: Actualizar Tasas de Cambio → Actualiza Precios**

```typescript
// CurrencyModule.tsx
const handleUpdateRates = async () => {
  const success = await currencyService.updateExchangeRates();
  // El servicio emite CURRENCY_RATES_UPDATED automáticamente
};

// SalesModule.tsx (precios se actualizan)
useConfigEvents({
  onCurrencyChanged: () => {
    recalculatePrices();
  }
});

// ReportsModule.tsx (gráficos se actualizan)
useEventListener(SystemEvents.CURRENCY_RATES_UPDATED, () => {
  regenerateFinancialCharts();
});
```

---

## Hooks Personalizados

### **useEventListener** - Escuchar un evento

```typescript
import { useEventListener } from '@/hooks/useEventBus';

useEventListener(SystemEvents.CURRENCY_CHANGED, (data) => {
  console.log('Moneda cambió:', data);
  // Tu lógica aquí
});
```

### **useEventEmitter** - Emitir eventos

```typescript
import { useEventEmitter } from '@/hooks/useEventBus';

const { emit } = useEventEmitter();

const handleSave = () => {
  // ... guardar datos ...
  emit(SystemEvents.CONFIG_UPDATED, { type: 'company' });
};
```

### **useConfigEvents** - Múltiples eventos de configuración

```typescript
import { useConfigEvents } from '@/hooks/useEventBus';

useConfigEvents({
  onCurrencyChanged: () => refreshPrices(),
  onCountryChanged: () => reloadRegionalSettings(),
  onTaxSettingsUpdated: () => recalculateTaxes(),
  onConfigUpdated: (data) => {
    if (data.type === 'company') {
      updateCompanyInfo();
    }
  }
});
```

---

## Flujo de Sincronización

```
┌─────────────────┐
│ CountryConfig   │
│ (Usuario cambia │
│  país a México) │
└────────┬────────┘
         │
         │ 1. currencyService.setDefaultCurrency('MXN')
         ▼
┌─────────────────────────┐
│   currencyService       │
│   - Actualiza moneda    │
│   - Guarda en localStorage │
│   - emit(CURRENCY_CHANGED) │
└────────┬────────────────┘
         │
         │ 2. Evento propagado
         ▼
    ┌────┴────────────────────┐
    │                         │
    ▼                         ▼
┌───────────┐         ┌──────────────┐
│ Currency  │         │ ConfigModule │
│ Module    │         │              │
│ - Reload  │         │ - Update UI  │
└───────────┘         └──────────────┘
    │                         │
    ▼                         ▼
┌───────────┐         ┌──────────────┐
│ Sales     │         │ Reports      │
│ Module    │         │ Module       │
│ - Update  │         │ - Refresh    │
│   prices  │         │   charts     │
└───────────┘         └──────────────┘
```

---

## Ventajas

✅ **Tiempo Real**: Los cambios se reflejan instantáneamente
✅ **Sin Recargas**: No necesita `window.location.reload()`
✅ **Eficiente**: Sin polling ni verificaciones constantes
✅ **Desacoplado**: Los módulos no se conocen entre sí
✅ **Escalable**: Fácil agregar nuevos módulos
✅ **Mantenible**: Código más limpio y organizado
✅ **Debugging**: Fácil rastrear flujo de eventos

---

## Mejores Prácticas

### ✅ DO (Hacer)

```typescript
// 1. Siempre limpiar suscripciones
useEffect(() => {
  const unsubscribe = eventBus.on('event', callback);
  return () => unsubscribe(); // ✅ Limpieza
}, []);

// 2. Usar eventos tipados
emit(SystemEvents.CURRENCY_CHANGED, { currency }); // ✅

// 3. Emitir datos relevantes
emit(SystemEvents.PRODUCT_ADDED, { 
  product, 
  timestamp: Date.now() 
}); // ✅
```

### ❌ DON'T (Evitar)

```typescript
// 1. No olvidar desuscribir
useEffect(() => {
  eventBus.on('event', callback);
  // ❌ Memory leak - sin cleanup
}, []);

// 2. No usar strings mágicos
emit('currency-changed', data); // ❌ Usar SystemEvents

// 3. No emitir sin datos
emit(SystemEvents.PRODUCT_ADDED); // ❌ Falta contexto
```

---

## Próximos Pasos

Para hacer que TODOS los módulos estén sincronizados:

1. ✅ **Configuración de País** → Emite `COUNTRY_CHANGED`
2. ✅ **Monedas** → Emite eventos de cambio
3. 🔄 **Impuestos** → Agregar `TAX_SETTINGS_UPDATED`
4. 🔄 **Productos** → Agregar eventos de CRUD
5. 🔄 **Inventario** → Agregar `STOCK_UPDATED`
6. 🔄 **Ventas** → Agregar `SALE_COMPLETED`
7. 🔄 **Impresión** → Agregar `PRINTER_SETTINGS_UPDATED`

---

## Testing

```typescript
// Verificar que un evento se emite
const mockCallback = jest.fn();
eventBus.on(SystemEvents.CURRENCY_CHANGED, mockCallback);

currencyService.setDefaultCurrency('USD');

expect(mockCallback).toHaveBeenCalledWith({
  currencyCode: 'USD',
  currency: expect.any(Object)
});
```

---

## Soporte

Si tienes preguntas o necesitas agregar más eventos:

1. Agrega el evento a `SystemEvents` en `eventBus.ts`
2. Emite el evento en el servicio correspondiente
3. Escucha el evento en los componentes que lo necesiten

**¡Los cambios ahora se propagan automáticamente entre todos los módulos relacionados!** 🎉

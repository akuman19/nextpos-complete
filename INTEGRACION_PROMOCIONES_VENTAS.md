# 🎯 Integración de Promociones con Ventas - NextPOS

## 📋 Descripción General

La integración entre el módulo de promociones y el sistema de ventas permite que antes de procesar cualquier venta, el sistema verifique automáticamente las promociones disponibles y permita al usuario seleccionar cuáles aplicar.

## ✨ Características Implementadas

### 🔄 **Integración Automática**
- ✅ **Verificación automática** de promociones disponibles al hacer checkout
- ✅ **Modal de selección** que se abre antes del pago
- ✅ **Aplicación en tiempo real** de descuentos
- ✅ **Actualización automática** de totales

### 🎯 **Tipos de Promociones Soportadas**
1. **Descuento Porcentual** - % de descuento sobre el total
2. **Descuento Fijo** - Monto fijo de descuento
3. **Lleva X Paga Y** - Promociones por cantidad
4. **Combos** - Productos agrupados con precio especial
5. **Por Horario** - Happy hours y horarios específicos
6. **Por Cliente** - Descuentos para tipos de cliente específicos

### 🕐 **Condiciones Inteligentes**
- ✅ **Horarios específicos** (ej: Happy Hour 3-6 PM)
- ✅ **Días de la semana** (ej: Solo viernes y sábados)
- ✅ **Monto mínimo** de compra
- ✅ **Cantidad mínima** de productos
- ✅ **Tipos de cliente** (VIP, Premium, etc.)
- ✅ **Productos específicos**
- ✅ **Códigos promocionales**

## 🏗️ Arquitectura Técnica

### **Componentes Principales**

```
📁 Promociones Integradas
├── 🔧 PromotionSelector.tsx     # Modal de selección de promociones
├── 🔧 PromotionsModule.tsx      # Gestión de promociones
├── 🔧 SalesModule.tsx           # Sistema de ventas integrado
├── 📊 promotionsService.ts      # Lógica de negocio
└── 📡 eventBus.ts               # Eventos de promociones
```

### **Flujo de Integración**

```mermaid
graph TD
    A[Usuario agrega productos] 
    A --> B[Hace clic en "Procesar Pago"]
    B --> C[Sistema verifica promociones disponibles]
    C --> D{¿Hay promociones aplicables?}
    D -->|Sí| E[Muestra PromotionSelector]
    D -->|No| F[Procede directo al pago]
    E --> G[Usuario selecciona promociones]
    G --> H[Aplica descuentos al carrito]
    H --> I[Actualiza totales]
    I --> J[Procede al pago con descuentos]
    F --> J
    J --> K[Completa la venta]
    K --> L[Actualiza contadores de uso]
```

## 🎛️ Uso del Sistema

### **Para el Usuario (Cajero)**

1. **Agregar productos** al carrito normalmente
2. **Hacer clic en "Verificar Promociones"** en cualquier momento
3. **Seleccionar las promociones** que desea aplicar
4. **Ver el descuento aplicado** en tiempo real
5. **Proceder al pago** con los descuentos ya aplicados

### **Promociones Automáticas**

Las promociones marcadas como `autoApply: true` se seleccionan automáticamente si cumplen las condiciones.

### **Códigos Promocionales**

1. Hacer clic en **"Tengo un código"**
2. Ingresar el código promocional
3. Hacer clic en **"Validar"**
4. La promoción se desbloqueará si el código es válido

## 📊 Estados de Promociones

### **Estados Visuales**
- 🟢 **Verde**: Promoción aplicable y activa
- 🟡 **Amarillo**: Requiere condiciones adicionales
- 🔴 **Rojo**: No aplicable (muestra razón)
- ⚪ **Gris**: Inactiva o expirada

### **Indicadores de Prioridad**
- ⭐ **Estrella**: Promoción de alta prioridad (1-2)
- 🔄 **Auto**: Se aplica automáticamente
- 🔀 **Combinable**: Puede combinarse con otras
- 🏷️ **Código**: Requiere código promocional

## 🔧 Configuración Técnica

### **PromotionSelector Props**

```typescript
interface PromotionSelectorProps {
  cart: CartItem[];              // Productos en el carrito
  customer?: Customer | null;    // Cliente seleccionado
  subtotal: number;              // Subtotal de la venta
  onPromotionsApplied: (promotions: AppliedPromotion[]) => void;
  isOpen: boolean;               // Estado del modal
  onClose: () => void;           // Función para cerrar
}
```

### **Servicio de Promociones**

```typescript
// Evaluar promociones aplicables
const applicable = promotionsService.evaluateApplicablePromotions(
  cart,      // Carrito de compras
  customer,  // Cliente (opcional)
  subtotal,  // Subtotal de la venta
  promoCode  // Código promocional (opcional)
);

// Aplicar promociones seleccionadas
promotionsService.applyPromotions(selectedPromotions);

// Validar código promocional
const promo = promotionsService.validatePromotionCode(code);
```

## 📈 Cálculo de Descuentos

### **Tipos de Descuento**

#### 1. **Porcentual**
```typescript
discount = subtotal * (percentage / 100)
if (maxDiscount) discount = Math.min(discount, maxDiscount)
```

#### 2. **Fijo**
```typescript
discount = Math.min(fixedAmount, subtotal)
```

#### 3. **Lleva X Paga Y**
```typescript
setsOfX = Math.floor(quantity / buyQuantity)
freeItems = setsOfX * getQuantity
discount = freeItems * unitPrice
```

#### 4. **Combo**
```typescript
originalPrice = comboProducts.reduce(sum of prices)
discount = originalPrice - comboPrice
```

## 🎨 Interfaz de Usuario

### **Modal de Promociones**
- 📋 **Resumen de venta** en la parte superior
- 🏷️ **Input para código** promocional (opcional)
- 📜 **Lista de promociones** disponibles con:
  - ✅ Checkbox para seleccionar
  - 💰 Monto de descuento calculado
  - ℹ️ Descripción y condiciones
  - ⚠️ Razón por la que no aplica (si corresponde)
- 📊 **Resumen de descuentos** seleccionados
- 🔄 **Botones de acción** (Cancelar / Aplicar)

### **Integración en SalesModule**
- 🔘 **Botón "Verificar Promociones"** siempre visible
- 📋 **Sección de promociones aplicadas** en el carrito
- 💰 **Descuentos detallados** en el resumen de totales
- 🧾 **Promociones en el resumen** del diálogo de pago

## 🔔 Eventos del Sistema

```typescript
// Cuando se aplica una promoción
eventBus.emit(SystemEvents.PROMOTION_APPLIED, {
  promotion: appliedPromotion,
  discountAmount: calculatedDiscount,
  timestamp: new Date()
});

// Cuando se crea una promoción
eventBus.emit(SystemEvents.PROMOTION_CREATED, {
  promotion: newPromotion,
  timestamp: new Date()
});
```

## 📊 Métricas y Analytics

### **Contadores Automáticos**
- ✅ **Uso de promociones** se incrementa automáticamente
- ✅ **Estadísticas por tipo** de promoción
- ✅ **Efectividad** de cada promoción
- ✅ **Descuentos totales** aplicados

### **Reportes Disponibles**
- 📈 Top promociones más usadas
- 💰 Descuentos totales por período
- 👥 Uso por tipo de cliente
- ⏰ Efectividad por horario

## ⚙️ Configuración Avanzada

### **Límites del Sistema**
```typescript
// En la configuración de promociones
maxPromotionsPerSale: 3,          // Máximo de promociones por venta
maxDiscountPercentage: 50,        // Máximo descuento permitido (%)
allowCombining: true,             // Permitir combinación
autoApplyPromotions: true,        // Aplicar automáticamente
showInReceipts: true              // Mostrar en recibos
```

### **Prioridades**
- Las promociones se ordenan por **prioridad** (1 = más alta)
- Las **no combinables** cancelan promociones de menor prioridad
- Las **automáticas** se seleccionan primero

## 🚨 Validaciones y Restricciones

### **Validaciones Automáticas**
- ✅ **Fechas de vigencia** (inicio/fin)
- ✅ **Horarios específicos** (happy hours)
- ✅ **Días de la semana** permitidos
- ✅ **Tipos de cliente** autorizados
- ✅ **Montos mínimos** de compra
- ✅ **Cantidades mínimas** de productos
- ✅ **Límites de uso** por promoción
- ✅ **Códigos promocionales** válidos

### **Restricciones de Combinación**
- Las promociones **no combinables** se excluyen mutuamente
- Se aplica la promoción de **mayor beneficio** para el cliente
- Máximo **3 promociones** por venta (configurable)

## 🔧 Instalación y Configuración

### **Archivos Nuevos Creados**
```bash
src/components/pos/PromotionSelector.tsx
src/services/promotionsService.ts
```

### **Archivos Modificados**
```bash
src/components/pos/SalesModule.tsx       # Integración principal
src/services/eventBus.ts                # Eventos de promociones
```

### **Dependencias**
- Todas las dependencias ya están incluidas en el proyecto
- No requiere instalación adicional

## 🎯 Casos de Uso

### **Caso 1: Descuento General**
```
Promoción: "Black Friday - 20% descuento"
Condición: Compra mínima $50
Resultado: Si el carrito > $50, aplica 20% de descuento
```

### **Caso 2: Happy Hour**
```
Promoción: "Happy Hour Bebidas - 15%"
Condición: De 3PM a 6PM, solo bebidas
Resultado: Solo se aplica en el horario especificado
```

### **Caso 3: Cliente VIP**
```
Promoción: "Descuento VIP - 10%"
Condición: Cliente tipo "VIP" o "Premium"
Resultado: Solo aplicable si hay cliente VIP seleccionado
```

### **Caso 4: Lleva 3 Paga 2**
```
Promoción: "3x2 en productos seleccionados"
Condición: Mínimo 3 productos específicos
Resultado: Por cada 3 productos, 1 gratis
```

## 🔍 Testing y Pruebas

### **Escenarios de Prueba**
1. ✅ **Sin promociones** disponibles
2. ✅ **Una promoción** aplicable
3. ✅ **Múltiples promociones** combinables
4. ✅ **Promociones no combinables**
5. ✅ **Códigos promocionales** válidos/inválidos
6. ✅ **Condiciones de tiempo** (horarios, días)
7. ✅ **Tipos de cliente** específicos
8. ✅ **Montos y cantidades** mínimas

### **Validaciones Automáticas**
- El sistema valida automáticamente todas las condiciones
- Muestra mensajes claros de por qué una promoción no aplica
- Calcula descuentos en tiempo real

## 🚀 Mejoras Futuras

### **Funcionalidades Planificadas**
- [ ] **Promociones por geolocalización**
- [ ] **Descuentos escalonados** (más descuento por mayor compra)
- [ ] **Promociones por historial** de compras
- [ ] **Integración con programas** de lealtad
- [ ] **A/B testing** de promociones
- [ ] **Promociones dinámicas** basadas en IA

### **Optimizaciones**
- [ ] **Cache de promociones** para mejor rendimiento
- [ ] **Precarga de condiciones** complejas
- [ ] **Indexación por criterios** de aplicabilidad

---

## ✅ Estado de Implementación

**🎉 COMPLETAMENTE FUNCIONAL**

- ✅ Integración promociones ↔ ventas
- ✅ Modal de selección intuitivo
- ✅ Cálculo automático de descuentos
- ✅ Validaciones en tiempo real
- ✅ Aplicación de promociones múltiples
- ✅ Códigos promocionales
- ✅ Condiciones avanzadas
- ✅ Eventos del sistema
- ✅ Contadores de uso
- ✅ Interfaz responsive

**La integración está lista para producción y completamente operativa** 🚀

---

**NextPOS Promociones** © 2025 - Sistema completo de promociones integrado con ventas
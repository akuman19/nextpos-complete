# 📱 Modo Táctil Completo - NextPOS

## 📋 Descripción

Sistema completo de **interfaz táctil optimizada** para tablets y pantallas touch, diseñado específicamente para puntos de venta con dispositivos táctiles.

---

## ✨ Características Implementadas

### 🎯 Componentes Principales

#### 1. **Hook `useTouchMode`**
**Ubicación:** `src/hooks/useTouchMode.tsx`

Gestiona el estado y configuración del modo táctil:

```typescript
const touchMode = useTouchMode();

// Propiedades
touchMode.isTouchEnabled      // ¿Modo táctil activo?
touchMode.isTouchDevice       // ¿Es dispositivo táctil?
touchMode.buttonSize          // 'normal' | 'large' | 'xlarge'
touchMode.gridColumns         // 2 | 3 | 4
touchMode.showKeypad          // Mostrar teclado en pantalla
touchMode.enableGestures      // Habilitar gestos swipe
touchMode.hapticFeedback      // Vibración al tocar

// Métodos
touchMode.toggleTouchMode()   // Activar/desactivar
touchMode.updateConfig({...}) // Actualizar configuración
touchMode.triggerHaptic()     // Vibración manual
touchMode.getTouchStyles()    // Estilos inline para elementos
```

**Características:**
- ✅ Auto-detección de dispositivos táctiles
- ✅ Persistencia en localStorage
- ✅ Configuración personalizable
- ✅ Feedback háptico (vibración)
- ✅ Estilos optimizados automáticos

#### 2. **Componente `TouchKeypad`**
**Ubicación:** `src/components/pos/TouchKeypad.tsx`

Teclado numérico en pantalla para entrada de datos:

```typescript
<TouchKeypad
  value={keypadValue}
  onChange={setKeypadValue}
  onEnter={() => handleConfirm()}
  onCancel={() => setShowKeypad(false)}
  maxLength={10}
  allowDecimal={true}
  showActions={true}
/>
```

**Características:**
- ✅ Botones grandes (64x64px en modo XL)
- ✅ Teclas numéricas 0-9
- ✅ Punto decimal opcional
- ✅ Backspace con icono Delete
- ✅ Botones Limpiar/Aceptar/Cancelar
- ✅ Feedback háptico en cada tecla
- ✅ Display grande con fuente monospace
- ✅ Contador de caracteres

**Casos de uso:**
- Entrada de cantidades de productos
- Entrada de montos de pago
- Descuentos personalizados
- Cualquier entrada numérica

#### 3. **Componente `TouchProductGrid`**
**Ubicación:** `src/components/pos/TouchProductGrid.tsx`

Grid de productos optimizado para touch:

```typescript
<TouchProductGrid
  products={filteredProducts}
  onProductSelect={addToCart}
  columns={3}              // 2, 3 o 4 columnas
  showStock={true}
  showPrice={true}
  showImage={true}
  formatPrice={formatPrice}
/>
```

**Características:**
- ✅ Cards grandes con espaciado amplio
- ✅ Botón "Agregar" destacado (56px altura)
- ✅ Imagen del producto (aspect-square)
- ✅ Badge de estado de stock visual
- ✅ Precio destacado en grande
- ✅ Efectos hover y active optimizados
- ✅ Feedback háptico al tocar
- ✅ Indicadores de stock (OK/Bajo/Agotado)
- ✅ Productos destacados con badge

#### 4. **Hook `useSwipeGesture`**
**Ubicación:** `src/hooks/useSwipeGesture.tsx`

Detecta gestos swipe en elementos:

```typescript
const swipeRef = useSwipeGesture({
  onSwipeLeft: () => console.log('Swipe izquierda'),
  onSwipeRight: () => console.log('Swipe derecha'),
  threshold: 80,           // Distancia mínima (px)
  velocityThreshold: 0.4,  // Velocidad mínima (px/ms)
  preventDefault: false    // Prevenir scroll
});

<div ref={swipeRef}>
  {/* Contenido */}
</div>
```

**Características:**
- ✅ Detección de 4 direcciones (arriba, abajo, izquierda, derecha)
- ✅ Cálculo de velocidad del gesto
- ✅ Umbrales configurables
- ✅ Feedback háptico automático
- ✅ Prevención de scroll opcional

---

## 🎨 Integración en SalesModule

### Toggle Modo Táctil

Botón en el header para activar/desactivar:

```typescript
<Button 
  variant={touchMode.isTouchEnabled ? "default" : "outline"}
  onClick={() => touchMode.toggleTouchMode()}
>
  <Monitor className="w-4 h-4" />
  {touchMode.isTouchEnabled ? "Modo Táctil ON" : "Modo Táctil"}
</Button>
```

### Vista Condicional

El grid de productos cambia automáticamente:

```tsx
{touchMode.isTouchEnabled ? (
  // Modo Táctil: Grid optimizado
  <TouchProductGrid
    products={filteredProducts}
    onProductSelect={addToCart}
    columns={touchMode.gridColumns}
  />
) : (
  // Modo Normal: Grid estándar
  <div className="grid grid-cols-5 gap-4">
    {/* Cards estándar */}
  </div>
)}
```

### Gestos Swipe en Tickets

Los tickets responden a swipes horizontales:

```typescript
const swipeRef = useSwipeGesture({
  onSwipeLeft: () => {
    // Swipe izquierda = siguiente ticket
    const currentIndex = tickets.findIndex(t => t.id === activeTicketId);
    if (currentIndex < tickets.length - 1) {
      onSwitchTicket(tickets[currentIndex + 1].id);
    }
  },
  onSwipeRight: () => {
    // Swipe derecha = ticket anterior
    const currentIndex = tickets.findIndex(t => t.id === activeTicketId);
    if (currentIndex > 0) {
      onSwitchTicket(tickets[currentIndex - 1].id);
    }
  }
});
```

---

## 🎮 Gestos y Controles

### Gestos Táctiles

| Gesto | Acción | Ubicación |
|-------|--------|-----------|
| **Swipe →** | Ticket anterior | Barra de tickets |
| **Swipe ←** | Siguiente ticket | Barra de tickets |
| **Tap** | Seleccionar producto | Grid de productos |
| **Tap** | Agregar al carrito | Botón "Agregar" |
| **Long press** | *(Reservado)* | - |

### Tamaños de Botones

| Modo | Tamaño Mínimo | Uso |
|------|---------------|-----|
| **Normal** | 48x48px | Desktop/Mouse |
| **Large** | 56x56px | Tablets |
| **XLarge** | 64x64px | Pantallas grandes |

*Apple recomienda mínimo 44x44px, Android 48x48px*

---

## ⚙️ Configuración

### Configuración por Defecto

```typescript
{
  enabled: false,           // Auto-detección activará
  autoDetect: true,         // Detectar y activar automáticamente
  buttonSize: 'large',      // Tamaño de botones
  gridColumns: 3,           // Columnas en el grid
  showKeypad: true,         // Mostrar teclado en pantalla
  enableGestures: true,     // Habilitar gestos swipe
  hapticFeedback: true      // Vibración al tocar
}
```

### Personalización

```typescript
// Cambiar tamaño de botones
touchMode.updateConfig({ 
  buttonSize: 'xlarge' 
});

// Cambiar columnas del grid
touchMode.updateConfig({ 
  gridColumns: 2 
});

// Desactivar feedback háptico
touchMode.updateConfig({ 
  hapticFeedback: false 
});

// Reset a valores por defecto
touchMode.resetConfig();
```

---

## 🎯 Optimizaciones Táctiles

### CSS Aplicado Automáticamente

Cuando el modo táctil está activo:

```css
.touch-optimized {
  touch-action: manipulation;  /* Previene zoom en doble tap */
  user-select: none;           /* Previene selección de texto */
}

.touch-buttons-lg {
  min-height: 56px;
  min-width: 56px;
  font-size: 16px;
}

.touch-buttons-xl {
  min-height: 64px;
  min-width: 64px;
  font-size: 18px;
}
```

### Espaciado Mejorado

- **Gap entre elementos:** Mínimo 16px
- **Padding interno:** Mínimo 12px
- **Margen de seguridad:** 8px alrededor de áreas tocables

### Efectos Visuales

- **Hover:** No se aplica en modo táctil
- **Active:** `scale(0.95)` para feedback visual
- **Transition:** 200ms para suavidad
- **Shadow:** Elevación en estados activos

---

## 📊 Detección Automática

### Cómo Funciona

```typescript
// 1. Detectar si tiene pantalla táctil
const hasTouchScreen = 
  ('ontouchstart' in window) ||
  (navigator.maxTouchPoints > 0);

// 2. Confirmar uso táctil activo
window.addEventListener('touchstart', handleTouch);

// 3. Auto-activar si se detectan 2+ toques en 1 segundo
if (timeSinceLastTouch < 1000) {
  touchMode.toggleTouchMode(true);
}
```

### Dispositivos Detectados

✅ **Tablets:** iPad, Android Tablets, Surface  
✅ **Híbridos:** Laptops 2-en-1 con touch  
✅ **All-in-One:** PC touch  
✅ **Kioscos:** Pantallas touch comerciales

❌ **No activado en:** Mouse y teclado únicamente

---

## 💡 Casos de Uso

### 1. **Tablet de Punto de Venta**
```
Usuario:
1. Toca botón "Modo Táctil ON"
2. Grid cambia a 3 columnas grandes
3. Toca productos para agregar
4. Swipe para cambiar entre tickets
5. Usa teclado en pantalla para cantidades
```

### 2. **Kiosco de Auto-Servicio**
```
Configuración:
- Auto-detectar: ✅
- buttonSize: 'xlarge'
- gridColumns: 2
- Siempre en modo táctil
```

### 3. **Tablet + Escáner de Código**
```
Modo híbrido:
- Modo táctil ON
- Escáner para agregar productos
- Touch para cantidades y clientes
- Swipe para navegación
```

---

## 🔧 Troubleshooting

### El modo táctil no se activa automáticamente

**Causa:** Auto-detección deshabilitada  
**Solución:**
```typescript
touchMode.updateConfig({ autoDetect: true });
```

### Los botones son muy pequeños

**Causa:** buttonSize en 'normal'  
**Solución:**
```typescript
touchMode.updateConfig({ buttonSize: 'xlarge' });
```

### Los gestos no funcionan

**Causa:** enableGestures deshabilitado  
**Solución:**
```typescript
touchMode.updateConfig({ enableGestures: true });
```

### No vibra al tocar

**Causa:** 
1. Navegador no soporta Vibration API
2. hapticFeedback deshabilitado

**Solución:**
```typescript
// Verificar soporte
if ('vibrate' in navigator) {
  touchMode.updateConfig({ hapticFeedback: true });
}
```

---

## 📚 API Completa

### useTouchMode()

```typescript
interface TouchModeConfig {
  enabled: boolean;
  autoDetect: boolean;
  buttonSize: 'normal' | 'large' | 'xlarge';
  gridColumns: number;
  showKeypad: boolean;
  enableGestures: boolean;
  hapticFeedback: boolean;
}

// Return
{
  config: TouchModeConfig;
  isTouchDevice: boolean;
  isTouchEnabled: boolean;
  
  toggleTouchMode: (enabled?: boolean) => void;
  updateConfig: (updates: Partial<TouchModeConfig>) => void;
  resetConfig: () => void;
  triggerHaptic: (type?: 'light' | 'medium' | 'heavy') => void;
  
  getTouchClasses: () => string;
  getTouchStyles: () => CSSProperties;
  
  buttonSize: string;
  gridColumns: number;
  showKeypad: boolean;
  enableGestures: boolean;
  hapticFeedback: boolean;
}
```

### TouchKeypad Props

```typescript
interface TouchKeypadProps {
  value: string;
  onChange: (value: string) => void;
  onEnter?: () => void;
  onCancel?: () => void;
  maxLength?: number;
  allowDecimal?: boolean;
  showActions?: boolean;
  className?: string;
}
```

### TouchProductGrid Props

```typescript
interface TouchProductGridProps {
  products: Product[];
  onProductSelect: (product: Product) => void;
  columns?: 2 | 3 | 4;
  showStock?: boolean;
  showPrice?: boolean;
  showImage?: boolean;
  formatPrice?: (price: number) => string;
  className?: string;
}
```

### useSwipeGesture Config

```typescript
interface SwipeConfig {
  onSwipeLeft?: () => void;
  onSwipeRight?: () => void;
  onSwipeUp?: () => void;
  onSwipeDown?: () => void;
  threshold?: number;        // Default: 50px
  velocityThreshold?: number; // Default: 0.3px/ms
  preventDefault?: boolean;   // Default: true
}
```

---

## ✅ Estado del Sistema

| Feature | Estado | Notas |
|---------|--------|-------|
| Auto-detección táctil | ✅ | Funcional |
| Toggle manual | ✅ | Botón en header |
| Teclado numérico | ✅ | TouchKeypad component |
| Grid optimizado | ✅ | TouchProductGrid |
| Gestos swipe | ✅ | 4 direcciones |
| Feedback háptico | ✅ | Vibration API |
| Persistencia config | ✅ | localStorage |
| Botones grandes | ✅ | 3 tamaños |
| Prevención zoom | ✅ | touch-action CSS |
| Multi-dispositivo | ✅ | Responsive |

---

**Fecha de implementación:** 26 de octubre de 2025  
**Versión:** 1.0.0  
**Desarrollador:** Sistema NextPOS

---

## 🚀 Próximos Pasos (Futuro)

- [ ] Gestos multi-touch (pinch to zoom en productos)
- [ ] Modo oscuro optimizado para tablets
- [ ] Personalización de colores para alto contraste
- [ ] Soporte para stylus/lápiz óptico
- [ ] Modo landscape específico
- [ ] Accesibilidad mejorada (ARIA labels)
- [ ] Tests de usabilidad táctil

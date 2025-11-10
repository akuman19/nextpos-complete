# 📱 Modo Táctil - Guía Rápida

## 🚀 Activación Rápida

### Opción 1: Automática
✨ El sistema detecta automáticamente si tienes pantalla táctil y se activa solo

### Opción 2: Manual
1. Click en botón **"Modo Táctil"** en el header
2. El botón cambia a **"Modo Táctil ON"** (azul)
3. ¡Listo! La interfaz se optimiza automáticamente

---

## 🎯 Cambios Visuales

### ANTES (Modo Normal)
```
┌─────────────────────────────────────────┐
│ [Producto 1] [Producto 2] [Producto 3] │
│ [Producto 4] [Producto 5] [Producto 6] │
│ [Producto 7] [Producto 8] [Producto 9] │
│                                          │
│ Botones pequeños, grid 5 columnas       │
└─────────────────────────────────────────┘
```

### DESPUÉS (Modo Táctil)
```
┌──────────────────────────────────────────┐
│  ╔════════╗  ╔════════╗  ╔════════╗    │
│  ║ Coca   ║  ║ Pan    ║  ║ Leche  ║    │
│  ║ Cola   ║  ║ Bimbo  ║  ║        ║    │
│  ║        ║  ║        ║  ║        ║    │
│  ║$3,500  ║  ║$8,900  ║  ║$12,000 ║    │
│  ║[AGREGAR]  ║[AGREGAR]  ║[AGREGAR]    │
│  ╚════════╝  ╚════════╝  ╚════════╝    │
│                                          │
│  Botones GRANDES, grid 3 columnas       │
└──────────────────────────────────────────┘
```

---

## ⚡ Gestos Táctiles

### Cambiar entre Tickets
```
Ticket #1  →  Ticket #2  →  Ticket #3

◄─── Swipe derecha (ticket anterior)
───► Swipe izquierda (siguiente ticket)
```

### Agregar Productos
```
[Tocar card del producto]
           ↓
    Se agrega al carrito
           ↓
     📳 Vibración
```

---

## 🔢 Teclado en Pantalla

### Cuándo aparece:
- Al ingresar cantidad de producto
- Al ingresar monto de pago
- Al aplicar descuento personalizado

### Layout:
```
┌─────────────────────────┐
│     Valor: 1234         │
├─────────────────────────┤
│   7   │   8   │   9     │
│   4   │   5   │   6     │
│   1   │   2   │   3     │
│   .   │   0   │   ⌫     │
├─────────────────────────┤
│ Limpiar  │  ✓ Aceptar   │
└─────────────────────────┘
```

---

## 🎨 Tamaños de Botón

### Normal (Desktop)
- 48x48px mínimo
- Para uso con mouse

### Large (Tablets)
- 56x56px mínimo
- **Predeterminado en modo táctil**

### XLarge (Pantallas grandes)
- 64x64px mínimo
- Ideal para kioscos y displays grandes

---

## ⚙️ Configuración

### Cambiar columnas del grid:
```typescript
// En el código
touchMode.updateConfig({ gridColumns: 2 }); // 2, 3 o 4
```

### Cambiar tamaño de botones:
```typescript
touchMode.updateConfig({ 
  buttonSize: 'xlarge'  // 'normal', 'large', 'xlarge'
});
```

### Desactivar vibración:
```typescript
touchMode.updateConfig({ 
  hapticFeedback: false 
});
```

---

## 💡 Tips de Uso

### Para Tablets (iPad, Android):
✅ Activar modo táctil  
✅ Usar 3 columnas  
✅ Tamaño 'large'  
✅ Vibración ON

### Para All-in-One Touch PC:
✅ Auto-detección ON  
✅ Usar 4 columnas  
✅ Tamaño 'large'  
✅ Gestos ON

### Para Kioscos:
✅ Modo táctil SIEMPRE ON  
✅ Usar 2 columnas  
✅ Tamaño 'xlarge'  
✅ Teclado en pantalla ON

---

## 🔍 Indicadores Visuales

### Productos en Stock:
```
┌─────────────┐
│ Coca-Cola   │
│ $3,500      │
│ Stock: 120  │ ← Verde = OK
│ [AGREGAR]   │
└─────────────┘
```

### Productos con Poco Stock:
```
┌─────────────┐
│ Pan Bimbo   │
│ $8,900      │
│ Stock: 5    │ ← Naranja = Bajo
│ [AGREGAR]   │
└─────────────┘
```

### Productos Agotados:
```
┌─────────────┐
│ Leche       │
│ $12,000     │
│ Stock: 0    │ ← Rojo = Sin stock
│ [SIN STOCK] │
└─────────────┘
```

---

## 📳 Feedback Háptico

El sistema vibra cuando:
- ✅ Tocas un producto
- ✅ Presionas una tecla del teclado
- ✅ Haces swipe entre tickets
- ✅ Confirmas una acción

**Intensidad:**
- Ligera: Toques normales (10ms)
- Media: Confirmaciones (20ms)
- Fuerte: Acciones importantes (30ms)

---

## 🎯 Flujo Típico

```
1. Activar Modo Táctil
        ↓
2. Grid se reorganiza (3 columnas grandes)
        ↓
3. Tocar productos para agregar
        ↓
4. Usar teclado en pantalla para cantidades
        ↓
5. Swipe para cambiar entre tickets
        ↓
6. Procesar pago con botones grandes
```

---

## ⚠️ Solución Rápida de Problemas

| Problema | Solución |
|----------|----------|
| Botones muy pequeños | Cambiar a 'xlarge' |
| Grid muy apretado | Reducir columnas a 2 |
| No vibra | Verificar permiso del navegador |
| Gestos no funcionan | Activar enableGestures |
| No se activa automáticamente | Tocar la pantalla 2 veces seguidas |

---

## 📊 Comparación Rápida

| Feature | Normal | Táctil |
|---------|--------|--------|
| Grid | 5 columnas | 3 columnas |
| Botones | 48px | 56-64px |
| Espaciado | 12px | 16-20px |
| Teclado | Sistema | Pantalla |
| Gestos | ❌ | ✅ |
| Vibración | ❌ | ✅ |

---

**Versión:** 1.0.0  
**Sistema:** NextPOS - Quantum Point of Sale

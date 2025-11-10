# 🎫 Sistema de Tickets - Guía Rápida

## 🚀 Cómo Usar

### Crear Nuevo Ticket
- **Click:** Botón "+ Nuevo Ticket" en la barra superior
- **Teclado:** `Ctrl + T`

### Cambiar Entre Tickets
- **Click:** Click en la pestaña del ticket
- **Teclado:** `Ctrl + 1` a `Ctrl + 9` (para tickets 1-9)

### Cerrar Ticket
- **Click:** Botón "X" en la pestaña del ticket
- **Teclado:** `Ctrl + W` (cierra el ticket activo)

---

## 📊 Vista de Ticket

```
┌─────────────────────────────────────────────────┐
│ 🎫 Ticket #1    [Rápida]            [X]  Ctrl+1 │
│                                                  │
│ 👤 Juan Pérez                                    │
│ 🛒 3 items                           $45.50      │
│ 🕐 15m                                           │
└─────────────────────────────────────────────────┘
```

---

## 💡 Casos de Uso

### 🏪 Tienda con Fila
```
Cliente 1 → Ticket #1 (5 productos)
            ↓ Cliente urgente llega
Cliente 2 → Ticket #2 (1 producto) ← Atiendes rápido
            ↓ Vuelves a Ticket #1
Cliente 1 → Completar venta
```

### 🍽️ Restaurante
```
Mesa 1 → Ticket #1 (Desayuno)
Mesa 2 → Ticket #2 (Café)
Mesa 3 → Ticket #3 (Almuerzo)

Cambias entre mesas con Ctrl+1, Ctrl+2, Ctrl+3
```

### 📋 Cotizaciones
```
Cliente pide cotización → Ticket #1 (guardado)
Atiendes otros → Tickets #2, #3, #4
Cliente vuelve → Regresas a Ticket #1 (todo guardado)
```

---

## ⚡ Atajos de Teclado

| Atajo | Acción |
|-------|--------|
| `Ctrl + T` | Nuevo ticket |
| `Ctrl + 1` | Cambiar a Ticket #1 |
| `Ctrl + 2` | Cambiar a Ticket #2 |
| `Ctrl + 3` | Cambiar a Ticket #3 |
| ... | ... |
| `Ctrl + 9` | Cambiar a Ticket #9 |
| `Ctrl + W` | Cerrar ticket actual |

---

## 🎯 Información del Ticket

Cada ticket muestra:

- **Número:** #1, #2, #3...
- **Modo:** "Rápida" si es venta sin cliente
- **Cliente:** Nombre del cliente o "Sin cliente"
- **Items:** Cantidad de productos en carrito
- **Total:** Suma actual de la venta
- **Tiempo:** Cuánto tiempo lleva abierto el ticket

---

## 📝 Notas Importantes

✅ Los tickets se **guardan automáticamente**
✅ Máximo **9 tickets** a la vez
✅ Cada ticket es **independiente**
✅ No se pierde información al cambiar de ticket
✅ Siempre hay **al menos 1 ticket** activo

---

## 🔄 Flujo Típico

```
1. Sistema inicia con Ticket #1 vacío

2. Cliente llega → Agregas productos a Ticket #1

3. Otro cliente llega → Ctrl+T → Nuevo Ticket #2

4. Atiendes Cliente 2 → Completas venta

5. Vuelves a Cliente 1 → Ctrl+1

6. Completas venta del Cliente 1

7. Ambos tickets cerrados, queda Ticket #3 vacío
```

---

## 🎨 Indicadores Visuales

- **Borde Azul:** Ticket activo
- **Badge Número:** Ticket #1, #2, etc.
- **Badge "Rápida":** Venta sin cliente
- **Icono 🛒:** Cantidad de items
- **Icono 🕐:** Tiempo transcurrido
- **Badge Ctrl+X:** Atajo de teclado

---

**Versión:** 1.0.0  
**Sistema:** NextPOS - Quantum Point of Sale

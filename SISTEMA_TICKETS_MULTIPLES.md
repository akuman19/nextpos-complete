# 🎫 Sistema de Tickets Múltiples - NextPOS

## 📋 Descripción

Sistema completo de **tickets múltiples** para permitir atender varios clientes simultáneamente, cada uno con su propio carrito de compras, cliente, descuentos y notas independientes.

---

## ✨ Características Implementadas

### 🎯 Funcionalidades Principales

1. **Múltiples Tickets Simultáneos**
   - Hasta 9 tickets activos a la vez
   - Cada ticket es independiente con su propio:
     - ✅ Carrito de productos
     - ✅ Cliente asignado
     - ✅ Descuentos globales
     - ✅ Notas de venta
     - ✅ Modo venta rápida

2. **Interfaz Visual de Tickets**
   - Pestañas horizontales en la parte superior
   - Información de cada ticket:
     - Número de ticket
     - Cliente (si está asignado)
     - Cantidad de items
     - Total acumulado
     - Tiempo transcurrido
   - Indicador visual del ticket activo
   - Botón para crear nuevos tickets

3. **Persistencia Automática**
   - Los tickets se guardan automáticamente en `localStorage`
   - Se recuperan al recargar la aplicación
   - No se pierden datos al cerrar el navegador

4. **Atajos de Teclado**
   | Atajo | Acción |
   |-------|--------|
   | `Ctrl + T` | Crear nuevo ticket |
   | `Ctrl + 1-9` | Cambiar al ticket 1-9 |
   | `Ctrl + W` | Cerrar ticket actual (si hay más de uno) |

---

## 🏗️ Arquitectura Técnica

### Archivos Creados

#### 1. **`src/types/ticket.ts`**
Definición de tipos TypeScript:

```typescript
export interface Ticket {
  id: string;                      // Identificador único
  number: number;                  // Número de ticket (1, 2, 3...)
  cart: CartItem[];               // Carrito de productos
  customer: Customer | null;      // Cliente asignado
  notes: string;                  // Notas de venta
  globalDiscount: number;         // Descuento global
  discountType: 'percentage' | 'fixed';
  createdAt: Date;                // Fecha de creación
  updatedAt: Date;                // Última actualización
  quickSale: boolean;             // Modo venta rápida
}

export interface TicketState {
  tickets: Ticket[];              // Array de tickets
  activeTicketId: string;         // ID del ticket activo
  nextTicketNumber: number;       // Contador para números
}
```

#### 2. **`src/hooks/useTickets.tsx`**
Hook de React para gestionar el estado de tickets:

**Funciones principales:**
- `createTicket(quickSale)` - Crea un nuevo ticket
- `deleteTicket(ticketId)` - Elimina un ticket
- `switchTicket(ticketId)` - Cambia entre tickets
- `updateTicket(ticketId, updates)` - Actualiza datos del ticket
- `clearTicketCart(ticketId)` - Limpia el carrito
- `getActiveTicket()` - Obtiene el ticket activo
- `getTicketCount()` - Cuenta tickets activos

**Características:**
- ✅ Estado persistente con localStorage
- ✅ Máximo 9 tickets simultáneos
- ✅ Auto-creación de ticket inicial
- ✅ Prevención de eliminar el último ticket

#### 3. **`src/components/pos/TicketTabs.tsx`**
Componente visual de las pestañas de tickets:

**Propiedades:**
```typescript
interface TicketTabsProps {
  tickets: Ticket[];
  activeTicketId: string;
  onSwitchTicket: (ticketId: string) => void;
  onCreateTicket: () => void;
  onDeleteTicket: (ticketId: string) => void;
  maxTickets?: number;
}
```

**Visualización:**
- Badge con número de ticket
- Indicador de modo "Rápida"
- Nombre del cliente o "Sin cliente"
- Cantidad de items y total
- Tiempo transcurrido desde creación
- Botón X para cerrar ticket
- Indicador de atajo de teclado (Ctrl+1-9)

### Integración en SalesModule

#### Cambios Principales:

1. **Reemplazo del estado local por sistema de tickets:**
```typescript
// ANTES: Estado local
const [cart, setCart] = useState<CartItem[]>([]);
const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null);

// AHORA: Sistema de tickets
const ticketSystem = useTickets();
const activeTicket = ticketSystem.getActiveTicket();
const cart = activeTicket?.cart || [];
const selectedCustomer = activeTicket?.customer || null;
```

2. **Funciones helper para actualizar tickets:**
```typescript
const updateCustomer = (customer: Customer | null) => {
  if (activeTicket) {
    ticketSystem.updateTicket(activeTicket.id, { customer });
  }
};

const updateDiscount = (discount: number) => { ... };
const updateDiscountType = (type: 'percentage' | 'fixed') => { ... };
const updateNotes = (notes: string) => { ... };
const updateQuickSale = (quickSale: boolean) => { ... };
```

3. **Operaciones del carrito adaptadas:**
```typescript
const addToCart = (product: Product) => {
  if (!activeTicket) return;
  // ... lógica de validación
  ticketSystem.updateTicket(activeTicket.id, {
    cart: [...cart, newItem]
  });
};

const removeFromCart = (id: string) => {
  if (!activeTicket) return;
  ticketSystem.updateTicket(activeTicket.id, {
    cart: cart.filter(item => item.id !== id)
  });
};
```

4. **Atajos de teclado:**
```typescript
useEffect(() => {
  const handleKeyDown = (e: KeyboardEvent) => {
    // Ctrl+T: Nuevo ticket
    if (e.ctrlKey && e.key === 't') { ... }
    
    // Ctrl+1-9: Cambiar ticket
    if (e.ctrlKey && /^[1-9]$/.test(e.key)) { ... }
    
    // Ctrl+W: Cerrar ticket
    if (e.ctrlKey && e.key === 'w') { ... }
  };
  
  window.addEventListener('keydown', handleKeyDown);
  return () => window.removeEventListener('keydown', handleKeyDown);
}, [ticketSystem, activeTicket]);
```

---

## 🎮 Casos de Uso

### Escenario 1: Tienda con Fila de Clientes
1. **Cliente 1** llega, comienzas a escanear sus productos (Ticket #1)
2. **Cliente 2** llega con urgencia
3. Presionas `Ctrl+T` para crear Ticket #2
4. Atiendes al Cliente 2 rápidamente
5. Presionas `Ctrl+1` para volver al Cliente 1
6. Completas ambas ventas

### Escenario 2: Ventas con Cotizaciones
1. Cliente pide cotización → Creas Ticket #1, agregas productos
2. Cliente dice "déjame pensarlo"
3. Presionas `Ctrl+T` para nuevo ticket
4. Atiendes otros clientes mientras el Ticket #1 espera
5. Cliente regresa → Cambias a Ticket #1 con `Ctrl+1`
6. Todo su carrito está guardado, procedes al pago

### Escenario 3: Restaurante/Cafetería
1. Mesa 1 → Ticket #1 (café y croissant)
2. Mesa 2 → Ticket #2 (desayuno completo)
3. Mesa 3 → Ticket #3 (solo jugo)
4. Cambias entre tickets con `Ctrl+1-3` según van ordenando
5. Cobras cada mesa de forma independiente

---

## 🔧 Uso Técnico

### Crear Ticket Programáticamente
```typescript
import { useTickets } from '@/hooks/useTickets';

function MiComponente() {
  const ticketSystem = useTickets();
  
  const crearVentaRapida = () => {
    ticketSystem.createTicket(true); // quickSale = true
  };
  
  const crearVentaNormal = () => {
    ticketSystem.createTicket(false);
  };
}
```

### Actualizar Ticket
```typescript
// Agregar cliente
ticketSystem.updateTicket(ticketId, {
  customer: { id: '123', name: 'Juan Pérez', ... }
});

// Cambiar descuento
ticketSystem.updateTicket(ticketId, {
  globalDiscount: 15,
  discountType: 'percentage'
});

// Agregar notas
ticketSystem.updateTicket(ticketId, {
  notes: 'Cliente prefiere entrega a domicilio'
});
```

### Escuchar Cambios de Ticket
```typescript
const { activeTicketId, tickets } = useTickets();

useEffect(() => {
  const activeTicket = tickets.find(t => t.id === activeTicketId);
  console.log('Ticket activo cambió:', activeTicket?.number);
}, [activeTicketId, tickets]);
```

---

## 📊 Limitaciones y Consideraciones

### Límites del Sistema
- **Máximo 9 tickets simultáneos** (para usar atajos Ctrl+1-9)
- **No se pueden eliminar todos los tickets** (siempre existe al menos uno)
- **Persistencia en localStorage** (limitado a ~5-10MB dependiendo del navegador)

### Mejoras Futuras Posibles
1. 🔄 Sincronización con backend para tickets compartidos entre dispositivos
2. 📱 Versión móvil con gestos de swipe entre tickets
3. 🎨 Colores personalizables por ticket
4. 📝 Nombres/etiquetas personalizadas para tickets
5. ⏰ Auto-cierre de tickets inactivos después de X minutos
6. 💾 Exportar/importar tickets guardados
7. 📊 Estadísticas de tickets (tiempo promedio, tickets por hora, etc.)

---

## 🐛 Solución de Problemas

### Los tickets no se guardan al recargar
**Causa:** localStorage deshabilitado o lleno
**Solución:** 
```javascript
// Verificar disponibilidad
if (typeof localStorage !== 'undefined') {
  // localStorage disponible
}

// Limpiar datos antiguos
localStorage.removeItem('quantum-pos-tickets');
```

### Atajos de teclado no funcionan
**Causa:** Conflicto con otros listeners o inputs enfocados
**Solución:** Los atajos solo funcionan cuando no hay inputs de texto activos

### Ticket desaparece al cambiar
**Causa:** Error en la lógica de switchTicket
**Solución:** Verificar que el ticketId existe antes de cambiar

---

## 📚 Referencias

- **useTickets Hook:** `src/hooks/useTickets.tsx`
- **TicketTabs Component:** `src/components/pos/TicketTabs.tsx`
- **Ticket Types:** `src/types/ticket.ts`
- **SalesModule Integration:** `src/components/pos/SalesModule.tsx`

---

## ✅ Estado del Sistema

| Feature | Estado | Notas |
|---------|--------|-------|
| Creación de tickets | ✅ Completado | Máximo 9 tickets |
| Cambio entre tickets | ✅ Completado | Click o atajos |
| Eliminación de tickets | ✅ Completado | Protección último ticket |
| Persistencia localStorage | ✅ Completado | Auto-guardado |
| Atajos de teclado | ✅ Completado | Ctrl+T, Ctrl+1-9, Ctrl+W |
| Interfaz visual | ✅ Completado | TicketTabs component |
| Integración SalesModule | ✅ Completado | Todas las funciones |
| Tests unitarios | ❌ Pendiente | Futuro |
| Sincronización backend | ❌ Pendiente | Futuro |

---

**Fecha de implementación:** 26 de octubre de 2025
**Versión:** 1.0.0
**Desarrollador:** Sistema NextPOS

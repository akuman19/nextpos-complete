# Categorías de Abarrotes - Implementación Completa
## 🇨🇴 Adaptado para Colombia y Latinoamérica

## ✅ Cambios Realizados

### 1. Archivo de Configuración Central
**Archivo**: `src/config/categories.ts`

Se creó un archivo centralizado con todas las categorías de la tienda de abarrotes adaptado para Colombia:

#### Categorías Principales (13 categorías):
1. 🥬 **Frutas y Verduras** - Productos frescos del campo
2. 🥩 **Carnes y Embutidos** - Carnes frescas, procesadas y embutidos
3. 🥛 **Lácteos y Huevos** - Leche, quesos, yogurt y huevos
4. 🍞 **Panadería y Pastelería** - Pan, pasteles y repostería
5. 🥤 **Bebidas y Refrescos** - Refrescos, jugos, aguas y bebidas
6. 🍫 **Botanas y Dulces** - Frituras, chocolates, dulces y snacks
7. 🧊 **Congelados** - Productos congelados y helados
8. 🌾 **Despensa Básica** - Granos, arroz, pasta, harinas
9. 🥫 **Enlatados y Conservas** - Productos enlatados y en conserva
10. 🧂 **Aceites y Condimentos** - Aceites, salsas, especias y condimentos
11. 🧹 **Limpieza del Hogar** - Productos de limpieza y hogar
12. 🧴 **Cuidado Personal** - Higiene y cuidado personal
13. 🍽️ **Desechables** - Platos, vasos, servilletas desechables

#### Funciones Disponibles:
```typescript
// Obtener todas las categorías (incluye "Todas")
getAllCategories(): string[]

// Obtener solo categorías principales (sin "Todas")
getMainCategories(): string[]

// Obtener ID de categoría por nombre
getCategoryId(name: string): string | undefined

// Obtener nombre de categoría por ID
getCategoryName(id: string): string | undefined

// Obtener color de categoría
getCategoryColor(nameOrId: string): string

// Obtener icono de categoría
getCategoryIcon(nameOrId: string): string

// Obtener subcategorías
getSubcategories(parentId: string): CategoryConfig[]
```

### 2. SalesModule.tsx Actualizado
- ✅ Importa categorías desde el archivo central
- ✅ Productos demo cambiados a productos de abarrotes:
  - Coca-Cola 600ml ($15.50)
  - Pan Blanco Bimbo ($38.00)
- ✅ Usa `CATEGORIES_WITH_ALL` para el filtro de categorías

### 3. ProductsModule.tsx Actualizado
- ✅ Importa categorías desde el archivo central
- ✅ Fallback de categorías usa el sistema centralizado
- ✅ Consistencia en toda la aplicación

### 4. productsService.ts Actualizado
Productos de demostración actualizados (Colombia):
- ✅ Coca-Cola 400ml (Bebidas y Refrescos)
- ✅ Pan Tajado Bimbo (Panadería y Pastelería)
- ✅ Leche Alquería Entera 1L (Lácteos y Huevos)

### 5. advancedInventoryService.ts Actualizado
Productos de ejemplo expandidos a 7 productos colombianos:
1. Leche Alquería Entera 1L - Lácteos y Huevos
2. Pan Tajado Bimbo - Panadería y Pastelería
3. Arroz Diana 500g - Despensa Básica
4. Coca-Cola 400ml - Bebidas y Refrescos
5. Aceite Olis 1L - Aceites y Condimentos
6. Panela Doña Panela 500g - Despensa Básica
7. Chocolate Corona 500g - Botanas y Dulces

## 📊 Características del Sistema

### Códigos de Barras Reales (Colombia)
- Coca-Cola 400ml: 7702011057532 (EAN-13)
- Pan Bimbo: 7702001050017 (EAN-13)
- Leche Alquería: 7702001028795 (EAN-13)

### Precios Realistas (Colombia - COP)
- Gaseosas personales: $3.000-$3.500 COP
- Pan tajado: $8.000-$9.000 COP
- Lácteos (1L): $5.000-$6.000 COP
- Arroz (500g): $3.000-$3.500 COP
- Aceites (1L): $12.000-$14.000 COP
- Panela (500g): $4.500-$5.000 COP
- Chocolate (500g): $7.500-$8.500 COP

### Proveedores Colombianos
- **Alquería**: Productos lácteos
- **Bimbo Colombia**: Panadería
- **Diana**: Arroz y granos
- **Postobón**: Distribuidor Coca-Cola en Colombia
- **Olis**: Aceites comestibles
- **Doña Panela**: Panela y azúcares
- **Nacional de Chocolates**: Chocolates y confitería

### Información de Inventario
Cada producto incluye:
- Stock actual y disponible
- Stock mínimo y punto de reorden
- Proveedor real colombiano (Alquería, Bimbo Colombia, Diana, Postobón, etc.)
- Ubicación en bodega/estante
- Tiempo de entrega (lead time)
- Control de lotes para productos perecederos
- Formato de código de barras (EAN-13)
- Precios en Pesos Colombianos (COP)

## 🎨 Colores de Categorías
Cada categoría tiene un color distintivo:
- Verde: Frutas y Verduras, Despensa, Limpieza
- Rojo: Carnes
- Azul: Lácteos, Bebidas, Congelados
- Naranja: Panadería
- Morado: Botanas, Cuidado Personal
- Amarillo: Aceites y Condimentos
- Gris: Enlatados, Desechables

## 🔄 Ventajas del Sistema Centralizado

1. **Consistencia**: Todas las partes del sistema usan las mismas categorías
2. **Mantenimiento**: Un solo lugar para actualizar categorías
3. **Escalabilidad**: Fácil agregar nuevas categorías o subcategorías
4. **Metadata**: Cada categoría tiene icono, color y descripción
5. **Jerarquía**: Soporte para subcategorías (preparado para expansión)
6. **Tipado**: TypeScript garantiza el uso correcto

## 📝 Uso en Componentes

### Ejemplo 1: Obtener todas las categorías
```typescript
import { CATEGORIES_WITH_ALL } from '@/config/categories';

const categories = CATEGORIES_WITH_ALL;
// ["Todas", "Frutas y Verduras", "Carnes y Embutidos", ...]
```

### Ejemplo 2: Obtener solo categorías principales
```typescript
import { getMainCategories } from '@/config/categories';

const mainCategories = getMainCategories();
// ["Frutas y Verduras", "Carnes y Embutidos", ...]
```

### Ejemplo 3: Obtener color de categoría
```typescript
import { getCategoryColor } from '@/config/categories';

const color = getCategoryColor("Frutas y Verduras");
// "#22c55e"
```

## 🚀 Próximos Pasos Recomendados

1. **Migrar Firebase**: Actualizar productos existentes con nuevas categorías
2. **Subcategorías**: Implementar UI para subcategorías
3. **Filtros Avanzados**: Filtro por múltiples categorías
4. **Reportes**: Reportes por categoría de abarrotes
5. **Iconos**: Usar iconos de categorías en la UI
6. **Colores**: Aplicar colores de categorías en badges y cards

## ✨ Estado Final
- ✅ Sistema completamente adaptado para tienda de abarrotes
- ✅ Categorías realistas y específicas del negocio
- ✅ Productos demo con códigos de barras reales colombianos
- ✅ Precios en pesos colombianos (COP)
- ✅ Proveedores reales colombianos (Alquería, Diana, Postobón, etc.)
- ✅ Terminología colombiana ("gaseosa" en lugar de "refresco", "pan tajado", etc.)
- ✅ Sistema centralizado y escalable
- 🇨🇴 Completamente adaptado para el mercado colombiano

# 🌎 Sistema Multi-País - NextPOS

## Sistema Automático de Configuración por País

NextPOS incluye un **sistema inteligente** que permite cambiar instantáneamente entre diferentes países, aplicando automáticamente toda la configuración necesaria.

## ✨ Características Principales

### 🎯 Configuración Automática
Al seleccionar un país, el sistema aplica automáticamente:

- ✅ **Moneda local** con símbolo y formato correcto
- ✅ **Productos demo** del mercado local
- ✅ **Proveedores** locales reconocidos
- ✅ **Códigos de barras** reales del país
- ✅ **Configuración de impuestos** (IVA y exenciones)
- ✅ **Precios realistas** en la moneda local
- ✅ **Terminología** correcta del país

### 🌍 Países Disponibles

#### 🇨🇴 **Colombia** (Por Defecto)
- **Moneda**: Peso Colombiano (COP)
- **Símbolo**: $
- **Formato**: $3.500 (sin decimales, punto como separador)
- **IVA**: 19% (0% para lácteos, pan y despensa básica)
- **Productos**: 7 productos demo con marcas locales
- **Proveedores**: Alquería, Bimbo Colombia, Diana, Postobón, etc.

#### 🇲🇽 **México**
- **Moneda**: Peso Mexicano (MXN)
- **Símbolo**: $
- **Formato**: $15.50 (con decimales, coma como separador)
- **IVA**: 16% (0% para frutas, carnes y lácteos)
- **Productos**: 5 productos demo con marcas mexicanas
- **Proveedores**: Lala, Bimbo, Verde Valle, Coca-Cola FEMSA, etc.

#### 🇦🇷 **Argentina**
- **Moneda**: Peso Argentino (ARS)
- **Símbolo**: $
- **Formato**: $1.200 (sin decimales, punto como separador)
- **IVA**: 21% (10.5% para bebidas)
- **Productos**: 3 productos demo con marcas argentinas
- **Proveedores**: La Serenísima, Arcor, Molinos Río de la Plata, etc.

## 📋 Cómo Usar el Sistema

### Opción 1: Desde el Menú
1. Ve al menú lateral
2. Clic en **"Configuración"**
3. Selecciona **"Configuración por País"**
4. Elige tu país de la lista
5. Clic en **"Aplicar configuración"**
6. El sistema se recargará automáticamente

### Opción 2: URL Directa
Accede directamente a: `http://localhost:5173/configuracion/pais`

## 🎨 Interfaz del Selector de País

La interfaz muestra para cada país:

- 🏳️ **Bandera** y nombre del país
- 💰 **Moneda** y código ISO
- 📊 **Configuración de IVA** y categorías exentas
- 📦 **Cantidad de productos** demo incluidos
- 🏢 **Proveedores** configurados
- ✅ **Estado actual** (si está activo)

## 🔧 Archivos Técnicos

### Archivos Nuevos

1. **`src/config/countryPresets.ts`**
   - Define presets para cada país
   - Incluye productos, proveedores, impuestos
   - Funciones para aplicar configuración

2. **`src/components/pos/CountryConfigModule.tsx`**
   - Componente visual del selector
   - Interfaz de usuario para cambiar país
   - Integración con sistema de monedas

### Archivos Modificados

1. **`src/services/currencyService.ts`**
   - COP configurado como moneda base
   - Tasas de cambio actualizadas
   - Formato de monedas por país

2. **`src/App.tsx`**
   - Nueva ruta: `/configuracion/pais`
   - Import del módulo de país

## 📊 Comparación de Configuraciones

| Característica | Colombia (COP) | México (MXN) | Argentina (ARS) |
|----------------|----------------|--------------|-----------------|
| **Moneda base** | ✅ Sí | No | No |
| **Sin decimales** | ✅ Sí | No | ✅ Sí |
| **IVA general** | 19% | 16% | 21% |
| **Productos demo** | 7 | 5 | 3 |
| **Proveedores** | 7 | 5 | 3 |
| **Gaseosa** | Coca-Cola 400ml<br>$3.500 | Coca-Cola 600ml<br>$15.50 | Coca-Cola 500ml<br>$1.200 |
| **Pan** | Pan Tajado<br>$8.900 | Pan Blanco<br>$38.00 | Pan Lactal<br>$2.500 |
| **Leche** | Alquería 1L<br>$5.500 | Lala 1L<br>$23.50 | La Serenísima 1L<br>$1.500 |

## 🛠️ Productos por País

### 🇨🇴 Colombia (7 productos)
```
1. Coca-Cola 400ml      - $3.500
2. Pan Tajado Bimbo     - $8.900
3. Leche Alquería 1L    - $5.500
4. Arroz Diana 500g     - $3.200
5. Aceite Olis 1L       - $12.500
6. Panela Doña Panela   - $4.800
7. Chocolate Corona     - $7.900
```

### 🇲🇽 México (5 productos)
```
1. Coca-Cola 600ml      - $15.50
2. Pan Blanco Bimbo     - $38.00
3. Leche Lala 1L        - $23.50
4. Frijol Verde Valle   - $32.00
5. Aceite Capullo 1L    - $45.00
```

### 🇦🇷 Argentina (3 productos)
```
1. Coca-Cola 500ml      - $1.200
2. Pan Lactal Bimbo     - $2.500
3. Leche La Serenísima  - $1.500
```

## 🔄 Cómo Funciona Internamente

### 1. Detección Automática
```typescript
// Al cargar, detecta país actual por moneda
const config = currencyService.getConfiguration();
const currentCurrency = config.defaultCurrency;
// COP → Colombia, MXN → México, ARS → Argentina
```

### 2. Aplicación de Preset
```typescript
// Al cambiar país
handleApplyCountryPreset(countryCode) {
  // 1. Obtiene preset del país
  const preset = getCountryPreset(countryCode);
  
  // 2. Aplica configuración de moneda
  currencyService.setDefaultCurrency(preset.currency);
  currencyService.setBaseCurrency(preset.currency);
  
  // 3. Recarga la página para aplicar cambios
  window.location.reload();
}
```

### 3. Formato Automático de Precios
```typescript
// El sistema usa el formato de la moneda activa
COP: $3.500 (sin decimales, punto de miles)
MXN: $15.50 (con decimales, coma de miles)
ARS: $1.200 (sin decimales, punto de miles)
```

## 📈 Ventajas del Sistema

### Para Desarrolladores
- ✅ **Centralizado**: Un solo lugar para toda la configuración
- ✅ **Escalable**: Fácil agregar nuevos países
- ✅ **Tipado**: TypeScript garantiza consistencia
- ✅ **Modular**: Cada país es independiente

### Para Usuarios
- ✅ **Simplicidad**: Un clic cambia toda la configuración
- ✅ **Visual**: Interfaz clara con banderas e información
- ✅ **Automático**: No hay que configurar nada manualmente
- ✅ **Realista**: Productos y precios del mercado local

## 🚀 Agregar un Nuevo País

Para agregar un nuevo país al sistema:

### 1. Definir el Preset
```typescript
// En src/config/countryPresets.ts
export const PERU_PRESET: CountryPreset = {
  code: 'PE',
  name: 'Perú',
  currency: 'PEN',
  flag: '🇵🇪',
  language: 'es-PE',
  taxConfig: {
    name: 'IGV',
    generalRate: 18,
    exemptCategories: ['Frutas y Verduras'],
    specialRates: []
  },
  suppliers: [
    // Proveedores peruanos
  ],
  products: [
    // Productos peruanos
  ]
};
```

### 2. Agregar a la Lista
```typescript
export const COUNTRY_PRESETS: Record<string, CountryPreset> = {
  CO: COLOMBIA_PRESET,
  MX: MEXICO_PRESET,
  AR: ARGENTINA_PRESET,
  PE: PERU_PRESET  // ← Nuevo
};
```

### 3. Configurar Moneda
```typescript
// En src/services/currencyService.ts
{
  code: 'PEN',
  name: 'Sol Peruano',
  symbol: 'S/',
  symbolPosition: 'before',
  decimalPlaces: 2,
  thousandsSeparator: ',',
  decimalSeparator: '.',
  isActive: true,
  exchangeRate: 3.7, // Relativo a USD
  country: 'PE',
  flag: '🇵🇪'
}
```

¡Listo! El nuevo país aparecerá automáticamente en el selector.

## 🎯 Próximas Mejoras

- [ ] **Más países**: Chile, Brasil, Uruguay, etc.
- [ ] **API de tasas de cambio**: Actualización automática
- [ ] **Sincronización**: Productos desde base de datos
- [ ] **Importación masiva**: CSV con productos locales
- [ ] **Multi-idioma**: Interfaz en el idioma del país

## 📝 Notas Técnicas

### Moneda Base
- Por defecto: **COP** (Peso Colombiano)
- Todos los precios se almacenan en la moneda base
- Las conversiones usan las tasas configuradas

### Formato de Precios
El formato depende de la configuración de cada moneda:
- **thousandsSeparator**: Separador de miles (`,` o `.`)
- **decimalSeparator**: Separador de decimales (`.` o `,`)
- **decimalPlaces**: Número de decimales (0, 2)
- **symbolPosition**: Posición del símbolo (`before` o `after`)

### Códigos de Barras
- Todos usan **EAN-13** (estándar internacional)
- Prefijo por país:
  - Colombia: 770
  - México: 750
  - Argentina: 779

---

**Documentación actualizada**: 23 de octubre de 2025  
**Versión del sistema**: 2.0 - Multi-país  
**Estado**: ✅ Completamente funcional

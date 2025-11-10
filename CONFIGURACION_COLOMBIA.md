# 🇨🇴 Configuración Completa para Colombia - NextPOS

## � Sistema Multi-País Integrado

### ¿Cómo Funciona?

NextPOS ahora incluye un **sistema automático de configuración por país** que al seleccionar un país aplica automáticamente:

✅ **Moneda local** con formato correcto  
✅ **Productos demo** del mercado local  
✅ **Proveedores** locales reconocidos  
✅ **Códigos de barras** reales del país  
✅ **Configuración de impuestos** (IVA, exenciones)  
✅ **Precios realistas** en la moneda local  

### Países Disponibles

| País | Moneda | IVA | Productos | Estado |
|------|--------|-----|-----------|--------|
| 🇨🇴 Colombia | COP | 19% | 7 productos | ✅ **Activo por defecto** |
| 🇲🇽 México | MXN | 16% | 5 productos | ✅ Disponible |
| 🇦🇷 Argentina | ARS | 21% | 3 productos | ✅ Disponible |

### Cómo Cambiar de País

1. **Ve a Configuración** en el menú lateral
2. **Selecciona "Configuración por País"**
3. **Elige tu país** de las opciones disponibles
4. **Haz clic en "Aplicar configuración"**
5. El sistema se recargará automáticamente con la nueva configuración

O accede directamente a: `/configuracion/pais`

---

## �🏪 Productos y Categorías Colombianas

### Productos Demo Configurados
El sistema ahora incluye productos típicos colombianos:

1. **Coca-Cola 400ml** - $3.500 COP
   - Código: 7702011057532
   - Categoría: Bebidas y Refrescos
   - Proveedor: Postobón

2. **Pan Tajado Bimbo** - $8.900 COP
   - Código: 7702001050017
   - Categoría: Panadería y Pastelería
   - Proveedor: Bimbo Colombia

3. **Leche Alquería Entera 1L** - $5.500 COP
   - Código: 7702001028795
   - Categoría: Lácteos y Huevos
   - Proveedor: Alquería

4. **Arroz Diana 500g** - $3.200 COP
   - Categoría: Despensa Básica
   - Proveedor: Diana

5. **Aceite Olis 1L** - $12.500 COP
   - Categoría: Aceites y Condimentos
   - Proveedor: Olis

6. **Panela Doña Panela 500g** - $4.800 COP
   - Categoría: Despensa Básica
   - Proveedor: Doña Panela

7. **Chocolate Corona 500g** - $7.900 COP
   - Categoría: Botanas y Dulces
   - Proveedor: Nacional de Chocolates

### Terminología Colombiana
- ✅ "Gaseosa" en lugar de "refresco"
- ✅ "Pan tajado" en lugar de "pan de caja"
- ✅ Precios sin decimales (COP no usa centavos)
- ✅ Proveedores locales colombianos

## 💰 Moneda y Formato
- **Moneda**: Peso Colombiano (COP)
- **Símbolo**: $
- **Formato**: $3.500 (punto como separador de miles)
- **Sin decimales**: Los precios no incluyen centavos

## 💳 Pasarelas de Pago Disponibles

### Pasarelas Configuradas

### ✅ **Stripe Colombia**
- **Monedas soportadas:** COP (Pesos Colombianos), USD
- **Tarjetas aceptadas:** Visa, Mastercard, American Express
- **Comisión típica:** 3.4% + $900 COP por transacción
- **Liquidación:** T+2 días hábiles

### ✅ **PayPal Colombia**  
- **Monedas soportadas:** COP, USD
- **Métodos:** Cuentas PayPal, tarjetas
- **Comisión típica:** 5.4% + tarifa fija
- **Liquidación:** Inmediata a cuenta PayPal

### 🔄 **MercadoPago Colombia** (Próximamente)
- **Monedas:** COP
- **Métodos:** PSE, Efecty, tarjetas
- **Comisión:** Variable según método

## 💳 Tarjetas de Prueba para Colombia

### Stripe Test (Pesos Colombianos)
```
Número: 4242 4242 4242 4242
Vencimiento: 12/25
CVC: 123
Monto de prueba: $50.000 COP
```

### Casos de Prueba Específicos
```
✅ Pago exitoso: $10.000 COP
❌ Tarjeta declinada: $20.000 COP  
⏳ Pago pendiente: $30.000 COP
```

## 🏦 Bancos Colombianos Compatibles

### Con Stripe:
- ✅ Bancolombia
- ✅ Banco de Bogotá  
- ✅ Davivienda
- ✅ Banco Popular
- ✅ BBVA Colombia
- ✅ Colpatria
- ✅ Banco Caja Social

### Con PayPal:
- ✅ Todos los bancos colombianos
- ✅ PSE (Pagos Seguros en Línea)

## ⚖️ Regulaciones en Colombia

### Stripe Colombia:
- **Supervisión:** Superintendencia Financiera
- **Registro:** Como agregador de pagos
- **Documentos requeridos:** RUT, Cédula, Estados financieros

### Impuestos:
- **IVA:** 19% sobre comisiones
- **Retención en la fuente:** Aplica según régimen

## 🚀 Configuración Rápida

### 1. Variables de Entorno (.env.local)
```bash
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_TU_CLAVE_COLOMBIA
STRIPE_SECRET_KEY=sk_test_TU_CLAVE_COLOMBIA
VITE_CURRENCY_DEFAULT=COP
VITE_COMPANY_NAME=NextPOS Colombia
```

### 2. Montos en Pesos
```javascript
// Ejemplos de montos en COP
$10.000 COP  // Compra pequeña
$50.000 COP  // Compra mediana  
$200.000 COP // Compra grande
```

## 📞 Soporte en Colombia

### Stripe Colombia:
- **Email:** support@stripe.com
- **Horario:** 24/7 (en inglés)
- **Documentación:** https://stripe.com/docs

### PayPal Colombia:
- **Teléfono:** 01-800-919-4729
- **Email:** ayuda@paypal.com
- **Horario:** Lunes a viernes 8am-6pm

## 🔗 Enlaces Útiles

- **Stripe Colombia:** https://stripe.com/co
- **PayPal Colombia:** https://www.paypal.com/co
- **Superintendencia Financiera:** https://www.superfinanciera.gov.co
- **PSE:** https://www.pse.com.co

---

**¡NextPOS listo para procesar pagos en Colombia!** 🇨🇴💳
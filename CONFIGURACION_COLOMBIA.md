# 🇨🇴 Configuración de Pagos para Colombia - NextPOS

## Pasarelas Disponibles en Colombia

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
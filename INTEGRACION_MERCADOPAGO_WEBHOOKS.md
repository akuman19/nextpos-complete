# 🚀 Integración de MercadoPago y Sistema de Webhooks Completo

## ✅ Estado: COMPLETAMENTE IMPLEMENTADO

---

## 📋 Índice

1. [Resumen de Implementación](#resumen)
2. [MercadoPago - Configuración](#mercadopago)
3. [Sistema de Webhooks](#webhooks)
4. [Servidor de Webhooks](#servidor)
5. [Configuración de Variables de Entorno](#variables)
6. [Guía de Uso](#uso)
7. [Testing y Pruebas](#testing)
8. [Troubleshooting](#troubleshooting)

---

## 🎯 Resumen de Implementación {#resumen}

### ✅ Componentes Implementados

1. **✅ MercadoPagoPaymentGateway** - Clase completa en `realPaymentService.ts`
2. **✅ WebhookService** - Servicio centralizado en `webhookService.ts`
3. **✅ Servidor de Webhooks** - Express server en `src/server/webhookServer.ts`
4. **✅ Componente React actualizado** - `RealPaymentProcessor.tsx` con interfaz de MercadoPago
5. **✅ Variables de entorno** - `.env.example` actualizado
6. **✅ Documentación completa** - Este archivo

### 🎨 Arquitectura

```
Frontend (React)
    ↓
realPaymentService.ts
    ├── StripePaymentGateway
    ├── PayPalPaymentGateway
    └── MercadoPagoPaymentGateway ✨ NUEVO
    
Backend (Express)
    ↓
webhookServer.ts
    ├── POST /webhooks/stripe
    ├── POST /webhooks/paypal
    └── POST /webhooks/mercadopago ✨ NUEVO
    ↓
webhookService.ts
    ├── Validación de firmas
    ├── Procesamiento de eventos
    └── Handlers personalizados
```

---

## 🇦🇷 MercadoPago - Configuración {#mercadopago}

### 📦 SDK Instalado

```bash
npm install mercadopago @types/express express body-parser
```

### 🔑 Obtener Credenciales

#### 1. Crear Cuenta de Desarrollador

1. Ir a https://www.mercadopago.com.co/developers
2. Iniciar sesión o crear cuenta
3. Ir a "Panel de Desarrolladores"

#### 2. Crear Aplicación

1. Click en "Crear aplicación"
2. Nombre: "Quantum POS"
3. Tipo: "Pagos online"

#### 3. Obtener Credenciales

**Credenciales de Prueba:**
```
Public Key: TEST-abc123def-456789-...
Access Token: TEST-1234567890-123456-...
```

**Credenciales de Producción:**
```
Public Key: APP_USR-abc123def-456789-...
Access Token: APP_USR-1234567890-123456-...
```

### ⚙️ Configuración en .env

```bash
# MercadoPago
VITE_MERCADOPAGO_PUBLIC_KEY=TEST-abc123def-456789-ghi012jkl-345678mno
MERCADOPAGO_ACCESS_TOKEN=TEST-123456789012345-123456-1234567890123456-123456789012
MERCADOPAGO_WEBHOOK_SECRET=your-webhook-secret

# Entorno
VITE_PAYMENT_ENVIRONMENT=test
```

### 💳 Métodos de Pago Soportados

MercadoPago acepta:
- ✅ Tarjetas de crédito (Visa, Mastercard, Amex)
- ✅ Tarjetas de débito
- ✅ PSE (Colombia)
- ✅ Nequi (Colombia)
- ✅ Baloto, Efecty, etc.
- ✅ Cuotas sin interés

### 🧪 Tarjetas de Prueba

**APROBADO:**
```
Número: 5031 7557 3453 0604
CVV: 123
Vencimiento: 11/25
Nombre: APRO
```

**RECHAZADO:**
```
Número: 5031 4332 1540 6351
CVV: 123
Vencimiento: 11/25
Nombre: OTHE
```

---

## 📡 Sistema de Webhooks {#webhooks}

### ✨ Características

- ✅ **Validación de firmas** para Stripe, PayPal y MercadoPago
- ✅ **Handlers personalizables** por tipo de evento
- ✅ **Procesamiento asíncrono** sin bloquear el flujo
- ✅ **Registro de eventos** para auditoría
- ✅ **Reintentos automáticos** (configurado en cada pasarela)

### 🎯 Eventos Soportados

#### Stripe
- `payment_intent.succeeded` - Pago completado
- `payment_intent.payment_failed` - Pago fallido
- `charge.refunded` - Reembolso procesado
- `charge.dispute.created` - Disputa creada

#### PayPal
- `PAYMENT.CAPTURE.COMPLETED` - Pago capturado
- `PAYMENT.CAPTURE.DENIED` - Pago denegado
- `PAYMENT.CAPTURE.REFUNDED` - Reembolso procesado
- `CUSTOMER.DISPUTE.CREATED` - Disputa creada

#### MercadoPago
- `payment.created` - Pago creado
- `payment.updated` - Pago actualizado
- `payment.refunded` - Reembolso procesado

### 📝 Uso del WebhookService

```typescript
import { initializeWebhookService } from '@/services/webhookService';

// Inicializar servicio
const webhookService = initializeWebhookService({
  stripe: { webhookSecret: 'whsec_...' },
  paypal: { 
    webhookId: '1AB23CD...',
    clientId: 'AQK...',
    clientSecret: 'ELG...',
    environment: 'sandbox'
  },
  mercadopago: { webhookSecret: 'your-secret' }
});

// Registrar handler personalizado
webhookService.on('payment_intent.succeeded', async (event) => {
  console.log('Pago completado:', event.data);
  // Tu lógica aquí:
  // - Actualizar orden en Firestore
  // - Enviar email de confirmación
  // - Actualizar inventario
});
```

---

## 🖥️ Servidor de Webhooks {#servidor}

### 🚀 Iniciar Servidor

```bash
# Desarrollo - solo servidor de webhooks
npm run webhook:server

# Desarrollo - app + servidor de webhooks
npm run dev:full
```

El servidor estará disponible en: `http://localhost:3001`

### 📍 Endpoints Disponibles

```
GET  /health                    - Health check
POST /webhooks/stripe           - Recibe webhooks de Stripe
POST /webhooks/paypal           - Recibe webhooks de PayPal
POST /webhooks/mercadopago      - Recibe webhooks de MercadoPago
POST /webhooks/test             - Endpoint de prueba
```

### 🌐 Exponer Servidor Localmente (Desarrollo)

Para que las pasarelas puedan enviar webhooks a tu servidor local:

#### Opción 1: ngrok (Recomendado)

```bash
# Instalar ngrok
npm install -g ngrok

# Exponer puerto 3001
ngrok http 3001

# Copiar URL pública (ej: https://abc123.ngrok.io)
```

#### Opción 2: localtunnel

```bash
# Instalar localtunnel
npm install -g localtunnel

# Exponer puerto 3001
lt --port 3001

# Copiar URL pública
```

### 🔗 Configurar Webhooks en las Plataformas

#### Stripe

1. Ir a https://dashboard.stripe.com/test/webhooks
2. Click en "Add endpoint"
3. URL: `https://tu-url-publica.ngrok.io/webhooks/stripe`
4. Eventos: Seleccionar todos o específicos
5. Copiar "Signing secret" (whsec_...)
6. Agregar a `.env`:
   ```
   STRIPE_WEBHOOK_SECRET=whsec_...
   ```

#### PayPal

1. Ir a https://developer.paypal.com/dashboard/
2. Seleccionar tu app
3. "Webhooks" → "Add Webhook"
4. URL: `https://tu-url-publica.ngrok.io/webhooks/paypal`
5. Eventos: Seleccionar todos los eventos de pagos
6. Copiar "Webhook ID"
7. Agregar a `.env`:
   ```
   PAYPAL_WEBHOOK_ID=1AB23CD...
   ```

#### MercadoPago

1. Ir a https://www.mercadopago.com.co/developers/panel/app
2. Seleccionar tu aplicación
3. "Webhooks" → "Configurar notificaciones"
4. URL: `https://tu-url-publica.ngrok.io/webhooks/mercadopago`
5. Eventos: Seleccionar "Pagos"
6. Obtener secret de la documentación o generar uno
7. Agregar a `.env`:
   ```
   MERCADOPAGO_WEBHOOK_SECRET=your-secret
   ```

---

## 🔐 Variables de Entorno {#variables}

### Archivo `.env.local` Completo

```bash
# Firebase
VITE_FIREBASE_API_KEY=AIzaSy...
VITE_FIREBASE_AUTH_DOMAIN=your-app.firebaseapp.com
VITE_FIREBASE_PROJECT_ID=your-project-id
VITE_FIREBASE_STORAGE_BUCKET=your-app.appspot.com
VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
VITE_FIREBASE_APP_ID=1:123456789:web:abc123

# Stripe
VITE_STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_SECRET_KEY=sk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

# PayPal
VITE_PAYPAL_CLIENT_ID=AQK...
PAYPAL_CLIENT_SECRET=ELG...
PAYPAL_WEBHOOK_ID=1AB23CD...

# MercadoPago ✨ NUEVO
VITE_MERCADOPAGO_PUBLIC_KEY=TEST-abc123...
MERCADOPAGO_ACCESS_TOKEN=TEST-1234567890...
MERCADOPAGO_WEBHOOK_SECRET=your-webhook-secret

# Webhooks ✨ NUEVO
WEBHOOK_PORT=3001
PUBLIC_WEBHOOK_URL=https://abc123.ngrok.io

# General
VITE_PAYMENT_ENVIRONMENT=test
VITE_APP_URL=http://localhost:5173
```

---

## 📖 Guía de Uso {#uso}

### 1. Configurar Credenciales

```bash
# Copiar ejemplo
cp .env.example .env.local

# Editar con tus credenciales reales
nano .env.local
```

### 2. Iniciar Aplicación

```bash
# Terminal 1: Frontend + Webhook Server
npm run dev:full

# O separado:
# Terminal 1: Frontend
npm run dev

# Terminal 2: Webhook Server
npm run webhook:server
```

### 3. Exponer Webhooks (Desarrollo)

```bash
# Terminal 3: ngrok
ngrok http 3001
```

### 4. Configurar URLs de Webhook

Copiar la URL de ngrok y configurarla en:
- Stripe Dashboard
- PayPal Developer Dashboard
- MercadoPago Panel de Desarrolladores

### 5. Procesar Pago con MercadoPago

1. Ir a la aplicación: `http://localhost:5173`
2. Navegar a "Pagos Reales"
3. Seleccionar tab "MercadoPago"
4. Ingresar email del cliente
5. Click en "Pagar con MercadoPago"
6. Se abrirá el checkout de MercadoPago
7. Usar tarjeta de prueba
8. El webhook recibirá la confirmación automáticamente

---

## 🧪 Testing y Pruebas {#testing}

### Probar Webhooks Manualmente

```bash
# Stripe
curl -X POST http://localhost:3001/webhooks/test \
  -H "Content-Type: application/json" \
  -d '{"provider":"stripe","event":"payment_intent.succeeded"}'

# PayPal
curl -X POST http://localhost:3001/webhooks/test \
  -H "Content-Type: application/json" \
  -d '{"provider":"paypal","event":"PAYMENT.CAPTURE.COMPLETED"}'

# MercadoPago
curl -X POST http://localhost:3001/webhooks/test \
  -H "Content-Type: application/json" \
  -d '{"provider":"mercadopago","type":"payment"}'
```

### Simular Eventos

#### Stripe CLI

```bash
# Instalar Stripe CLI
stripe listen --forward-to localhost:3001/webhooks/stripe

# Simular evento
stripe trigger payment_intent.succeeded
```

#### PayPal Sandbox

1. Usar cuenta de sandbox
2. Los eventos se envían automáticamente

#### MercadoPago

1. Usar credenciales de prueba
2. Hacer pago con tarjeta de prueba
3. Webhook se envía automáticamente

---

## 🐛 Troubleshooting {#troubleshooting}

### Error: "MercadoPago no está inicializado"

**Causa:** Falta access token o public key

**Solución:**
```bash
# Verificar .env.local
MERCADOPAGO_ACCESS_TOKEN=TEST-...
VITE_MERCADOPAGO_PUBLIC_KEY=TEST-...
```

### Error: "Webhook signature verification failed"

**Causa:** Secret incorrecto o formato de payload incorrecto

**Solución:**
1. Verificar que el secret en `.env` coincide con el configurado
2. Para MercadoPago, revisar headers `x-signature` y `x-request-id`
3. Ver logs del servidor para más detalles

### Webhook no se recibe

**Causa:** URL no accesible desde internet

**Solución:**
1. Verificar que ngrok está corriendo: `ngrok http 3001`
2. Verificar que la URL en la plataforma es correcta
3. Verificar firewall/antivirus
4. Probar endpoint: `curl https://tu-url.ngrok.io/health`

### MercadoPago: "Preference not found"

**Causa:** Error al crear preferencia

**Solución:**
1. Verificar que access token es válido
2. Verificar logs del navegador (F12)
3. Verificar que currency es soportada (COP, MXN, ARS, etc.)

### PayPal: "Client authentication failed"

**Causa:** Client ID o Secret inválidos

**Solución:**
1. Verificar credenciales en PayPal Dashboard
2. Asegurar que el entorno (sandbox/production) coincide
3. Regenerar credenciales si es necesario

---

## 📊 Monitoreo y Logs

### Ver Logs del Servidor

```bash
# Los logs se muestran en la consola del webhook server
# Formato:
# ✅ [STRIPE] payment_intent.succeeded - evt_123 (Verificado)
# ✅ [PAYPAL] PAYMENT.CAPTURE.COMPLETED - WH-123 (Verificado)
# ✅ [MERCADOPAGO] payment - mp_123 (Verificado)
```

### Dashboard de Webhooks

Cada plataforma tiene su propio dashboard:

- **Stripe:** https://dashboard.stripe.com/test/webhooks
- **PayPal:** https://developer.paypal.com/dashboard/webhooks
- **MercadoPago:** https://www.mercadopago.com.co/developers/panel/webhooks

---

## ✅ Checklist de Implementación

- [x] Instalar SDK de MercadoPago
- [x] Crear `MercadoPagoPaymentGateway`
- [x] Crear `WebhookService` completo
- [x] Crear servidor Express de webhooks
- [x] Actualizar `RealPaymentProcessor` con UI de MercadoPago
- [x] Actualizar `.env.example` con variables
- [x] Agregar scripts al `package.json`
- [x] Documentación completa
- [ ] Probar pagos con tarjetas de prueba
- [ ] Configurar webhooks en producción
- [ ] Obtener certificados SSL para webhooks (producción)

---

## 🎉 ¡Felicidades!

**Tu sistema ahora tiene:**

✅ **3 pasarelas de pago integradas:**
- Stripe (tarjetas internacionales)
- PayPal (cuentas PayPal)
- MercadoPago (Latinoamérica) ✨ NUEVO

✅ **Sistema completo de webhooks:**
- Validación de firmas
- Procesamiento automático de eventos
- Handlers personalizables
- Servidor Express dedicado

✅ **Cobertura Latinoamericana:**
- Colombia: MercadoPago + PSE + Nequi
- México: MercadoPago + OXXO + SPEI
- Argentina: MercadoPago + Rapipago
- Más países...

---

## 📚 Referencias

- [MercadoPago Docs](https://www.mercadopago.com.co/developers/es/docs)
- [Stripe Webhooks](https://stripe.com/docs/webhooks)
- [PayPal Webhooks](https://developer.paypal.com/docs/api-basics/notifications/webhooks/)
- [Express.js Docs](https://expressjs.com/)

---

**Documentación generada:** 22 de octubre de 2025  
**Versión:** 1.0.0  
**Sistema:** Quantum POS - NextPOS Complete

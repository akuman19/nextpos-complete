/**
 * Servidor de Webhooks para Quantum POS
 * Endpoints para recibir notificaciones de Stripe, PayPal y MercadoPago
 */

import express, { Request, Response } from 'express';
import bodyParser from 'body-parser';
import { initializeWebhookService } from '../services/webhookService';

const app = express();
const PORT = process.env.WEBHOOK_PORT || 3001;

// Configuración del servicio de webhooks
const webhookService = initializeWebhookService({
  stripe: {
    webhookSecret: process.env.STRIPE_WEBHOOK_SECRET || ''
  },
  paypal: {
    webhookId: process.env.PAYPAL_WEBHOOK_ID || '',
    clientId: process.env.PAYPAL_CLIENT_ID || '',
    clientSecret: process.env.PAYPAL_CLIENT_SECRET || '',
    environment: process.env.VITE_PAYMENT_ENVIRONMENT === 'production' ? 'production' : 'sandbox'
  },
  mercadopago: {
    webhookSecret: process.env.MERCADOPAGO_WEBHOOK_SECRET || ''
  }
});

// Middleware para raw body (necesario para Stripe)
app.use('/webhooks/stripe', bodyParser.raw({ type: 'application/json' }));

// Middleware para JSON (para otros endpoints)
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Health check
app.get('/health', (req: Request, res: Response) => {
  res.json({
    status: 'ok',
    service: 'Quantum POS Webhook Server',
    timestamp: new Date().toISOString()
  });
});

/**
 * Webhook de Stripe
 * POST /webhooks/stripe
 */
app.post('/webhooks/stripe', async (req: Request, res: Response) => {
  const signature = req.headers['stripe-signature'] as string;

  if (!signature) {
    console.error('❌ Falta firma de Stripe');
    return res.status(400).json({ error: 'No signature provided' });
  }

  try {
    const event = await webhookService.handleStripeWebhook(req.body, signature);
    
    console.log(`✅ ${webhookService.getEventInfo(event)}`);
    
    res.json({
      success: true,
      eventId: event.id,
      eventType: event.type
    });
  } catch (error: any) {
    console.error('❌ Error procesando webhook de Stripe:', error.message);
    res.status(400).json({
      error: error.message
    });
  }
});

/**
 * Webhook de PayPal
 * POST /webhooks/paypal
 */
app.post('/webhooks/paypal', async (req: Request, res: Response) => {
  try {
    const headers = {
      'paypal-transmission-id': req.headers['paypal-transmission-id'] as string,
      'paypal-transmission-time': req.headers['paypal-transmission-time'] as string,
      'paypal-cert-url': req.headers['paypal-cert-url'] as string,
      'paypal-transmission-sig': req.headers['paypal-transmission-sig'] as string,
      'paypal-auth-algo': req.headers['paypal-auth-algo'] as string
    };

    const event = await webhookService.handlePayPalWebhook(req.body, headers);
    
    console.log(`✅ ${webhookService.getEventInfo(event)}`);
    
    res.json({
      success: true,
      eventId: event.id,
      eventType: event.type
    });
  } catch (error: any) {
    console.error('❌ Error procesando webhook de PayPal:', error.message);
    res.status(400).json({
      error: error.message
    });
  }
});

/**
 * Webhook de MercadoPago
 * POST /webhooks/mercadopago
 */
app.post('/webhooks/mercadopago', async (req: Request, res: Response) => {
  try {
    const headers = {
      'x-signature': req.headers['x-signature'] as string,
      'x-request-id': req.headers['x-request-id'] as string
    };

    const event = await webhookService.handleMercadoPagoWebhook(req.body, headers);
    
    console.log(`✅ ${webhookService.getEventInfo(event)}`);
    
    // MercadoPago requiere respuesta 200 o 201
    res.status(200).json({
      success: true,
      eventId: event.id,
      eventType: event.type
    });
  } catch (error: any) {
    console.error('❌ Error procesando webhook de MercadoPago:', error.message);
    
    // Importante: MercadoPago reintenta si no recibe 200/201
    res.status(200).json({
      error: error.message,
      received: true
    });
  }
});

/**
 * Endpoint genérico para debug
 * POST /webhooks/test
 */
app.post('/webhooks/test', (req: Request, res: Response) => {
  console.log('📥 Webhook de prueba recibido:');
  console.log('Headers:', req.headers);
  console.log('Body:', req.body);
  
  res.json({
    success: true,
    message: 'Webhook de prueba recibido correctamente',
    received: {
      headers: req.headers,
      body: req.body
    }
  });
});

/**
 * Manejo de rutas no encontradas
 */
app.use((req: Request, res: Response) => {
  res.status(404).json({
    error: 'Endpoint not found',
    availableEndpoints: [
      'POST /webhooks/stripe',
      'POST /webhooks/paypal',
      'POST /webhooks/mercadopago',
      'POST /webhooks/test',
      'GET /health'
    ]
  });
});

/**
 * Manejo de errores global
 */
app.use((error: Error, req: Request, res: Response, next: any) => {
  console.error('❌ Error no manejado:', error);
  res.status(500).json({
    error: 'Internal server error',
    message: error.message
  });
});

/**
 * Iniciar servidor
 */
if (require.main === module) {
  app.listen(PORT, () => {
    console.log('');
    console.log('🚀 ================================================');
    console.log(`🌐 Servidor de Webhooks iniciado en puerto ${PORT}`);
    console.log('📡 Endpoints disponibles:');
    console.log(`   - Stripe:       http://localhost:${PORT}/webhooks/stripe`);
    console.log(`   - PayPal:       http://localhost:${PORT}/webhooks/paypal`);
    console.log(`   - MercadoPago:  http://localhost:${PORT}/webhooks/mercadopago`);
    console.log(`   - Test:         http://localhost:${PORT}/webhooks/test`);
    console.log(`   - Health:       http://localhost:${PORT}/health`);
    console.log('🚀 ================================================');
    console.log('');
  });
}

export default app;

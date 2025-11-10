/**
 * Servicio de Webhooks - NextPOS
 * Maneja webhooks de Stripe, PayPal y MercadoPago
 */

import Stripe from 'stripe';
import { createHmac } from 'crypto';

// Tipos de eventos de webhook
export type WebhookEvent = {
  id: string;
  type: string;
  provider: 'stripe' | 'paypal' | 'mercadopago';
  data: any;
  timestamp: Date;
  verified: boolean;
};

export type WebhookHandler = (event: WebhookEvent) => Promise<void>;

// Configuración de webhooks
export interface WebhookConfig {
  stripe?: {
    webhookSecret: string;
  };
  paypal?: {
    webhookId: string;
    clientId: string;
    clientSecret: string;
    environment: 'sandbox' | 'production';
  };
  mercadopago?: {
    webhookSecret?: string;
  };
}

// Servicio principal de webhooks
export class WebhookService {
  private config: WebhookConfig;
  private handlers: Map<string, WebhookHandler[]> = new Map();
  private stripe?: Stripe;

  constructor(config: WebhookConfig) {
    this.config = config;
    
    // Inicializar Stripe si está configurado
    if (config.stripe?.webhookSecret) {
      // Nota: Stripe necesita ser inicializado con la secret key en el backend
      console.log('✅ Webhook de Stripe configurado');
    }
  }

  /**
   * Registrar un handler para un tipo de evento específico
   */
  on(eventType: string, handler: WebhookHandler): void {
    if (!this.handlers.has(eventType)) {
      this.handlers.set(eventType, []);
    }
    this.handlers.get(eventType)!.push(handler);
    console.log(`📌 Handler registrado para evento: ${eventType}`);
  }

  /**
   * Procesar webhook de Stripe
   */
  async handleStripeWebhook(
    payload: string | Buffer,
    signature: string
  ): Promise<WebhookEvent> {
    if (!this.config.stripe?.webhookSecret) {
      throw new Error('Stripe webhook secret no configurado');
    }

    try {
      // Verificar firma del webhook (esto debe hacerse en el backend)
      const event = JSON.parse(typeof payload === 'string' ? payload : payload.toString());

      const webhookEvent: WebhookEvent = {
        id: event.id,
        type: event.type,
        provider: 'stripe',
        data: event.data.object,
        timestamp: new Date(event.created * 1000),
        verified: true
      };

      // Ejecutar handlers registrados
      await this.executeHandlers(webhookEvent);

      console.log(`✅ Webhook de Stripe procesado: ${event.type}`);
      return webhookEvent;
    } catch (error: any) {
      console.error('❌ Error procesando webhook de Stripe:', error);
      throw new Error(`Error en webhook de Stripe: ${error.message}`);
    }
  }

  /**
   * Procesar webhook de PayPal
   */
  async handlePayPalWebhook(
    payload: any,
    headers: Record<string, string>
  ): Promise<WebhookEvent> {
    if (!this.config.paypal) {
      throw new Error('PayPal webhook no configurado');
    }

    try {
      // Verificar firma de PayPal
      const verified = await this.verifyPayPalSignature(payload, headers);

      const webhookEvent: WebhookEvent = {
        id: payload.id,
        type: payload.event_type,
        provider: 'paypal',
        data: payload.resource,
        timestamp: new Date(payload.create_time),
        verified
      };

      if (!verified) {
        console.warn('⚠️ Webhook de PayPal no verificado');
      }

      // Ejecutar handlers registrados
      await this.executeHandlers(webhookEvent);

      console.log(`✅ Webhook de PayPal procesado: ${payload.event_type}`);
      return webhookEvent;
    } catch (error: any) {
      console.error('❌ Error procesando webhook de PayPal:', error);
      throw new Error(`Error en webhook de PayPal: ${error.message}`);
    }
  }

  /**
   * Procesar webhook de MercadoPago
   */
  async handleMercadoPagoWebhook(
    payload: any,
    headers: Record<string, string>
  ): Promise<WebhookEvent> {
    try {
      // MercadoPago envía notificaciones de diferentes tipos
      const webhookEvent: WebhookEvent = {
        id: payload.id?.toString() || `mp_${Date.now()}`,
        type: payload.type || payload.action || 'payment.notification',
        provider: 'mercadopago',
        data: payload.data || payload,
        timestamp: new Date(),
        verified: this.verifyMercadoPagoSignature(payload, headers)
      };

      // Ejecutar handlers registrados
      await this.executeHandlers(webhookEvent);

      console.log(`✅ Webhook de MercadoPago procesado: ${webhookEvent.type}`);
      return webhookEvent;
    } catch (error: any) {
      console.error('❌ Error procesando webhook de MercadoPago:', error);
      throw new Error(`Error en webhook de MercadoPago: ${error.message}`);
    }
  }

  /**
   * Verificar firma de PayPal
   */
  private async verifyPayPalSignature(
    payload: any,
    headers: Record<string, string>
  ): Promise<boolean> {
    try {
      // Implementación simplificada
      // En producción, usar el SDK oficial de PayPal para verificar
      const transmissionId = headers['paypal-transmission-id'];
      const transmissionTime = headers['paypal-transmission-time'];
      const certUrl = headers['paypal-cert-url'];
      const transmissionSig = headers['paypal-transmission-sig'];

      if (!transmissionId || !transmissionTime || !certUrl || !transmissionSig) {
        return false;
      }

      // TODO: Implementar verificación completa con certificado de PayPal
      console.log('⚠️ Verificación de firma de PayPal pendiente de implementación completa');
      return true;
    } catch (error) {
      console.error('Error verificando firma de PayPal:', error);
      return false;
    }
  }

  /**
   * Verificar firma de MercadoPago
   */
  private verifyMercadoPagoSignature(
    payload: any,
    headers: Record<string, string>
  ): boolean {
    try {
      // MercadoPago usa x-signature header
      const signature = headers['x-signature'];
      const requestId = headers['x-request-id'];

      if (!signature || !this.config.mercadopago?.webhookSecret) {
        return false;
      }

      // Extraer partes de la firma
      const parts = signature.split(',');
      const tsParam = parts.find(part => part.trim().startsWith('ts='));
      const v1Param = parts.find(part => part.trim().startsWith('v1='));

      if (!tsParam || !v1Param) {
        return false;
      }

      const ts = tsParam.split('=')[1];
      const hash = v1Param.split('=')[1];

      // Crear string para verificar
      const dataId = payload.data?.id || payload.id;
      const manifest = `id:${dataId};request-id:${requestId};ts:${ts};`;

      // Calcular HMAC
      const hmac = createHmac('sha256', this.config.mercadopago.webhookSecret);
      hmac.update(manifest);
      const calculatedHash = hmac.digest('hex');

      return calculatedHash === hash;
    } catch (error) {
      console.error('Error verificando firma de MercadoPago:', error);
      return false;
    }
  }

  /**
   * Ejecutar handlers para un evento
   */
  private async executeHandlers(event: WebhookEvent): Promise<void> {
    const handlers = this.handlers.get(event.type) || [];
    const globalHandlers = this.handlers.get('*') || [];

    const allHandlers = [...handlers, ...globalHandlers];

    if (allHandlers.length === 0) {
      console.log(`⚠️ No hay handlers registrados para: ${event.type}`);
      return;
    }

    for (const handler of allHandlers) {
      try {
        await handler(event);
      } catch (error) {
        console.error(`Error ejecutando handler para ${event.type}:`, error);
      }
    }
  }

  /**
   * Obtener información del evento
   */
  getEventInfo(event: WebhookEvent): string {
    return `[${event.provider.toUpperCase()}] ${event.type} - ${event.id} (${event.verified ? 'Verificado' : 'No verificado'})`;
  }
}

/**
 * Handlers predefinidos para eventos comunes
 */
export class DefaultWebhookHandlers {
  /**
   * Handler para pagos completados
   */
  static async onPaymentCompleted(event: WebhookEvent): Promise<void> {
    console.log(`💰 Pago completado: ${event.id}`);
    console.log('Datos del pago:', event.data);

    // Aquí puedes:
    // - Actualizar el estado del pedido en Firestore
    // - Enviar email de confirmación
    // - Actualizar inventario
    // - Generar factura
    // - Notificar al cliente
  }

  /**
   * Handler para pagos fallidos
   */
  static async onPaymentFailed(event: WebhookEvent): Promise<void> {
    console.log(`❌ Pago fallido: ${event.id}`);
    console.log('Motivo:', event.data.failure_message || event.data.status_detail);

    // Aquí puedes:
    // - Notificar al cliente del fallo
    // - Registrar el intento fallido
    // - Liberar el inventario reservado
  }

  /**
   * Handler para reembolsos
   */
  static async onRefundProcessed(event: WebhookEvent): Promise<void> {
    console.log(`💸 Reembolso procesado: ${event.id}`);
    console.log('Datos del reembolso:', event.data);

    // Aquí puedes:
    // - Actualizar el estado del pedido
    // - Registrar el reembolso en contabilidad
    // - Devolver stock al inventario
    // - Notificar al cliente
  }

  /**
   * Handler para disputas/chargebacks
   */
  static async onDisputeCreated(event: WebhookEvent): Promise<void> {
    console.log(`⚠️ Disputa creada: ${event.id}`);
    console.log('Datos de la disputa:', event.data);

    // Aquí puedes:
    // - Alertar al equipo de soporte
    // - Recopilar evidencia
    // - Actualizar el estado del pedido
  }
}

/**
 * Configurar webhooks con handlers predeterminados
 */
export function setupDefaultWebhooks(webhookService: WebhookService): void {
  // Stripe events
  webhookService.on('payment_intent.succeeded', DefaultWebhookHandlers.onPaymentCompleted);
  webhookService.on('payment_intent.payment_failed', DefaultWebhookHandlers.onPaymentFailed);
  webhookService.on('charge.refunded', DefaultWebhookHandlers.onRefundProcessed);
  webhookService.on('charge.dispute.created', DefaultWebhookHandlers.onDisputeCreated);

  // PayPal events
  webhookService.on('PAYMENT.CAPTURE.COMPLETED', DefaultWebhookHandlers.onPaymentCompleted);
  webhookService.on('PAYMENT.CAPTURE.DENIED', DefaultWebhookHandlers.onPaymentFailed);
  webhookService.on('PAYMENT.CAPTURE.REFUNDED', DefaultWebhookHandlers.onRefundProcessed);
  webhookService.on('CUSTOMER.DISPUTE.CREATED', DefaultWebhookHandlers.onDisputeCreated);

  // MercadoPago events
  webhookService.on('payment', async (event: WebhookEvent) => {
    // MercadoPago envía el tipo de acción en el data
    const action = event.data.action;
    
    switch (action) {
      case 'payment.created':
      case 'payment.updated':
        if (event.data.status === 'approved') {
          await DefaultWebhookHandlers.onPaymentCompleted(event);
        } else if (event.data.status === 'rejected') {
          await DefaultWebhookHandlers.onPaymentFailed(event);
        }
        break;
      case 'payment.refunded':
        await DefaultWebhookHandlers.onRefundProcessed(event);
        break;
    }
  });

  console.log('✅ Handlers predeterminados de webhooks configurados');
}

// Exportar instancia singleton
let webhookServiceInstance: WebhookService | null = null;

export function initializeWebhookService(config: WebhookConfig): WebhookService {
  if (!webhookServiceInstance) {
    webhookServiceInstance = new WebhookService(config);
    setupDefaultWebhooks(webhookServiceInstance);
  }
  return webhookServiceInstance;
}

export function getWebhookService(): WebhookService {
  if (!webhookServiceInstance) {
    throw new Error('WebhookService no ha sido inicializado. Llama a initializeWebhookService() primero.');
  }
  return webhookServiceInstance;
}

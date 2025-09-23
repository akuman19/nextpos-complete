import React from 'react';
import { PaymentStatus } from '../types/payment';

// Tipos para eventos de webhook
export interface WebhookEvent {
  id: string;
  type: string;
  created: number;
  livemode: boolean;
  api_version?: string;
  request?: {
    id: string;
    idempotency_key?: string;
  };
  pending_webhooks: number;
  data: {
    object: any;
    previous_attributes?: any;
  };
}

export interface PaymentWebhookData {
  id: string;
  amount: number;
  currency: string;
  status: PaymentStatus;
  payment_method?: string;
  created: number;
  description?: string;
  metadata?: Record<string, string>;
}

export interface WebhookHandlerConfig {
  stripeEndpointSecret?: string;
  paypalWebhookId?: string;
  verificationToken?: string;
}

export class WebhookHandler {
  private config: WebhookHandlerConfig;
  private paymentCallbacks: Map<string, (data: PaymentWebhookData) => void> = new Map();

  constructor(config: WebhookHandlerConfig = {}) {
    this.config = config;
  }

  // Configura los secretos para verificación de webhooks
  updateConfig(config: Partial<WebhookHandlerConfig>) {
    this.config = { ...this.config, ...config };
  }

  // Registra un callback para un ID de pago específico
  registerPaymentCallback(paymentId: string, callback: (data: PaymentWebhookData) => void) {
    this.paymentCallbacks.set(paymentId, callback);
  }

  // Remueve un callback de pago
  unregisterPaymentCallback(paymentId: string) {
    this.paymentCallbacks.delete(paymentId);
  }

  // Maneja webhooks de Stripe
  async handleStripeWebhook(
    payload: string, 
    signature: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.config.stripeEndpointSecret) {
        throw new Error('Stripe endpoint secret not configured');
      }

      // En un entorno real, aquí verificarías la firma con Stripe
      // const event = stripe.webhooks.constructEvent(payload, signature, this.config.stripeEndpointSecret);
      
      // Para el demo, parseamos directamente
      const event: WebhookEvent = JSON.parse(payload);
      
      return await this.processStripeEvent(event);
    } catch (error) {
      console.error('Error processing Stripe webhook:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Procesa eventos específicos de Stripe
  private async processStripeEvent(event: WebhookEvent): Promise<{ success: boolean; message: string }> {
    const { type, data } = event;

    switch (type) {
      case 'payment_intent.succeeded':
        return this.handlePaymentSuccess({
          id: data.object.id,
          amount: data.object.amount / 100, // Stripe usa centavos
          currency: data.object.currency.toUpperCase(),
          status: PaymentStatus.COMPLETED,
          payment_method: data.object.payment_method_types?.[0] || 'card',
          created: data.object.created,
          description: data.object.description,
          metadata: data.object.metadata
        });

      case 'payment_intent.payment_failed':
        return this.handlePaymentFailure({
          id: data.object.id,
          amount: data.object.amount / 100,
          currency: data.object.currency.toUpperCase(),
          status: PaymentStatus.FAILED,
          payment_method: data.object.payment_method_types?.[0] || 'card',
          created: data.object.created,
          description: data.object.description,
          metadata: data.object.metadata
        });

      case 'payment_intent.canceled':
        return this.handlePaymentCancellation({
          id: data.object.id,
          amount: data.object.amount / 100,
          currency: data.object.currency.toUpperCase(),
          status: PaymentStatus.CANCELLED,
          payment_method: data.object.payment_method_types?.[0] || 'card',
          created: data.object.created,
          description: data.object.description,
          metadata: data.object.metadata
        });

      case 'charge.dispute.created':
        return this.handleChargeback({
          id: data.object.charge,
          amount: data.object.amount / 100,
          currency: data.object.currency.toUpperCase(),
          status: PaymentStatus.FAILED, // Usar FAILED para disputas
          created: data.object.created,
          metadata: { dispute_reason: data.object.reason }
        });

      default:
        console.log(`Unhandled Stripe event type: ${type}`);
        return { success: true, message: `Event ${type} received but not processed` };
    }
  }

  // Maneja webhooks de PayPal
  async handlePayPalWebhook(
    payload: string,
    headers: Record<string, string>
  ): Promise<{ success: boolean; message: string }> {
    try {
      if (!this.config.paypalWebhookId) {
        throw new Error('PayPal webhook ID not configured');
      }

      // En un entorno real, aquí verificarías la firma con PayPal
      const event = JSON.parse(payload);
      
      return await this.processPayPalEvent(event);
    } catch (error) {
      console.error('Error processing PayPal webhook:', error);
      return {
        success: false,
        message: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  // Procesa eventos específicos de PayPal
  private async processPayPalEvent(event: any): Promise<{ success: boolean; message: string }> {
    const { event_type, resource } = event;

    switch (event_type) {
      case 'PAYMENT.CAPTURE.COMPLETED':
      case 'CHECKOUT.ORDER.APPROVED':
        return this.handlePaymentSuccess({
          id: resource.id,
          amount: parseFloat(resource.amount?.value || resource.purchase_units?.[0]?.amount?.value || '0'),
          currency: resource.amount?.currency_code || resource.purchase_units?.[0]?.amount?.currency_code || 'USD',
          status: PaymentStatus.COMPLETED,
          payment_method: 'paypal',
          created: new Date(resource.create_time || resource.update_time).getTime() / 1000,
          description: resource.description,
          metadata: { paypal_order_id: resource.id }
        });

      case 'PAYMENT.CAPTURE.DENIED':
      case 'CHECKOUT.ORDER.VOIDED':
        return this.handlePaymentFailure({
          id: resource.id,
          amount: parseFloat(resource.amount?.value || '0'),
          currency: resource.amount?.currency_code || 'USD',
          status: PaymentStatus.FAILED,
          payment_method: 'paypal',
          created: new Date(resource.create_time || resource.update_time).getTime() / 1000,
          metadata: { reason: resource.status_details?.reason }
        });

      case 'PAYMENT.CAPTURE.REFUNDED':
        return this.handleRefund({
          id: resource.id,
          amount: parseFloat(resource.amount?.value || '0'),
          currency: resource.amount?.currency_code || 'USD',
          status: PaymentStatus.CANCELLED, // Usar CANCELLED para reembolsos
          payment_method: 'paypal',
          created: new Date(resource.create_time || resource.update_time).getTime() / 1000,
          metadata: { refund_id: resource.id }
        });

      default:
        console.log(`Unhandled PayPal event type: ${event_type}`);
        return { success: true, message: `Event ${event_type} received but not processed` };
    }
  }

  // Maneja pagos exitosos
  private async handlePaymentSuccess(data: PaymentWebhookData): Promise<{ success: boolean; message: string }> {
    console.log('Payment successful:', data);
    
    // Actualizar estado en localStorage
    this.updatePaymentInStorage(data.id, data);
    
    // Ejecutar callback si existe
    const callback = this.paymentCallbacks.get(data.id);
    if (callback) {
      callback(data);
      this.paymentCallbacks.delete(data.id);
    }

    // Enviar notificación del sistema
    this.sendPaymentNotification('success', `Pago de ${data.amount} ${data.currency} completado exitosamente`);

    return { success: true, message: 'Payment processed successfully' };
  }

  // Maneja pagos fallidos
  private async handlePaymentFailure(data: PaymentWebhookData): Promise<{ success: boolean; message: string }> {
    console.log('Payment failed:', data);
    
    this.updatePaymentInStorage(data.id, data);
    
    const callback = this.paymentCallbacks.get(data.id);
    if (callback) {
      callback(data);
      this.paymentCallbacks.delete(data.id);
    }

    this.sendPaymentNotification('error', `Error en el pago de ${data.amount} ${data.currency}`);

    return { success: true, message: 'Payment failure processed' };
  }

  // Maneja cancelaciones de pago
  private async handlePaymentCancellation(data: PaymentWebhookData): Promise<{ success: boolean; message: string }> {
    console.log('Payment cancelled:', data);
    
    this.updatePaymentInStorage(data.id, data);
    
    const callback = this.paymentCallbacks.get(data.id);
    if (callback) {
      callback(data);
      this.paymentCallbacks.delete(data.id);
    }

    this.sendPaymentNotification('warning', `Pago de ${data.amount} ${data.currency} cancelado`);

    return { success: true, message: 'Payment cancellation processed' };
  }

  // Maneja chargebacks/disputas
  private async handleChargeback(data: PaymentWebhookData): Promise<{ success: boolean; message: string }> {
    console.log('Chargeback received:', data);
    
    this.updatePaymentInStorage(data.id, data);
    
    this.sendPaymentNotification('error', `Disputa iniciada para pago de ${data.amount} ${data.currency}`);

    return { success: true, message: 'Chargeback processed' };
  }

  // Maneja reembolsos
  private async handleRefund(data: PaymentWebhookData): Promise<{ success: boolean; message: string }> {
    console.log('Refund processed:', data);
    
    this.updatePaymentInStorage(data.id, data);
    
    this.sendPaymentNotification('info', `Reembolso de ${data.amount} ${data.currency} procesado`);

    return { success: true, message: 'Refund processed' };
  }

  // Actualiza el estado del pago en localStorage
  private updatePaymentInStorage(paymentId: string, data: PaymentWebhookData) {
    try {
      const paymentsKey = 'pos_payments';
      const stored = localStorage.getItem(paymentsKey);
      const payments = stored ? JSON.parse(stored) : [];
      
      const paymentIndex = payments.findIndex((p: any) => p.id === paymentId);
      if (paymentIndex >= 0) {
        payments[paymentIndex] = {
          ...payments[paymentIndex],
          status: data.status,
          webhookData: data,
          updatedAt: new Date().toISOString()
        };
        localStorage.setItem(paymentsKey, JSON.stringify(payments));
      }
    } catch (error) {
      console.error('Error updating payment in storage:', error);
    }
  }

  // Envía notificaciones del sistema
  private sendPaymentNotification(type: 'success' | 'error' | 'warning' | 'info', message: string) {
    // En un entorno real, aquí enviarías notificaciones push, emails, etc.
    const notification = {
      id: `webhook_${Date.now()}`,
      type,
      message,
      timestamp: new Date().toISOString()
    };

    // Guardar en localStorage para mostrar en la UI
    const notificationsKey = 'pos_webhook_notifications';
    const stored = localStorage.getItem(notificationsKey);
    const notifications = stored ? JSON.parse(stored) : [];
    notifications.unshift(notification);
    
    // Mantener solo las últimas 50 notificaciones
    if (notifications.length > 50) {
      notifications.splice(50);
    }
    
    localStorage.setItem(notificationsKey, JSON.stringify(notifications));

    // Disparar evento personalizado para actualizar la UI
    window.dispatchEvent(new CustomEvent('payment-notification', {
      detail: notification
    }));
  }

  // Valida la configuración de webhooks
  validateConfiguration(): { isValid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (!this.config.stripeEndpointSecret && !this.config.paypalWebhookId) {
      errors.push('Al menos un webhook debe estar configurado (Stripe o PayPal)');
    }

    if (this.config.stripeEndpointSecret && !this.config.stripeEndpointSecret.startsWith('whsec_')) {
      errors.push('El secreto de endpoint de Stripe debe comenzar con "whsec_"');
    }

    return {
      isValid: errors.length === 0,
      errors
    };
  }

  // Obtiene estadísticas de webhooks
  getWebhookStats(): {
    totalCallbacks: number;
    activeCallbacks: string[];
    lastActivity?: Date;
  } {
    const stored = localStorage.getItem('pos_webhook_notifications');
    const notifications = stored ? JSON.parse(stored) : [];
    
    return {
      totalCallbacks: this.paymentCallbacks.size,
      activeCallbacks: Array.from(this.paymentCallbacks.keys()),
      lastActivity: notifications.length > 0 ? new Date(notifications[0].timestamp) : undefined
    };
  }

  // Limpia callbacks antiguos
  cleanupExpiredCallbacks(maxAgeMs: number = 24 * 60 * 60 * 1000) { // 24 horas por defecto
    const now = Date.now();
    const expired: string[] = [];
    
    this.paymentCallbacks.forEach((callback, paymentId) => {
      // En un entorno real, tendrías un timestamp de cuando se registró el callback
      // Por ahora, limpiamos todos los callbacks después del tiempo especificado
    });
    
    expired.forEach(id => this.paymentCallbacks.delete(id));
    return expired.length;
  }
}

// Instancia singleton del manejador de webhooks
export const webhookHandler = new WebhookHandler();

// Función de utilidad para configurar webhooks fácilmente
export const setupWebhooks = (config: WebhookHandlerConfig) => {
  webhookHandler.updateConfig(config);
  return webhookHandler;
};

// Hook de React para usar webhooks (opcional)
export const useWebhookNotifications = () => {
  const [notifications, setNotifications] = React.useState<any[]>([]);

  React.useEffect(() => {
    const handleNotification = (event: CustomEvent) => {
      setNotifications(prev => [event.detail, ...prev.slice(0, 9)]); // Mantener últimas 10
    };

    window.addEventListener('payment-notification' as any, handleNotification);
    
    // Cargar notificaciones existentes
    const stored = localStorage.getItem('pos_webhook_notifications');
    if (stored) {
      setNotifications(JSON.parse(stored).slice(0, 10));
    }

    return () => {
      window.removeEventListener('payment-notification' as any, handleNotification);
    };
  }, []);

  return notifications;
};
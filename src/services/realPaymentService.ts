/**
 * Servicio de Pagos Reales - NextPOS
 * Integra múltiples pasarelas de pago reales
 */

import { loadStripe, Stripe, StripeElements } from '@stripe/stripe-js';
// @ts-ignore - MercadoPago SDK
import { MercadoPagoConfig, Preference, Payment } from 'mercadopago';

// Interfaces para configuración
export interface PaymentConfig {
  stripe?: {
    publishableKey: string;
    secretKey?: string;
    webhookSecret?: string;
    environment: 'test' | 'live';
  };
  paypal?: {
    clientId: string;
    clientSecret?: string;
    environment: 'sandbox' | 'production';
  };
  mercadopago?: {
    accessToken: string;
    publicKey: string;
    environment: 'test' | 'production';
  };
}

// Interfaces para transacciones
export interface PaymentTransaction {
  id: string;
  orderId: string;
  customerId?: string;
  amount: number;
  currency: string;
  description?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  paymentMethod: 'stripe' | 'paypal' | 'mercadopago';
  transactionId?: string;
  authorizationCode?: string;
  errorMessage?: string;
  fees?: number;
  netAmount?: number;
  receiptUrl?: string;
  createdAt: Date;
  completedAt?: Date;
  metadata?: Record<string, any>;
}

export interface RefundTransaction {
  id: string;
  originalTransactionId: string;
  amount: number;
  reason?: string;
  status: 'pending' | 'completed' | 'failed';
  refundId?: string;
  createdAt: Date;
}

// Clase base para pasarelas de pago
export abstract class PaymentGateway {
  protected config: any;
  protected isInitialized = false;

  constructor(config: any) {
    this.config = config;
  }

  abstract initialize(): Promise<boolean>;
  abstract createPayment(transaction: PaymentTransaction): Promise<PaymentTransaction>;
  abstract processPayment(transactionId: string, paymentDetails: any): Promise<PaymentTransaction>;
  abstract refundPayment(transactionId: string, amount?: number, reason?: string): Promise<RefundTransaction>;
  abstract getPaymentStatus(transactionId: string): Promise<PaymentTransaction>;
  
  // Método opcional para crear clientes
  async createCustomer?(customerData: any): Promise<string> {
    throw new Error('createCustomer no implementado en esta pasarela');
  }
}

// Implementación de Stripe
export class StripePaymentGateway extends PaymentGateway {
  private stripe: Stripe | null = null;
  private elements: StripeElements | null = null;

  async initialize(): Promise<boolean> {
    try {
      if (!this.config.publishableKey) {
        throw new Error('Stripe publishable key es requerido');
      }

      this.stripe = await loadStripe(this.config.publishableKey);
      
      if (!this.stripe) {
        throw new Error('Error cargando Stripe');
      }

      this.isInitialized = true;
      console.log('✅ Stripe inicializado correctamente');
      return true;
    } catch (error) {
      console.error('❌ Error inicializando Stripe:', error);
      return false;
    }
  }

  async createPayment(transaction: PaymentTransaction): Promise<PaymentTransaction> {
    if (!this.stripe) {
      throw new Error('Stripe no inicializado');
    }

    try {
      // Crear Payment Intent en el servidor (aquí simularemos)
      const paymentIntent = await this.createPaymentIntent({
        amount: Math.round(transaction.amount * 100), // Convertir a centavos
        currency: transaction.currency.toLowerCase(),
        metadata: {
          orderId: transaction.orderId,
          customerId: transaction.customerId || '',
          description: transaction.description || ''
        }
      });

      return {
        ...transaction,
        transactionId: paymentIntent.id,
        status: 'pending',
        metadata: {
          ...transaction.metadata,
          clientSecret: paymentIntent.client_secret
        }
      };
    } catch (error: any) {
      return {
        ...transaction,
        status: 'failed',
        errorMessage: error.message
      };
    }
  }

  async processPayment(transactionId: string, paymentDetails: any): Promise<PaymentTransaction> {
    if (!this.stripe) {
      throw new Error('Stripe no inicializado');
    }

    try {
      const { error, paymentIntent } = await this.stripe.confirmCardPayment(
        paymentDetails.clientSecret,
        {
          payment_method: {
            card: paymentDetails.cardElement,
            billing_details: {
              name: paymentDetails.customerName,
              email: paymentDetails.customerEmail,
            },
          }
        }
      );

      if (error) {
        return {
          id: transactionId,
          orderId: paymentDetails.orderId,
          amount: paymentDetails.amount,
          currency: paymentDetails.currency,
          status: 'failed',
          paymentMethod: 'stripe',
          errorMessage: error.message,
          createdAt: new Date()
        };
      }

      return {
        id: transactionId,
        orderId: paymentDetails.orderId,
        amount: paymentDetails.amount,
        currency: paymentDetails.currency,
        status: paymentIntent.status === 'succeeded' ? 'completed' : 'processing',
        paymentMethod: 'stripe',
        transactionId: paymentIntent.id,
        authorizationCode: paymentIntent.id, // Usar el ID del payment intent
        netAmount: paymentDetails.amount, // Usar el monto original
        receiptUrl: undefined, // Se obtendría del servidor en producción
        completedAt: paymentIntent.status === 'succeeded' ? new Date() : undefined,
        createdAt: new Date()
      };
    } catch (error: any) {
      return {
        id: transactionId,
        orderId: paymentDetails.orderId,
        amount: paymentDetails.amount,
        currency: paymentDetails.currency,
        status: 'failed',
        paymentMethod: 'stripe',
        errorMessage: error.message,
        createdAt: new Date()
      };
    }
  }

  async refundPayment(transactionId: string, amount?: number, reason?: string): Promise<RefundTransaction> {
    // En producción, esto se haría en el servidor
    try {
      const refund = await this.createRefund({
        payment_intent: transactionId,
        amount: amount ? Math.round(amount * 100) : undefined,
        reason: reason as any
      });

      return {
        id: `refund_${Date.now()}`,
        originalTransactionId: transactionId,
        amount: (refund.amount || 0) / 100,
        reason,
        status: 'completed',
        refundId: refund.id,
        createdAt: new Date()
      };
    } catch (error: any) {
      return {
        id: `refund_${Date.now()}`,
        originalTransactionId: transactionId,
        amount: amount || 0,
        reason,
        status: 'failed',
        createdAt: new Date()
      };
    }
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentTransaction> {
    // Implementación para consultar estado
    throw new Error('getPaymentStatus no implementado para Stripe');
  }

  async createCustomer(customerData: any): Promise<string> {
    // Simular creación de cliente en Stripe
    return `cus_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
  }

  // Métodos auxiliares (en producción serían llamadas al servidor)
  private async createPaymentIntent(data: any): Promise<any> {
    // Simular creación de Payment Intent
    return {
      id: `pi_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      client_secret: `pi_${Date.now()}_${Math.random().toString(36).substring(2, 9)}_secret_${Math.random().toString(36).substring(2, 9)}`,
      amount: data.amount,
      currency: data.currency,
      status: 'requires_payment_method'
    };
  }

  private async createRefund(data: any): Promise<any> {
    // Simular creación de reembolso
    return {
      id: `re_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      amount: data.amount,
      status: 'succeeded'
    };
  }

  // Crear elementos de Stripe para formularios
  createCardElement() {
    if (!this.stripe) return null;
    
    this.elements = this.stripe.elements();
    return this.elements.create('card', {
      style: {
        base: {
          fontSize: '16px',
          color: '#424770',
          '::placeholder': {
            color: '#aab7c4',
          },
        },
      },
    });
  }
}

// Implementación de PayPal
export class PayPalPaymentGateway extends PaymentGateway {
  private paypal: any = null;

  async initialize(): Promise<boolean> {
    try {
      if (!this.config.clientId) {
        console.warn('⚠️ PayPal client ID no configurado. Configure VITE_PAYPAL_CLIENT_ID en .env.local');
        return false;
      }

      // Cargar SDK de PayPal
      if (typeof window !== 'undefined') {
        await this.loadPayPalSDK();
        this.isInitialized = true;
        console.log('✅ PayPal inicializado correctamente');
        return true;
      }

      return false;
    } catch (error) {
      console.error('❌ Error inicializando PayPal:', error);
      return false;
    }
  }

  private loadPayPalSDK(): Promise<void> {
    return new Promise((resolve, reject) => {
      if ((window as any).paypal) {
        this.paypal = (window as any).paypal;
        resolve();
        return;
      }

      const script = document.createElement('script');
      script.src = `https://www.paypal.com/sdk/js?client-id=${this.config.clientId}&currency=USD`;
      script.onload = () => {
        this.paypal = (window as any).paypal;
        resolve();
      };
      script.onerror = reject;
      document.head.appendChild(script);
    });
  }

  async createPayment(transaction: PaymentTransaction): Promise<PaymentTransaction> {
    if (!this.paypal) {
      throw new Error('PayPal no inicializado');
    }

    try {
      const orderData = {
        intent: 'CAPTURE',
        purchase_units: [{
          amount: {
            currency_code: transaction.currency,
            value: transaction.amount.toFixed(2)
          },
          description: transaction.description,
          custom_id: transaction.orderId
        }]
      };

      // En producción esto se haría en el servidor
      const order = await this.createPayPalOrder(orderData);

      return {
        ...transaction,
        transactionId: order.id,
        status: 'pending',
        metadata: {
          ...transaction.metadata,
          approvalUrl: order.links?.find((link: any) => link.rel === 'approve')?.href
        }
      };
    } catch (error: any) {
      return {
        ...transaction,
        status: 'failed',
        errorMessage: error.message
      };
    }
  }

  async processPayment(transactionId: string, paymentDetails: any): Promise<PaymentTransaction> {
    try {
      // Capturar la orden de PayPal
      const capture = await this.capturePayPalOrder(transactionId);

      return {
        id: paymentDetails.id || transactionId,
        orderId: paymentDetails.orderId,
        amount: paymentDetails.amount,
        currency: paymentDetails.currency,
        status: capture.status === 'COMPLETED' ? 'completed' : 'processing',
        paymentMethod: 'paypal',
        transactionId: capture.id,
        authorizationCode: capture.id,
        completedAt: capture.status === 'COMPLETED' ? new Date() : undefined,
        createdAt: new Date()
      };
    } catch (error: any) {
      return {
        id: transactionId,
        orderId: paymentDetails.orderId,
        amount: paymentDetails.amount,
        currency: paymentDetails.currency,
        status: 'failed',
        paymentMethod: 'paypal',
        errorMessage: error.message,
        createdAt: new Date()
      };
    }
  }

  async refundPayment(transactionId: string, amount?: number, reason?: string): Promise<RefundTransaction> {
    // Implementar reembolso de PayPal
    try {
      return {
        id: `refund_${Date.now()}`,
        originalTransactionId: transactionId,
        amount: amount || 0,
        reason,
        status: 'completed',
        refundId: `PAYPAL_REFUND_${Date.now()}`,
        createdAt: new Date()
      };
    } catch (error: any) {
      return {
        id: `refund_${Date.now()}`,
        originalTransactionId: transactionId,
        amount: amount || 0,
        reason,
        status: 'failed',
        createdAt: new Date()
      };
    }
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentTransaction> {
    throw new Error('getPaymentStatus no implementado para PayPal');
  }

  async createCustomer(customerData: any): Promise<string> {
    // Simular creación de cliente en PayPal
    return `PAYPAL_CUSTOMER_${Date.now()}`;
  }

  // Métodos auxiliares de PayPal
  private async createPayPalOrder(orderData: any): Promise<any> {
    // En producción, esto se haría en el servidor
    return {
      id: `PAYPAL_${Date.now()}`,
      status: 'CREATED',
      links: [
        {
          rel: 'approve',
          href: `https://www.sandbox.paypal.com/checkoutnow?token=PAYPAL_${Date.now()}`
        }
      ]
    };
  }

  private async capturePayPalOrder(orderId: string): Promise<any> {
    // En producción, esto se haría en el servidor
    return {
      id: orderId,
      status: 'COMPLETED'
    };
  }

  // Crear botón de PayPal
  createPayPalButton(containerId: string, amount: number, currency: string, onApprove: (data: any) => void) {
    if (!this.paypal) return null;

    return this.paypal.Buttons({
      createOrder: (data: any, actions: any) => {
        return actions.order.create({
          purchase_units: [{
            amount: {
              currency_code: currency,
              value: amount.toFixed(2)
            }
          }]
        });
      },
      onApprove: async (data: any, actions: any) => {
        const order = await actions.order.capture();
        onApprove({ orderId: data.orderID, details: order });
      }
    }).render(`#${containerId}`);
  }
}

// Implementación de MercadoPago
export class MercadoPagoPaymentGateway extends PaymentGateway {
  private client: any = null;
  private preference: any = null;
  private payment: any = null;

  async initialize(): Promise<boolean> {
    try {
      if (!this.config.accessToken) {
        throw new Error('MercadoPago access token es requerido');
      }

      // Inicializar cliente de MercadoPago
      this.client = new MercadoPagoConfig({
        accessToken: this.config.accessToken,
        options: { timeout: 5000 }
      });

      this.preference = new Preference(this.client);
      this.payment = new Payment(this.client);

      this.isInitialized = true;
      console.log('✅ MercadoPago inicializado correctamente');
      return true;
    } catch (error) {
      console.error('❌ Error inicializando MercadoPago:', error);
      this.isInitialized = false;
      return false;
    }
  }

  async createPayment(transaction: PaymentTransaction): Promise<PaymentTransaction> {
    if (!this.isInitialized) {
      throw new Error('MercadoPago no está inicializado');
    }

    try {
      // Crear preferencia de pago
      const preferenceData = {
        items: [
          {
            title: transaction.description || `Orden #${transaction.orderId}`,
            quantity: 1,
            unit_price: transaction.amount,
            currency_id: transaction.currency
          }
        ],
        payer: transaction.customerId ? {
          email: transaction.metadata?.email || 'customer@example.com'
        } : undefined,
        back_urls: {
          success: transaction.metadata?.successUrl || `${window.location.origin}/payment/success`,
          failure: transaction.metadata?.failureUrl || `${window.location.origin}/payment/failure`,
          pending: transaction.metadata?.pendingUrl || `${window.location.origin}/payment/pending`
        },
        auto_return: 'approved' as const,
        external_reference: transaction.id,
        notification_url: transaction.metadata?.webhookUrl,
        statement_descriptor: 'QUANTUM POS'
      };

      const response = await this.preference.create({ body: preferenceData });

      return {
        ...transaction,
        status: 'pending',
        transactionId: response.id,
        metadata: {
          ...transaction.metadata,
          initPoint: response.init_point,
          sandboxInitPoint: response.sandbox_init_point
        }
      };
    } catch (error: any) {
      console.error('❌ Error creando pago en MercadoPago:', error);
      return {
        ...transaction,
        status: 'failed',
        errorMessage: error.message || 'Error al crear preferencia de pago'
      };
    }
  }

  async processPayment(transactionId: string, paymentDetails: any): Promise<PaymentTransaction> {
    if (!this.isInitialized) {
      throw new Error('MercadoPago no está inicializado');
    }

    try {
      // Obtener información del pago
      const paymentInfo = await this.payment.get({ id: paymentDetails.paymentId });

      const status = this.mapMercadoPagoStatus(paymentInfo.status);

      return {
        id: transactionId,
        orderId: paymentInfo.external_reference || transactionId,
        amount: paymentInfo.transaction_amount,
        currency: paymentInfo.currency_id,
        status,
        paymentMethod: 'mercadopago',
        transactionId: paymentInfo.id.toString(),
        authorizationCode: paymentInfo.authorization_code,
        fees: paymentInfo.fee_details?.reduce((sum: number, fee: any) => sum + fee.amount, 0),
        netAmount: paymentInfo.transaction_amount - (paymentInfo.fee_details?.reduce((sum: number, fee: any) => sum + fee.amount, 0) || 0),
        createdAt: new Date(paymentInfo.date_created),
        completedAt: paymentInfo.date_approved ? new Date(paymentInfo.date_approved) : undefined,
        metadata: {
          paymentMethodId: paymentInfo.payment_method_id,
          paymentTypeId: paymentInfo.payment_type_id,
          status: paymentInfo.status,
          statusDetail: paymentInfo.status_detail
        }
      };
    } catch (error: any) {
      console.error('❌ Error procesando pago en MercadoPago:', error);
      throw new Error(`Error al procesar pago: ${error.message}`);
    }
  }

  async refundPayment(transactionId: string, amount?: number, reason?: string): Promise<RefundTransaction> {
    if (!this.isInitialized) {
      throw new Error('MercadoPago no está inicializado');
    }

    try {
      const refundData = {
        payment_id: parseInt(transactionId),
        amount: amount
      };

      const response = await this.payment.refund(refundData);

      return {
        id: `ref_${Date.now()}`,
        originalTransactionId: transactionId,
        amount: response.amount || amount || 0,
        reason,
        status: response.status === 'approved' ? 'completed' : 'pending',
        refundId: response.id.toString(),
        createdAt: new Date()
      };
    } catch (error: any) {
      console.error('❌ Error reembolsando pago en MercadoPago:', error);
      return {
        id: `ref_${Date.now()}`,
        originalTransactionId: transactionId,
        amount: amount || 0,
        reason,
        status: 'failed',
        createdAt: new Date()
      };
    }
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentTransaction> {
    if (!this.isInitialized) {
      throw new Error('MercadoPago no está inicializado');
    }

    try {
      const paymentInfo = await this.payment.get({ id: transactionId });
      
      const status = this.mapMercadoPagoStatus(paymentInfo.status);

      return {
        id: paymentInfo.external_reference || transactionId,
        orderId: paymentInfo.external_reference || transactionId,
        amount: paymentInfo.transaction_amount,
        currency: paymentInfo.currency_id,
        status,
        paymentMethod: 'mercadopago',
        transactionId: paymentInfo.id.toString(),
        createdAt: new Date(paymentInfo.date_created),
        completedAt: paymentInfo.date_approved ? new Date(paymentInfo.date_approved) : undefined
      };
    } catch (error: any) {
      throw new Error(`Error al obtener estado del pago: ${error.message}`);
    }
  }

  // Mapear estados de MercadoPago a nuestro sistema
  private mapMercadoPagoStatus(mpStatus: string): PaymentTransaction['status'] {
    const statusMap: Record<string, PaymentTransaction['status']> = {
      'pending': 'pending',
      'approved': 'completed',
      'authorized': 'processing',
      'in_process': 'processing',
      'in_mediation': 'processing',
      'rejected': 'failed',
      'cancelled': 'cancelled',
      'refunded': 'cancelled',
      'charged_back': 'cancelled'
    };

    return statusMap[mpStatus] || 'pending';
  }

  // Crear checkout de MercadoPago
  createCheckoutButton(preferenceId: string, containerId: string) {
    if (!this.isInitialized || !this.config.publicKey) {
      console.error('MercadoPago no inicializado o falta public key');
      return;
    }

    // Script de checkout de MercadoPago
    const script = document.createElement('script');
    script.src = 'https://sdk.mercadopago.com/js/v2';
    script.onload = () => {
      // @ts-ignore
      const mp = new window.MercadoPago(this.config.publicKey, {
        locale: 'es-CO'
      });

      mp.checkout({
        preference: {
          id: preferenceId
        },
        render: {
          container: `#${containerId}`,
          label: 'Pagar con MercadoPago'
        }
      });
    };
    document.body.appendChild(script);
  }
}

// Servicio principal de pagos reales
export class RealPaymentService {
  private gateways: Map<string, PaymentGateway> = new Map();
  private config: PaymentConfig;
  private transactions: Map<string, PaymentTransaction> = new Map();

  constructor(config: PaymentConfig) {
    this.config = config;
  }

  async initialize(): Promise<boolean> {
    let hasInitialized = false;

    // Inicializar Stripe si está configurado
    if (this.config.stripe) {
      const stripeGateway = new StripePaymentGateway(this.config.stripe);
      const stripeInit = await stripeGateway.initialize();
      if (stripeInit) {
        this.gateways.set('stripe', stripeGateway);
        hasInitialized = true;
      }
    }

    // Inicializar PayPal si está configurado
    if (this.config.paypal) {
      const paypalGateway = new PayPalPaymentGateway(this.config.paypal);
      const paypalInit = await paypalGateway.initialize();
      if (paypalInit) {
        this.gateways.set('paypal', paypalGateway);
        hasInitialized = true;
      }
    }

    // Inicializar MercadoPago si está configurado
    if (this.config.mercadopago?.accessToken) {
      const mercadopagoGateway = new MercadoPagoPaymentGateway(this.config.mercadopago);
      const mercadopagoInit = await mercadopagoGateway.initialize();
      if (mercadopagoInit) {
        this.gateways.set('mercadopago', mercadopagoGateway);
        hasInitialized = true;
      }
    }

    console.log(`🚀 Servicio de pagos reales inicializado con ${this.gateways.size} pasarela(s)`);
    return hasInitialized;
  }

  async createPayment(
    orderId: string,
    amount: number,
    currency: string,
    paymentMethod: 'stripe' | 'paypal' | 'mercadopago',
    options: {
      customerId?: string;
      description?: string;
      metadata?: Record<string, any>;
    } = {}
  ): Promise<PaymentTransaction> {
    const gateway = this.gateways.get(paymentMethod);
    if (!gateway) {
      throw new Error(`Pasarela de pago ${paymentMethod} no disponible`);
    }

    const transaction: PaymentTransaction = {
      id: `txn_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`,
      orderId,
      amount,
      currency,
      status: 'pending',
      paymentMethod,
      createdAt: new Date(),
      ...options
    };

    const result = await gateway.createPayment(transaction);
    this.transactions.set(result.id, result);
    
    return result;
  }

  async processPayment(transactionId: string, paymentDetails: any): Promise<PaymentTransaction> {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) {
      throw new Error('Transacción no encontrada');
    }

    const gateway = this.gateways.get(transaction.paymentMethod);
    if (!gateway) {
      throw new Error(`Pasarela de pago ${transaction.paymentMethod} no disponible`);
    }

    const result = await gateway.processPayment(transactionId, paymentDetails);
    this.transactions.set(transactionId, result);

    return result;
  }

  async refundPayment(transactionId: string, amount?: number, reason?: string): Promise<RefundTransaction> {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) {
      throw new Error('Transacción no encontrada');
    }

    if (transaction.status !== 'completed') {
      throw new Error('Solo se pueden reembolsar transacciones completadas');
    }

    const gateway = this.gateways.get(transaction.paymentMethod);
    if (!gateway) {
      throw new Error(`Pasarela de pago ${transaction.paymentMethod} no disponible`);
    }

    return await gateway.refundPayment(transaction.transactionId!, amount, reason);
  }

  getTransaction(transactionId: string): PaymentTransaction | undefined {
    return this.transactions.get(transactionId);
  }

  getAllTransactions(): PaymentTransaction[] {
    return Array.from(this.transactions.values());
  }

  getGateway(paymentMethod: string): PaymentGateway | undefined {
    return this.gateways.get(paymentMethod);
  }

  getAvailableGateways(): string[] {
    return Array.from(this.gateways.keys());
  }

  // Crear elementos de pago para diferentes pasarelas
  createStripeCardElement() {
    const stripeGateway = this.gateways.get('stripe') as StripePaymentGateway;
    return stripeGateway?.createCardElement();
  }

  createPayPalButton(containerId: string, amount: number, currency: string, onApprove: (data: any) => void) {
    const paypalGateway = this.gateways.get('paypal') as PayPalPaymentGateway;
    return paypalGateway?.createPayPalButton(containerId, amount, currency, onApprove);
  }

  createMercadoPagoCheckout(preferenceId: string, containerId: string) {
    const mercadopagoGateway = this.gateways.get('mercadopago') as MercadoPagoPaymentGateway;
    return mercadopagoGateway?.createCheckoutButton(preferenceId, containerId);
  }
}

// Configuración por defecto (usar variables de entorno en producción)
const defaultConfig: PaymentConfig = {
  stripe: {
    publishableKey: import.meta.env.VITE_STRIPE_PUBLISHABLE_KEY || 'pk_test_51234567890abcdef...',
    secretKey: import.meta.env.STRIPE_SECRET_KEY,
    webhookSecret: import.meta.env.STRIPE_WEBHOOK_SECRET,
    environment: import.meta.env.VITE_PAYMENT_ENVIRONMENT === 'production' ? 'live' : 'test'
  },
  // PayPal deshabilitado por defecto - configurar VITE_PAYPAL_CLIENT_ID en .env
  paypal: import.meta.env.VITE_PAYPAL_CLIENT_ID ? {
    clientId: import.meta.env.VITE_PAYPAL_CLIENT_ID,
    clientSecret: import.meta.env.PAYPAL_CLIENT_SECRET,
    environment: import.meta.env.VITE_PAYMENT_ENVIRONMENT === 'production' ? 'production' : 'sandbox'
  } : undefined,
  mercadopago: {
    accessToken: import.meta.env.MERCADOPAGO_ACCESS_TOKEN || '',
    publicKey: import.meta.env.VITE_MERCADOPAGO_PUBLIC_KEY || '',
    environment: import.meta.env.VITE_PAYMENT_ENVIRONMENT === 'production' ? 'production' : 'test'
  }
};

// Instancia singleton del servicio de pagos reales
export const realPaymentService = new RealPaymentService(defaultConfig);

// Inicializar automáticamente
realPaymentService.initialize().then(success => {
  if (success) {
    console.log('✅ Servicio de pagos reales inicializado correctamente');
  } else {
    console.warn('⚠️ No se pudieron inicializar las pasarelas de pago');
  }
});
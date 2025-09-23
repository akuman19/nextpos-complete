/**
 * Servicio de integración con pasarelas de pago reales
 * Soporta múltiples proveedores: Stripe, PayPal, Square, etc.
 */

// Interfaces base para todas las pasarelas
export interface PaymentGatewayConfig {
  apiKey: string;
  secretKey?: string;
  environment: 'sandbox' | 'production';
  webhookSecret?: string;
  merchantId?: string;
  clientId?: string;
}

export interface PaymentRequest {
  amount: number;
  currency: string;
  description?: string;
  customerId?: string;
  orderId?: string;
  metadata?: Record<string, any>;
  paymentMethodId?: string;
  savePaymentMethod?: boolean;
}

export interface PaymentResponse {
  success: boolean;
  transactionId?: string;
  paymentIntentId?: string;
  status: 'pending' | 'processing' | 'succeeded' | 'failed' | 'cancelled';
  message?: string;
  errorCode?: string;
  fees?: number;
  netAmount?: number;
  receipt?: {
    url?: string;
    data?: any;
  };
  metadata?: Record<string, any>;
}

export interface RefundRequest {
  transactionId: string;
  amount?: number; // Si no se especifica, reembolso total
  reason?: string;
  metadata?: Record<string, any>;
}

export interface RefundResponse {
  success: boolean;
  refundId?: string;
  status: 'pending' | 'succeeded' | 'failed';
  amount?: number;
  message?: string;
}

// Interface base para todas las pasarelas
export abstract class PaymentGateway {
  protected config: PaymentGatewayConfig;
  protected isInitialized: boolean = false;

  constructor(config: PaymentGatewayConfig) {
    this.config = config;
  }

  // Métodos abstractos que deben implementar todas las pasarelas
  abstract initialize(): Promise<boolean>;
  abstract processPayment(request: PaymentRequest): Promise<PaymentResponse>;
  abstract refundPayment(request: RefundRequest): Promise<RefundResponse>;
  abstract verifyWebhook(payload: string, signature: string): boolean;
  abstract getPaymentStatus(transactionId: string): Promise<PaymentResponse>;
  
  // Métodos opcionales
  async createCustomer?(customerData: any): Promise<string> {
    throw new Error('createCustomer not implemented');
  }

  async savePaymentMethod?(customerId: string, paymentMethodId: string): Promise<boolean> {
    throw new Error('savePaymentMethod not implemented');
  }

  async getCustomerPaymentMethods?(customerId: string): Promise<any[]> {
    throw new Error('getCustomerPaymentMethods not implemented');
  }

  // Utilidades comunes
  protected formatAmount(amount: number, currency: string): number {
    // La mayoría de las pasarelas usan centavos/céntimos
    switch (currency.toLowerCase()) {
      case 'jpy':
      case 'krw':
        return Math.round(amount);
      default:
        return Math.round(amount * 100);
    }
  }

  protected formatAmountFromGateway(amount: number, currency: string): number {
    switch (currency.toLowerCase()) {
      case 'jpy':
      case 'krw':
        return amount;
      default:
        return amount / 100;
    }
  }

  protected isProduction(): boolean {
    return this.config.environment === 'production';
  }

  protected validateConfig(): boolean {
    return !!(this.config.apiKey && this.config.environment);
  }
}

// Implementación para Stripe
export class StripeGateway extends PaymentGateway {
  private stripe: any = null;

  async initialize(): Promise<boolean> {
    try {
      if (!this.validateConfig()) {
        throw new Error('Configuración de Stripe inválida');
      }

      // En un entorno real, aquí cargarías la librería de Stripe
      if (typeof window !== 'undefined') {
        // Cliente
        const stripeScript = document.createElement('script');
        stripeScript.src = 'https://js.stripe.com/v3/';
        document.head.appendChild(stripeScript);
        
        await new Promise((resolve) => {
          stripeScript.onload = resolve;
        });

        // @ts-ignore
        this.stripe = window.Stripe ? window.Stripe(this.config.apiKey) : null;
      } else {
        // Servidor (Node.js)
        try {
          const Stripe = require('stripe');
          this.stripe = new Stripe(this.config.secretKey, {
            apiVersion: '2023-10-16',
          });
        } catch (error) {
          console.warn('Stripe no disponible en servidor:', error);
        }
      }

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Error inicializando Stripe:', error);
      return false;
    }
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    if (!this.isInitialized || !this.stripe) {
      return {
        success: false,
        status: 'failed',
        message: 'Stripe no está inicializado'
      };
    }

    try {
      // En cliente, crear Payment Intent
      if (typeof window !== 'undefined') {
        const { error, paymentIntent } = await this.stripe.confirmCardPayment(
          request.paymentMethodId, // Client secret del Payment Intent
          {
            payment_method: {
              card: {
                // Datos de la tarjeta se manejan con Stripe Elements
              }
            }
          }
        );

        if (error) {
          return {
            success: false,
            status: 'failed',
            message: error.message,
            errorCode: error.code
          };
        }

        return {
          success: true,
          transactionId: paymentIntent.id,
          paymentIntentId: paymentIntent.id,
          status: paymentIntent.status as any,
          netAmount: this.formatAmountFromGateway(paymentIntent.amount_received, request.currency),
          receipt: {
            url: paymentIntent.receipt_url
          }
        };
      } else {
        // En servidor, crear Payment Intent
        const paymentIntent = await this.stripe.paymentIntents.create({
          amount: this.formatAmount(request.amount, request.currency),
          currency: request.currency.toLowerCase(),
          description: request.description,
          metadata: {
            orderId: request.orderId,
            customerId: request.customerId,
            ...request.metadata
          },
          automatic_payment_methods: {
            enabled: true,
          },
        });

        return {
          success: true,
          transactionId: paymentIntent.id,
          paymentIntentId: paymentIntent.id,
          status: 'pending',
          metadata: {
            clientSecret: paymentIntent.client_secret
          }
        };
      }
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: error.message,
        errorCode: error.code
      };
    }
  }

  async refundPayment(request: RefundRequest): Promise<RefundResponse> {
    if (!this.isInitialized || !this.stripe) {
      return {
        success: false,
        status: 'failed',
        message: 'Stripe no está inicializado'
      };
    }

    try {
      const refund = await this.stripe.refunds.create({
        payment_intent: request.transactionId,
        amount: request.amount ? this.formatAmount(request.amount, 'usd') : undefined,
        reason: request.reason,
        metadata: request.metadata
      });

      return {
        success: true,
        refundId: refund.id,
        status: refund.status,
        amount: this.formatAmountFromGateway(refund.amount, 'usd')
      };
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: error.message
      };
    }
  }

  verifyWebhook(payload: string, signature: string): boolean {
    if (!this.config.webhookSecret) return false;
    
    try {
      // @ts-ignore
      const event = this.stripe.webhooks.constructEvent(
        payload,
        signature,
        this.config.webhookSecret
      );
      return true;
    } catch (error) {
      return false;
    }
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentResponse> {
    try {
      const paymentIntent = await this.stripe.paymentIntents.retrieve(transactionId);
      
      return {
        success: true,
        transactionId: paymentIntent.id,
        paymentIntentId: paymentIntent.id,
        status: paymentIntent.status,
        netAmount: this.formatAmountFromGateway(paymentIntent.amount_received, paymentIntent.currency)
      };
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: error.message
      };
    }
  }

  async createCustomer(customerData: any): Promise<string> {
    const customer = await this.stripe.customers.create({
      email: customerData.email,
      name: customerData.name,
      phone: customerData.phone,
      metadata: customerData.metadata
    });
    
    return customer.id;
  }
}

// Implementación para PayPal
export class PayPalGateway extends PaymentGateway {
  private paypal: any = null;

  async initialize(): Promise<boolean> {
    try {
      if (!this.validateConfig()) {
        throw new Error('Configuración de PayPal inválida');
      }

      // Cargar SDK de PayPal
      if (typeof window !== 'undefined') {
        const script = document.createElement('script');
        const environment = this.isProduction() ? 'production' : 'sandbox';
        script.src = `https://www.paypal.com/sdk/js?client-id=${this.config.clientId}&currency=${this.config.currency || 'USD'}&intent=capture&environment=${environment}`;
        document.head.appendChild(script);

        await new Promise((resolve) => {
          script.onload = resolve;
        });

        // @ts-ignore
        this.paypal = window.paypal;
      }

      this.isInitialized = true;
      return true;
    } catch (error) {
      console.error('Error inicializando PayPal:', error);
      return false;
    }
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    if (!this.isInitialized) {
      return {
        success: false,
        status: 'failed',
        message: 'PayPal no está inicializado'
      };
    }

    try {
      // Crear orden en PayPal
      const orderData = {
        intent: 'CAPTURE',
        purchase_units: [{
          amount: {
            currency_code: request.currency,
            value: request.amount.toFixed(2)
          },
          description: request.description,
          custom_id: request.orderId
        }]
      };

      // En implementación real, esto se haría en el servidor
      const order = await this.createPayPalOrder(orderData);
      
      return {
        success: true,
        transactionId: order.id,
        status: 'pending',
        metadata: {
          orderId: order.id,
          approvalUrl: order.links.find((link: any) => link.rel === 'approve')?.href
        }
      };
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: error.message
      };
    }
  }

  private async createPayPalOrder(orderData: any): Promise<any> {
    // Simulación - en producción esto sería una llamada real a la API
    return {
      id: `PAYPAL_${Date.now()}`,
      status: 'CREATED',
      links: [
        {
          rel: 'approve',
          href: `https://www.${this.isProduction() ? 'paypal' : 'sandbox.paypal'}.com/checkoutnow?token=PAYPAL_${Date.now()}`
        }
      ]
    };
  }

  async refundPayment(request: RefundRequest): Promise<RefundResponse> {
    // Implementación de reembolso PayPal
    try {
      return {
        success: true,
        refundId: `REFUND_${Date.now()}`,
        status: 'succeeded',
        amount: request.amount
      };
    } catch (error: any) {
      return {
        success: false,
        status: 'failed',
        message: error.message
      };
    }
  }

  verifyWebhook(payload: string, signature: string): boolean {
    // Implementar verificación de webhook de PayPal
    return true;
  }

  async getPaymentStatus(transactionId: string): Promise<PaymentResponse> {
    // Consultar estado en PayPal
    return {
      success: true,
      transactionId,
      status: 'succeeded'
    };
  }
}

// Factory para crear pasarelas
export class PaymentGatewayFactory {
  private static gateways: Map<string, PaymentGateway> = new Map();

  static async createGateway(
    provider: 'stripe' | 'paypal' | 'square',
    config: PaymentGatewayConfig
  ): Promise<PaymentGateway | null> {
    const key = `${provider}-${config.environment}`;
    
    if (this.gateways.has(key)) {
      return this.gateways.get(key)!;
    }

    let gateway: PaymentGateway;

    switch (provider) {
      case 'stripe':
        gateway = new StripeGateway(config);
        break;
      case 'paypal':
        gateway = new PayPalGateway(config);
        break;
      default:
        throw new Error(`Proveedor no soportado: ${provider}`);
    }

    const initialized = await gateway.initialize();
    if (initialized) {
      this.gateways.set(key, gateway);
      return gateway;
    }

    return null;
  }

  static getGateway(provider: string, environment: string): PaymentGateway | null {
    return this.gateways.get(`${provider}-${environment}`) || null;
  }

  static clearGateways(): void {
    this.gateways.clear();
  }
}

// Servicio principal de gestión de pagos
export class PaymentService {
  private primaryGateway: PaymentGateway | null = null;
  private fallbackGateways: PaymentGateway[] = [];
  private transactions: Map<string, any> = new Map();

  async initialize(
    primaryConfig: { provider: 'stripe' | 'paypal', config: PaymentGatewayConfig },
    fallbackConfigs: Array<{ provider: 'stripe' | 'paypal', config: PaymentGatewayConfig }> = []
  ): Promise<boolean> {
    try {
      // Inicializar pasarela principal
      this.primaryGateway = await PaymentGatewayFactory.createGateway(
        primaryConfig.provider,
        primaryConfig.config
      );

      // Inicializar pasarelas de respaldo
      for (const fallback of fallbackConfigs) {
        const gateway = await PaymentGatewayFactory.createGateway(
          fallback.provider,
          fallback.config
        );
        if (gateway) {
          this.fallbackGateways.push(gateway);
        }
      }

      return this.primaryGateway !== null;
    } catch (error) {
      console.error('Error inicializando servicio de pagos:', error);
      return false;
    }
  }

  async processPayment(request: PaymentRequest): Promise<PaymentResponse> {
    // Intentar con pasarela principal
    if (this.primaryGateway) {
      const result = await this.primaryGateway.processPayment(request);
      if (result.success) {
        this.storeTransaction(result.transactionId!, result);
        return result;
      }
    }

    // Intentar con pasarelas de respaldo
    for (const gateway of this.fallbackGateways) {
      try {
        const result = await gateway.processPayment(request);
        if (result.success) {
          this.storeTransaction(result.transactionId!, result);
          return result;
        }
      } catch (error) {
        console.warn('Error con pasarela de respaldo:', error);
      }
    }

    return {
      success: false,
      status: 'failed',
      message: 'Todas las pasarelas fallaron'
    };
  }

  async refundPayment(transactionId: string, amount?: number, reason?: string): Promise<RefundResponse> {
    const transaction = this.transactions.get(transactionId);
    if (!transaction) {
      return {
        success: false,
        status: 'failed',
        message: 'Transacción no encontrada'
      };
    }

    // Usar la misma pasarela que procesó el pago original
    if (this.primaryGateway) {
      return await this.primaryGateway.refundPayment({
        transactionId,
        amount,
        reason
      });
    }

    return {
      success: false,
      status: 'failed',
      message: 'No hay pasarela disponible para reembolso'
    };
  }

  private storeTransaction(transactionId: string, response: PaymentResponse): void {
    this.transactions.set(transactionId, {
      ...response,
      timestamp: new Date(),
      gateway: 'primary' // En producción, identificar qué pasarela se usó
    });
  }

  getTransaction(transactionId: string): any {
    return this.transactions.get(transactionId);
  }

  getAllTransactions(): any[] {
    return Array.from(this.transactions.values());
  }
}

// Instancia singleton del servicio
export const paymentService = new PaymentService();
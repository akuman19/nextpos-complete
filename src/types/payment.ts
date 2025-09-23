// Tipos para el sistema de pagos múltiples

export type PaymentMethodType = 'cash' | 'card' | 'qr' | 'transfer' | 'credit';

export interface PaymentMethod {
  id: string;
  name: string;
  type: PaymentMethodType;
  icon: React.ReactNode;
  enabled: boolean;
  fee: number; // Porcentaje de comisión (0.03 = 3%)
  description?: string;
  processingTime?: number; // En minutos
  requiresApproval?: boolean;
  maxAmount?: number;
  minAmount?: number;
}

export interface PaymentSplit {
  id: string;
  paymentMethodId: string;
  amount: number;
  currency: string;
  reference?: string;
  authorizationCode?: string;
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'cancelled';
  processedAt?: Date;
  details?: {
    cardLast4?: string;
    cardType?: string;
    qrCode?: string;
    transferBank?: string;
    transferReference?: string;
    cashReceived?: number;
    change?: number;
  };
}

export interface MixedPayment {
  id: string;
  totalAmount: number;
  currency: string;
  splits: PaymentSplit[];
  status: 'pending' | 'processing' | 'completed' | 'failed' | 'partial';
  createdAt: Date;
  completedAt?: Date;
  customerId?: string;
  orderId?: string;
  notes?: string;
}

export interface CreditAccount {
  id: string;
  customerId: string;
  customerName: string;
  creditLimit: number;
  currentBalance: number;
  availableCredit: number;
  dueDate?: Date;
  interestRate?: number; // Porcentaje anual
  status: 'active' | 'suspended' | 'closed';
  createdAt: Date;
  lastTransactionAt?: Date;
}

export interface CreditTransaction {
  id: string;
  accountId: string;
  type: 'charge' | 'payment' | 'adjustment' | 'interest';
  amount: number;
  balance: number;
  description: string;
  orderId?: string;
  paymentId?: string;
  dueDate?: Date;
  createdAt: Date;
  createdBy: string;
}

export interface PaymentProvider {
  id: string;
  name: string;
  type: PaymentMethodType;
  apiUrl?: string;
  credentials?: {
    apiKey?: string;
    secretKey?: string;
    merchantId?: string;
  };
  isActive: boolean;
  configuration?: Record<string, any>;
}

export interface PaymentConfiguration {
  providers: PaymentProvider[];
  methods: PaymentMethod[];
  allowMixedPayments: boolean;
  allowCredits: boolean;
  maxSplits: number;
  defaultCurrency: string;
  taxIncluded: boolean;
  autoCalculateFees: boolean;
  requireCustomerForCredit: boolean;
}

export interface PaymentValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}

export interface PaymentResult {
  success: boolean;
  payment?: MixedPayment;
  error?: string;
  transactionId?: string;
  receipt?: PaymentReceipt;
}

export interface PaymentReceipt {
  id: string;
  paymentId: string;
  receiptNumber: string;
  customerInfo?: {
    name: string;
    email?: string;
    phone?: string;
    taxId?: string;
  };
  items: {
    name: string;
    quantity: number;
    unitPrice: number;
    total: number;
    tax?: number;
  }[];
  subtotal: number;
  taxes: number;
  discounts: number;
  total: number;
  payments: {
    method: string;
    amount: number;
    reference?: string;
  }[];
  generatedAt: Date;
  cashier?: string;
  terminal?: string;
  notes?: string;
}

// Eventos del sistema de pagos
export interface PaymentEvent {
  id: string;
  type: 'payment_started' | 'payment_split_completed' | 'payment_completed' | 'payment_failed' | 'credit_charged' | 'credit_payment';
  paymentId: string;
  data: any;
  timestamp: Date;
}

// Hook para manejar pagos
export interface UsePaymentOptions {
  onPaymentStart?: (payment: MixedPayment) => void;
  onPaymentComplete?: (payment: MixedPayment) => void;
  onPaymentFailed?: (payment: MixedPayment, error: string) => void;
  onSplitComplete?: (split: PaymentSplit) => void;
}

// Enums para mejor tipado
export enum PaymentStatus {
  PENDING = 'pending',
  PROCESSING = 'processing',
  COMPLETED = 'completed',
  FAILED = 'failed',
  CANCELLED = 'cancelled',
  PARTIAL = 'partial'
}

export enum CreditAccountStatus {
  ACTIVE = 'active',
  SUSPENDED = 'suspended',
  CLOSED = 'closed'
}

export enum TransactionType {
  CHARGE = 'charge',
  PAYMENT = 'payment',
  ADJUSTMENT = 'adjustment',
  INTEREST = 'interest'
}
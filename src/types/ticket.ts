// Tipos para el sistema de tickets de ventas múltiples

export interface CartItem {
  id: string;
  name: string;
  sku: string;
  price: number;
  quantity: number;
  stock: number;
  category: string;
  taxable: boolean;
  discount: number;
  image?: string;
}

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
}

export interface Ticket {
  id: string;
  number: number;
  cart: CartItem[];
  customer: Customer | null;
  notes: string;
  globalDiscount: number;
  discountType: 'percentage' | 'fixed';
  createdAt: Date;
  updatedAt: Date;
  quickSale: boolean;
}

export interface TicketState {
  tickets: Ticket[];
  activeTicketId: string;
  nextTicketNumber: number;
}

export interface TicketActions {
  createTicket: (quickSale?: boolean) => void;
  deleteTicket: (ticketId: string) => void;
  switchTicket: (ticketId: string) => void;
  updateTicket: (ticketId: string, updates: Partial<Omit<Ticket, 'id' | 'number' | 'createdAt'>>) => void;
  clearTicketCart: (ticketId: string) => void;
  getActiveTicket: () => Ticket | null;
  getTicketCount: () => number;
}

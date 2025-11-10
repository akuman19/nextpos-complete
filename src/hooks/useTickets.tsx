import { useState, useCallback, useEffect } from 'react';
import { Ticket, TicketState, TicketActions, CartItem, Customer } from '../types/ticket';

const STORAGE_KEY = 'quantum-pos-tickets';
const MAX_TICKETS = 9; // Máximo 9 tickets para usar Ctrl+1-9

export function useTickets(): TicketState & TicketActions {
  // Cargar tickets desde localStorage
  const loadTicketsFromStorage = (): TicketState => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        // Convertir strings de fecha a objetos Date
        parsed.tickets = parsed.tickets.map((ticket: any) => ({
          ...ticket,
          createdAt: new Date(ticket.createdAt),
          updatedAt: new Date(ticket.updatedAt)
        }));
        return parsed;
      }
    } catch (error) {
      console.error('Error cargando tickets desde localStorage:', error);
    }

    // Estado inicial: un ticket vacío
    const initialTicket: Ticket = {
      id: `ticket-${Date.now()}`,
      number: 1,
      cart: [],
      customer: null,
      notes: '',
      globalDiscount: 0,
      discountType: 'percentage',
      createdAt: new Date(),
      updatedAt: new Date(),
      quickSale: false
    };

    return {
      tickets: [initialTicket],
      activeTicketId: initialTicket.id,
      nextTicketNumber: 2
    };
  };

  const [state, setState] = useState<TicketState>(loadTicketsFromStorage);

  // Guardar tickets en localStorage cuando cambien
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.error('Error guardando tickets en localStorage:', error);
    }
  }, [state]);

  // Crear nuevo ticket
  const createTicket = useCallback((quickSale: boolean = false) => {
    if (state.tickets.length >= MAX_TICKETS) {
      console.warn(`Máximo ${MAX_TICKETS} tickets permitidos`);
      return;
    }

    const newTicket: Ticket = {
      id: `ticket-${Date.now()}`,
      number: state.nextTicketNumber,
      cart: [],
      customer: null,
      notes: '',
      globalDiscount: 0,
      discountType: 'percentage',
      createdAt: new Date(),
      updatedAt: new Date(),
      quickSale
    };

    setState(prev => ({
      tickets: [...prev.tickets, newTicket],
      activeTicketId: newTicket.id,
      nextTicketNumber: prev.nextTicketNumber + 1
    }));
  }, [state.tickets.length, state.nextTicketNumber]);

  // Eliminar ticket
  const deleteTicket = useCallback((ticketId: string) => {
    setState(prev => {
      const filteredTickets = prev.tickets.filter(t => t.id !== ticketId);
      
      // Si no quedan tickets, crear uno nuevo
      if (filteredTickets.length === 0) {
        const newTicket: Ticket = {
          id: `ticket-${Date.now()}`,
          number: prev.nextTicketNumber,
          cart: [],
          customer: null,
          notes: '',
          globalDiscount: 0,
          discountType: 'percentage',
          createdAt: new Date(),
          updatedAt: new Date(),
          quickSale: false
        };

        return {
          tickets: [newTicket],
          activeTicketId: newTicket.id,
          nextTicketNumber: prev.nextTicketNumber + 1
        };
      }

      // Si se eliminó el ticket activo, cambiar al primero
      const newActiveId = ticketId === prev.activeTicketId 
        ? filteredTickets[0].id 
        : prev.activeTicketId;

      return {
        ...prev,
        tickets: filteredTickets,
        activeTicketId: newActiveId
      };
    });
  }, []);

  // Cambiar ticket activo
  const switchTicket = useCallback((ticketId: string) => {
    setState(prev => {
      const ticketExists = prev.tickets.some(t => t.id === ticketId);
      if (!ticketExists) {
        console.warn(`Ticket ${ticketId} no existe`);
        return prev;
      }

      return {
        ...prev,
        activeTicketId: ticketId
      };
    });
  }, []);

  // Actualizar ticket
  const updateTicket = useCallback((
    ticketId: string, 
    updates: Partial<Omit<Ticket, 'id' | 'number' | 'createdAt'>>
  ) => {
    setState(prev => ({
      ...prev,
      tickets: prev.tickets.map(ticket => 
        ticket.id === ticketId 
          ? { 
              ...ticket, 
              ...updates, 
              updatedAt: new Date() 
            }
          : ticket
      )
    }));
  }, []);

  // Limpiar carrito de un ticket
  const clearTicketCart = useCallback((ticketId: string) => {
    setState(prev => ({
      ...prev,
      tickets: prev.tickets.map(ticket =>
        ticket.id === ticketId
          ? {
              ...ticket,
              cart: [],
              customer: null,
              notes: '',
              globalDiscount: 0,
              updatedAt: new Date()
            }
          : ticket
      )
    }));
  }, []);

  // Obtener ticket activo
  const getActiveTicket = useCallback((): Ticket | null => {
    return state.tickets.find(t => t.id === state.activeTicketId) || null;
  }, [state.tickets, state.activeTicketId]);

  // Obtener cantidad de tickets
  const getTicketCount = useCallback((): number => {
    return state.tickets.length;
  }, [state.tickets.length]);

  return {
    ...state,
    createTicket,
    deleteTicket,
    switchTicket,
    updateTicket,
    clearTicketCart,
    getActiveTicket,
    getTicketCount
  };
}

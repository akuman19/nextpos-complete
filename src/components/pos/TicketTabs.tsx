import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { X, Plus, ShoppingCart, Clock } from 'lucide-react';
import { Ticket } from '@/types/ticket';
import { cn } from '@/lib/utils';
import { useSwipeGesture } from '@/hooks/useSwipeGesture';

interface TicketTabsProps {
  tickets: Ticket[];
  activeTicketId: string;
  onSwitchTicket: (ticketId: string) => void;
  onCreateTicket: () => void;
  onDeleteTicket: (ticketId: string) => void;
  maxTickets?: number;
}

export function TicketTabs({
  tickets,
  activeTicketId,
  onSwitchTicket,
  onCreateTicket,
  onDeleteTicket,
  maxTickets = 9
}: TicketTabsProps) {
  
  // Gestos swipe para cambiar entre tickets
  const swipeRef = useSwipeGesture<HTMLDivElement>({
    onSwipeLeft: () => {
      // Swipe izquierda = siguiente ticket
      const currentIndex = tickets.findIndex(t => t.id === activeTicketId);
      if (currentIndex < tickets.length - 1) {
        onSwitchTicket(tickets[currentIndex + 1].id);
      }
    },
    onSwipeRight: () => {
      // Swipe derecha = ticket anterior
      const currentIndex = tickets.findIndex(t => t.id === activeTicketId);
      if (currentIndex > 0) {
        onSwitchTicket(tickets[currentIndex - 1].id);
      }
    },
    threshold: 80,
    velocityThreshold: 0.4,
    preventDefault: false
  });
  
  const getTicketItemCount = (ticket: Ticket) => {
    return ticket.cart.reduce((sum, item) => sum + item.quantity, 0);
  };

  const getTicketTotal = (ticket: Ticket) => {
    return ticket.cart.reduce((sum, item) => sum + (item.price * item.quantity - item.discount), 0);
  };

  const formatTime = (date: Date) => {
    const now = new Date();
    const diff = Math.floor((now.getTime() - new Date(date).getTime()) / 1000 / 60);
    
    if (diff < 1) return 'Ahora';
    if (diff < 60) return `${diff}m`;
    return `${Math.floor(diff / 60)}h ${diff % 60}m`;
  };

  return (
    <div className="border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
      <div 
        ref={swipeRef}
        className="flex items-center gap-2 p-2 overflow-x-auto"
      >
        {tickets.map((ticket, index) => {
          const isActive = ticket.id === activeTicketId;
          const itemCount = getTicketItemCount(ticket);
          const total = getTicketTotal(ticket);
          const timeElapsed = formatTime(ticket.createdAt);

          return (
            <Card
              key={ticket.id}
              className={cn(
                "relative flex-shrink-0 cursor-pointer transition-all hover:shadow-md",
                isActive ? "ring-2 ring-primary shadow-lg" : "hover:ring-1 hover:ring-primary/50"
              )}
              onClick={() => onSwitchTicket(ticket.id)}
            >
              <div className="p-3 min-w-[180px]">
                {/* Header del ticket */}
                <div className="flex items-center justify-between mb-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={isActive ? "default" : "secondary"} className="font-mono">
                      Ticket #{ticket.number}
                    </Badge>
                    {ticket.quickSale && (
                      <Badge variant="outline" className="text-xs">
                        Rápida
                      </Badge>
                    )}
                  </div>
                  
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-6 w-6 -mr-1 hover:bg-destructive/10 hover:text-destructive"
                    onClick={(e) => {
                      e.stopPropagation();
                      e.preventDefault();
                      onDeleteTicket(ticket.id);
                    }}
                    title="Cerrar ticket"
                  >
                    <X className="h-3 w-3" />
                  </Button>
                </div>

                {/* Info del ticket */}
                <div className="space-y-1 text-xs">
                  {ticket.customer ? (
                    <div className="flex items-center gap-1 text-muted-foreground">
                      <span className="font-medium truncate">{ticket.customer.name}</span>
                    </div>
                  ) : (
                    <div className="text-muted-foreground/60 italic">Sin cliente</div>
                  )}
                  
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-1">
                      <ShoppingCart className="h-3 w-3" />
                      <span>{itemCount} items</span>
                    </div>
                    <span className="font-semibold">${total.toFixed(2)}</span>
                  </div>

                  <div className="flex items-center gap-1 text-muted-foreground/60">
                    <Clock className="h-3 w-3" />
                    <span>{timeElapsed}</span>
                  </div>
                </div>

                {/* Indicador de atajo de teclado */}
                {index < 9 && (
                  <div className="absolute top-1 right-1">
                    <Badge variant="outline" className="h-5 text-[10px] px-1">
                      Ctrl+{index + 1}
                    </Badge>
                  </div>
                )}
              </div>
            </Card>
          );
        })}

        {/* Botón para nuevo ticket */}
        {tickets.length < maxTickets && (
          <Card className="flex-shrink-0 cursor-pointer hover:ring-2 hover:ring-primary/50 transition-all">
            <Button
              variant="ghost"
              className="h-full min-w-[120px] p-3"
              onClick={onCreateTicket}
            >
              <div className="flex flex-col items-center gap-2">
                <Plus className="h-5 w-5" />
                <span className="text-xs">Nuevo Ticket</span>
                <Badge variant="outline" className="text-[10px]">Ctrl+T</Badge>
              </div>
            </Button>
          </Card>
        )}
      </div>

      {/* Indicador de tickets activos */}
      <div className="px-4 py-1 text-xs text-muted-foreground border-t border-border/50">
        {tickets.length} / {maxTickets} tickets activos
        {tickets.length >= maxTickets && (
          <span className="ml-2 text-destructive font-medium">
            • Máximo alcanzado
          </span>
        )}
      </div>
    </div>
  );
}

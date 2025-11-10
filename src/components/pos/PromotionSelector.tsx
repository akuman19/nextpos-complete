import React, { useState, useEffect, useMemo } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Separator } from '../ui/separator';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from '../ui/dialog';
import { ScrollArea } from '../ui/scroll-area';
import { Alert, AlertDescription } from '../ui/alert';
import { Checkbox } from '../ui/checkbox';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { useToast } from '@/hooks/use-toast';
import { useCountryConfig } from '@/hooks/useCountryConfig';
import promotionsService, { 
  type Promotion as ServicePromotion, 
  type AppliedPromotion as ServiceAppliedPromotion,
  type CartItem as ServiceCartItem,
  type Customer as ServiceCustomer
} from '@/services/promotionsService';
import {
  Tag,
  Percent,
  Gift,
  DollarSign,
  Clock,
  Users,
  Package,
  Zap,
  CheckCircle,
  AlertTriangle,
  Info,
  Star,
  ShoppingCart,
  Calculator,
  X,
  Plus,
  Minus
} from 'lucide-react';

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  categoryId: string;
  sku: string;
  discount: number;
  taxable: boolean;
  notes?: string;
}

interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  type?: 'individual' | 'business' | 'vip' | 'premium' | 'regular';
}

interface Promotion {
  id: string;
  name: string;
  description: string;
  type: 'percentage' | 'fixed_amount' | 'buy_x_get_y' | 'combo' | 'time_based' | 'customer_based';
  status: 'active' | 'inactive' | 'scheduled' | 'expired';
  priority: number;
  startDate: Date;
  endDate: Date;
  conditions: PromotionConditions;
  discountValue: number;
  applicableProducts: string[];
  applicableCustomers: string[];
  usageLimit?: number;
  usageCount: number;
  combinable: boolean;
  autoApply: boolean;
  requireCode: boolean;
  promoCode?: string;
  minimumPurchase?: number;
  maximumDiscount?: number;
  buyXGetY?: BuyXGetYConfig;
  combo?: ComboConfig;
}

interface PromotionConditions {
  minimumItems?: number;
  minimumAmount?: number;
  specificDays?: string[];
  specificHours?: { start: string; end: string }[];
  customerTypes?: string[];
  paymentMethods?: string[];
}

interface BuyXGetYConfig {
  buyQuantity: number;
  getQuantity: number;
  sameProduct: boolean;
  getProducts?: string[];
  maxApplications?: number;
}

interface ComboConfig {
  products: { productId: string; quantity: number; required: boolean }[];
  comboPrice: number;
  allowSubstitution: boolean;
}

interface AppliedPromotion extends Promotion {
  discountAmount: number;
  affectedItems: string[];
  canApply: boolean;
  reason?: string;
}

interface PromotionSelectorProps {
  cart: CartItem[];
  customer?: Customer | null;
  subtotal: number;
  onPromotionsApplied: (appliedPromotions: AppliedPromotion[]) => void;
  isOpen: boolean;
  onClose: () => void;
}

// Nota: Las promociones ahora se obtienen del servicio promotionsService

export default function PromotionSelector({
  cart,
  customer,
  subtotal,
  onPromotionsApplied,
  isOpen,
  onClose
}: PromotionSelectorProps) {
  const [selectedPromotions, setSelectedPromotions] = useState<string[]>([]);
  const [promoCode, setPromoCode] = useState("");
  const [showCodeInput, setShowCodeInput] = useState(false);
  const { toast } = useToast();
  const { formatPrice } = useCountryConfig();

  // Calcular promociones aplicables usando el servicio
  const applicablePromotions = useMemo(() => {
    // Convertir cart y customer al formato esperado por el servicio
    const serviceCart: ServiceCartItem[] = cart.map(item => ({
      id: item.id,
      name: item.name,
      price: item.price,
      quantity: item.quantity,
      categoryId: item.categoryId,
      sku: item.sku,
      discount: item.discount,
      taxable: item.taxable
    }));

    const serviceCustomer: ServiceCustomer | undefined = customer ? {
      id: customer.id,
      name: customer.name,
      email: customer.email,
      phone: customer.phone,
      type: customer.type as 'individual' | 'business' | 'vip' | 'premium' | 'regular'
    } : undefined;

    return promotionsService.evaluateApplicablePromotions(
      serviceCart,
      serviceCustomer,
      subtotal,
      promoCode
    );
  }, [cart, customer, subtotal, promoCode]);

  // Las funciones de cálculo ahora están en el servicio promotionsService

  // Manejar selección de promociones
  const handlePromotionToggle = (promotionId: string, checked: boolean) => {
    setSelectedPromotions(prev => {
      if (checked) {
        const promotion = applicablePromotions.find(p => p.id === promotionId);
        if (promotion && !promotion.combinable) {
          // Si no es combinable, reemplazar todas las selecciones
          return [promotionId];
        }
        return [...prev, promotionId];
      } else {
        return prev.filter(id => id !== promotionId);
      }
    });
  };

  // Calcular totales con promociones seleccionadas
  const selectedPromotionData = applicablePromotions.filter(p => selectedPromotions.includes(p.id));
  const totalDiscount = selectedPromotionData.reduce((sum, promo) => sum + promo.discountAmount, 0);
  const finalSubtotal = Math.max(0, subtotal - totalDiscount);

  // Aplicar promociones
  const handleApplyPromotions = () => {
    // Aplicar promociones en el servicio (actualiza contadores)
    promotionsService.applyPromotions(selectedPromotionData);
    
    // Notificar al componente padre
    onPromotionsApplied(selectedPromotionData);
    
    toast({
      title: "Promociones aplicadas",
      description: `${selectedPromotionData.length} promoción(es) aplicada(s) • Descuento: ${formatPrice(totalDiscount)}`,
    });
    onClose();
  };

  // Auto-aplicar promociones automáticas al abrir
  useEffect(() => {
    if (isOpen) {
      const autoPromotions = applicablePromotions
        .filter(p => p.autoApply && p.canApply && !p.requireCode)
        .map(p => p.id);
      setSelectedPromotions(autoPromotions);
    }
  }, [isOpen, applicablePromotions]);

  const getPromotionIcon = (type: string) => {
    switch (type) {
      case 'percentage': return Percent;
      case 'fixed_amount': return DollarSign;
      case 'buy_x_get_y': return Gift;
      case 'combo': return Package;
      case 'time_based': return Clock;
      case 'customer_based': return Users;
      default: return Tag;
    }
  };

  const getPromotionColor = (type: string) => {
    switch (type) {
      case 'percentage': return 'text-blue-600';
      case 'fixed_amount': return 'text-green-600';
      case 'buy_x_get_y': return 'text-purple-600';
      case 'combo': return 'text-orange-600';
      case 'time_based': return 'text-red-600';
      case 'customer_based': return 'text-indigo-600';
      default: return 'text-gray-600';
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="max-w-4xl max-h-[90vh] overflow-hidden">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Zap className="w-5 h-5 text-yellow-500" />
            Promociones Disponibles
          </DialogTitle>
          <DialogDescription>
            Selecciona las promociones que deseas aplicar a esta venta
          </DialogDescription>
        </DialogHeader>

        <div className="flex flex-col space-y-4 overflow-hidden">
          {/* Resumen de la venta */}
          <Card className="glass">
            <CardContent className="p-4">
              <div className="grid grid-cols-3 gap-4 text-sm">
                <div>
                  <span className="text-muted-foreground">Items:</span>
                  <span className="ml-2 font-medium">{cart.reduce((sum, item) => sum + item.quantity, 0)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Subtotal:</span>
                  <span className="ml-2 font-medium">{formatPrice(subtotal)}</span>
                </div>
                <div>
                  <span className="text-muted-foreground">Cliente:</span>
                  <span className="ml-2 font-medium">{customer?.name || 'Sin cliente'}</span>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Input para código promocional */}
          <div className="flex items-center space-x-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setShowCodeInput(!showCodeInput)}
              className="glass"
            >
              <Tag className="w-4 h-4 mr-2" />
              {showCodeInput ? 'Ocultar' : 'Tengo un código'}
            </Button>
            {showCodeInput && (
              <div className="flex-1 flex space-x-2">
                <Input
                  placeholder="Ingresa el código promocional"
                  value={promoCode}
                  onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                  className="glass"
                />
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    // Verificar código usando el servicio
                    const codePromo = promotionsService.validatePromotionCode(promoCode);
                    if (codePromo) {
                      toast({
                        title: "Código válido",
                        description: `Promoción "${codePromo.name}" desbloqueada`,
                      });
                    } else {
                      toast({
                        title: "Código inválido",
                        description: "El código ingresado no es válido o ha expirado",
                        variant: "destructive"
                      });
                    }
                  }}
                >
                  Validar
                </Button>
              </div>
            )}
          </div>

          {/* Lista de promociones */}
          <ScrollArea className="flex-1 max-h-96">
            <div className="space-y-3 pr-4">
              {applicablePromotions.length === 0 ? (
                <Alert>
                  <Info className="h-4 w-4" />
                  <AlertDescription>
                    No hay promociones disponibles para esta venta.
                  </AlertDescription>
                </Alert>
              ) : (
                applicablePromotions.map((promo) => {
                  const Icon = getPromotionIcon(promo.type);
                  const isSelected = selectedPromotions.includes(promo.id);
                  
                  return (
                    <Card key={promo.id} className={`glass transition-all duration-200 ${
                      isSelected ? 'ring-2 ring-blue-500 bg-blue-50/50' : ''
                    } ${!promo.canApply ? 'opacity-60' : 'hover:shadow-md'}`}>
                      <CardContent className="p-4">
                        <div className="flex items-start space-x-3">
                          <Checkbox
                            id={promo.id}
                            checked={isSelected}
                            onCheckedChange={(checked) => handlePromotionToggle(promo.id, checked as boolean)}
                            disabled={!promo.canApply}
                            className="mt-1"
                          />
                          
                          <div className="flex-1 space-y-2">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center space-x-2">
                                <Icon className={`w-5 h-5 ${getPromotionColor(promo.type)}`} />
                                <h3 className="font-semibold">{promo.name}</h3>
                                {promo.autoApply && (
                                  <Badge variant="secondary" className="text-xs">
                                    Auto
                                  </Badge>
                                )}
                                {promo.priority <= 2 && (
                                  <Badge variant="default" className="text-xs">
                                    <Star className="w-3 h-3 mr-1" />
                                    Prioridad
                                  </Badge>
                                )}
                              </div>
                              
                              <div className="text-right">
                                <div className="font-bold text-green-600">
                                  -{formatPrice(promo.discountAmount)}
                                </div>
                                <div className="text-xs text-muted-foreground">
                                  {promo.type === 'percentage' ? `${promo.discountValue}%` :
                                   promo.type === 'fixed_amount' ? `$${promo.discountValue}` :
                                   promo.type === 'buy_x_get_y' ? `${promo.buyXGetY?.buyQuantity}x${promo.buyXGetY?.getQuantity}` :
                                   'Especial'}
                                </div>
                              </div>
                            </div>
                            
                            <p className="text-sm text-muted-foreground">
                              {promo.description}
                            </p>
                            
                            {!promo.canApply && promo.reason && (
                              <Alert className="border-orange-200 bg-orange-50">
                                <AlertTriangle className="h-4 w-4 text-orange-600" />
                                <AlertDescription className="text-orange-800">
                                  {promo.reason}
                                </AlertDescription>
                              </Alert>
                            )}
                            
                            {promo.canApply && promo.affectedItems.length > 0 && promo.affectedItems.length < cart.length && (
                              <div className="text-xs text-blue-600">
                                Aplica a {promo.affectedItems.length} producto(s) específico(s)
                              </div>
                            )}
                            
                            {/* Detalles específicos por tipo */}
                            {promo.type === 'buy_x_get_y' && promo.buyXGetY && (
                              <div className="text-xs text-green-600">
                                Lleva {promo.buyXGetY.buyQuantity}, paga {promo.buyXGetY.buyQuantity - promo.buyXGetY.getQuantity}
                              </div>
                            )}
                            
                            {promo.type === 'time_based' && promo.conditions.specificHours && (
                              <div className="text-xs text-purple-600">
                                Válida de {promo.conditions.specificHours[0].start} a {promo.conditions.specificHours[0].end}
                              </div>
                            )}
                            
                            {promo.minimumPurchase && (
                              <div className="text-xs text-gray-600">
                                Compra mínima: {formatPrice(promo.minimumPurchase)}
                              </div>
                            )}
                            
                            {promo.maximumDiscount && (
                              <div className="text-xs text-gray-600">
                                Descuento máximo: {formatPrice(promo.maximumDiscount)}
                              </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  );
                })
              )}
            </div>
          </ScrollArea>

          {/* Resumen de descuentos */}
          {selectedPromotionData.length > 0 && (
            <Card className="glass border-green-200 bg-green-50">
              <CardContent className="p-4">
                <div className="space-y-2">
                  <div className="flex items-center justify-between font-medium">
                    <span className="text-green-800">Promociones seleccionadas:</span>
                    <span className="text-green-800">{selectedPromotionData.length}</span>
                  </div>
                  
                  {selectedPromotionData.map(promo => (
                    <div key={promo.id} className="flex items-center justify-between text-sm">
                      <span className="text-green-700">• {promo.name}</span>
                      <span className="text-green-700 font-medium">-{formatPrice(promo.discountAmount)}</span>
                    </div>
                  ))}
                  
                  <Separator className="bg-green-300" />
                  
                  <div className="flex items-center justify-between text-lg font-bold">
                    <span className="text-green-800">Descuento total:</span>
                    <span className="text-green-800">-{formatPrice(totalDiscount)}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-muted-foreground">Subtotal original:</span>
                    <span className="text-muted-foreground">{formatPrice(subtotal)}</span>
                  </div>
                  
                  <div className="flex items-center justify-between text-lg font-bold">
                    <span>Nuevo subtotal:</span>
                    <span className="text-blue-600">{formatPrice(finalSubtotal)}</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Botones de acción */}
          <div className="flex space-x-2 pt-2">
            <Button variant="outline" onClick={onClose} className="flex-1 glass">
              <X className="w-4 h-4 mr-2" />
              Cancelar
            </Button>
            <Button 
              onClick={handleApplyPromotions} 
              className="flex-1 gradient-primary"
              disabled={selectedPromotionData.length === 0}
            >
              <CheckCircle className="w-4 h-4 mr-2" />
              Aplicar Promociones ({selectedPromotionData.length})
            </Button>
          </div>

          {/* Advertencias */}
          {selectedPromotionData.some(p => !p.combinable) && selectedPromotionData.length > 1 && (
            <Alert className="border-yellow-200 bg-yellow-50">
              <AlertTriangle className="h-4 w-4 text-yellow-600" />
              <AlertDescription className="text-yellow-800">
                Algunas promociones seleccionadas no son combinables. Se aplicará la de mayor beneficio.
              </AlertDescription>
            </Alert>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
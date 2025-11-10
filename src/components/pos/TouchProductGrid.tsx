import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Package, AlertCircle, TrendingUp, Plus } from 'lucide-react';
import { type Product } from '@/types/inventory';
import { cn } from '@/lib/utils';

interface TouchProductGridProps {
  products: Product[];
  onProductSelect: (product: Product) => void;
  columns?: 2 | 3 | 4;
  showStock?: boolean;
  showPrice?: boolean;
  showImage?: boolean;
  formatPrice?: (price: number) => string;
  className?: string;
}

export function TouchProductGrid({
  products,
  onProductSelect,
  columns = 3,
  showStock = true,
  showPrice = true,
  showImage = true,
  formatPrice = (price) => `$${price.toFixed(2)}`,
  className
}: TouchProductGridProps) {

  const handleProductClick = (product: Product) => {
    // Feedback háptico
    if ('vibrate' in navigator) {
      navigator.vibrate(15);
    }

    onProductSelect(product);
  };

  const getStockStatus = (product: Product): 'ok' | 'low' | 'out' => {
    if (product.stock <= 0) return 'out';
    if (product.stock <= product.minStock) return 'low';
    return 'ok';
  };

  const getStockColor = (status: 'ok' | 'low' | 'out') => {
    switch (status) {
      case 'ok': return 'text-green-600 bg-green-50 border-green-200';
      case 'low': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'out': return 'text-red-600 bg-red-50 border-red-200';
    }
  };

  return (
    <div 
      className={cn(
        "grid gap-4 auto-rows-fr",
        columns === 2 && "grid-cols-2",
        columns === 3 && "grid-cols-3",
        columns === 4 && "grid-cols-4",
        className
      )}
    >
      {products.map((product) => {
        const stockStatus = getStockStatus(product);
        const isOutOfStock = stockStatus === 'out';

        return (
          <Card
            key={product.id}
            className={cn(
              "group cursor-pointer transition-all duration-200",
              "hover:shadow-xl hover:scale-[1.02] active:scale-[0.98]",
              "glass touch-manipulation select-none",
              isOutOfStock && "opacity-60 cursor-not-allowed"
            )}
            onClick={() => !isOutOfStock && handleProductClick(product)}
          >
            <CardContent className="p-4 flex flex-col h-full">
              {/* Imagen del producto */}
              {showImage && (
                <div className="relative mb-3 aspect-square rounded-lg overflow-hidden bg-muted">
                  {product.images && product.images.length > 0 ? (
                    <img
                      src={product.images[0]}
                      alt={product.name}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center">
                      <Package className="h-12 w-12 text-muted-foreground/30" />
                    </div>
                  )}
                  
                  {/* Badge de stock en la imagen */}
                  {showStock && stockStatus !== 'ok' && (
                    <div className="absolute top-2 right-2">
                      <Badge 
                        variant="destructive" 
                        className={cn(
                          "text-xs font-semibold",
                          getStockColor(stockStatus)
                        )}
                      >
                        {stockStatus === 'out' ? 'Agotado' : 'Poco Stock'}
                      </Badge>
                    </div>
                  )}
                </div>
              )}

              {/* Información del producto */}
              <div className="flex-1 flex flex-col justify-between">
                <div>
                  {/* Nombre del producto */}
                  <h3 className="font-semibold text-base leading-tight line-clamp-2 mb-1">
                    {product.name}
                  </h3>
                  
                  {/* SKU */}
                  <p className="text-xs text-muted-foreground font-mono mb-2">
                    {product.sku}
                  </p>
                </div>

                {/* Footer con precio y stock */}
                <div className="space-y-2">
                  {/* Precio */}
                  {showPrice && (
                    <div className="flex items-baseline justify-between">
                      <span className="text-2xl font-bold text-primary">
                        {formatPrice(product.price)}
                      </span>
                    </div>
                  )}

                  {/* Stock */}
                  {showStock && (
                    <div className={cn(
                      "flex items-center justify-between text-sm p-2 rounded border",
                      getStockColor(stockStatus)
                    )}>
                      <div className="flex items-center gap-1">
                        {stockStatus === 'out' ? (
                          <AlertCircle className="h-4 w-4" />
                        ) : (
                          <Package className="h-4 w-4" />
                        )}
                        <span className="font-medium">Stock:</span>
                      </div>
                      <span className="font-bold">{product.stock}</span>
                    </div>
                  )}

                  {/* Botón de agregar */}
                  <Button
                    size="lg"
                    variant={isOutOfStock ? "ghost" : "default"}
                    disabled={isOutOfStock}
                    className={cn(
                      "w-full h-12 text-base font-semibold",
                      "transition-all duration-200",
                      !isOutOfStock && "bg-gradient-to-r from-primary to-primary/80",
                      !isOutOfStock && "hover:shadow-lg active:scale-95"
                    )}
                    onClick={(e) => {
                      e.stopPropagation();
                      if (!isOutOfStock) handleProductClick(product);
                    }}
                  >
                    {isOutOfStock ? (
                      <>
                        <AlertCircle className="h-5 w-5 mr-2" />
                        Sin Stock
                      </>
                    ) : (
                      <>
                        <Plus className="h-5 w-5 mr-2" />
                        Agregar
                      </>
                    )}
                  </Button>
                </div>
              </div>

              {/* Indicador de producto destacado */}
              {product.isFeatured && (
                <div className="absolute top-2 left-2">
                  <Badge className="bg-amber-500 hover:bg-amber-600">
                    <TrendingUp className="h-3 w-3 mr-1" />
                    Destacado
                  </Badge>
                </div>
              )}
            </CardContent>
          </Card>
        );
      })}
    </div>
  );
}

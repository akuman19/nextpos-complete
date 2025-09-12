import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import {
  Search,
  Scan,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Smartphone,
  ShoppingCart,
  Calculator,
} from "lucide-react";

interface CartItem {
  id: string;
  name: string;
  price: number;
  quantity: number;
  category: string;
}

interface Product {
  id: string;
  name: string;
  price: number;
  category: string;
  stock: number;
  image?: string;
}

const mockProducts: Product[] = [
  { id: "1", name: "Café Americano", price: 4.50, category: "Bebidas", stock: 50 },
  { id: "2", name: "Croissant", price: 3.00, category: "Panadería", stock: 25 },
  { id: "3", name: "Sandwich Club", price: 7.50, category: "Comida", stock: 15 },
  { id: "4", name: "Jugo Natural", price: 3.50, category: "Bebidas", stock: 30 },
  { id: "5", name: "Ensalada César", price: 8.90, category: "Comida", stock: 12 },
  { id: "6", name: "Muffin Chocolate", price: 2.80, category: "Panadería", stock: 20 },
];

const categories = ["Todos", "Bebidas", "Comida", "Panadería"];

export function SalesModule() {
  const [cart, setCart] = useState<CartItem[]>([]);
  const [selectedCategory, setSelectedCategory] = useState("Todos");
  const [searchQuery, setSearchQuery] = useState("");

  const addToCart = (product: Product) => {
    const existingItem = cart.find(item => item.id === product.id);
    
    if (existingItem) {
      setCart(cart.map(item =>
        item.id === product.id
          ? { ...item, quantity: item.quantity + 1 }
          : item
      ));
    } else {
      setCart([...cart, {
        id: product.id,
        name: product.name,
        price: product.price,
        quantity: 1,
        category: product.category,
      }]);
    }
  };

  const updateQuantity = (id: string, newQuantity: number) => {
    if (newQuantity === 0) {
      setCart(cart.filter(item => item.id !== id));
    } else {
      setCart(cart.map(item =>
        item.id === id ? { ...item, quantity: newQuantity } : item
      ));
    }
  };

  const removeFromCart = (id: string) => {
    setCart(cart.filter(item => item.id !== id));
  };

  const clearCart = () => {
    setCart([]);
  };

  const filteredProducts = mockProducts.filter(product => {
    const matchesCategory = selectedCategory === "Todos" || product.category === selectedCategory;
    const matchesSearch = product.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const subtotal = cart.reduce((sum, item) => sum + (item.price * item.quantity), 0);
  const tax = subtotal * 0.16; // 16% IVA
  const total = subtotal + tax;

  return (
    <div className="flex h-screen p-6 space-x-6 animate-slide-up">
      {/* Products Section */}
      <div className="flex-1 space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold tracking-tight">Punto de Venta</h1>
          <div className="flex items-center space-x-2">
            <Button variant="outline" className="glass">
              <Scan className="w-4 h-4 mr-2" />
              Escanear
            </Button>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="flex space-x-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Buscar productos..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 glass"
            />
          </div>
          <div className="flex space-x-2">
            {categories.map((category) => (
              <Button
                key={category}
                variant={selectedCategory === category ? "default" : "outline"}
                onClick={() => setSelectedCategory(category)}
                className={selectedCategory === category ? "gradient-primary" : "glass"}
              >
                {category}
              </Button>
            ))}
          </div>
        </div>

        {/* Products Grid */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4">
          {filteredProducts.map((product) => (
            <Card 
              key={product.id} 
              className="glass hover:shadow-elevated transition-all duration-300 cursor-pointer hover:scale-105"
              onClick={() => addToCart(product)}
            >
              <CardContent className="p-4">
                <div className="aspect-square bg-gradient-card rounded-lg mb-3 flex items-center justify-center">
                  <span className="text-2xl">🍽️</span>
                </div>
                <h3 className="font-semibold text-sm mb-1">{product.name}</h3>
                <p className="text-xs text-muted-foreground mb-2">{product.category}</p>
                <div className="flex items-center justify-between">
                  <span className="font-bold text-pos-primary">${product.price}</span>
                  <Badge variant={product.stock > 10 ? "default" : "destructive"} className="text-xs">
                    Stock: {product.stock}
                  </Badge>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </div>

      {/* Cart Section */}
      <div className="w-96 space-y-6">
        {/* Cart Header */}
        <Card className="glass">
          <CardHeader>
            <CardTitle className="flex items-center">
              <ShoppingCart className="w-5 h-5 mr-2" />
              Carrito de Compras
            </CardTitle>
            <CardDescription>
              {cart.length} {cart.length === 1 ? 'producto' : 'productos'} en el carrito
            </CardDescription>
          </CardHeader>
        </Card>

        {/* Cart Items */}
        <Card className="glass flex-1">
          <CardContent className="p-0">
            <div className="max-h-96 overflow-y-auto">
              {cart.length === 0 ? (
                <div className="p-6 text-center text-muted-foreground">
                  <ShoppingCart className="w-12 h-12 mx-auto mb-4 opacity-50" />
                  <p>Carrito vacío</p>
                  <p className="text-sm">Añade productos para comenzar</p>
                </div>
              ) : (
                <div className="space-y-2 p-4">
                  {cart.map((item) => (
                    <div key={item.id} className="flex items-center justify-between p-3 rounded-lg hover:bg-accent/50 transition-colors">
                      <div className="flex-1">
                        <h4 className="font-medium text-sm">{item.name}</h4>
                        <p className="text-xs text-muted-foreground">${item.price} c/u</p>
                      </div>
                      <div className="flex items-center space-x-2">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.id, item.quantity - 1)}
                        >
                          <Minus className="h-3 w-3" />
                        </Button>
                        <span className="w-8 text-center font-medium">{item.quantity}</span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8"
                          onClick={() => updateQuantity(item.id, item.quantity + 1)}
                        >
                          <Plus className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-pos-danger"
                          onClick={() => removeFromCart(item.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </CardContent>
        </Card>

        {/* Cart Summary */}
        {cart.length > 0 && (
          <Card className="glass">
            <CardContent className="p-6 space-y-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span>Subtotal:</span>
                  <span>${subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span>IVA (16%):</span>
                  <span>${tax.toFixed(2)}</span>
                </div>
                <Separator />
                <div className="flex justify-between font-bold text-lg">
                  <span>Total:</span>
                  <span className="text-pos-primary">${total.toFixed(2)}</span>
                </div>
              </div>

              <div className="space-y-2">
                <Button className="w-full gradient-primary">
                  <CreditCard className="w-4 h-4 mr-2" />
                  Tarjeta
                </Button>
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" className="glass">
                    <Banknote className="w-4 h-4 mr-2" />
                    Efectivo
                  </Button>
                  <Button variant="outline" className="glass">
                    <Smartphone className="w-4 h-4 mr-2" />
                    Digital
                  </Button>
                </div>
                <Button variant="outline" className="w-full" onClick={clearCart}>
                  <Trash2 className="w-4 h-4 mr-2" />
                  Limpiar Carrito
                </Button>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
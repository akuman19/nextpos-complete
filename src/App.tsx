import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { SalesModule } from "./components/pos/SalesModule";
import { POSLayout } from "./components/pos/POSLayout";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<Index />} />
          <Route 
            path="/ventas" 
            element={
              <POSLayout>
                <SalesModule />
              </POSLayout>
            } 
          />
          <Route 
            path="/productos" 
            element={
              <POSLayout>
                <div className="p-6">
                  <h1 className="text-3xl font-bold">Gestión de Productos</h1>
                  <p className="text-muted-foreground mt-2">Próximamente...</p>
                </div>
              </POSLayout>
            } 
          />
          <Route 
            path="/clientes" 
            element={
              <POSLayout>
                <div className="p-6">
                  <h1 className="text-3xl font-bold">Gestión de Clientes</h1>
                  <p className="text-muted-foreground mt-2">Próximamente...</p>
                </div>
              </POSLayout>
            } 
          />
          <Route 
            path="/pagos" 
            element={
              <POSLayout>
                <div className="p-6">
                  <h1 className="text-3xl font-bold">Gestión de Pagos</h1>
                  <p className="text-muted-foreground mt-2">Próximamente...</p>
                </div>
              </POSLayout>
            } 
          />
          <Route 
            path="/reportes" 
            element={
              <POSLayout>
                <div className="p-6">
                  <h1 className="text-3xl font-bold">Reportes y Analytics</h1>
                  <p className="text-muted-foreground mt-2">Próximamente...</p>
                </div>
              </POSLayout>
            } 
          />
          <Route 
            path="/facturas" 
            element={
              <POSLayout>
                <div className="p-6">
                  <h1 className="text-3xl font-bold">Facturación</h1>
                  <p className="text-muted-foreground mt-2">Próximamente...</p>
                </div>
              </POSLayout>
            } 
          />
          <Route 
            path="/configuracion" 
            element={
              <POSLayout>
                <div className="p-6">
                  <h1 className="text-3xl font-bold">Configuración</h1>
                  <p className="text-muted-foreground mt-2">Próximamente...</p>
                </div>
              </POSLayout>
            } 
          />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;

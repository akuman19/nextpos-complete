/**
 * NextPOS - Sistema de Punto de Venta Completo
 * © 2025 Mauricio Vargas. Todos los derechos reservados.
 * Desarrollado por Mauricio Vargas
 */

import { lazy, Suspense } from "react";
import { Toaster } from "./components/ui/toaster";
import { Toaster as Sonner } from "./components/ui/sonner";
import { TooltipProvider } from "./components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { POSLayout } from "./components/pos/POSLayout";
import { ThemeProvider } from "./components/theme-provider";
import { ElectronSetupWrapper } from "./components/pos/ElectronSetupWrapper";
import { CashSessionProvider } from "./contexts/CashSessionContext";
import { initializeAuditSystem } from "./utils/auditInitializer";
import { setupGlobalAuditInterceptors } from "./hooks/useAuditIntegration";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { logger } from "./utils/logger";
import { useErrorNotification } from "./hooks/useErrorNotification";
import { LoadingFallback } from "./utils/lazyLoad";

// Componentes críticos - cargar inmediatamente
import { Dashboard } from "./components/pos/Dashboard";

// Lazy loading para módulos grandes - cargar solo cuando se necesiten
const SalesModule = lazy(() => import("./components/pos/SalesModule").then(m => ({ default: m.SalesModule })));
const ProductsModule = lazy(() => import("./components/pos/ProductsModule").then(m => ({ default: m.ProductsModule })));
const CustomersModule = lazy(() => import("./components/pos/CustomersModule").then(m => ({ default: m.CustomersModule })));
const SuppliersModule = lazy(() => import("./components/pos/SuppliersModule"));
const PromotionsModule = lazy(() => import("./components/pos/PromotionsModule"));
const CreditsModule = lazy(() => import("./components/pos/CreditsModule"));
const CashRegisterModule = lazy(() => import("./components/pos/CashRegisterModule"));
const PaymentsModule = lazy(() => import("./components/pos/PaymentsModule").then(m => ({ default: m.PaymentsModule })));
const ReportsModule = lazy(() => import("./components/pos/ReportsModule").then(m => ({ default: m.ReportsModule })));
const InvoicesModule = lazy(() => import("./components/pos/InvoicesModule").then(m => ({ default: m.InvoicesModule })));
const AuditModule = lazy(() => import("./components/pos/AuditModule"));
const HardwareModule = lazy(() => import("./components/pos/HardwareModule"));
const ConfigurationModule = lazy(() => import("./components/pos/ConfigurationModule"));
const BarcodeModule = lazy(() => import("./components/pos/BarcodeModule"));
const ReceptionModule = lazy(() => import("./components/pos/ReceptionModule"));
const PaymentSystemDemo = lazy(() => import("./components/pos/PaymentSystemDemo").then(m => ({ default: m.PaymentSystemDemo })));
const RealPaymentModule = lazy(() => import("./components/pos/RealPaymentModule").then(m => ({ default: m.RealPaymentModule })));
const WebhookManagementModule = lazy(() => import("./components/pos/WebhookManagementModule"));
const PrinterConfigurationModule = lazy(() => import("./components/pos/PrinterConfigurationModule").then(m => ({ default: m.PrinterConfigurationModule })));
const ReceiptTemplateEditor = lazy(() => import("./components/pos/ReceiptTemplateEditor").then(m => ({ default: m.ReceiptTemplateEditor })));
const UserProfileModule = lazy(() => import("./components/pos/UserProfileModule").then(m => ({ default: m.UserProfileModule })));
const UsersModule = lazy(() => import("./components/pos/UsersModule"));
const MaintenanceModule = lazy(() => import("./components/pos/MaintenanceModule"));
const HelpModule = lazy(() => import("./components/pos/HelpModule"));

// Exponer logger globalmente para uso en EventBus
if (typeof window !== 'undefined') {
  (window as any).__logger = logger;
}

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      refetchOnWindowFocus: false,
      onError: (error) => {
        logger.error('Error en query de React Query', error as Error, 'ReactQuery');
      }
    },
    mutations: {
      onError: (error) => {
        logger.error('Error en mutation de React Query', error as Error, 'ReactQuery');
      }
    }
  }
});

// Inicializar sistema de auditoría al cargar la aplicación
if (typeof window !== 'undefined') {
  setupGlobalAuditInterceptors();
  setTimeout(() => {
    initializeAuditSystem();
  }, 1000);
}

const AppContent = () => {
  // Inicializar notificaciones de errores
  useErrorNotification();

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <CashSessionProvider>
          <ElectronSetupWrapper>
            <TooltipProvider>
              <Toaster />
              <Sonner />
              <HashRouter>
              <Routes>
          <Route path="/" element={<Index />} />
          <Route 
            path="/ventas" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando módulo de ventas..." />}>
                  <SalesModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/productos" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando productos..." />}>
                  <ProductsModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/clientes" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando clientes..." />}>
                  <CustomersModule />
                </Suspense>
              </POSLayout>
            } 
          />

          <Route 
            path="/pagos" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando pagos..." />}>
                  <PaymentsModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/reportes" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando reportes..." />}>
                  <ReportsModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/facturas" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando facturas..." />}>
                  <InvoicesModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/configuracion" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando configuración..." />}>
                  <div className="p-6">
                    <ConfigurationModule />
                  </div>
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/proveedores" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando proveedores..." />}>
                  <SuppliersModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/creditos" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando créditos..." />}>
                  <CreditsModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/caja" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando caja..." />}>
                  <CashRegisterModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/auditoria" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando auditoría..." />}>
                  <AuditModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/hardware" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando hardware..." />}>
                  <HardwareModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/webhooks" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando webhooks..." />}>
                  <div className="p-6">
                    <WebhookManagementModule />
                  </div>
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/promociones" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando promociones..." />}>
                  <PromotionsModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/escaner" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando escáner..." />}>
                  <div className="p-6">
                    <BarcodeModule mode="general" />
                  </div>
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/recepcion" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando recepción..." />}>
                  <div className="p-6">
                    <ReceptionModule />
                  </div>
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/demo-pagos" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando demo de pagos..." />}>
                  <PaymentSystemDemo />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/pagos-reales" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando pagos reales..." />}>
                  <RealPaymentModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/impresoras" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando impresoras..." />}>
                  <PrinterConfigurationModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/plantillas-recibo" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando plantillas..." />}>
                  <ReceiptTemplateEditor />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/perfil" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando perfil..." />}>
                  <UserProfileModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/usuarios" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando usuarios..." />}>
                  <UsersModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/mantenimiento" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando mantenimiento..." />}>
                  <MaintenanceModule />
                </Suspense>
              </POSLayout>
            } 
          />
          <Route 
            path="/ayuda" 
            element={
              <POSLayout>
                <Suspense fallback={<LoadingFallback message="Cargando ayuda..." />}>
                  <HelpModule />
                </Suspense>
              </POSLayout>
            } 
          />
          {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
          <Route path="*" element={<NotFound />} />
            </Routes>
          </HashRouter>
        </TooltipProvider>
      </ElectronSetupWrapper>
    </CashSessionProvider>
  </ThemeProvider>
  </QueryClientProvider>
  );
};

const App = () => (
  <ErrorBoundary>
    <AppContent />
  </ErrorBoundary>
);

export default App;

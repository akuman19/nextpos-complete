/**
 * NextPOS - Sistema de Punto de Venta Completo
 * © 2025 Mauricio Vargas. Todos los derechos reservados.
 * Desarrollado por Mauricio Vargas
 */

import { Toaster } from "./components/ui/toaster";
import { Toaster as Sonner } from "./components/ui/sonner";
import { TooltipProvider } from "./components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { HashRouter, Routes, Route } from "react-router-dom";
import Index from "./pages/Index";
import NotFound from "./pages/NotFound";
import { SalesModule } from "./components/pos/SalesModule";
import { ProductsModule } from "./components/pos/ProductsModule";
import { CustomersModule } from "./components/pos/CustomersModule";
import SuppliersModule from "./components/pos/SuppliersModule";
import PromotionsModule from "./components/pos/PromotionsModule";
import CreditsModule from "./components/pos/CreditsModule";
import CashRegisterModule from "./components/pos/CashRegisterModule";
import { PaymentsModule } from "./components/pos/PaymentsModule";
import { ReportsModule } from "./components/pos/ReportsModule";
import { InvoicesModule } from "./components/pos/InvoicesModule";
import AuditModule from "./components/pos/AuditModule";
import HardwareModule from "./components/pos/HardwareModule";
import ConfigurationModule from "./components/pos/ConfigurationModule";
import { Dashboard } from "./components/pos/Dashboard";
import BarcodeModule from './components/pos/BarcodeModule';
import ReceptionModule from './components/pos/ReceptionModule';
import { PaymentSystemDemo } from "./components/pos/PaymentSystemDemo";
import { RealPaymentModule } from "./components/pos/RealPaymentModule";
import WebhookManagementModule from "./components/pos/WebhookManagementModule";
import { POSLayout } from "./components/pos/POSLayout";
import { PrinterConfigurationModule } from "./components/pos/PrinterConfigurationModule";
import { ReceiptTemplateEditor } from "./components/pos/ReceiptTemplateEditor";
import { ThemeProvider } from "./components/theme-provider";
import { UserProfileModule } from "./components/pos/UserProfileModule";
import UsersModule from "./components/pos/UsersModule";
import HelpModule from "./components/pos/HelpModule";
import MaintenanceModule from "./components/pos/MaintenanceModule";
import { ElectronSetupWrapper } from "./components/pos/ElectronSetupWrapper";
import { CashSessionProvider } from "./contexts/CashSessionContext";
import { initializeAuditSystem } from "./utils/auditInitializer";
import { setupGlobalAuditInterceptors } from "./hooks/useAuditIntegration";

const queryClient = new QueryClient();

// Inicializar sistema de auditoría al cargar la aplicación
if (typeof window !== 'undefined') {
  setupGlobalAuditInterceptors();
  setTimeout(() => {
    initializeAuditSystem();
  }, 1000);
}

const App = () => (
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
                      <SalesModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/productos" 
                  element={
                    <POSLayout>
                      <ProductsModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/clientes" 
                  element={
                    <POSLayout>
                      <CustomersModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/pagos" 
                  element={
                    <POSLayout>
                      <PaymentsModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/reportes" 
                  element={
                    <POSLayout>
                      <ReportsModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/facturas" 
                  element={
                    <POSLayout>
                      <InvoicesModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/configuracion" 
                  element={
                    <POSLayout>
                      <ConfigurationModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/proveedores" 
                  element={
                    <POSLayout>
                      <SuppliersModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/creditos" 
                  element={
                    <POSLayout>
                      <CreditsModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/caja" 
                  element={
                    <POSLayout>
                      <CashRegisterModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/auditoria" 
                  element={
                    <POSLayout>
                      <AuditModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/hardware" 
                  element={
                    <POSLayout>
                      <HardwareModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/webhooks" 
                  element={
                    <POSLayout>
                      <div className="p-6">
                        <WebhookManagementModule />
                      </div>
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/promociones" 
                  element={
                    <POSLayout>
                      <PromotionsModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/escaner" 
                  element={
                    <POSLayout>
                      <div className="p-6">
                        <BarcodeModule mode="general" />
                      </div>
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/recepcion" 
                  element={
                    <POSLayout>
                      <div className="p-6">
                        <ReceptionModule />
                      </div>
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/demo-pagos" 
                  element={
                    <POSLayout>
                      <PaymentSystemDemo />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/pagos-reales" 
                  element={
                    <POSLayout>
                      <RealPaymentModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/impresoras" 
                  element={
                    <POSLayout>
                      <PrinterConfigurationModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/plantillas-recibo" 
                  element={
                    <POSLayout>
                      <ReceiptTemplateEditor />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/perfil" 
                  element={
                    <POSLayout>
                      <UserProfileModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/ayuda" 
                  element={
                    <POSLayout>
                      <HelpModule />
                    </POSLayout>
                  } 
                />
                <Route 
                  path="/mantenimiento" 
                  element={
                    <POSLayout>
                      <MaintenanceModule />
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

export default App;

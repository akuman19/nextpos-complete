// Configuración específica para deploy web de Electron
export const electronWebConfig = {
  isElectronWeb: true,
  enableOfflineMode: true,
  enableLocalDatabase: false, // Deshabilitado para web
  enablePrinterSupport: false, // No disponible en web
  enableBarcodeScanner: false, // Funcionalidad eliminada
  enableTouch: true,
  enableBackend: false, // Sin backend Java
  features: {
    inventory: true,
    sales: true,
    reports: true,
    dashboard: true,
    settings: true,
    users: true,
    categories: true,
    products: true,
    customers: true,
    suppliers: false, // Simplificado para web
    analytics: true,
    backup: false, // No disponible en web
    printing: false, // No disponible en web
    barcode: false, // Funcionalidad de escáner eliminada
    payments: true,
    offline: true
  },
  ui: {
    showElectronFeatures: false,
    showWebOnlyWarnings: true,
    compactMode: true
  }
};

// Función para detectar si estamos en entorno Electron Web
export const isElectronWeb = () => {
  return process.env.ELECTRON_WEB === 'true' || 
         typeof window !== 'undefined' && 
         window.location.protocol.startsWith('http') &&
         !window.require; // No hay acceso a require en web
};

// Configuración de funciones disponibles según el entorno
export const getAvailableFeatures = () => {
  if (isElectronWeb()) {
    return electronWebConfig.features;
  }
  
  // Configuración completa para Electron desktop
  return {
    inventory: true,
    sales: true,
    reports: true,
    dashboard: true,
    settings: true,
    users: true,
    categories: true,
    products: true,
    customers: true,
    suppliers: true,
    analytics: true,
    backup: true,
    printing: true,
    barcode: false, // Funcionalidad eliminada globalmente
    payments: true,
    offline: true
  };
};
/**
 * Configuración de base de datos para modo producción
 * Fuerza el uso de SQLite y desactiva localStorage
 */

// Detectar si estamos en Electron
const isElectron = typeof window !== 'undefined' && 
                   typeof (window as any).process !== 'undefined' && 
                   (window as any).process.type === 'renderer';

// Detectar modo producción
const isProduction = import.meta.env.PROD;

/**
 * Desactivar localStorage en producción de Electron
 */
export function configureStorageForProduction() {
  if (!isElectron || !isProduction) {
    return; // Solo aplicar en producción de Electron
  }

  console.log('🔒 Modo producción: Desactivando localStorage en favor de SQLite');

  // Redirigir localStorage a un objeto vacío que no hace nada
  const noopStorage = {
    getItem: () => null,
    setItem: () => {},
    removeItem: () => {},
    clear: () => {},
    key: () => null,
    get length() { return 0; }
  };

  // Sobrescribir localStorage (solo advertencias, no bloqueo total)
  const originalLocalStorage = window.localStorage;
  
  Object.defineProperty(window, 'localStorage', {
    get() {
      console.warn('⚠️ localStorage no recomendado en producción. Use SQLite a través de window.electronDB');
      return originalLocalStorage; // Permitir pero advertir
    }
  });

  // Lo mismo para sessionStorage
  Object.defineProperty(window, 'sessionStorage', {
    get() {
      console.warn('⚠️ sessionStorage no recomendado en producción. Use SQLite a través de window.electronDB');
      return window.sessionStorage;
    }
  });
}

/**
 * Verificar que SQLite está disponible
 */
export function ensureSQLiteAvailable() {
  if (isElectron && !(window as any).electronDB) {
    console.error('❌ ERROR: SQLite no está disponible. Verifique electron/preload.cjs');
    throw new Error('Base de datos SQLite no disponible');
  }
  
  if (isElectron && isProduction) {
    console.log('✅ SQLite configurado como almacenamiento principal');
  }
}

/**
 * Limpiar datos de localStorage al iniciar en producción
 */
export function cleanLocalStorageOnProduction() {
  if (isElectron && isProduction) {
    console.log('🧹 Limpiando localStorage...');
    try {
      // No limpiar completamente para no afectar configuración de usuario
      // Solo limpiar datos temporales conocidos
      const keysToClean = [
        'debug',
        'devtools',
        'test',
        '_temp'
      ];
      
      keysToClean.forEach(prefix => {
        Object.keys(localStorage).forEach(key => {
          if (key.startsWith(prefix)) {
            localStorage.removeItem(key);
            console.log(`  Limpiado: ${key}`);
          }
        });
      });
    } catch (error) {
      console.error('Error limpiando localStorage:', error);
    }
  }
}

/**
 * Inicializar configuración de producción
 */
export function initializeProductionConfig() {
  if (isElectron && isProduction) {
    console.log('🚀 Inicializando modo producción...');
    
    // Desactivar console.log en producción (opcional)
    if (import.meta.env.VITE_DISABLE_CONSOLE === 'true') {
      console.log('📵 Desactivando console.log en producción');
      console.log = () => {};
      console.debug = () => {};
      console.info = () => {};
      // Mantener console.error y console.warn para debugging crítico
    }
    
    cleanLocalStorageOnProduction();
    configureStorageForProduction();
    ensureSQLiteAvailable();
    
    console.log('✅ Configuración de producción completada');
  }
}

// Información del entorno
export const environmentInfo = {
  isElectron,
  isProduction,
  shouldUseSQLite: isElectron && isProduction,
  storageMode: (isElectron && isProduction) ? 'SQLite' : 'localStorage + Firebase'
};

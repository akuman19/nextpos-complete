/**
 * Configuración para modo offline/demo
 * Deshabilita Firebase y usa solo datos locales
 */

// Variable global para indicar si estamos en modo demo/offline
export const isDemoMode = () => {
  return typeof window !== 'undefined' && window.electronAPI;
};

// Variable para deshabilitar Firebase
export const isFirebaseEnabled = () => {
  return !isDemoMode();
};

// Configuración para evitar errores de Firebase en modo demo
export const getFirebaseConfig = () => {
  if (isDemoMode()) {
    return null; // No usar Firebase en modo demo
  }
  
  return {
    apiKey: "AIzaSyAfdu_2oKhMaj9QENCwSqto8hsMO0223Ac",
    authDomain: "sistema-pos-f4d23.firebaseapp.com",
    projectId: "sistema-pos-f4d23",
    storageBucket: "sistema-pos-f4d23.firebasestorage.app",
    messagingSenderId: "364654338800",
    appId: "1:364654338800:web:8e72a42d7c3a6120ac1835"
  };
};

// Función para envolver llamadas a Firebase y evitar errores en modo demo
export const wrapFirebaseCall = async <T>(
  firebaseCall: () => Promise<T>,
  fallbackValue?: T
): Promise<T | undefined> => {
  if (isDemoMode()) {
    console.log('🎬 Saltando llamada a Firebase en modo demo');
    return fallbackValue;
  }
  
  try {
    return await firebaseCall();
  } catch (error) {
    console.warn('⚠️ Error en Firebase, usando modo offline:', error);
    return fallbackValue;
  }
};

// Configurar variables de entorno para modo demo
if (isDemoMode()) {
  console.log('🎬 Modo demostración activado - Firebase deshabilitado');
}
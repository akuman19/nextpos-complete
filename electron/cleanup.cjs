/**
 * Script de limpieza para producción
 * Limpia localStorage y datos de desarrollo antes de empaquetar
 */

const { app } = require('electron');
const path = require('path');
const fs = require('fs');

function cleanupDevelopmentData() {
  console.log('🧹 Limpiando datos de desarrollo...');
  
  try {
    // Limpiar userData de Electron
    const userDataPath = app.getPath('userData');
    
    // Archivos a limpiar
    const filesToClean = [
      'Local Storage',
      'Session Storage',
      'Cache',
      'Code Cache',
      'GPUCache',
      'databases',
      'blob_storage',
      'IndexedDB'
    ];
    
    filesToClean.forEach(item => {
      const itemPath = path.join(userDataPath, item);
      if (fs.existsSync(itemPath)) {
        try {
          fs.rmSync(itemPath, { recursive: true, force: true });
          console.log(`✅ Limpiado: ${item}`);
        } catch (error) {
          console.warn(`⚠️ No se pudo limpiar ${item}:`, error.message);
        }
      }
    });
    
    console.log('✅ Limpieza completada');
  } catch (error) {
    console.error('❌ Error en limpieza:', error);
  }
}

module.exports = { cleanupDevelopmentData };

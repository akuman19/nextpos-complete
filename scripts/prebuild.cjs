/**
 * Script de pre-build
 * Limpia todos los datos temporales antes de empaquetar
 */

const fs = require('fs');
const path = require('path');

console.log('🧹 Iniciando limpieza pre-build...\n');

// Directorios a limpiar
const dirsToClean = [
  'dist',
  'release',
  'node_modules/.cache',
  '.vite',
  'electron-dist'
];

// Limpiar directorios
dirsToClean.forEach(dir => {
  const fullPath = path.join(__dirname, '..', dir);
  if (fs.existsSync(fullPath)) {
    try {
      fs.rmSync(fullPath, { recursive: true, force: true });
      console.log(`✅ Limpiado: ${dir}`);
    } catch (error) {
      console.warn(`⚠️  No se pudo limpiar ${dir}:`, error.message);
    }
  } else {
    console.log(`⏭️  No existe: ${dir}`);
  }
});

// Verificar que no existan archivos de desarrollo
const devFiles = [
  '.env.local',
  '.env.development',
  'test-results.json'
];

console.log('\n🔍 Verificando archivos de desarrollo...');
devFiles.forEach(file => {
  const fullPath = path.join(__dirname, '..', file);
  if (fs.existsSync(fullPath)) {
    console.warn(`⚠️  ADVERTENCIA: Existe archivo de desarrollo: ${file}`);
    console.warn('   Considere eliminarlo antes de distribuir');
  }
});

// Verificar que existen los iconos
console.log('\n🎨 Verificando recursos...');
const requiredAssets = [
  'public/nextpos-icon.ico',
  'public/nextpos-logo.png'
];

const optionalAssets = [
  'build/icon.ico'
];

let missingAssets = false;
requiredAssets.forEach(asset => {
  const fullPath = path.join(__dirname, '..', asset);
  if (fs.existsSync(fullPath)) {
    console.log(`✅ Encontrado: ${asset}`);
  } else {
    console.error(`❌ FALTA: ${asset}`);
    missingAssets = true;
  }
});

optionalAssets.forEach(asset => {
  const fullPath = path.join(__dirname, '..', asset);
  if (fs.existsSync(fullPath)) {
    console.log(`✅ Encontrado (opcional): ${asset}`);
  } else {
    console.log(`⏭️  No encontrado (opcional): ${asset}`);
  }
});

if (missingAssets) {
  console.error('\n❌ ERROR: Faltan recursos necesarios');
  console.error('   Asegúrate de que existan los iconos en public/');
  process.exit(1);
}

// Crear directorio build si no existe
const buildDir = path.join(__dirname, '..', 'build');
if (!fs.existsSync(buildDir)) {
  fs.mkdirSync(buildDir, { recursive: true });
  console.log('\n📁 Creado directorio build/');
}

console.log('\n✅ Limpieza pre-build completada!\n');
console.log('📦 Listo para ejecutar: npm run build && npm run electron:build:win\n');

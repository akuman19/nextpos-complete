/**
 * Script de pre-build específico para Electron Web
 * Limpia y prepara archivos solo para deploy web
 */

const fs = require('fs');
const path = require('path');

console.log('🌐 Iniciando limpieza pre-build para Electron Web...\n');

// Directorios a limpiar para web
const dirsToClean = [
  'dist-electron',
  'node_modules/.cache',
  '.vite'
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

// Verificar archivos necesarios para web
console.log('\n🔍 Verificando archivos necesarios para web...');
const requiredWebFiles = [
  'src/main.tsx',
  'src/App.tsx',
  'index.html',
  'public/nextpos-logo.png'
];

let missingFiles = false;
requiredWebFiles.forEach(file => {
  const fullPath = path.join(__dirname, '..', file);
  if (fs.existsSync(fullPath)) {
    console.log(`✅ Encontrado: ${file}`);
  } else {
    console.error(`❌ FALTA: ${file}`);
    missingFiles = true;
  }
});

if (missingFiles) {
  console.error('\n❌ ERROR: Faltan archivos necesarios para web');
  process.exit(1);
}

// Crear archivo de configuración específico para web si no existe
const webConfigPath = path.join(__dirname, '..', 'src', 'config', 'electronWeb.ts');
if (!fs.existsSync(webConfigPath)) {
  console.warn('⚠️  Archivo de configuración web no encontrado');
  console.warn('   Se usará configuración por defecto');
}

// Verificar que no se incluyan dependencias nativas
console.log('\n🔍 Verificando dependencias para web...');
const packageJsonPath = path.join(__dirname, '..', 'package.json');
const packageJson = JSON.parse(fs.readFileSync(packageJsonPath, 'utf8'));

const nativeDeps = [
  'better-sqlite3',
  'escpos',
  'escpos-network',
  'escpos-usb',
  'electron',
  'quagga'
];

const foundNativeDeps = [];
Object.keys(packageJson.dependencies || {}).forEach(dep => {
  if (nativeDeps.includes(dep)) {
    foundNativeDeps.push(dep);
  }
});

if (foundNativeDeps.length > 0) {
  console.log('📋 Dependencias nativas encontradas (se excluirán del web):');
  foundNativeDeps.forEach(dep => {
    console.log(`   - ${dep}`);
  });
}

console.log('\n✅ Limpieza pre-build para Electron Web completada!\n');
console.log('🌐 Listo para ejecutar: npm run build:web-electron\n');
console.log('📤 Para deploy: npm run deploy:electron-web\n');
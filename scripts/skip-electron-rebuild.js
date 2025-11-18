/**
 * Script para omitir electron-rebuild en Vercel/CI
 * Se ejecuta en postinstall para evitar errores en entornos que no necesitan Electron
 */

const isVercel = process.env.VERCEL === '1' || process.env.VERCEL_ENV !== undefined;
const isCI = process.env.CI === 'true' || process.env.CI === '1';

if (isVercel || isCI) {
  console.log('⚠️  Skipping electron-rebuild in Vercel/CI environment');
  process.exit(0);
}

// En desarrollo local, ejecutar electron-rebuild
const { execSync } = require('child_process');
try {
  console.log('🔧 Running electron-rebuild...');
  execSync('electron-rebuild', { stdio: 'inherit' });
} catch (error) {
  console.warn('⚠️  electron-rebuild failed, continuing...');
  process.exit(0);
}


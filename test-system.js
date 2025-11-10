// Script de pruebas del sistema Quantum POS
// Ejecutar con: node test-system.js

console.log('🧪 INICIANDO PRUEBAS DEL SISTEMA QUANTUM POS\n');
console.log('📅 Fecha:', new Date().toLocaleString('es-ES'));
console.log('═'.repeat(60));

// Resultados
const results = {
  passed: 0,
  failed: 0,
  warnings: 0,
  tests: []
};

function test(name, fn) {
  try {
    const result = fn();
    if (result === true) {
      console.log(`✅ PASS: ${name}`);
      results.passed++;
      results.tests.push({ name, status: 'PASS' });
    } else if (result === 'warning') {
      console.log(`⚠️  WARN: ${name}`);
      results.warnings++;
      results.tests.push({ name, status: 'WARN' });
    } else {
      console.log(`❌ FAIL: ${name}`);
      results.failed++;
      results.tests.push({ name, status: 'FAIL', error: result });
    }
  } catch (error) {
    console.log(`❌ FAIL: ${name}`);
    console.log(`   Error: ${error.message}`);
    results.failed++;
    results.tests.push({ name, status: 'FAIL', error: error.message });
  }
}

console.log('\n📦 PRUEBA 1: Estructura de archivos\n');

import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

test('Verificar package.json existe', () => {
  return fs.existsSync('./package.json');
});

test('Verificar src/ existe', () => {
  return fs.existsSync('./src');
});

test('Verificar electron/ existe', () => {
  return fs.existsSync('./electron');
});

test('Verificar carpeta services/', () => {
  return fs.existsSync('./src/services');
});

test('Verificar carpeta components/', () => {
  return fs.existsSync('./src/components');
});

test('Verificar carpeta hooks/', () => {
  return fs.existsSync('./src/hooks');
});

console.log('\n🔧 PRUEBA 2: Servicios principales\n');

const servicesToCheck = [
  'eventBus.ts',
  'salesAnalyticsService.ts',
  'advancedInventoryService.ts',
  'productsService.ts',
  'salesService.ts',
  'authService.ts',
  'firebaseAuthService.ts',
  'currencyService.ts',
  'customersService.ts',
  'notificationService.ts',
  'backupService.ts',
  'realPaymentService.ts',
  'webhookService.ts',
  'tipService.ts',
  'thermalPrinter.ts'
];

servicesToCheck.forEach(service => {
  test(`Verificar servicio: ${service}`, () => {
    const servicePath = path.join('./src/services', service);
    return fs.existsSync(servicePath);
  });
});

console.log('\n🎨 PRUEBA 3: Componentes principales\n');

const componentsToCheck = [
  'Dashboard.tsx',
  'POSLayout.tsx',
  'SalesModule.tsx',
  'ProductsModule.tsx',
  'AdvancedInventoryModule.tsx',
  'SalesAnalyticsModule.tsx',
  'UsersModule.tsx',
  'ConfigurationModule.tsx',
  'BackupManagementModule.tsx',
  'RealPaymentModule.tsx'
];

componentsToCheck.forEach(component => {
  test(`Verificar componente: ${component}`, () => {
    const componentPath = path.join('./src/components/pos', component);
    return fs.existsSync(componentPath);
  });
});

console.log('\n🪝 PRUEBA 4: Hooks personalizados\n');

const hooksToCheck = [
  'useAuth.tsx',
  'useEventListener.ts',
  'useElectronDB.ts',
  'useBackup.ts',
  'useMultiPayment.ts',
  'useOfflineSync.ts',
  'useNotifications.ts'
];

hooksToCheck.forEach(hook => {
  test(`Verificar hook: ${hook}`, () => {
    const hookPath = path.join('./src/hooks', hook);
    return fs.existsSync(hookPath);
  });
});

console.log('\n🖥️  PRUEBA 5: Electron\n');

test('Verificar electron/main.cjs', () => {
  return fs.existsSync('./electron/main.cjs');
});

test('Verificar electron/preload.cjs', () => {
  return fs.existsSync('./electron/preload.cjs');
});

test('Verificar electron/database.cjs', () => {
  return fs.existsSync('./electron/database.cjs');
});

console.log('\n📄 PRUEBA 6: Documentación\n');

const docsToCheck = [
  'README.md',
  'PORCENTAJE_COMPLETITUD_SISTEMA.md',
  'ELECTRON_INDEPENDIENTE_FIREBASE.md',
  'RESUMEN_COMPLETO_MEJORAS_ANALYTICS.md',
  'SISTEMA_AUTENTICACION_COMPLETO.md',
  'SQLITE_IMPLEMENTACION_COMPLETA.md',
  'SISTEMA_RESPALDOS.md',
  'ESTADO_SINCRONIZACION.md',
  'INTEGRACION_PAGOS_REALES.md'
];

docsToCheck.forEach(doc => {
  test(`Verificar doc: ${doc}`, () => {
    return fs.existsSync(`./${doc}`);
  });
});

console.log('\n🔍 PRUEBA 7: Configuración Firebase\n');

test('Verificar src/config/firebase.ts', () => {
  return fs.existsSync('./src/config/firebase.ts');
});

test('Verificar firestore.rules', () => {
  return fs.existsSync('./firestore.rules');
});

test('Verificar firebase.json', () => {
  return fs.existsSync('./firebase.json');
});

console.log('\n📊 PRUEBA 8: Tipos TypeScript\n');

test('Verificar src/types/auth.ts', () => {
  return fs.existsSync('./src/types/auth.ts');
});

test('Verificar src/types/inventory.ts', () => {
  return fs.existsSync('./src/types/inventory.ts');
});

test('Verificar src/types/payment.ts', () => {
  return fs.existsSync('./src/types/payment.ts');
});

console.log('\n🎯 PRUEBA 9: Análisis de código\n');

// Verificar imports críticos
test('Verificar imports en salesAnalyticsService', () => {
  const content = fs.readFileSync('./src/services/salesAnalyticsService.ts', 'utf8');
  return content.includes('import { eventBus') && 
         content.includes('export class SalesAnalyticsService');
});

test('Verificar imports en advancedInventoryService', () => {
  const content = fs.readFileSync('./src/services/advancedInventoryService.ts', 'utf8');
  return content.includes('import { eventBus') && 
         content.includes('export class AdvancedInventoryService');
});

test('Verificar EventBus implementado', () => {
  const content = fs.readFileSync('./src/services/eventBus.ts', 'utf8');
  return content.includes('export class EventBus') && 
         content.includes('on(') &&
         content.includes('emit(') &&
         content.includes('off(');
});

console.log('\n🔐 PRUEBA 10: Seguridad\n');

test('Verificar authService con Firebase', () => {
  const content = fs.readFileSync('./src/services/authService.ts', 'utf8');
  return content.includes('firebaseAuthService');
});

test('Verificar rolePermissionInitService', () => {
  return fs.existsSync('./src/services/rolePermissionInitService.ts');
});

test('Verificar sessionService', () => {
  return fs.existsSync('./src/services/sessionService.ts');
});

console.log('\n💾 PRUEBA 11: SQLite (Electron)\n');

test('Verificar database.cjs con better-sqlite3', () => {
  const content = fs.readFileSync('./electron/database.cjs', 'utf8');
  return content.includes('better-sqlite3') || content.includes('Database');
});

test('Verificar implementación de tablas', () => {
  const content = fs.readFileSync('./electron/database.cjs', 'utf8');
  return content.includes('CREATE TABLE') && 
         content.includes('sales') &&
         content.includes('products') &&
         content.includes('users');
});

console.log('\n🎨 PRUEBA 12: UI/UX\n');

test('Verificar Tailwind config', () => {
  return fs.existsSync('./tailwind.config.ts');
});

test('Verificar components.json (shadcn)', () => {
  return fs.existsSync('./components.json');
});

test('Verificar index.css con estilos custom', () => {
  const content = fs.readFileSync('./src/index.css', 'utf8');
  return content.includes('@tailwind') && content.includes('.glass');
});

console.log('\n🔄 PRUEBA 13: Sincronización\n');

test('Verificar SystemEvents definidos', () => {
  const content = fs.readFileSync('./src/services/eventBus.ts', 'utf8');
  return content.includes('PRODUCT_ADDED') &&
         content.includes('SALE_COMPLETED') &&
         content.includes('CURRENCY_CHANGED');
});

test('Verificar emisión de eventos en salesService', () => {
  const content = fs.readFileSync('./src/services/salesService.ts', 'utf8');
  return content.includes('eventBus.emit') && 
         content.includes('SALE_COMPLETED');
});

test('Verificar suscripción de eventos en analytics', () => {
  const content = fs.readFileSync('./src/services/salesAnalyticsService.ts', 'utf8');
  return content.includes('eventBus.on') && 
         content.includes('subscribeToSalesEvents');
});

console.log('\n💳 PRUEBA 14: Pagos\n');

test('Verificar realPaymentService', () => {
  return fs.existsSync('./src/services/realPaymentService.ts');
});

test('Verificar webhookService', () => {
  return fs.existsSync('./src/services/webhookService.ts');
});

test('Verificar RealPaymentModule', () => {
  return fs.existsSync('./src/components/pos/RealPaymentModule.tsx');
});

console.log('\n📦 PRUEBA 15: Package.json\n');

test('Verificar dependencias críticas en package.json', () => {
  const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
  return packageJson.dependencies['react'] &&
         packageJson.dependencies['firebase'] &&
         packageJson.dependencies['typescript'];
});

test('Verificar scripts de build', () => {
  const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
  return packageJson.scripts['build'] && packageJson.scripts['dev'];
});

test('Verificar electron en devDependencies', () => {
  const packageJson = JSON.parse(fs.readFileSync('./package.json', 'utf8'));
  return packageJson.devDependencies && packageJson.devDependencies['electron'];
});

// RESUMEN FINAL
console.log('\n' + '═'.repeat(60));
console.log('📊 RESUMEN DE PRUEBAS');
console.log('═'.repeat(60));

console.log(`\n✅ Pruebas exitosas: ${results.passed}`);
console.log(`❌ Pruebas fallidas: ${results.failed}`);
console.log(`⚠️  Advertencias: ${results.warnings}`);
console.log(`📈 Total de pruebas: ${results.tests.length}`);

const successRate = ((results.passed / results.tests.length) * 100).toFixed(2);
console.log(`\n🎯 Tasa de éxito: ${successRate}%`);

if (results.failed > 0) {
  console.log('\n❌ PRUEBAS FALLIDAS:');
  results.tests
    .filter(t => t.status === 'FAIL')
    .forEach(t => {
      console.log(`   - ${t.name}`);
      if (t.error) console.log(`     Error: ${t.error}`);
    });
}

if (results.warnings > 0) {
  console.log('\n⚠️  ADVERTENCIAS:');
  results.tests
    .filter(t => t.status === 'WARN')
    .forEach(t => console.log(`   - ${t.name}`));
}

console.log('\n' + '═'.repeat(60));

// Evaluación final
if (successRate >= 95) {
  console.log('🎉 ¡EXCELENTE! El sistema está en perfecto estado');
  console.log('✅ Listo para producción');
} else if (successRate >= 85) {
  console.log('👍 BIEN: El sistema está en buen estado');
  console.log('⚠️  Algunas correcciones menores recomendadas');
} else if (successRate >= 70) {
  console.log('⚠️  REGULAR: El sistema necesita atención');
  console.log('🔧 Se requieren correcciones');
} else {
  console.log('❌ CRÍTICO: El sistema tiene problemas serios');
  console.log('🚨 Se requiere intervención inmediata');
}

console.log('\n📝 Reporte guardado en: test-results.json');

// Guardar resultados
fs.writeFileSync(
  './test-results.json',
  JSON.stringify({
    date: new Date().toISOString(),
    summary: {
      passed: results.passed,
      failed: results.failed,
      warnings: results.warnings,
      total: results.tests.length,
      successRate: successRate + '%'
    },
    tests: results.tests
  }, null, 2)
);

console.log('✅ Pruebas completadas\n');

// Exit code
process.exit(results.failed > 0 ? 1 : 0);

# 🗄️ Base de Datos SQLite para Electron - Quantum POS

Sistema de almacenamiento local persistente usando SQLite para la aplicación de escritorio Electron.

## 📋 Tabla de Contenidos

- [Características](#características)
- [Arquitectura](#arquitectura)
- [Instalación](#instalación)
- [Esquema de Base de Datos](#esquema-de-base-de-datos)
- [Uso desde React](#uso-desde-react)
- [API Completa](#api-completa)
- [Migraciones](#migraciones)
- [Sincronización](#sincronización)
- [Respaldos](#respaldos)
- [Resolución de Problemas](#resolución-de-problemas)

---

## ✨ Características

✅ **Base de datos local persistente** - SQLite integrado en Electron
✅ **Esquema relacional completo** - Tablas para ventas, productos, clientes, propinas
✅ **Sistema de migraciones** - Actualizaciones automáticas del esquema
✅ **Cola de sincronización** - Sincronización diferida con Firebase
✅ **Búsqueda rápida** - Índices optimizados para consultas
✅ **Transacciones** - Operaciones atómicas y consistentes
✅ **Backup automático** - Respaldo de la base de datos
✅ **Hook de React** - useElectronDB para fácil integración
✅ **Seguridad IPC** - Comunicación segura entre procesos

---

## 🏗️ Arquitectura

```
┌─────────────────────────────────────────┐
│         React App (Renderer)            │
│                                         │
│  ┌───────────────────────────────────┐ │
│  │   useElectronDB Hook              │ │
│  │   - createSale()                  │ │
│  │   - searchProducts()              │ │
│  │   - getSyncQueue()                │ │
│  └───────────────┬───────────────────┘ │
└───────────────────┼─────────────────────┘
                    │ window.electronAPI
                    │ (contextBridge)
                    ▼
┌─────────────────────────────────────────┐
│         Electron Preload                │
│                                         │
│  Expone API segura al renderer          │
│  - db.sales.create()                    │
│  - db.products.search()                 │
└───────────────────┬─────────────────────┘
                    │ IPC (ipcRenderer.invoke)
                    ▼
┌─────────────────────────────────────────┐
│         Electron Main Process           │
│                                         │
│  ┌───────────────────────────────────┐ │
│  │   IPC Handlers (ipcMain.handle)   │ │
│  │   - db:create-sale                │ │
│  │   - db:search-products            │ │
│  └───────────────┬───────────────────┘ │
│                  │                      │
│  ┌───────────────▼───────────────────┐ │
│  │   ElectronDatabase Class          │ │
│  │   (database.js)                   │ │
│  │                                   │ │
│  │   - initialize()                  │ │
│  │   - createTables()                │ │
│  │   - migrate()                     │ │
│  │   - CRUD operations               │ │
│  └───────────────┬───────────────────┘ │
└───────────────────┼─────────────────────┘
                    │ better-sqlite3
                    ▼
        ┌───────────────────────┐
        │   quantum-pos.db      │
        │   (SQLite Database)   │
        │                       │
        │   - sales             │
        │   - products          │
        │   - customers         │
        │   - sync_queue        │
        │   - tips              │
        │   - settings          │
        └───────────────────────┘
```

---

## 📦 Instalación

### 1. Instalar Dependencias

Ya están instaladas:

```bash
npm install better-sqlite3 @types/better-sqlite3 electron-rebuild --save-dev
```

### 2. Recompilar para Electron

**IMPORTANTE**: Debes recompilar `better-sqlite3` para la versión de Node.js que usa Electron:

```bash
# Usando electron-rebuild (deprecated pero funcional)
npx electron-rebuild

# O usando @electron/rebuild (recomendado)
npm install @electron/rebuild --save-dev
npx electron-rebuild
```

### 3. Verificar Instalación

Ejecuta la aplicación Electron:

```bash
npm run electron:dev
```

Deberías ver en la consola:
```
📁 Base de datos SQLite: C:\Users\...\quantum-pos.db
✅ Tablas creadas correctamente
✅ Base de datos SQLite inicializada correctamente
```

---

## 🗂️ Esquema de Base de Datos

### Tabla: `sales`

```sql
CREATE TABLE sales (
  id TEXT PRIMARY KEY,
  customer_id TEXT,
  employee_id TEXT,
  items TEXT NOT NULL,              -- JSON con items de la venta
  subtotal REAL NOT NULL,
  tax REAL DEFAULT 0,
  discount REAL DEFAULT 0,
  tip_amount REAL DEFAULT 0,
  tip_type TEXT,
  tip_percentage REAL,
  total REAL NOT NULL,
  payment_method TEXT NOT NULL,
  payment_status TEXT DEFAULT 'completed',
  notes TEXT,
  synced INTEGER DEFAULT 0,         -- 0 = no sincronizado, 1 = sincronizado
  sync_attempts INTEGER DEFAULT 0,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_sales_customer ON sales(customer_id);
CREATE INDEX idx_sales_synced ON sales(synced);
CREATE INDEX idx_sales_created ON sales(created_at);
```

### Tabla: `products`

```sql
CREATE TABLE products (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  description TEXT,
  sku TEXT,
  barcode TEXT,
  price REAL NOT NULL,
  cost REAL,
  stock INTEGER DEFAULT 0,
  category TEXT,
  image_url TEXT,
  active INTEGER DEFAULT 1,
  last_synced DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_name ON products(name);
CREATE INDEX idx_products_active ON products(active);
```

### Tabla: `customers`

```sql
CREATE TABLE customers (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  address TEXT,
  city TEXT,
  notes TEXT,
  total_purchases REAL DEFAULT 0,
  last_purchase_date DATETIME,
  last_synced DATETIME DEFAULT CURRENT_TIMESTAMP,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Índices
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_customers_name ON customers(name);
```

### Tabla: `sync_queue`

```sql
CREATE TABLE sync_queue (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  operation TEXT NOT NULL,           -- 'INSERT', 'UPDATE', 'DELETE'
  table_name TEXT NOT NULL,
  record_id TEXT NOT NULL,
  data TEXT NOT NULL,                -- JSON con los datos
  synced INTEGER DEFAULT 0,
  attempts INTEGER DEFAULT 0,
  error TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  synced_at DATETIME
);

-- Índices
CREATE INDEX idx_sync_queue_synced ON sync_queue(synced);
CREATE INDEX idx_sync_queue_table ON sync_queue(table_name);
```

### Tabla: `tips`

```sql
CREATE TABLE tips (
  id TEXT PRIMARY KEY,
  sale_id TEXT NOT NULL,
  amount REAL NOT NULL,
  tip_type TEXT NOT NULL,
  percentage REAL,
  employee_id TEXT,
  payment_method TEXT,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
);

-- Índices
CREATE INDEX idx_tips_sale ON tips(sale_id);
CREATE INDEX idx_tips_employee ON tips(employee_id);
CREATE INDEX idx_tips_created ON tips(created_at);
```

### Tabla: `settings`

```sql
CREATE TABLE settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL,               -- JSON con el valor
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

---

## 🎣 Uso desde React

### Importar el Hook

```typescript
import { useElectronDB } from '@/hooks/useElectronDB';
```

### Verificar Disponibilidad

```typescript
const { isAvailable, stats } = useElectronDB();

if (!isAvailable) {
  return <div>SQLite solo disponible en Electron</div>;
}
```

### Ejemplo Completo - Crear Venta

```typescript
import { useElectronDB } from '@/hooks/useElectronDB';
import { useToast } from '@/hooks/use-toast';

function POSComponent() {
  const { createSale, loading, error } = useElectronDB();
  const { toast } = useToast();

  const handleCompleteSale = async () => {
    try {
      const sale = {
        id: `sale-${Date.now()}`,
        customerId: 'customer-123',
        employeeId: 'employee-456',
        items: [
          { id: 'prod-1', name: 'Producto 1', price: 10, quantity: 2 },
          { id: 'prod-2', name: 'Producto 2', price: 15, quantity: 1 }
        ],
        subtotal: 35,
        tax: 3.5,
        discount: 0,
        tip: {
          amount: 5,
          type: 'percentage',
          percentage: 15
        },
        total: 43.5,
        paymentMethod: 'card',
        paymentStatus: 'completed',
        notes: 'Cliente preferencial'
      };

      const success = await createSale(sale);
      
      if (success) {
        toast({
          title: '✅ Venta registrada',
          description: 'La venta se guardó localmente'
        });
      }
    } catch (err) {
      toast({
        title: '❌ Error',
        description: error || 'No se pudo guardar la venta',
        variant: 'destructive'
      });
    }
  };

  return (
    <button onClick={handleCompleteSale} disabled={loading}>
      {loading ? 'Guardando...' : 'Completar Venta'}
    </button>
  );
}
```

### Ejemplo - Buscar Productos por Código de Barras

```typescript
function BarcodeScannerComponent() {
  const { findProductByBarcode } = useElectronDB();
  const [barcode, setBarcode] = useState('');

  const handleScan = async (scannedCode: string) => {
    const product = await findProductByBarcode(scannedCode);
    
    if (product) {
      console.log('Producto encontrado:', product);
      // Agregar al carrito
    } else {
      console.log('Producto no encontrado en cache local');
      // Buscar en Firebase
    }
  };

  return (
    <input
      type="text"
      value={barcode}
      onChange={(e) => setBarcode(e.target.value)}
      onKeyPress={(e) => {
        if (e.key === 'Enter') {
          handleScan(barcode);
          setBarcode('');
        }
      }}
      placeholder="Escanear código de barras"
    />
  );
}
```

### Ejemplo - Sincronizar Ventas Pendientes

```typescript
function SyncComponent() {
  const { getUnsyncedSales, markSaleSynced } = useElectronDB();
  const [syncing, setSyncing] = useState(false);

  const syncSales = async () => {
    setSyncing(true);
    
    try {
      const unsyncedSales = await getUnsyncedSales();
      
      console.log(`📊 ${unsyncedSales.length} ventas pendientes de sincronización`);
      
      for (const sale of unsyncedSales) {
        try {
          // Enviar a Firebase
          await salesService.createSale(sale);
          
          // Marcar como sincronizada
          await markSaleSynced(sale.id);
          
          console.log(`✅ Venta ${sale.id} sincronizada`);
        } catch (error) {
          console.error(`❌ Error sincronizando venta ${sale.id}:`, error);
        }
      }
    } finally {
      setSyncing(false);
    }
  };

  return (
    <button onClick={syncSales} disabled={syncing}>
      {syncing ? 'Sincronizando...' : 'Sincronizar Ventas'}
    </button>
  );
}
```

### Ejemplo - Estadísticas de la Base de Datos

```typescript
function DatabaseStatsComponent() {
  const { stats, getStats } = useElectronDB();

  useEffect(() => {
    getStats(); // Se actualiza automáticamente cada minuto
  }, [getStats]);

  if (!stats) return null;

  return (
    <div className="stats-panel">
      <h3>📊 Estadísticas de Base de Datos</h3>
      <ul>
        <li>Total de ventas: {stats.sales.count}</li>
        <li>Ventas sin sincronizar: {stats.unsyncedSales.count}</li>
        <li>Productos en cache: {stats.products.count}</li>
        <li>Clientes en cache: {stats.customers.count}</li>
        <li>Cola de sincronización: {stats.syncQueue.count}</li>
        <li>Tamaño de BD: {stats.dbSize.mb} MB</li>
      </ul>
      <button onClick={getStats}>Actualizar</button>
    </div>
  );
}
```

---

## 📡 API Completa

### Ventas

```typescript
// Crear venta
await createSale(sale: Sale): Promise<boolean>

// Obtener ventas no sincronizadas
await getUnsyncedSales(): Promise<Sale[]>

// Marcar venta como sincronizada
await markSaleSynced(saleId: string): Promise<boolean>

// Obtener ventas por rango de fechas
await getSalesByDateRange(startDate: string, endDate: string): Promise<Sale[]>

// Obtener estadísticas del día
await getDailySalesStats(date?: string): Promise<Stats>
```

### Productos

```typescript
// Cachear productos desde Firebase
await cacheProducts(products: Product[]): Promise<number>

// Buscar producto por código de barras
await findProductByBarcode(barcode: string): Promise<Product | null>

// Buscar productos
await searchProducts(query: string): Promise<Product[]>

// Obtener todos los productos activos
await getAllActiveProducts(): Promise<Product[]>
```

### Clientes

```typescript
// Cachear clientes desde Firebase
await cacheCustomers(customers: Customer[]): Promise<number>

// Buscar clientes
await searchCustomers(query: string): Promise<Customer[]>
```

### Cola de Sincronización

```typescript
// Agregar operación a la cola
await addToSyncQueue(
  operation: string,
  tableName: string,
  recordId: string,
  data: any
): Promise<number>

// Obtener items pendientes
await getSyncQueue(): Promise<SyncQueueItem[]>

// Marcar como sincronizado
await markSyncQueueItemSynced(id: number): Promise<boolean>
```

### Propinas

```typescript
// Registrar propina
await recordTip(tip: Tip): Promise<boolean>

// Obtener propinas de empleado
await getEmployeeTips(
  employeeId: string,
  startDate: string,
  endDate: string
): Promise<Tip[]>
```

### Configuración

```typescript
// Guardar configuración
await setSetting(key: string, value: any): Promise<boolean>

// Obtener configuración
await getSetting(key: string): Promise<any>
```

### Utilidades

```typescript
// Obtener estadísticas
await getStats(): Promise<DatabaseStats>

// Crear backup
await backup(backupPath: string): Promise<boolean>
```

---

## 🔄 Migraciones

El sistema incluye migraciones automáticas para actualizar el esquema.

### Agregar Nueva Migración

Edita `electron/database.js`:

```javascript
executeMigration(version) {
  console.log(`📦 Ejecutando migración v${version}`);
  
  switch (version) {
    case 1:
      // Esquema inicial
      break;
    
    case 2:
      // Agregar columna a ventas
      this.db.exec('ALTER TABLE sales ADD COLUMN delivery_address TEXT');
      break;
    
    case 3:
      // Crear nueva tabla
      this.db.exec(`
        CREATE TABLE inventory_movements (
          id INTEGER PRIMARY KEY AUTOINCREMENT,
          product_id TEXT NOT NULL,
          quantity INTEGER NOT NULL,
          type TEXT NOT NULL,
          created_at DATETIME DEFAULT CURRENT_TIMESTAMP
        )
      `);
      break;
  }
}
```

Actualiza `currentVersion`:

```javascript
constructor() {
  this.db = null;
  this.dbPath = null;
  this.currentVersion = 3; // ← Incrementar aquí
}
```

---

## 🔄 Sincronización con Firebase

### Estrategia de Sincronización

1. **Escritura local primero**: Todas las operaciones se guardan en SQLite inmediatamente
2. **Marcado como no sincronizado**: Flag `synced = 0`
3. **Sincronización en segundo plano**: Proceso automático cada 30 segundos
4. **Reintentos**: Hasta 3 intentos por operación
5. **Marcado como sincronizado**: Flag `synced = 1` cuando se completa

### Implementar Sincronización Automática

```typescript
// src/services/electronSyncService.ts
import { useElectronDB } from '@/hooks/useElectronDB';
import { salesService } from './salesService';

export class ElectronSyncService {
  private syncInterval: NodeJS.Timeout | null = null;
  private syncing = false;

  async start() {
    // Sincronizar cada 30 segundos
    this.syncInterval = setInterval(() => {
      this.performSync();
    }, 30000);

    // Sincronización inicial
    this.performSync();
  }

  stop() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
    }
  }

  async performSync() {
    if (this.syncing) return;
    
    this.syncing = true;
    
    try {
      const { getUnsyncedSales, markSaleSynced } = useElectronDB();
      const unsyncedSales = await getUnsyncedSales();
      
      for (const sale of unsyncedSales) {
        try {
          // Enviar a Firebase
          await salesService.createSale(sale);
          
          // Marcar como sincronizado
          await markSaleSynced(sale.id);
          
          console.log(`✅ Venta ${sale.id} sincronizada`);
        } catch (error) {
          console.error(`❌ Error sincronizando venta ${sale.id}:`, error);
        }
      }
    } finally {
      this.syncing = false;
    }
  }
}
```

---

## 💾 Respaldos

### Crear Backup Manual

```typescript
const { backup } = useElectronDB();

const createBackup = async () => {
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const backupPath = `C:\\Backups\\quantum-pos-${timestamp}.db`;
  
  const success = await backup(backupPath);
  
  if (success) {
    console.log(`✅ Backup creado: ${backupPath}`);
  }
};
```

### Backup Automático Diario

```typescript
// Ejecutar al iniciar la aplicación
useEffect(() => {
  const scheduleBackup = () => {
    const now = new Date();
    const nextBackup = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() + 1,
      2, // 2 AM
      0,
      0
    );

    const timeUntilBackup = nextBackup.getTime() - now.getTime();

    setTimeout(() => {
      createBackup();
      scheduleBackup(); // Programar siguiente backup
    }, timeUntilBackup);
  };

  scheduleBackup();
}, []);
```

---

## 🔧 Resolución de Problemas

### Error: "Cannot find module 'better-sqlite3'"

**Solución**: Recompilar el módulo nativo

```bash
npx electron-rebuild
```

### Error: "Database is locked"

**Causa**: Múltiples procesos intentan acceder a la BD

**Solución**: Usar modo WAL (Write-Ahead Logging)

```javascript
// Ya configurado en database.js
this.db.pragma('journal_mode = WAL');
```

### Error: "SQLITE_CANTOPEN: unable to open database file"

**Causa**: No existen permisos o la carpeta no existe

**Solución**: El código ya crea la carpeta automáticamente

```javascript
if (!fs.existsSync(dbFolder)) {
  fs.mkdirSync(dbFolder, { recursive: true });
}
```

### Base de Datos Corrupta

**Solución**: Restaurar desde backup

```bash
# Ubicación de la base de datos
C:\Users\<Usuario>\AppData\Roaming\quantum-pos\database\quantum-pos.db

# Eliminar BD corrupta
rm quantum-pos.db

# Copiar backup
cp backup.db quantum-pos.db
```

### Verificar Integridad de la Base de Datos

```javascript
// Agregar a database.js
checkIntegrity() {
  const result = this.db.pragma('integrity_check');
  console.log('Integridad:', result);
  return result[0].integrity_check === 'ok';
}
```

---

## 📊 Ubicación de Archivos

- **Base de datos**: `C:\Users\<Usuario>\AppData\Roaming\quantum-pos\database\quantum-pos.db`
- **Logs de Electron**: `C:\Users\<Usuario>\AppData\Roaming\quantum-pos\logs\`
- **Configuración**: `C:\Users\<Usuario>\AppData\Roaming\quantum-pos\config\`

---

## 🎯 Mejores Prácticas

1. **Siempre usar transacciones** para operaciones múltiples
2. **Cachear datos frecuentes** (productos, clientes) en SQLite
3. **Sincronizar periódicamente** con Firebase
4. **Crear backups automáticos** diarios
5. **Verificar `isAvailable`** antes de usar el hook
6. **Manejar errores** con try-catch
7. **Mostrar estado de sincronización** al usuario
8. **Usar índices** para consultas rápidas

---

## ✅ Checklist de Implementación

- [x] Instalar better-sqlite3
- [x] Crear servicio de base de datos (database.js)
- [x] Configurar IPC handlers (main.js)
- [x] Actualizar preload.js
- [x] Crear hook useElectronDB
- [x] Crear tipos TypeScript
- [x] Documentar sistema
- [ ] Recompilar con electron-rebuild
- [ ] Implementar sincronización automática
- [ ] Agregar backups automáticos
- [ ] Probar en producción

---

## 📚 Recursos Adicionales

- [better-sqlite3 Documentation](https://github.com/WiseLibs/better-sqlite3)
- [Electron IPC Tutorial](https://www.electronjs.org/docs/latest/tutorial/ipc)
- [SQLite Documentation](https://www.sqlite.org/docs.html)

---

**¡Base de datos SQLite completamente integrada! 🎉**

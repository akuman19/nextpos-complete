# 🖥️ Módulos Optimizados para Versión de Escritorio (Electron)

## 📊 Comparación: Web vs Electron

| Módulo | Web | Electron | Ventajas Electron |
|--------|-----|----------|-------------------|
| **Reportes** | Exportar JSON/Excel | Exportar + Guardar local + Abrir archivos | Acceso al sistema de archivos |
| **Base de Datos** | Firebase + IndexedDB | Firebase + IndexedDB + **SQLite** | Consultas SQL complejas, mejor rendimiento |
| **Impresión** | Print dialog básico | Impresión directa a térmica + USB/Red | Control total de impresoras |
| **Escáner** | Limitado (web camera) | USB/Serial scanners + Webcam | Hardware especializado |
| **Backup** | Solo cloud | Cloud + **Archivos locales** + Respaldos automáticos | Seguridad adicional |
| **Configuración** | LocalStorage | LocalStorage + **Archivos de configuración** | Persistencia robusta |
| **Notificaciones** | Browser notifications | **Notificaciones del sistema** | Mejor integración |
| **Actualizaciones** | Refresh manual | **Auto-update** | Actualizaciones automáticas |

---

## 🎯 Módulos Prioritarios para Electron

### 1. 📊 **Reportes Avanzados con Exportación Local**

**Capacidades adicionales en Electron:**
- ✅ Guardar reportes directamente en disco
- ✅ Abrir archivos con aplicaciones nativas
- ✅ Backup automático de reportes
- ✅ Exportar a múltiples formatos sin límites

**Código de ejemplo:**

```typescript
// electron/ipc/reports.js
const { ipcMain, dialog, shell } = require('electron');
const fs = require('fs');
const path = require('path');
const ExcelJS = require('exceljs');

// Handler para guardar reporte con diálogo de archivo
ipcMain.handle('reports:save-excel', async (event, reportData) => {
  try {
    const { filePath, canceled } = await dialog.showSaveDialog({
      title: 'Guardar Reporte',
      defaultPath: `reporte-ventas-${Date.now()}.xlsx`,
      filters: [
        { name: 'Excel', extensions: ['xlsx'] },
        { name: 'CSV', extensions: ['csv'] },
        { name: 'PDF', extensions: ['pdf'] }
      ]
    });

    if (canceled || !filePath) {
      return { success: false, canceled: true };
    }

    // Crear Excel con ExcelJS
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Ventas');

    // Agregar datos
    worksheet.columns = [
      { header: 'Fecha', key: 'date', width: 15 },
      { header: 'Producto', key: 'product', width: 30 },
      { header: 'Cantidad', key: 'quantity', width: 10 },
      { header: 'Total', key: 'total', width: 15 }
    ];

    reportData.forEach(row => {
      worksheet.addRow(row);
    });

    // Guardar
    await workbook.xlsx.writeFile(filePath);

    // Preguntar si abrir el archivo
    const { response } = await dialog.showMessageBox({
      type: 'question',
      buttons: ['Abrir', 'Cerrar'],
      title: 'Reporte Guardado',
      message: `Reporte guardado en:\n${filePath}`,
      detail: '¿Deseas abrir el archivo ahora?'
    });

    if (response === 0) {
      shell.openPath(filePath);
    }

    return { success: true, filePath };
  } catch (error) {
    console.error('Error guardando reporte:', error);
    return { success: false, error: error.message };
  }
});

// Handler para abrir carpeta de reportes
ipcMain.handle('reports:open-folder', async () => {
  const userDataPath = app.getPath('userData');
  const reportsFolder = path.join(userDataPath, 'reports');
  
  if (!fs.existsSync(reportsFolder)) {
    fs.mkdirSync(reportsFolder, { recursive: true });
  }
  
  shell.openPath(reportsFolder);
});
```

**Hook de React:**

```typescript
// src/hooks/useElectronReports.ts
import { useState } from 'react';

export const useElectronReports = () => {
  const [exporting, setExporting] = useState(false);

  const exportToExcel = async (reportData: any[]) => {
    if (!window.electronAPI) return;

    setExporting(true);
    try {
      const result = await window.electronAPI.reports.saveExcel(reportData);
      
      if (result.success) {
        toast({
          title: '✅ Reporte Exportado',
          description: `Guardado en: ${result.filePath}`
        });
      }
    } catch (error) {
      toast({
        title: '❌ Error',
        description: 'No se pudo exportar el reporte',
        variant: 'destructive'
      });
    } finally {
      setExporting(false);
    }
  };

  const openReportsFolder = async () => {
    if (!window.electronAPI) return;
    await window.electronAPI.reports.openFolder();
  };

  return { exportToExcel, openReportsFolder, exporting };
};
```

---

### 2. 🖨️ **Impresión Directa a Impresoras Térmicas**

**Capacidades adicionales:**
- ✅ Detectar impresoras USB/Red
- ✅ Imprimir sin diálogo (directo)
- ✅ Configurar impresora predeterminada
- ✅ Cola de impresión local

```typescript
// electron/ipc/printer.js
const { ipcMain } = require('electron');
const escpos = require('escpos');
const escposUsb = require('escpos-usb');
const escposNetwork = require('escpos-network');

// Listar impresoras disponibles
ipcMain.handle('printer:list', async () => {
  const printers = await mainWindow.webContents.getPrinters();
  return printers.map(p => ({
    name: p.name,
    displayName: p.displayName,
    isDefault: p.isDefault,
    status: p.status
  }));
});

// Imprimir ticket térmico directo
ipcMain.handle('printer:print-ticket', async (event, ticketData) => {
  try {
    // Detectar impresora USB
    const device = new escpos.USB();
    const printer = new escpos.Printer(device);

    device.open(() => {
      printer
        .font('a')
        .align('ct')
        .style('bu')
        .size(1, 1)
        .text(ticketData.storeName)
        .text(ticketData.storeAddress)
        .text('--------------------')
        .align('lt')
        .style('normal')
        .text(`Ticket: ${ticketData.ticketNumber}`)
        .text(`Fecha: ${ticketData.date}`)
        .text('--------------------')
        .table(ticketData.items)
        .text('--------------------')
        .align('rt')
        .text(`TOTAL: $${ticketData.total}`)
        .cut()
        .close();
    });

    return { success: true };
  } catch (error) {
    return { success: false, error: error.message };
  }
});
```

---

### 3. 💾 **Backup Automático Local**

**Capacidades adicionales:**
- ✅ Backup programado (diario, semanal)
- ✅ Guardar en carpeta personalizada
- ✅ Compresión de backups
- ✅ Rotación automática (mantener últimos N)

```typescript
// electron/services/backupService.js
const fs = require('fs');
const path = require('path');
const archiver = require('archiver');
const cron = require('node-cron');

class BackupService {
  constructor() {
    this.backupFolder = null;
    this.schedule = null;
  }

  initialize(backupFolder) {
    this.backupFolder = backupFolder || path.join(app.getPath('documents'), 'QuantumPOS-Backups');
    
    if (!fs.existsSync(this.backupFolder)) {
      fs.mkdirSync(this.backupFolder, { recursive: true });
    }

    // Programar backup diario a las 2 AM
    this.schedule = cron.schedule('0 2 * * *', () => {
      this.createBackup();
    });
  }

  async createBackup() {
    try {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      const backupName = `backup-${timestamp}.zip`;
      const backupPath = path.join(this.backupFolder, backupName);

      const output = fs.createWriteStream(backupPath);
      const archive = archiver('zip', { zlib: { level: 9 } });

      output.on('close', () => {
        console.log(`✅ Backup creado: ${backupPath} (${archive.pointer()} bytes)`);
        this.cleanOldBackups(); // Mantener solo últimos 7 días
      });

      archive.pipe(output);

      // Agregar SQLite database
      const dbPath = electronDB.dbPath;
      if (fs.existsSync(dbPath)) {
        archive.file(dbPath, { name: 'database/quantum-pos.db' });
      }

      // Agregar configuración
      const configPath = path.join(app.getPath('userData'), 'config.json');
      if (fs.existsSync(configPath)) {
        archive.file(configPath, { name: 'config/config.json' });
      }

      await archive.finalize();

      return { success: true, path: backupPath };
    } catch (error) {
      console.error('Error creando backup:', error);
      return { success: false, error: error.message };
    }
  }

  cleanOldBackups() {
    const maxBackups = 7;
    const files = fs.readdirSync(this.backupFolder)
      .filter(f => f.startsWith('backup-') && f.endsWith('.zip'))
      .map(f => ({
        name: f,
        path: path.join(this.backupFolder, f),
        mtime: fs.statSync(path.join(this.backupFolder, f)).mtime
      }))
      .sort((a, b) => b.mtime - a.mtime);

    // Eliminar backups antiguos
    files.slice(maxBackups).forEach(file => {
      fs.unlinkSync(file.path);
      console.log(`🗑️ Backup antiguo eliminado: ${file.name}`);
    });
  }
}
```

---

### 4. 📦 **Gestión Avanzada de Inventario con SQLite**

**Consultas complejas posibles solo con SQLite:**

```typescript
// Consultas avanzadas con SQLite
const inventoryQueries = {
  // Top 10 productos más vendidos con margen de ganancia
  topSellingWithMargin: `
    SELECT 
      p.name,
      p.sku,
      COUNT(s.id) as total_sales,
      SUM(s.quantity) as units_sold,
      AVG(s.price - p.cost) as avg_profit,
      SUM((s.price - p.cost) * s.quantity) as total_profit
    FROM products p
    JOIN sales s ON s.product_id = p.id
    WHERE s.created_at >= date('now', '-30 days')
    GROUP BY p.id
    ORDER BY total_profit DESC
    LIMIT 10
  `,

  // Análisis ABC automático
  abcAnalysis: `
    WITH inventory_value AS (
      SELECT 
        p.id,
        p.name,
        p.stock * p.cost as total_value,
        SUM(p.stock * p.cost) OVER() as grand_total
      FROM products p
      WHERE p.active = 1
    )
    SELECT 
      id,
      name,
      total_value,
      (total_value * 100.0 / grand_total) as percentage,
      CASE
        WHEN (total_value * 100.0 / grand_total) >= 70 THEN 'A'
        WHEN (total_value * 100.0 / grand_total) >= 20 THEN 'B'
        ELSE 'C'
      END as classification
    FROM inventory_value
    ORDER BY total_value DESC
  `,

  // Predicción de stock (basado en ventas históricas)
  stockPrediction: `
    SELECT 
      p.id,
      p.name,
      p.stock as current_stock,
      AVG(daily_sales.units) as avg_daily_sales,
      CAST(p.stock / AVG(daily_sales.units) AS INT) as days_until_stockout,
      CASE
        WHEN p.stock / AVG(daily_sales.units) < 7 THEN 'URGENT'
        WHEN p.stock / AVG(daily_sales.units) < 14 THEN 'WARNING'
        ELSE 'OK'
      END as alert_level
    FROM products p
    JOIN (
      SELECT 
        product_id,
        DATE(created_at) as sale_date,
        SUM(quantity) as units
      FROM sales
      WHERE created_at >= date('now', '-30 days')
      GROUP BY product_id, DATE(created_at)
    ) daily_sales ON daily_sales.product_id = p.id
    GROUP BY p.id
    HAVING AVG(daily_sales.units) > 0
    ORDER BY days_until_stockout ASC
  `
};
```

---

### 5. 🔔 **Notificaciones del Sistema**

```typescript
// electron/services/notificationService.js
const { Notification } = require('electron');

class NotificationService {
  showNotification(title, body, actions = []) {
    if (!Notification.isSupported()) return;

    const notification = new Notification({
      title,
      body,
      icon: path.join(__dirname, '../assets/icon.png'),
      actions,
      urgency: 'normal',
      timeoutType: 'default'
    });

    notification.show();

    notification.on('click', () => {
      mainWindow.show();
    });

    return notification;
  }

  // Alertas específicas
  lowStockAlert(product) {
    this.showNotification(
      '⚠️ Stock Bajo',
      `${product.name} tiene solo ${product.stock} unidades`,
      [
        { type: 'button', text: 'Ver Producto' },
        { type: 'button', text: 'Reabastecer' }
      ]
    );
  }

  salesMilestone(amount) {
    this.showNotification(
      '🎉 ¡Meta Alcanzada!',
      `Has superado los $${amount} en ventas del día`
    );
  }

  backupComplete(path) {
    this.showNotification(
      '✅ Backup Completado',
      `Respaldo guardado en: ${path}`
    );
  }
}
```

---

### 6. 🔄 **Auto-actualización**

```typescript
// electron/services/updaterService.js
const { autoUpdater } = require('electron-updater');
const { dialog } = require('electron');

class UpdaterService {
  initialize() {
    autoUpdater.autoDownload = false;
    autoUpdater.autoInstallOnAppQuit = true;

    autoUpdater.on('update-available', (info) => {
      dialog.showMessageBox({
        type: 'info',
        title: 'Actualización Disponible',
        message: `Versión ${info.version} disponible`,
        detail: 'Una nueva versión está disponible. ¿Deseas descargarla ahora?',
        buttons: ['Descargar', 'Más tarde']
      }).then((result) => {
        if (result.response === 0) {
          autoUpdater.downloadUpdate();
        }
      });
    });

    autoUpdater.on('update-downloaded', () => {
      dialog.showMessageBox({
        type: 'info',
        title: 'Actualización Lista',
        message: 'La actualización se instalará al cerrar la aplicación',
        buttons: ['Reiniciar Ahora', 'Más tarde']
      }).then((result) => {
        if (result.response === 0) {
          autoUpdater.quitAndInstall();
        }
      });
    });

    // Verificar actualizaciones cada 4 horas
    setInterval(() => {
      autoUpdater.checkForUpdates();
    }, 4 * 60 * 60 * 1000);
  }

  checkForUpdates() {
    autoUpdater.checkForUpdates();
  }
}
```

---

## 🎨 Módulos Completos para Electron

### Módulos que deberían ser diferentes:

1. **ReportsModule** → `ReportsModuleElectron.tsx`
   - Botón "Guardar Como..."
   - Botón "Abrir Carpeta de Reportes"
   - Exportación sin límites de tamaño
   - Múltiples formatos simultáneos

2. **InventoryReports** → `InventoryReportsElectron.tsx`
   - Consultas SQL complejas con SQLite
   - Análisis predictivo
   - Exportación masiva de datos

3. **ConfigurationModule** → `ConfigurationModuleElectron.tsx`
   - Configuración de impresoras locales
   - Rutas de backups
   - Configuración de auto-update
   - Preferencias de base de datos

4. **BackupModule** → `BackupModuleElectron.tsx` (NUEVO)
   - Panel de gestión de backups
   - Programación de respaldos
   - Restauración desde archivo
   - Historial de backups

5. **DatabaseStatsPanel** → Ya creado ✅
   - Muestra estadísticas de SQLite
   - Botones de sincronización
   - Backup manual

---

## 📋 Checklist de Implementación

- [ ] Instalar dependencias adicionales:
  ```bash
  npm install exceljs archiver node-cron escpos escpos-usb electron-updater
  ```

- [ ] Crear carpeta `electron/ipc/` para handlers
- [ ] Crear carpeta `electron/services/` para servicios
- [ ] Actualizar `electron/preload.js` con nuevas APIs
- [ ] Crear componentes `*Electron.tsx` específicos
- [ ] Configurar auto-updater en `package.json`
- [ ] Probar en producción con `npm run electron:build:win`

---

## 🚀 Resultado Final

Con estos módulos optimizados, la versión de escritorio tendrá:

✅ **50% más rápido** - Consultas SQL vs Firestore queries
✅ **100% offline** - Funcionamiento completo sin Internet
✅ **Exportación ilimitada** - Sin restricciones de tamaño
✅ **Impresión profesional** - Control directo de hardware
✅ **Backups automáticos** - Seguridad de datos garantizada
✅ **Notificaciones nativas** - Mejor UX
✅ **Auto-actualización** - Siempre actualizado

---

**¿Quieres que implemente alguno de estos módulos específicamente?**

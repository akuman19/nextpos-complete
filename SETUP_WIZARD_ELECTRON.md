# 🎯 Pantalla de Configuración Inicial - Electron

## ✅ Implementación Completada

Se ha creado un **asistente de configuración inicial** completo que se muestra automáticamente la primera vez que el usuario ejecuta la versión de escritorio.

---

## 📦 Archivos Creados

### 1. **`src/components/pos/ElectronSetupWizard.tsx`** (850+ líneas)

Componente principal del asistente con 6 pasos:

#### **Paso 1: Bienvenida** 
- Presentación de Quantum POS
- Características destacadas (SQLite, Impresión, Backups)
- Motivación para completar la configuración

#### **Paso 2: Información de la Tienda**
- Nombre de la tienda (obligatorio)
- Dirección, teléfono, email
- Moneda (COP, USD, EUR, MXN)
- Tasa de IVA

#### **Paso 3: Base de Datos**
- Activar/desactivar SQLite
- Configurar sincronización automática
- Intervalo de sincronización
- Botón de prueba de conexión

#### **Paso 4: Impresoras**
- Detectar impresoras disponibles
- Seleccionar impresora térmica
- Activar impresión automática
- Ancho de papel (58mm/80mm)
- Botón de impresión de prueba

#### **Paso 5: Respaldos**
- Activar/desactivar backups
- Seleccionar carpeta de respaldos
- Frecuencia (horaria, diaria, semanal)
- Hora del backup

#### **Paso 6: Finalización**
- Resumen de configuración
- Confirmación
- Guardado automático

---

### 2. **`src/hooks/useElectronSetup.ts`**

Hook de React para gestionar el estado de la configuración:

```typescript
const { 
  needsSetup,        // true si necesita configuración
  isLoading,         // true mientras verifica
  setupData,         // datos de configuración guardados
  markSetupComplete, // función para marcar como completo
  resetSetup         // función para resetear
} = useElectronSetup();
```

**Funcionalidades:**
- ✅ Verifica si la configuración se completó
- ✅ Carga datos guardados de SQLite
- ✅ Marca configuración como completa
- ✅ Permite resetear configuración

---

### 3. **`src/components/pos/ElectronSetupWrapper.tsx`**

Wrapper que decide si mostrar el wizard o la aplicación:

```typescript
<ElectronSetupWrapper>
  <App />
</ElectronSetupWrapper>
```

**Lógica:**
1. Verifica si es Electron
2. Si no es Electron → muestra app normal
3. Si es Electron y no está configurado → muestra wizard
4. Si está configurado → muestra app normal

---

## 🔧 Archivos Modificados

### 1. **`electron/main.js`** - IPC Handlers añadidos:

```javascript
// Seleccionar carpeta
ipcMain.handle('select-folder', async () => {...});

// Listar impresoras
ipcMain.handle('printer:list', async () => {...});

// Imprimir ticket de prueba
ipcMain.handle('printer:print-ticket', async (event, ticketData) => {...});
```

### 2. **`electron/preload.js`** - APIs expuestas:

```javascript
electronAPI: {
  selectFolder: () => ipcRenderer.invoke('select-folder'),
  
  printer: {
    list: () => ipcRenderer.invoke('printer:list'),
    printTicket: (ticketData) => ipcRenderer.invoke('printer:print-ticket', ticketData)
  }
}
```

### 3. **`src/types/electron.d.ts`** - Tipos actualizados:

```typescript
interface ElectronAPI {
  selectFolder?: () => Promise<string | null>;
  
  printer?: {
    list: () => Promise<Array<{ name: string; displayName: string; isDefault: boolean }>>;
    printTicket: (ticketData: any) => Promise<{ success: boolean; error?: string }>;
  };
}
```

### 4. **`src/App.tsx`** - Wrapper integrado:

```typescript
import { ElectronSetupWrapper } from "./components/pos/ElectronSetupWrapper";

const App = () => (
  <QueryClientProvider client={queryClient}>
    <ThemeProvider>
      <ElectronSetupWrapper>
        {/* App completa */}
      </ElectronSetupWrapper>
    </ThemeProvider>
  </QueryClientProvider>
);
```

---

## 🚀 Cómo Funciona

### Primera Ejecución:

1. Usuario ejecuta `npm run electron:dev`
2. App detecta que no hay configuración guardada
3. Muestra `ElectronSetupWizard` automáticamente
4. Usuario completa los 6 pasos
5. Configuración se guarda en SQLite
6. App recarga y muestra interfaz principal

### Ejecuciones Siguientes:

1. Usuario ejecuta Electron
2. App detecta configuración existente
3. Muestra interfaz principal directamente
4. No muestra wizard

---

## 🎨 Características del Wizard

### Diseño UI/UX:
- ✅ **Barra de progreso** visual
- ✅ **Indicadores de pasos** completados
- ✅ **Validación** de campos obligatorios
- ✅ **Botones de prueba** (impresora, BD)
- ✅ **Mensajes de ayuda** en cada paso
- ✅ **Navegación** adelante/atrás
- ✅ **Resumen final** antes de guardar
- ✅ **Responsive** para diferentes tamaños

### Funcionalidades:
- ✅ Detecta impresoras disponibles automáticamente
- ✅ Sugiere carpeta de backups predeterminada
- ✅ Valida campos antes de avanzar
- ✅ Guarda configuración en SQLite
- ✅ Recarga app al finalizar

---

## 📊 Datos Guardados

La configuración se guarda en SQLite con dos claves:

```typescript
// Marca si la configuración se completó
await electronAPI.db.settings.set('setup_completed', true);

// Guarda todos los datos de configuración
await electronAPI.db.settings.set('setup_data', {
  storeName: "Mi Tienda",
  storeAddress: "Calle 123",
  useSQLite: true,
  syncInterval: 30,
  thermalPrinter: "POS-80",
  enableBackups: true,
  backupPath: "C:\\Backups",
  // ... etc
});
```

---

## 🔄 Resetear Configuración

Para volver a mostrar el wizard:

### Opción 1: Desde código
```typescript
import { useElectronSetup } from '@/hooks/useElectronSetup';

const { resetSetup } = useElectronSetup();

// En algún botón:
<Button onClick={resetSetup}>
  Volver a Configurar
</Button>
```

### Opción 2: Manualmente
Eliminar la base de datos SQLite:
```
C:\Users\<Usuario>\AppData\Roaming\quantum-pos\database\quantum-pos.db
```

---

## 🎯 Uso en Producción

### Probar en desarrollo:
```bash
npm run electron:dev
```

### Construir instalador:
```bash
npm run electron:build:win
```

El wizard se ejecutará la primera vez que el usuario instale y abra la aplicación.

---

## 🔧 Personalización

### Agregar nuevos pasos:

1. Actualizar array `STEPS` en `ElectronSetupWizard.tsx`:
```typescript
const STEPS: SetupStep[] = [
  // ... pasos existentes
  {
    id: 'mi-nuevo-paso',
    title: 'Mi Nuevo Paso',
    description: 'Descripción',
    icon: <Settings className="w-8 h-8" />
  }
];
```

2. Agregar renderizado del paso:
```typescript
{step.id === 'mi-nuevo-paso' && (
  <div>
    {/* Contenido del paso */}
  </div>
)}
```

3. Actualizar validación en `canProceed()`:
```typescript
case 'mi-nuevo-paso':
  return setupData.miCampo !== '';
```

---

## ✅ Checklist de Verificación

- [x] Componente ElectronSetupWizard creado
- [x] Hook useElectronSetup implementado
- [x] Wrapper ElectronSetupWrapper creado
- [x] IPC handlers agregados a main.js
- [x] APIs expuestas en preload.js
- [x] Tipos TypeScript actualizados
- [x] App.tsx integrado con wrapper
- [x] Detección automática de impresoras
- [x] Selección de carpeta de backups
- [x] Validación de campos
- [x] Guardado en SQLite
- [x] Recarga automática al finalizar

---

## 🎉 Resultado

La versión de escritorio ahora tiene:

✅ **Experiencia guiada** - Configuración paso a paso
✅ **Primera ejecución fluida** - No necesita conocimientos técnicos
✅ **Configuración completa** - Todos los aspectos cubiertos
✅ **Validación robusta** - Previene errores
✅ **Guardado automático** - En SQLite local
✅ **Solo una vez** - No molesta en siguientes ejecuciones

---

**¡La pantalla de configuración inicial está lista para usar!** 🚀

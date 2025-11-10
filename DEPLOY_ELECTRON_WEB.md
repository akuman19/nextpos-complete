# Deploy Web de Electron - NextPOS

Este documento explica cómo configurar y desplegar una versión web específica de la aplicación Electron NextPOS.

## Configuración

### 1. Scripts Disponibles

- `npm run build:web-electron` - Construye la aplicación para web (solo funcionalidades compatibles)
- `npm run deploy:electron-web` - Construye y despliega en Firebase Hosting
- `npm run prebuild:electron-web` - Limpia y prepara archivos para build web

### 2. Configuración de Firebase

El proyecto está configurado para desplegar en Firebase Hosting con la configuración `electron`:

```json
{
  "hosting": {
    "electron": {
      "public": "dist-electron",
      "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
      "rewrites": [
        {
          "source": "**",
          "destination": "/index.html"
        }
      ]
    }
  }
}
```

### 3. Funcionalidades Incluidas en Web

✅ **Disponibles:**
- Gestión de inventario
- Sistema de ventas
- Dashboard y reportes
- Gestión de usuarios
- Categorías y productos
- Clientes
- Analytics
- Modo táctil
- Sistema de pagos
- Modo offline limitado

❌ **No Disponibles:**
- Base de datos local SQLite
- Impresión directa
- Acceso al sistema de archivos
- Respaldos locales
- Proveedores (simplificado)
- Backend Java integrado
- Escáner de códigos de barras (funcionalidad eliminada)

### 4. Diferencias Técnicas

#### Build Configuration
- Output directory: `dist-electron` (en lugar de `dist`)
- Excluye módulos nativos como `better-sqlite3`, `escpos`, etc.
- Variables de entorno específicas para web

#### Runtime Detection
```typescript
import { isElectronWeb, getAvailableFeatures } from '@/config/electronWeb';

const features = getAvailableFeatures();

if (features.barcode) {
  // Funcionalidad de códigos de barras disponible
} else {
  // Mostrar entrada manual de códigos
}

if (isElectronWeb()) {
  // Lógica específica para web
  console.log('Ejecutándose en modo web - Sin escáner');
} else {
  // Lógica para Electron desktop
  console.log('Ejecutándose en Electron desktop');
}
```

## Deployment

### 1. Deploy Manual

```bash
# Preparar y construir
npm run build:web-electron

# Desplegar en Firebase
firebase deploy --only hosting:electron
```

### 2. Deploy Automatizado

```bash
# Un solo comando para todo
npm run deploy:electron-web
```

### 3. Verificación del Deploy

Después del deploy, verifica que:
- La aplicación carga correctamente
- No hay errores de módulos nativos
- Las funcionalidades web funcionan
- El modo offline básico opera

## Configuración de Entorno

### Variables de Entorno

Crea un archivo `.env.production` con:

```env
VITE_FIREBASE_API_KEY=tu_api_key
VITE_FIREBASE_AUTH_DOMAIN=tu_dominio
VITE_FIREBASE_PROJECT_ID=tu_proyecto_id
VITE_FIREBASE_STORAGE_BUCKET=tu_bucket
VITE_FIREBASE_MESSAGING_SENDER_ID=tu_sender_id
VITE_FIREBASE_APP_ID=tu_app_id
ELECTRON_WEB=true
```

### Configuración de Funcionalidades

Edita `src/config/electronWeb.ts` para personalizar qué funcionalidades están disponibles en la versión web.

## Troubleshooting

### Error: Módulo no encontrado
Si ves errores sobre módulos como `better-sqlite3` o `escpos`:
1. Verifica que estén en la lista `external` en `vite.config.ts`
2. Asegúrate de usar el modo `electron-web`

### Error: Process is not defined
Agrega en `vite.config.ts`:
```typescript
define: {
  'process.env.NODE_ENV': JSON.stringify(mode),
  'global': 'globalThis'
}
```

### Firebase Deploy Error
1. Verifica que `firebase-tools` esté instalado: `npm install -g firebase-tools`
2. Inicia sesión: `firebase login`
3. Verifica el proyecto: `firebase projects:list`

## Estructura de Archivos

```
dist-electron/          # Build output para web
src/config/electronWeb.ts  # Configuración específica
scripts/prebuild-electron-web.cjs  # Script de limpieza
firebase.json           # Configuración de hosting
vite.config.ts         # Configuración de build
```

## Consideraciones de Seguridad

- No incluir claves privadas en el código
- Usar variables de entorno para configuración
- Validar datos en el frontend y backend
- Implementar autenticación adecuada

## Monitoreo

Una vez desplegado, monitorea:
- Performance de la aplicación web
- Errores en la consola del navegador
- Uso de Firebase services
- Feedback de usuarios sobre funcionalidades faltantes
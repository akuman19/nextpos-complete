# Quantum Point of Sale - Versión Electron

## 🚀 Desarrollo

Para ejecutar la aplicación en modo desarrollo con Electron:

```bash
npm run electron:dev
```

Este comando iniciará Vite y Electron simultáneamente.

## 📦 Empaquetar la Aplicación

### Windows (Instalador + Portable)
```bash
npm run electron:build:win
```

Esto generará:
- `Quantum POS Setup 1.0.0.exe` - Instalador NSIS
- `Quantum POS 1.0.0.exe` - Versión portable (no requiere instalación)

### macOS
```bash
npm run electron:build:mac
```

Genera archivos `.dmg` y `.zip`

### Linux
```bash
npm run electron:build:linux
```

Genera archivos `.AppImage` y `.deb`

### Todas las plataformas
```bash
npm run electron:build
```

## 📁 Salida

Los archivos empaquetados se guardarán en la carpeta `release/`

## 🎨 Íconos

Coloca tus íconos en la carpeta `build/`:
- `icon.ico` - Para Windows (256x256 px)
- `icon.icns` - Para macOS
- `icon.png` - Para Linux (512x512 px)

Puedes generar íconos fácilmente desde una imagen PNG usando herramientas online como:
- https://icoconvert.com/
- https://cloudconvert.com/

## 📝 Configuración

Edita `package.json` en la sección `"build"` para personalizar:
- `appId`: Identificador único de la aplicación
- `productName`: Nombre del producto
- Configuraciones específicas de cada plataforma

## 🔧 Solución de Problemas

### Error: "Cannot find module electron"
```bash
npm install
```

### Puerto 5173 en uso
Cambia el puerto en `vite.config.ts` y `electron/main.js`

### Problemas con Firebase en Electron
Asegúrate de que Firebase esté correctamente configurado y que tengas acceso a internet.

## 📋 Requisitos del Sistema

- Node.js 16 o superior
- npm 7 o superior
- Windows 10+, macOS 10.13+, o Linux (Ubuntu 18.04+)

## 🎯 Características de la Versión Electron

- ✅ Aplicación de escritorio nativa
- ✅ Funciona sin navegador
- ✅ Acceso completo al sistema de archivos
- ✅ Mejor integración con hardware (impresoras, scanners USB)
- ✅ Instalador profesional
- ✅ Actualizaciones automáticas (configurable)
- ✅ Modo offline mejorado

## 📚 Más Información

- [Documentación de Electron](https://www.electronjs.org/docs)
- [Documentación de electron-builder](https://www.electron.build/)

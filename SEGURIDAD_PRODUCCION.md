# 🔒 Guía de Seguridad y Limpieza para Producción

## ✅ Implementaciones de Seguridad

### 1. 🚫 Desactivar Selección de Texto
**Archivo:** `src/index.css`

- ✅ Texto no seleccionable (comportamiento de app nativa)
- ✅ Inputs y textareas SI seleccionables (funcionalidad necesaria)
- ✅ Imágenes no arrastrables
- ✅ Links sin comportamiento de navegador

### 2. 🗄️ Forzar SQLite en Producción
**Archivos:** `src/config/productionConfig.ts`, `src/main.tsx`

- ✅ localStorage advertido (no bloqueado totalmente para compatibilidad)
- ✅ SQLite como almacenamiento principal en producción
- ✅ Limpieza automática de datos temporales
- ✅ Verificación de disponibilidad de SQLite

### 3. 🧹 Limpieza Automática
**Archivos:** `electron/cleanup.cjs`, `electron/main.cjs`

En producción se limpia automáticamente:
- ✅ Cache de Electron
- ✅ Local Storage
- ✅ Session Storage
- ✅ IndexedDB
- ✅ GPU Cache
- ✅ Code Cache

### 4. 🔐 Bloqueos de Seguridad
**Archivo:** `electron/main.cjs`

Bloqueados en producción:
- ✅ Menú contextual (clic derecho)
- ✅ DevTools (F12, Ctrl+Shift+I/J/C)
- ✅ Recargar página (F5, Ctrl+R)
- ✅ Menu bar de la aplicación

### 5. 🎯 Comportamiento de App Nativa

#### CSS Global (`src/index.css`):
```css
/* Desactivar selección de texto */
* {
  user-select: none;
  -webkit-user-select: none;
}

/* Excepto inputs */
input, textarea {
  user-select: text;
}

/* Sin arrastrar imágenes */
img {
  -webkit-user-drag: none;
  pointer-events: none;
}
```

#### Electron (`electron/main.cjs`):
- Sin menú de aplicación
- Sin menú contextual
- Sin atajos de desarrollador
- DevTools desactivados

## 📋 Checklist Pre-Empaquetado

### Antes de Ejecutar el Build:

```powershell
# 1. Limpiar proyecto
npm run prebuild:clean

# 2. Verificar que no existan archivos sensibles
# - .env.local
# - .env.development
# - test-results.json
# - *.sqlite (bases de datos de prueba)

# 3. Verificar iconos
# ✓ build/icon.ico
# ✓ public/nextpos-icon.ico
# ✓ public/nextpos-logo.png

# 4. Ejecutar build de producción
npm run build:production

# 5. Probar el build
npm run preview

# 6. Crear instalador
npm run electron:build:win
```

## 🚀 Proceso de Build Limpio

### Opción Automática (Recomendada):
```powershell
npm run electron:build:win
```
Este comando automáticamente:
1. Ejecuta `prebuild:clean` (limpia todo)
2. Ejecuta `build:production` (build limpio)
3. Ejecuta `electron-builder` (crea instalador)

### Opción Manual (Paso a Paso):
```powershell
# Paso 1: Limpiar
npm run prebuild:clean

# Paso 2: Build
npm run build:production

# Paso 3: Verificar build
npm run preview

# Paso 4: Crear instalador
electron-builder --win
```

## 🔍 Verificaciones de Seguridad

### En Desarrollo:
- ✅ DevTools disponibles
- ✅ Hot reload funciona
- ✅ Console.log visible
- ✅ localStorage funciona
- ✅ Menú contextual disponible

### En Producción:
- ❌ DevTools bloqueados (F12, Ctrl+Shift+I)
- ❌ Hot reload desactivado
- ❌ Console.log desactivado (opcional)
- ⚠️ localStorage advertido (no bloqueado)
- ❌ Menú contextual bloqueado
- ❌ Recargar página bloqueado (F5, Ctrl+R)
- ✅ SQLite como almacenamiento principal
- ✅ Texto no seleccionable (excepto inputs)
- ✅ Imágenes no arrastrables

## 🗄️ Almacenamiento de Datos

### Modo Desarrollo:
- localStorage + Firebase (sincronización)
- SQLite (offline)

### Modo Producción (Electron):
- **SQLite como principal** (datos locales)
- Firebase (sincronización en línea)
- localStorage minimizado (solo configuración crítica)

## 📝 Archivos Importantes

### Seguridad:
- `electron/main.cjs` - Configuración principal, bloqueos
- `electron/cleanup.cjs` - Limpieza automática
- `src/config/productionConfig.ts` - Configuración de producción
- `src/index.css` - Estilos de app nativa

### Build:
- `scripts/prebuild.cjs` - Script de limpieza pre-build
- `.env.production` - Variables de entorno de producción
- `package.json` - Scripts de build

### Assets:
- `build/icon.ico` - Icono del instalador Windows
- `public/nextpos-icon.ico` - Icono de la ventana
- `public/nextpos-logo.png` - Logo de la app

## ⚙️ Variables de Entorno

### `.env.production`:
```env
NODE_ENV=production
VITE_APP_MODE=production
VITE_DISABLE_CONSOLE=true
VITE_FORCE_SQLITE=true
VITE_ENABLE_DEVTOOLS=false
```

## 🧪 Pruebas Post-Build

### 1. Probar instalador:
```powershell
# Instalar
.\release\NextPOS Setup 1.0.0.exe

# Verificar:
# - Instalación exitosa
# - Shortcuts creados
# - App inicia correctamente
```

### 2. Probar versión portable:
```powershell
# Ejecutar directamente
.\release\NextPOS 1.0.0.exe

# Verificar:
# - Inicia sin instalación
# - SQLite funciona
# - No se puede seleccionar texto
# - Clic derecho bloqueado
# - F12 bloqueado
```

### 3. Verificar seguridad:
- [ ] No se puede abrir DevTools
- [ ] No se puede seleccionar texto (excepto inputs)
- [ ] No se puede arrastrar imágenes
- [ ] Clic derecho no muestra menú
- [ ] F5/Ctrl+R no recarga
- [ ] SQLite guarda datos localmente
- [ ] App se comporta como nativa

## 📦 Resultado Final

### Archivos Generados:
```
release/
  ├── NextPOS Setup 1.0.0.exe   (~150-200 MB)
  ├── NextPOS 1.0.0.exe         (~150-200 MB)
  ├── win-unpacked/             (Archivos desempaquetados)
  └── builder-debug.yml         (Log de build)
```

### Distribución:
- **Instalador NSIS**: Para usuarios finales
- **Portable**: Para demos o pruebas sin instalación

## 🎯 Beneficios Implementados

1. **Seguridad:**
   - ✅ Datos locales protegidos con SQLite
   - ✅ localStorage minimizado
   - ✅ DevTools bloqueados
   - ✅ Menús de desarrollo bloqueados

2. **Experiencia de Usuario:**
   - ✅ Se comporta como app nativa
   - ✅ Sin comportamientos de navegador
   - ✅ Interfaz limpia y profesional

3. **Rendimiento:**
   - ✅ Build optimizado
   - ✅ Sin datos de desarrollo
   - ✅ Cache limpio
   - ✅ SQLite rápido y eficiente

4. **Profesionalismo:**
   - ✅ No parece una página web
   - ✅ No se puede copiar/pegar arbitrariamente
   - ✅ Icono personalizado
   - ✅ Instalador profesional

## 🚀 Comando Final para Producción

```powershell
# TODO EN UNO: Limpiar + Build + Crear Instalador
npm run electron:build:win
```

**Tiempo estimado:** 5-10 minutos  
**Resultado:** Aplicación lista para distribución 🎉

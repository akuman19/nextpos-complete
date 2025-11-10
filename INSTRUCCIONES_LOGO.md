# Instrucciones para Configurar el Logo de NextPOS

## Archivos que necesitas crear

### 1. Logo PNG (para web y login)
**Archivo**: `public/nextpos-logo.png`
- Guarda la imagen del logo que te proporcioné como `nextpos-logo.png` en la carpeta `public/`
- Tamaño recomendado: 512x512 píxeles
- Formato: PNG con fondo transparente

### 2. Icono ICO (para Electron y favicon)
**Archivo**: `public/nextpos-icon.ico`

#### Opción A: Convertir online (más fácil)
1. Ve a https://convertio.co/es/png-ico/ o https://www.icoconverter.com/
2. Sube la imagen `nextpos-logo.png`
3. Selecciona tamaños múltiples: 16x16, 32x32, 48x48, 64x64, 128x128, 256x256
4. Descarga el archivo `.ico` generado
5. Guárdalo como `public/nextpos-icon.ico`

#### Opción B: Usar ImageMagick (línea de comandos)
```bash
# Instalar ImageMagick primero: https://imagemagick.org/
magick convert nextpos-logo.png -define icon:auto-resize=256,128,64,48,32,16 nextpos-icon.ico
```

#### Opción C: Usar GIMP (software gratuito)
1. Abre GIMP: https://www.gimp.org/
2. Abre `nextpos-logo.png`
3. Ve a Imagen → Escalar imagen → 256x256 px
4. Exportar como → `nextpos-icon.ico`
5. Marca todas las opciones de tamaño en el diálogo

## Estructura final de archivos

```
public/
  ├── nextpos-logo.png      ← Logo para login y setup (512x512 px)
  ├── nextpos-icon.ico      ← Icono para Electron y favicon (multi-tamaño)
  ├── favicon.ico           ← (Opcional) Copia de nextpos-icon.ico
  └── robots.txt
```

## Dónde se usa cada archivo

### `nextpos-logo.png` se usa en:
- ✅ **LoginForm** - Logo principal del formulario de inicio de sesión
- ✅ **ElectronSetupWizard** - Logo en el paso de bienvenida
- ✅ **index.html** - Meta tags de Open Graph y Twitter

### `nextpos-icon.ico` se usa en:
- ✅ **electron/main.cjs** - Icono de la ventana de Electron (Windows/Linux)
- ✅ **index.html** - Favicon del navegador
- ✅ **Barra de tareas** - Icono cuando la app está ejecutándose
- ✅ **Instalador** - Icono del ejecutable (cuando se compile con electron-builder)

## Verificar que funciona

### En la aplicación web:
1. Abre http://localhost:5173
2. Verifica el favicon en la pestaña del navegador
3. Ve al login y verifica que aparezca el logo grande

### En Electron:
1. Ejecuta `npm run electron:dev`
2. Verifica que el logo aparezca en el wizard de configuración
3. Verifica el icono en la barra de tareas de Windows
4. Verifica el icono en la esquina superior izquierda de la ventana

## Notas importantes

- 🎨 El logo PNG debe tener **fondo transparente** para verse bien en modo oscuro
- 📏 El ICO debe contener **múltiples tamaños** (16, 32, 48, 64, 128, 256 px)
- 🔄 Si cambias los logos, limpia el caché del navegador (Ctrl+Shift+R)
- 💾 En producción, los logos se incluirán automáticamente en el build

## Solución de problemas

**Si el logo no aparece en el login:**
- Verifica que `public/nextpos-logo.png` existe
- Recarga con Ctrl+Shift+R para limpiar caché
- Revisa la consola del navegador por errores 404

**Si el icono no aparece en Electron:**
- Verifica que `public/nextpos-icon.ico` existe
- Cierra y vuelve a abrir la aplicación Electron
- Verifica el tamaño del archivo ICO (debe ser > 50KB para multi-tamaño)

**Si el favicon no aparece en el navegador:**
- Cierra todas las pestañas del sitio
- Limpia caché del navegador
- Abre en modo incógnito para probar

## ¿Necesitas ayuda?

Si tienes problemas convirtiendo la imagen a ICO, puedes:
1. Enviarme la imagen PNG y yo la convierto
2. Usar un servicio online como https://convertio.co/es/png-ico/
3. Usar Photoshop, GIMP o cualquier editor que soporte ICO

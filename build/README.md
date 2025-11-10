# Íconos para Quantum POS

## 📝 Instrucciones

He creado un ícono SVG temporal en `icon.svg`. Para generar los íconos necesarios para cada plataforma:

### Opción 1: Usar herramientas online (Recomendado)

1. Ve a https://cloudconvert.com/svg-to-ico
2. Sube `icon.svg`
3. Configura el tamaño a 256x256 píxeles
4. Descarga como `icon.ico` y guárdalo aquí

Para macOS (.icns):
- Usa https://cloudconvert.com/svg-to-icns

Para Linux (.png):
- Usa https://cloudconvert.com/svg-to-png
- Tamaño: 512x512 píxeles

### Opción 2: Reemplazar con tu propio ícono

Simplemente reemplaza `icon.svg` con tu diseño y sigue las instrucciones arriba.

### Opción 3: Usar ImageMagick (si lo tienes instalado)

```bash
# Para Windows (.ico)
magick convert -density 256x256 -background transparent icon.svg -define icon:auto-resize -colors 256 icon.ico

# Para Linux (.png)
magick convert -density 512x512 -background transparent icon.svg icon.png

# Para macOS (.icns) - requiere pasos adicionales
```

## 📋 Archivos Necesarios

Coloca los siguientes archivos en esta carpeta `build/`:

- ✅ `icon.svg` - Ya creado (temporal)
- ⏳ `icon.ico` - Para Windows (256x256 px o multitamaño)
- ⏳ `icon.icns` - Para macOS (si vas a compilar para Mac)
- ⏳ `icon.png` - Para Linux (512x512 px)

## 🎨 Especificaciones Técnicas

### Windows (.ico)
- Formato: ICO multitamaño
- Tamaños recomendados: 16x16, 32x32, 48x48, 256x256
- Fondo: Transparente

### macOS (.icns)
- Formato: ICNS
- Tamaños: 16x16 hasta 1024x1024
- Fondo: Transparente

### Linux (.png)
- Formato: PNG
- Tamaño: 512x512 píxeles
- Fondo: Transparente

## 🚀 Notas

- El ícono SVG incluido es temporal y básico
- Te recomiendo diseñar un ícono profesional o contratar a un diseñador
- Los íconos son opcionales para desarrollo, pero necesarios para distribución
- Si faltan los íconos, electron-builder usará uno predeterminado

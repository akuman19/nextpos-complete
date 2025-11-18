# 🚀 Guía: ¿Qué Falta Para Que Funcione?

Esta guía te ayudará a configurar el sistema NextPOS (Quantum POS) para que funcione correctamente.

## 📋 Checklist de Requisitos

### ✅ 1. Prerrequisitos del Sistema

#### **Node.js** (✅ Ya instalado v22.16.0)
- Node.js 18+ o Bun
- Verificar: `node --version`

#### **Java** (✅ Ya instalado v22.0.1)
- Java 17 o superior (para el backend Spring Boot)
- Verificar: `java -version`

#### **Gestor de Paquetes**
- `npm` viene con Node.js
- Opcional: `bun` (más rápido)

---

### 📦 2. Instalar Dependencias del Frontend

**Ubicación:** `quantum-point-sale-main/`

```bash
cd quantum-point-sale-main

# Opción 1: Con npm (recomendado en Windows)
npm install

# Opción 2: Con Bun (más rápido)
bun install
```

**⚠️ Importante:** Esto instalará todas las dependencias necesarias en la carpeta `node_modules/`

---

### 🔥 3. Configurar Firebase

El archivo `src/config/firebase.ts` ya tiene valores por defecto, pero deberías:

#### Opción A: Usar la configuración por defecto (para pruebas)
- ✅ Ya está configurado con valores de prueba
- Puedes usarlo directamente para desarrollo

#### Opción B: Usar tu propia cuenta de Firebase (recomendado para producción)

1. **Crear proyecto en Firebase:**
   - Ir a [Firebase Console](https://console.firebase.google.com)
   - Crear nuevo proyecto
   - Habilitar **Authentication** (Email/Password)
   - Habilitar **Firestore Database**

2. **Configurar variables de entorno (opcional):**
   - Crear archivo `.env` en la raíz del proyecto:
   ```
   VITE_FIREBASE_API_KEY=tu-api-key
   VITE_FIREBASE_AUTH_DOMAIN=tu-proyecto.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=tu-proyecto-id
   VITE_FIREBASE_STORAGE_BUCKET=tu-proyecto.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=123456789
   VITE_FIREBASE_APP_ID=tu-app-id
   VITE_FIREBASE_MEASUREMENT_ID=G-XXXXXXXXXX
   ```

---

### 🗄️ 4. Backend Spring Boot (Opcional)

El sistema funciona principalmente con **Firebase**, pero si quieres usar el backend Spring Boot:

#### Requisitos:
- **MySQL** instalado y ejecutándose
- Base de datos `quantum_pos` creada

#### Configuración:

1. **Instalar MySQL:**
   - Windows: [MySQL Installer](https://dev.mysql.com/downloads/installer/)
   - Crear base de datos: `CREATE DATABASE quantum_pos;`

2. **Configurar base de datos:**
   - Editar `Backend/src/main/resources/application.properties`
   - Ajustar credenciales de MySQL:
   ```properties
   spring.datasource.url=jdbc:mysql://localhost:3306/quantum_pos
   spring.datasource.username=tu_usuario
   spring.datasource.password=tu_contraseña
   ```

3. **Iniciar backend:**
   ```bash
   cd Backend
   
   # Windows
   start.bat dev
   
   # Linux/Mac
   ./start.sh dev
   ```

---

### 🚀 5. Ejecutar la Aplicación

Una vez completados los pasos anteriores:

#### **Modo Desarrollo (Web):**
```bash
cd quantum-point-sale-main
npm run dev
```
Abre: `http://localhost:5173`

#### **Modo Desarrollo (Electron - Aplicación de Escritorio):**
```bash
npm run electron:dev
```

#### **Modo Producción:**
```bash
npm run build
npm run preview
```

---

### 👤 6. Primera Ejecución

#### **Si usas Firebase:**
1. Al iniciar por primera vez, se creará automáticamente un usuario Super Admin
2. O puedes usar el **Setup Wizard** que aparece en la primera ejecución
3. Credenciales de prueba:
   - Email: `admin@quantumpos.com`
   - Password: (se genera automáticamente o lo configuras en el wizard)

#### **Si usas Backend Spring Boot:**
- Email: `admin@quantum-pos.dev`
- Password: `Admin123!`

---

### ⚠️ Problemas Comunes

#### **Error: "Cannot find module"**
**Solución:** Ejecuta `npm install` en la carpeta raíz del proyecto

#### **Error: "Firebase connection failed"**
**Solución:** 
- Verifica que Firebase esté configurado correctamente
- Asegúrate de que Authentication y Firestore estén habilitados

#### **Error: "Port 5173 already in use"**
**Solución:** 
- Cambia el puerto en `vite.config.ts`
- O mata el proceso que está usando el puerto

#### **Error al ejecutar Electron**
**Solución:** 
- Ejecuta: `npm run electron:rebuild`
- Asegúrate de tener todas las dependencias nativas instaladas

---

### 📝 Resumen Rápido

1. ✅ **Node.js instalado** - Ya tienes v22.16.0
2. ✅ **Java instalado** - Ya tienes v22.0.1
3. ⚠️ **Instalar dependencias:** `npm install`
4. ⚠️ **Configurar Firebase** (opcional, ya tiene valores por defecto)
5. ✅ **Ejecutar:** `npm run dev`

---

### 🎯 Siguiente Paso Recomendado

**Ejecuta esto ahora:**
```bash
cd quantum-point-sale-main
npm install
npm run dev
```

Luego abre tu navegador en: `http://localhost:5173`

---

**¿Necesitas ayuda?** Revisa los archivos:
- `README.md` - Documentación principal
- `Backend/README.md` - Configuración del backend
- `ELECTRON_README.md` - Configuración de Electron


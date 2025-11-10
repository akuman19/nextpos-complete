# 🚀 NextPOS - Sistema de Punto de Venta Completo

Un sistema de punto de venta moderno y completo desarrollado con **React + TypeScript + Firebase**, con todas las funcionalidades empresariales implementadas.

## ✨ Características Principales

### � **Sistema de Autenticación Completo**
- ✅ **Firebase Auth Real** integrado
- ✅ **Gestión granular de roles y permisos**
- ✅ **Sesiones activas en tiempo real**
- ✅ **Recuperación de contraseñas por email**
- ✅ **Auditoría y logs de seguridad**
- ✅ **6 roles predefinidos** (Super Admin, Admin, Gerente, Cajero, etc.)

### 🌐 **Editor de Traducciones i18n**
- ✅ **Sistema completo de internacionalización**
- ✅ **Editor en tiempo real**
- ✅ **Exportar/Importar traducciones**
- ✅ **Múltiples idiomas soportados**
- ✅ **Gestión de namespace por módulos**

### 🖨️ **Configuración Avanzada de Impresoras**
- ✅ **Detección automática de impresoras**
- ✅ **Soporte USB, Red, Bluetooth, Serie**
- ✅ **Preview de impresión en tiempo real**
- ✅ **Gestión de drivers avanzada**
- ✅ **Plantillas de recibos personalizables**

### 🔔 **Sistema de Notificaciones Push Reales**
- ✅ **Notificaciones del navegador**
- ✅ **Alertas automáticas de inventario**
- ✅ **Configuración de umbrales personalizables**
- ✅ **Integración con eventos del sistema**
- ✅ **Múltiples canales de notificación**

### 💾 **Respaldos y Restauración Avanzados**
- ✅ **Programación automática de backups**
- ✅ **Compresión y versionado**
- ✅ **Restauración selectiva**
- ✅ **Retención automática de archivos**
- ✅ **Monitoreo de espacio de almacenamiento**

### 👥 **Gestión Completa de Usuarios**
- ✅ **CRUD completo de usuarios**
- ✅ **Asignación dinámica de roles**
- ✅ **Monitoreo de sesiones activas**
- ✅ **Bloqueo/desbloqueo de cuentas**
- ✅ **Finalización remota de sesiones**

## 🛠️ Tecnologías Utilizadas

- **Frontend**: React 18 + TypeScript + Vite
- **UI Framework**: TailwindCSS + Shadcn/ui
- **Backend**: Firebase Auth + Firestore
- **Icons**: Lucide React
- **Build Tool**: Vite
- **Package Manager**: Bun

## 🚀 Instalación y Configuración

### Prerrequisitos
- Node.js 18+ o Bun
- Cuenta de Firebase
- Git

### 1. Clonar el repositorio
```bash
git clone https://github.com/tu-usuario/nextpos.git
cd nextpos
```

### 2. Instalar dependencias
```bash
# Con Bun (recomendado)
bun install

# Con npm
npm install
```

### 3. Configurar Firebase
1. Crear proyecto en [Firebase Console](https://console.firebase.google.com)
2. Habilitar Authentication y Firestore
3. Copiar configuración de Firebase
4. Crear archivo `src/config/firebase.ts`:

```typescript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "tu-api-key",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto-id",
  storageBucket: "tu-proyecto.appspot.com",
  messagingSenderId: "123456789",
  appId: "tu-app-id"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
```

### 4. Ejecutar el proyecto
```bash
# Desarrollo
bun run dev

# Producción
bun run build
bun run preview
```

## 📱 Uso del Sistema

### Acceso Inicial
1. **Primera ejecución**: Se crea automáticamente un usuario Super Admin
2. **Login**: Use las credenciales generadas
3. **Configuración**: Acceda a Configuración para personalizar el sistema

### Módulos Principales
- **🏪 Dashboard**: Resumen general y métricas
- **💰 Ventas**: Procesamiento de transacciones
- **📦 Productos**: Gestión de inventario
- **👥 Clientes**: Base de datos de clientes
- **📊 Reportes**: Analíticas y reportes
- **💳 Pagos**: Gestión de métodos de pago
- **⚙️ Configuración**: Administración completa del sistema

## 🔧 Configuración Avanzada

### Autenticación
- **Ubicación**: Configuración > Autenticación
- **Funciones**: Gestión de usuarios, roles, permisos, sesiones

### Notificaciones
- **Ubicación**: Configuración > Notificaciones
- **Funciones**: Configurar alertas, umbrales, canales

### Impresoras
- **Ubicación**: Configuración > Impresoras
- **Funciones**: Detectar, configurar, probar impresoras

### Traducciones
- **Ubicación**: Configuración > Traducciones
- **Funciones**: Editar textos, exportar/importar idiomas

### Respaldos
- **Ubicación**: Configuración > Respaldos
- **Funciones**: Programar, ejecutar, restaurar backups

## 📊 Arquitectura del Proyecto

```
src/
├── components/          # Componentes React
│   ├── ui/             # Componentes de UI base
│   └── pos/            # Módulos específicos del POS
├── services/           # Servicios de negocio
│   ├── authService.ts          # Autenticación
│   ├── firebaseAuthService.ts  # Firebase Auth
│   ├── sessionService.ts       # Sesiones
│   ├── notificationService.ts  # Notificaciones
│   ├── backupService.ts        # Respaldos
│   └── thermalPrinter.ts       # Impresoras
├── hooks/              # Custom hooks
├── types/              # Definiciones TypeScript
├── config/             # Configuraciones
└── lib/                # Utilidades
```

## 🔒 Seguridad

- **Firebase Auth**: Autenticación segura
- **Roles granulares**: Control de acceso detallado
- **Sesiones monitoreadas**: Seguimiento en tiempo real
- **Auditoría completa**: Logs de todas las acciones
- **Encriptación**: Datos protegidos en tránsito y reposo

## 📜 Estado de Implementación

### ✅ Completamente Funcional
- 🔐 Sistema de Autenticación con Firebase Auth
- 🌐 Editor de Traducciones i18n
- 🖨️ Configuración Avanzada de Impresoras
- 🔔 Sistema de Notificaciones Push
- 💾 Respaldos y Restauración
- 👥 Gestión de Usuarios y Roles

### 📈 Funcionalidades Base
- 💰 Módulo de Ventas
- 📦 Gestión de Productos
- 👥 Gestión de Clientes
- 📊 Reportes Básicos
- 💳 Gestión de Pagos

---

**NextPOS** - El sistema de punto de venta más completo para tu negocio 🚀

## 📄 Licencia y Derechos

**NextPOS** © 2025 Mauricio Vargas. Todos los derechos reservados.

**Desarrollado por:** Mauricio Vargas  
**Año:** 2025  
**Sistema:** NextPOS - Sistema de Punto de Venta Completo

Este software está protegido por derechos de autor. Para información sobre licencias comerciales, contactar al desarrollador.

### 👨‍💻 Créditos
- **Desarrollador Principal:** Mauricio Vargas
- **Tecnologías:** React, TypeScript, Firebase, Electron
- **Año de Desarrollo:** 2025

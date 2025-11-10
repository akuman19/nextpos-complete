# 👤 Creación de Usuario Administrador en Setup Wizard

## 📋 Descripción General

Se ha agregado un nuevo paso al asistente de configuración inicial (`ElectronSetupWizard`) que permite crear el **usuario administrador** directamente durante el primer arranque de la aplicación de escritorio.

## ✨ Características Implementadas

### 🔐 Paso 3: Usuario Administrador

El nuevo paso se encuentra entre **Información de la Tienda** (Paso 2) y **Base de Datos** (Paso 4).

#### Campos del Formulario

1. **Nombre Completo** ⭐ (Requerido)
   - Nombre y apellido del administrador
   - Se muestra en el perfil y en el sistema
   - Se guarda en Firebase Auth como `displayName`

2. **Email** ⭐ (Requerido)
   - Correo electrónico del administrador
   - Debe ser único (no puede existir en Firebase)
   - Validación de formato email en tiempo real
   - Se usa para iniciar sesión

3. **Teléfono** (Opcional)
   - Número de contacto del administrador
   - Se guarda en Firestore

4. **Contraseña** ⭐ (Requerido)
   - Mínimo 8 caracteres
   - Se muestra/oculta con botón de ojo
   - Validación en tiempo real

5. **Confirmar Contraseña** ⭐ (Requerido)
   - Debe coincidir con la contraseña
   - Se muestra/oculta con botón de ojo
   - Validación de coincidencia en tiempo real

#### Validaciones Implementadas

✅ **Validación de Email**
```typescript
const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const isEmailValid = emailRegex.test(setupData.adminEmail);
```

✅ **Validación de Contraseña**
```typescript
const isPasswordValid = setupData.adminPassword.length >= 8;
const passwordsMatch = setupData.adminPassword === confirmPassword;
```

✅ **Validación de Nombre**
```typescript
const isNameValid = setupData.adminName.trim() !== '';
```

✅ **Validación Visual**
- Indicadores de ✅/❌ en tiempo real
- Mensajes de error específicos debajo de cada campo
- Lista de requisitos con checkmarks verdes
- Botón "Siguiente" deshabilitado hasta que todo sea válido

#### Elementos Visuales

🎨 **Panel Informativo**
- Fondo azul con ícono de escudo
- Explica que este es el usuario principal
- Informa que se pueden crear más usuarios después

🔒 **Panel de Requisitos de Seguridad**
- Muestra 4 requisitos:
  - ✅ Al menos 8 caracteres
  - ✅ Email válido
  - ✅ Las contraseñas coinciden
  - ✅ Nombre completo
- Checkmarks verdes cuando se cumplen
- Círculos vacíos cuando no se cumplen

👁️ **Botones de Mostrar/Ocultar Contraseña**
- Ícono de ojo para ambas contraseñas
- Alterna entre tipo `text` y `password`
- Mejora la UX al escribir contraseñas largas

---

## 🔥 Integración con Firebase

### 1. Creación de Usuario en Firebase Auth

```typescript
const userCredential = await createUserWithEmailAndPassword(
  auth,
  setupData.adminEmail,
  setupData.adminPassword
);
```

### 2. Actualización de Perfil

```typescript
await updateProfile(user, {
  displayName: setupData.adminName
});
```

### 3. Documento en Firestore

Se crea un documento completo en la colección `users`:

```typescript
await setDoc(doc(db, 'users', user.uid), {
  uid: user.uid,
  email: setupData.adminEmail,
  name: setupData.adminName,
  phone: setupData.adminPhone || '',
  role: 'admin',
  permissions: {
    dashboard: ['view', 'manage'],
    products: ['view', 'create', 'edit', 'delete', 'manage'],
    inventory: ['view', 'create', 'edit', 'delete', 'manage'],
    sales: ['view', 'create', 'edit', 'delete', 'manage'],
    customers: ['view', 'create', 'edit', 'delete', 'manage'],
    reports: ['view', 'create', 'edit', 'delete', 'manage'],
    users: ['view', 'create', 'edit', 'delete', 'manage'],
    settings: ['view', 'create', 'edit', 'delete', 'manage'],
    backup: ['view', 'create', 'edit', 'delete', 'manage']
  },
  active: true,
  createdAt: serverTimestamp(),
  updatedAt: serverTimestamp(),
  createdBy: user.uid,
  isSetupAdmin: true // Marca especial para identificar usuario de setup
});
```

### 4. Permisos del Administrador

El usuario creado tiene **permisos completos** sobre todos los módulos:
- ✅ Dashboard
- ✅ Productos
- ✅ Inventario
- ✅ Ventas
- ✅ Clientes
- ✅ Reportes
- ✅ Usuarios
- ✅ Configuración
- ✅ Respaldos

Cada módulo tiene permisos: `['view', 'create', 'edit', 'delete', 'manage']`

---

## 💾 Almacenamiento en SQLite

### Datos Guardados

```typescript
if (window.electronAPI?.db?.settings?.set) {
  // Guardar datos de setup (sin contraseña)
  await window.electronAPI.db.settings.set('setup_data', {
    ...setupData,
    adminPassword: undefined // No guardar contraseña en texto plano
  });
  
  // Guardar UID del administrador
  await window.electronAPI.db.settings.set('admin_user_id', user.uid);
}
```

⚠️ **Nota de Seguridad**: La contraseña NO se guarda en SQLite, solo se usa para crear el usuario en Firebase.

---

## 🚨 Manejo de Errores

### Errores de Firebase Auth

```typescript
try {
  // ... creación de usuario
} catch (error: any) {
  let errorMessage = 'Error desconocido';
  
  if (error.code === 'auth/email-already-in-use') {
    errorMessage = 'Este correo electrónico ya está registrado';
  } else if (error.code === 'auth/invalid-email') {
    errorMessage = 'El correo electrónico no es válido';
  } else if (error.code === 'auth/weak-password') {
    errorMessage = 'La contraseña es muy débil';
  } else if (error.code === 'auth/network-request-failed') {
    errorMessage = 'Error de conexión. Verifica tu internet';
  }
  
  toast({
    title: '❌ Error en la configuración',
    description: errorMessage,
    variant: 'destructive'
  });
}
```

### Mensajes de Error al Usuario

| Código de Error | Mensaje en Español |
|----------------|-------------------|
| `auth/email-already-in-use` | Este correo electrónico ya está registrado |
| `auth/invalid-email` | El correo electrónico no es válido |
| `auth/weak-password` | La contraseña es muy débil |
| `auth/network-request-failed` | Error de conexión. Verifica tu internet |
| Otros | Error al crear usuario |

---

## 📊 Resumen en Paso Final

En el **Paso 7 (Finalización)**, se muestra un resumen con:

```
✅ Tienda: Mi Tienda
✅ Administrador: Juan Pérez
✅ Email Admin: admin@mitienda.com
✅ Base de Datos: SQLite + Firebase
✅ Impresora: Epson TM-T20
✅ Backups: daily
```

---

## 🔄 Flujo Completo del Setup Wizard

```
1. 🎉 Bienvenida
   ↓
2. 🏪 Información de la Tienda
   ↓
3. 👤 Usuario Administrador ← NUEVO
   ↓
4. 💾 Base de Datos (SQLite)
   ↓
5. 🖨️ Impresoras
   ↓
6. 💾 Respaldos
   ↓
7. ✅ Finalización
```

---

## 🎯 Beneficios de la Implementación

### ✅ Seguridad
- Usuario administrador creado de forma segura
- Contraseña mínima de 8 caracteres
- Validación de email en tiempo real
- No se guarda contraseña en SQLite

### ✅ Experiencia de Usuario
- Validación visual instantánea
- Mensajes de error claros y específicos
- Botones para mostrar/ocultar contraseñas
- Lista de requisitos con checkmarks verdes
- Panel informativo explicando el propósito

### ✅ Funcionalidad
- Usuario listo para iniciar sesión inmediatamente
- Permisos completos desde el inicio
- Integración perfecta con Firebase Auth y Firestore
- Datos guardados en SQLite para referencia

### ✅ Mantenibilidad
- Código bien organizado y comentado
- Manejo robusto de errores
- Mensajes de error traducidos al español
- Fácil de extender con nuevas validaciones

---

## 🧪 Pruebas Recomendadas

### ✅ Pruebas Funcionales

1. **Email Inválido**
   - Escribir email sin @
   - Verificar que muestra error
   - Verificar que botón "Siguiente" está deshabilitado

2. **Contraseña Corta**
   - Escribir menos de 8 caracteres
   - Verificar que muestra error
   - Verificar checkmark rojo

3. **Contraseñas No Coinciden**
   - Escribir contraseñas diferentes
   - Verificar mensaje de error
   - Verificar que no permite continuar

4. **Email Duplicado**
   - Intentar crear usuario con email existente
   - Verificar que muestra error de Firebase
   - Verificar mensaje traducido

5. **Sin Conexión**
   - Desconectar internet
   - Intentar crear usuario
   - Verificar mensaje de error de red

6. **Flujo Completo Exitoso**
   - Llenar todos los campos correctamente
   - Completar el wizard
   - Verificar que usuario fue creado en Firebase
   - Verificar que puede iniciar sesión
   - Verificar permisos de administrador

---

## 📝 Estructura de Datos

### SetupData Interface (actualizada)

```typescript
interface SetupData {
  // Información de la tienda
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeEmail: string;
  storeCurrency: string;
  storeTaxRate: number;

  // Usuario administrador ← NUEVOS CAMPOS
  adminEmail: string;
  adminPassword: string;
  adminName: string;
  adminPhone: string;

  // Configuración de base de datos
  useSQLite: boolean;
  syncInterval: number;
  autoSync: boolean;

  // Configuración de impresoras
  thermalPrinter: string;
  autoPrint: boolean;
  printerWidth: number;

  // Configuración de backups
  enableBackups: boolean;
  backupPath: string;
  backupFrequency: string;
  backupTime: string;

  // Configuración de red
  offlineMode: boolean;
  cacheSize: number;

  // Preferencias
  autoUpdate: boolean;
  notifications: boolean;
  darkMode: boolean;
}
```

### Estados Adicionales

```typescript
const [showPassword, setShowPassword] = useState(false);
const [showConfirmPassword, setShowConfirmPassword] = useState(false);
const [confirmPassword, setConfirmPassword] = useState('');
```

---

## 🔧 Configuración Necesaria

### Firebase Config

Asegúrate de que `src/config/firebase.ts` esté correctamente configurado:

```typescript
import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';

const firebaseConfig = {
  apiKey: "tu-api-key",
  authDomain: "tu-proyecto.firebaseapp.com",
  projectId: "tu-proyecto",
  // ... otras configuraciones
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
```

### Firestore Rules

Asegúrate de que las reglas de Firestore permitan la creación de usuarios:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /users/{userId} {
      // Permitir creación durante setup
      allow create: if request.auth != null && 
                       request.auth.uid == userId;
      allow read, update: if request.auth != null && 
                            request.auth.uid == userId;
    }
  }
}
```

---

## 🚀 Uso del Setup Wizard

### Primera Ejecución

1. El usuario inicia la aplicación Electron por primera vez
2. `ElectronSetupWrapper` detecta que no hay configuración
3. Muestra el wizard con 7 pasos
4. El usuario completa todos los pasos incluyendo la creación de usuario
5. Al finalizar, el usuario administrador está creado y puede iniciar sesión

### Ejecutar el Wizard Nuevamente

Si necesitas reconfigur el sistema:

```typescript
// Desde el código (desarrollo)
await window.electronAPI.db.settings.delete('setup_completed');

// O implementa un botón en configuración
<Button onClick={async () => {
  await window.electronAPI.db.settings.delete('setup_completed');
  window.location.reload();
}}>
  Reiniciar Configuración
</Button>
```

---

## 📚 Archivos Modificados

### Componentes

- ✅ `src/components/pos/ElectronSetupWizard.tsx`
  - Agregado paso de usuario administrador
  - Agregados campos de formulario
  - Agregada validación en tiempo real
  - Integrado Firebase Auth
  - Actualizado resumen final

### Hooks

- ✅ `src/hooks/useElectronSetup.ts` (sin cambios - ya compatible)

### Tipos

- ✅ `src/types/electron.d.ts` (sin cambios - ya compatible)

### Configuración

- ✅ `src/config/firebase.ts` (debe estar configurado)

---

## 🎓 Ejemplos de Uso

### Usuario Admin Creado

Después de completar el wizard, el usuario puede iniciar sesión:

```typescript
// Login del usuario creado en el setup
import { signInWithEmailAndPassword } from 'firebase/auth';

const login = async () => {
  try {
    await signInWithEmailAndPassword(
      auth,
      'admin@mitienda.com',
      'contraseña123'
    );
    // Usuario autenticado exitosamente
  } catch (error) {
    console.error('Error al iniciar sesión:', error);
  }
};
```

### Verificar si es Admin de Setup

```typescript
import { doc, getDoc } from 'firebase/firestore';

const checkIfSetupAdmin = async (uid: string) => {
  const userDoc = await getDoc(doc(db, 'users', uid));
  const userData = userDoc.data();
  
  if (userData?.isSetupAdmin) {
    console.log('Este es el administrador creado en el setup inicial');
  }
};
```

---

## 🔒 Consideraciones de Seguridad

### ✅ Buenas Prácticas Implementadas

1. **No Guardar Contraseñas**
   - La contraseña NO se guarda en SQLite
   - Solo se usa para Firebase Auth
   - Se elimina antes de guardar en `setup_data`

2. **Validación de Email**
   - Regex para formato válido
   - Firebase valida que no exista duplicado

3. **Contraseña Fuerte**
   - Mínimo 8 caracteres requeridos
   - Firebase puede rechazar contraseñas muy débiles

4. **Confirmación de Contraseña**
   - Usuario debe escribir la contraseña dos veces
   - Previene errores de tipeo

5. **Botones de Mostrar/Ocultar**
   - Usuario puede verificar lo que escribió
   - Reduce errores de tipeo

### ⚠️ Recomendaciones Adicionales

1. **Agregar Requisitos Adicionales** (opcional):
   ```typescript
   // Ejemplo: requerir mayúsculas y números
   const hasUppercase = /[A-Z]/.test(password);
   const hasNumber = /[0-9]/.test(password);
   const hasSpecialChar = /[!@#$%^&*]/.test(password);
   ```

2. **Implementar Recuperación de Contraseña**:
   ```typescript
   import { sendPasswordResetEmail } from 'firebase/auth';
   
   await sendPasswordResetEmail(auth, email);
   ```

3. **Agregar Verificación de Email**:
   ```typescript
   import { sendEmailVerification } from 'firebase/auth';
   
   await sendEmailVerification(user);
   ```

---

## 📞 Soporte y Contacto

Si encuentras problemas o necesitas ayuda con la configuración del usuario administrador:

1. Verifica que Firebase esté correctamente configurado
2. Revisa los logs de la consola para errores específicos
3. Verifica las reglas de Firestore
4. Asegúrate de tener conexión a internet

---

## 🎉 ¡Listo!

El sistema ahora tiene un flujo completo de configuración inicial que incluye la creación del usuario administrador. El usuario puede comenzar a usar el sistema inmediatamente después de completar el wizard.

**Pasos del Wizard Completo:**
1. 🎉 Bienvenida
2. 🏪 Información de la Tienda
3. 👤 **Usuario Administrador** ← NUEVO
4. 💾 Base de Datos
5. 🖨️ Impresoras
6. 💾 Respaldos
7. ✅ Finalización

¡Disfruta de tu sistema de punto de venta completamente configurado!

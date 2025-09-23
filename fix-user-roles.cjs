#!/usr/bin/env node

// Script para asignar roles a usuarios existentes en Firebase
const { initializeApp } = require('firebase/app');
const { getFirestore, doc, setDoc, getDoc, serverTimestamp } = require('firebase/firestore');
const { getAuth, signInWithEmailAndPassword } = require('firebase/auth');

// Configuración de Firebase
const firebaseConfig = {
  apiKey: "AIzaSyAfdu_2oKhMaj9QENCwSqto8hsMO0223Ac",
  authDomain: "sistema-pos-f4d23.firebaseapp.com",
  projectId: "sistema-pos-f4d23",
  storageBucket: "sistema-pos-f4d23.firebasestorage.app",
  messagingSenderId: "364654338800",
  appId: "1:364654338800:web:8e72a42d7c3a6120ac1835"
};

// Inicializar Firebase
const app = initializeApp(firebaseConfig);
const db = getFirestore(app);
const auth = getAuth(app);

// Usuarios y sus roles
const userRoleMapping = [
  { email: 'admin@nextpos.com', roleId: 'super-admin', displayName: 'Super Administrador' },
  { email: 'manager@nextpos.com', roleId: 'manager', displayName: 'Gerente Principal' },
  { email: 'cashier@nextpos.com', roleId: 'cashier', displayName: 'Cajero Principal' }
];

// Función para obtener rol por ID
async function getRoleById(roleId) {
  try {
    const roleDoc = await getDoc(doc(db, 'roles', roleId));
    if (roleDoc.exists()) {
      return { id: roleDoc.id, ...roleDoc.data() };
    }
    return null;
  } catch (error) {
    console.error(`Error obteniendo rol ${roleId}:`, error);
    return null;
  }
}

// Función para asignar rol a usuario por UID
async function assignUserRoleByUID(email, password, roleId, displayName) {
  try {
    console.log(`🔐 Autenticando usuario ${email}...`);
    
    // Autenticar usuario para obtener su UID
    const userCredential = await signInWithEmailAndPassword(auth, email, password);
    const uid = userCredential.user.uid;
    
    console.log(`✅ Usuario autenticado. UID: ${uid}`);
    
    // Obtener rol
    const role = await getRoleById(roleId);
    if (!role) {
      console.error(`❌ Rol ${roleId} no encontrado`);
      return false;
    }
    
    console.log(`📋 Rol obtenido: ${role.name}`);
    
    // Crear documento de usuario con UID correcto
    const userDoc = {
      uid: uid,
      username: email.split('@')[0],
      email: email,
      firstName: displayName.split(' ')[0],
      lastName: displayName.split(' ').slice(1).join(' '),
      roleId: roleId,
      isActive: true,
      emailVerified: userCredential.user.emailVerified,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    
    // Guardar en Firestore usando UID como documento ID
    await setDoc(doc(db, 'users', uid), userDoc);
    
    console.log(`✅ Usuario ${email} configurado con rol ${role.name}`);
    return true;
    
  } catch (error) {
    console.error(`❌ Error configurando usuario ${email}:`, error.message);
    return false;
  }
}

// Función principal
async function assignRolesToExistingUsers() {
  try {
    console.log('🚀 ASIGNANDO ROLES A USUARIOS EXISTENTES');
    console.log('='.repeat(50));
    console.log('⚠️  Los usuarios deben existir en Firebase Authentication');
    console.log('');
    
    for (const userMapping of userRoleMapping) {
      const { email, roleId, displayName } = userMapping;
      
      // Contraseña por defecto basada en el rol
      const password = roleId === 'super-admin' ? 'admin123' : 
                      roleId === 'manager' ? 'manager123' : 'cashier123';
      
      console.log(`\n👤 Configurando ${email}...`);
      const success = await assignUserRoleByUID(email, password, roleId, displayName);
      
      if (!success) {
        console.log(`⚠️  ¿El usuario ${email} existe en Firebase Authentication?`);
        console.log(`   📝 Créalo manualmente con contraseña: ${password}`);
      }
    }
    
    console.log('\n🎉 ¡PROCESO COMPLETADO!');
    console.log('🔄 Recarga la aplicación para ver los cambios');
    
  } catch (error) {
    console.error('❌ Error en el proceso:', error);
  } finally {
    process.exit(0);
  }
}

// Ejecutar
assignRolesToExistingUsers();
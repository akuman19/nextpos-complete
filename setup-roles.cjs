#!/usr/bin/env node

// Script para configurar roles y permisos en Firebase
const { initializeApp } = require('firebase/app');
const { getFirestore, collection, doc, setDoc, serverTimestamp, writeBatch } = require('firebase/firestore');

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

// Permisos por defecto
const defaultPermissions = [
  // Products permissions
  { id: 'products-read', name: 'Ver Productos', description: 'Permite ver la lista de productos', resource: 'products', action: 'read' },
  { id: 'products-create', name: 'Crear Productos', description: 'Permite crear nuevos productos', resource: 'products', action: 'create' },
  { id: 'products-update', name: 'Editar Productos', description: 'Permite editar productos existentes', resource: 'products', action: 'update' },
  { id: 'products-delete', name: 'Eliminar Productos', description: 'Permite eliminar productos', resource: 'products', action: 'delete' },
  { id: 'products-manage', name: 'Gestionar Productos', description: 'Acceso completo a la gestión de productos', resource: 'products', action: 'manage' },

  // Sales permissions
  { id: 'sales-read', name: 'Ver Ventas', description: 'Permite ver el historial de ventas', resource: 'sales', action: 'read' },
  { id: 'sales-create', name: 'Realizar Ventas', description: 'Permite realizar nuevas ventas', resource: 'sales', action: 'create' },
  { id: 'sales-update', name: 'Editar Ventas', description: 'Permite editar ventas existentes', resource: 'sales', action: 'update' },
  { id: 'sales-delete', name: 'Anular Ventas', description: 'Permite anular ventas', resource: 'sales', action: 'delete' },
  { id: 'sales-manage', name: 'Gestionar Ventas', description: 'Acceso completo a la gestión de ventas', resource: 'sales', action: 'manage' },

  // Inventory permissions
  { id: 'inventory-read', name: 'Ver Inventario', description: 'Permite ver el estado del inventario', resource: 'inventory', action: 'read' },
  { id: 'inventory-update', name: 'Actualizar Inventario', description: 'Permite actualizar el inventario', resource: 'inventory', action: 'update' },
  { id: 'inventory-manage', name: 'Gestionar Inventario', description: 'Acceso completo a la gestión de inventario', resource: 'inventory', action: 'manage' },

  // Customers permissions
  { id: 'customers-read', name: 'Ver Clientes', description: 'Permite ver la lista de clientes', resource: 'customers', action: 'read' },
  { id: 'customers-create', name: 'Crear Clientes', description: 'Permite crear nuevos clientes', resource: 'customers', action: 'create' },
  { id: 'customers-update', name: 'Editar Clientes', description: 'Permite editar clientes existentes', resource: 'customers', action: 'update' },
  { id: 'customers-delete', name: 'Eliminar Clientes', description: 'Permite eliminar clientes', resource: 'customers', action: 'delete' },
  { id: 'customers-manage', name: 'Gestionar Clientes', description: 'Acceso completo a la gestión de clientes', resource: 'customers', action: 'manage' },

  // Reports permissions
  { id: 'reports-read', name: 'Ver Reportes', description: 'Permite ver reportes y estadísticas', resource: 'reports', action: 'read' },
  { id: 'reports-export', name: 'Exportar Reportes', description: 'Permite exportar reportes', resource: 'reports', action: 'export' },
  { id: 'reports-manage', name: 'Gestionar Reportes', description: 'Acceso completo a la gestión de reportes', resource: 'reports', action: 'manage' },

  // Users permissions
  { id: 'users-read', name: 'Ver Usuarios', description: 'Permite ver la lista de usuarios', resource: 'users', action: 'read' },
  { id: 'users-create', name: 'Crear Usuarios', description: 'Permite crear nuevos usuarios', resource: 'users', action: 'create' },
  { id: 'users-update', name: 'Editar Usuarios', description: 'Permite editar usuarios existentes', resource: 'users', action: 'update' },
  { id: 'users-delete', name: 'Eliminar Usuarios', description: 'Permite eliminar usuarios', resource: 'users', action: 'delete' },
  { id: 'users-manage', name: 'Gestionar Usuarios', description: 'Acceso completo a la gestión de usuarios', resource: 'users', action: 'manage' },

  // Configuration permissions
  { id: 'config-read', name: 'Ver Configuración', description: 'Permite ver la configuración del sistema', resource: 'config', action: 'read' },
  { id: 'config-update', name: 'Editar Configuración', description: 'Permite editar la configuración del sistema', resource: 'config', action: 'update' },
  { id: 'config-manage', name: 'Gestionar Configuración', description: 'Acceso completo a la gestión de configuración', resource: 'config', action: 'manage' },

  // System permissions
  { id: 'system-admin', name: 'Administrador del Sistema', description: 'Acceso completo al sistema', resource: 'system', action: 'admin' },
  { id: 'audit-read', name: 'Ver Auditoría', description: 'Permite ver los logs de auditoría', resource: 'audit', action: 'read' },
];

// Roles por defecto
const defaultRoles = [
  {
    id: 'super-admin',
    name: 'Super Administrador',
    description: 'Acceso completo a todas las funciones del sistema',
    permissionIds: [
      'products-manage', 'sales-manage', 'inventory-manage', 'customers-manage',
      'reports-manage', 'users-manage', 'config-manage', 'system-admin', 'audit-read'
    ],
    isActive: true,
  },
  {
    id: 'admin',
    name: 'Administrador',
    description: 'Acceso administrativo con algunas restricciones',
    permissionIds: [
      'products-manage', 'sales-manage', 'inventory-manage', 'customers-manage',
      'reports-manage', 'users-read', 'users-create', 'users-update', 'config-read', 'config-update'
    ],
    isActive: true,
  },
  {
    id: 'manager',
    name: 'Gerente',
    description: 'Gestión de operaciones diarias',
    permissionIds: [
      'products-read', 'products-create', 'products-update',
      'sales-manage', 'inventory-update', 'customers-manage',
      'reports-read', 'reports-export', 'users-read'
    ],
    isActive: true,
  },
  {
    id: 'cashier',
    name: 'Cajero',
    description: 'Operaciones de venta y atención al cliente',
    permissionIds: [
      'products-read', 'sales-create', 'sales-read',
      'customers-read', 'customers-create', 'customers-update'
    ],
    isActive: true,
  },
  {
    id: 'inventory-clerk',
    name: 'Encargado de Inventario',
    description: 'Gestión de inventario y productos',
    permissionIds: [
      'products-read', 'products-create', 'products-update',
      'inventory-manage', 'reports-read'
    ],
    isActive: true,
  },
  {
    id: 'viewer',
    name: 'Visualizador',
    description: 'Solo acceso de lectura',
    permissionIds: [
      'products-read', 'sales-read', 'inventory-read',
      'customers-read', 'reports-read'
    ],
    isActive: true,
  },
];

// Función para crear permisos
async function createPermissions() {
  console.log('🔐 Creando permisos...');
  const batch = writeBatch(db);

  for (const permission of defaultPermissions) {
    const permissionDoc = {
      ...permission,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const permissionRef = doc(db, 'permissions', permission.id);
    batch.set(permissionRef, permissionDoc);
  }

  await batch.commit();
  console.log(`✅ ${defaultPermissions.length} permisos creados`);
}

// Función para crear roles
async function createRoles() {
  console.log('👔 Creando roles...');
  const batch = writeBatch(db);

  for (const role of defaultRoles) {
    const roleDoc = {
      ...role,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    const roleRef = doc(db, 'roles', role.id);
    batch.set(roleRef, roleDoc);
  }

  await batch.commit();
  console.log(`✅ ${defaultRoles.length} roles creados`);
}

// Función para asignar rol a usuario
async function assignUserRole(email, roleId) {
  console.log(`👤 Asignando rol ${roleId} al usuario ${email}...`);
  
  const userDoc = {
    email: email,
    roleId: roleId,
    isActive: true,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  // Usar el email como ID del documento para facilitar búsquedas
  const userRef = doc(db, 'users', email.replace('@', '_at_').replace('.', '_dot_'));
  await setDoc(userRef, userDoc);
  
  console.log(`✅ Rol asignado: ${email} -> ${roleId}`);
}

// Función principal
async function setupRolesAndPermissions() {
  try {
    console.log('🚀 CONFIGURANDO SISTEMA DE ROLES Y PERMISOS');
    console.log('='.repeat(50));
    
    // Crear permisos
    await createPermissions();
    
    // Crear roles
    await createRoles();
    
    // Asignar roles a usuarios de prueba
    console.log('\n👥 Asignando roles a usuarios...');
    await assignUserRole('admin@nextpos.com', 'super-admin');
    await assignUserRole('manager@nextpos.com', 'manager');
    await assignUserRole('cashier@nextpos.com', 'cashier');
    
    console.log('\n🎉 ¡CONFIGURACIÓN COMPLETADA!');
    console.log('✨ Sistema de roles y permisos listo');
    console.log('\n📋 PRÓXIMOS PASOS:');
    console.log('1. Crear usuarios en Firebase Console:');
    console.log('   https://console.firebase.google.com/project/sistema-pos-f4d23/authentication/users');
    console.log('2. Usar estas credenciales:');
    console.log('   👑 admin@nextpos.com / admin123 (Super Admin)');
    console.log('   👔 manager@nextpos.com / manager123 (Gerente)');
    console.log('   💰 cashier@nextpos.com / cashier123 (Cajero)');
    
  } catch (error) {
    console.error('❌ Error configurando sistema:', error);
  } finally {
    process.exit(0);
  }
}

// Ejecutar configuración
setupRolesAndPermissions();
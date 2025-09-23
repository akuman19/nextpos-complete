#!/usr/bin/env node

const testUsers = [
  {
    email: 'admin@nextpos.com',
    password: 'admin123',
    displayName: 'Super Administrador',
    roleId: 'super-admin',
  },
  {
    email: 'manager@nextpos.com',
    password: 'manager123',
    displayName: 'Gerente Principal',
    roleId: 'manager',
  },
  {
    email: 'cashier@nextpos.com',
    password: 'cashier123',
    displayName: 'Cajero Principal',
    roleId: 'cashier',
  },
];

console.log('🔥 CREAR USUARIOS DE PRUEBA EN FIREBASE CONSOLE');
console.log('='.repeat(60));
console.log('');
console.log('📋 Usuarios de prueba para crear:');
console.log('');

testUsers.forEach((user, index) => {
  console.log(`${index + 1}. 👤 ${user.displayName}`);
  console.log(`   📧 Email: ${user.email}`);
  console.log(`   🔑 Password: ${user.password}`);
  console.log(`   👔 Rol: ${user.roleId}`);
  console.log('');
});

console.log('🌐 PASOS PARA CREAR LOS USUARIOS:');
console.log('-'.repeat(40));
console.log('1. Abrir: https://console.firebase.google.com/project/sistema-pos-f4d23/authentication/users');
console.log('2. Hacer clic en "Add user"');
console.log('3. Ingresar el email y password de cada usuario');
console.log('4. Repetir para los 3 usuarios');
console.log('');
console.log('✨ Después podrás usar estos usuarios en http://localhost:8081/');
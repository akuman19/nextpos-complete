// Servicio de inicialización de roles y permisos predeterminados
import {
  collection,
  doc,
  getDoc,
  setDoc,
  getDocs,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { PERMISSIONS, ROLES } from '../types/auth';
import type { Permission, Role, FirebasePermissionDocument, FirebaseRoleDocument } from '../types/auth';
import { isDemoMode } from '../config/demoConfig';

interface DefaultPermission {
  id: string;
  name: string;
  description: string;
  resource: string;
  action: string;
}

interface DefaultRole {
  id: string;
  name: string;
  description: string;
  permissions: string[];
  isActive: boolean;
}

class RolePermissionInitService {
  private static instance: RolePermissionInitService;
  private initialized = false;

  private constructor() {}

  static getInstance(): RolePermissionInitService {
    if (!RolePermissionInitService.instance) {
      RolePermissionInitService.instance = new RolePermissionInitService();
    }
    return RolePermissionInitService.instance;
  }

  // Inicializar todos los roles y permisos predeterminados
  async initializeDefaultRolesAndPermissions(): Promise<void> {
    // En modo demo, no inicializar roles de Firebase
    if (isDemoMode()) {
      console.log('🎬 Modo demo - saltando inicialización de roles de Firebase');
      this.initialized = true;
      return;
    }

    if (this.initialized) {
      console.log('Roles y permisos ya inicializados');
      return;
    }

    try {
      console.log('Inicializando roles y permisos predeterminados...');
      
      // Primero crear permisos
      await this.createDefaultPermissions();
      
      // Luego crear roles con los permisos
      await this.createDefaultRoles();
      
      this.initialized = true;
      console.log('Roles y permisos inicializados correctamente');
    } catch (error) {
      console.error('Error inicializando roles y permisos:', error);
      // En lugar de lanzar error, marcar como inicializado para evitar bucles
      this.initialized = true;
    }
  }

  // Crear permisos predeterminados
  private async createDefaultPermissions(): Promise<void> {
    const defaultPermissions: DefaultPermission[] = [
      // Products
      { id: 'products_view', name: 'Ver Productos', description: 'Visualizar catálogo de productos', resource: 'products', action: 'read' },
      { id: 'products_create', name: 'Crear Productos', description: 'Crear nuevos productos', resource: 'products', action: 'create' },
      { id: 'products_update', name: 'Editar Productos', description: 'Modificar productos existentes', resource: 'products', action: 'update' },
      { id: 'products_delete', name: 'Eliminar Productos', description: 'Eliminar productos del catálogo', resource: 'products', action: 'delete' },
      { id: 'products_manage', name: 'Gestionar Productos', description: 'Administración completa de productos', resource: 'products', action: 'manage' },

      // Sales
      { id: 'sales_view', name: 'Ver Ventas', description: 'Visualizar historial de ventas', resource: 'sales', action: 'read' },
      { id: 'sales_create', name: 'Realizar Ventas', description: 'Procesar nuevas ventas', resource: 'sales', action: 'create' },
      { id: 'sales_update', name: 'Modificar Ventas', description: 'Editar ventas existentes', resource: 'sales', action: 'update' },
      { id: 'sales_delete', name: 'Anular Ventas', description: 'Anular o eliminar ventas', resource: 'sales', action: 'delete' },
      { id: 'sales_manage', name: 'Gestionar Ventas', description: 'Administración completa de ventas', resource: 'sales', action: 'manage' },

      // Inventory
      { id: 'inventory_view', name: 'Ver Inventario', description: 'Consultar niveles de inventario', resource: 'inventory', action: 'read' },
      { id: 'inventory_update', name: 'Actualizar Inventario', description: 'Modificar cantidades de inventario', resource: 'inventory', action: 'update' },
      { id: 'inventory_manage', name: 'Gestionar Inventario', description: 'Administración completa del inventario', resource: 'inventory', action: 'manage' },

      // Customers
      { id: 'customers_view', name: 'Ver Clientes', description: 'Consultar información de clientes', resource: 'customers', action: 'read' },
      { id: 'customers_create', name: 'Crear Clientes', description: 'Registrar nuevos clientes', resource: 'customers', action: 'create' },
      { id: 'customers_update', name: 'Editar Clientes', description: 'Modificar información de clientes', resource: 'customers', action: 'update' },
      { id: 'customers_delete', name: 'Eliminar Clientes', description: 'Eliminar registros de clientes', resource: 'customers', action: 'delete' },
      { id: 'customers_manage', name: 'Gestionar Clientes', description: 'Administración completa de clientes', resource: 'customers', action: 'manage' },

      // Reports
      { id: 'reports_view', name: 'Ver Reportes', description: 'Consultar reportes y estadísticas', resource: 'reports', action: 'read' },
      { id: 'reports_export', name: 'Exportar Reportes', description: 'Exportar reportes en diferentes formatos', resource: 'reports', action: 'export' },
      { id: 'reports_manage', name: 'Gestionar Reportes', description: 'Crear y configurar reportes personalizados', resource: 'reports', action: 'manage' },

      // Users
      { id: 'users_view', name: 'Ver Usuarios', description: 'Consultar lista de usuarios', resource: 'users', action: 'read' },
      { id: 'users_create', name: 'Crear Usuarios', description: 'Registrar nuevos usuarios', resource: 'users', action: 'create' },
      { id: 'users_update', name: 'Editar Usuarios', description: 'Modificar información de usuarios', resource: 'users', action: 'update' },
      { id: 'users_delete', name: 'Eliminar Usuarios', description: 'Desactivar o eliminar usuarios', resource: 'users', action: 'delete' },
      { id: 'users_manage', name: 'Gestionar Usuarios', description: 'Administración completa de usuarios', resource: 'users', action: 'manage' },

      // Configuration
      { id: 'config_view', name: 'Ver Configuración', description: 'Consultar configuraciones del sistema', resource: 'config', action: 'read' },
      { id: 'config_update', name: 'Modificar Configuración', description: 'Cambiar configuraciones del sistema', resource: 'config', action: 'update' },
      { id: 'config_manage', name: 'Gestionar Configuración', description: 'Administración completa de configuraciones', resource: 'config', action: 'manage' },

      // System & Audit
      { id: 'system_admin', name: 'Administración Sistema', description: 'Acceso completo al sistema', resource: 'system', action: 'admin' },
      { id: 'audit_view', name: 'Ver Auditoría', description: 'Consultar logs y auditoría del sistema', resource: 'audit', action: 'read' },

      // Backup & Security
      { id: 'backup_create', name: 'Crear Respaldos', description: 'Generar respaldos del sistema', resource: 'backup', action: 'create' },
      { id: 'backup_restore', name: 'Restaurar Respaldos', description: 'Restaurar sistema desde respaldos', resource: 'backup', action: 'restore' },
      { id: 'backup_manage', name: 'Gestionar Respaldos', description: 'Administración completa de respaldos', resource: 'backup', action: 'manage' },

      // Notifications
      { id: 'notifications_view', name: 'Ver Notificaciones', description: 'Consultar notificaciones del sistema', resource: 'notifications', action: 'read' },
      { id: 'notifications_manage', name: 'Gestionar Notificaciones', description: 'Configurar sistema de notificaciones', resource: 'notifications', action: 'manage' },

      // Printing & Hardware
      { id: 'printing_use', name: 'Usar Impresión', description: 'Imprimir tickets y documentos', resource: 'printing', action: 'use' },
      { id: 'printing_manage', name: 'Gestionar Impresión', description: 'Configurar impresoras y formatos', resource: 'printing', action: 'manage' },
    ];

    for (const permission of defaultPermissions) {
      try {
        const permissionRef = doc(db, 'permissions', permission.id);
        const existingPermission = await getDoc(permissionRef);
        
        if (!existingPermission.exists()) {
          const permissionDoc: FirebasePermissionDocument = {
            id: permission.id,
            name: permission.name,
            description: permission.description,
            resource: permission.resource,
            action: permission.action,
            createdAt: serverTimestamp() as Timestamp,
            updatedAt: serverTimestamp() as Timestamp,
          };

          await setDoc(permissionRef, permissionDoc);
          console.log(`Permiso creado: ${permission.name}`);
        }
      } catch (error) {
        console.error(`Error creando permiso ${permission.id}:`, error);
      }
    }
  }

  // Crear roles predeterminados
  private async createDefaultRoles(): Promise<void> {
    const defaultRoles: DefaultRole[] = [
      {
        id: ROLES.SUPER_ADMIN,
        name: 'Super Administrador',
        description: 'Acceso completo a todas las funcionalidades del sistema',
        permissions: [
          'products_manage', 'sales_manage', 'inventory_manage', 'customers_manage',
          'reports_manage', 'users_manage', 'config_manage', 'system_admin',
          'audit_view', 'backup_manage', 'notifications_manage', 'printing_manage'
        ],
        isActive: true,
      },
      {
        id: ROLES.ADMIN,
        name: 'Administrador',
        description: 'Administración general del punto de venta',
        permissions: [
          'products_manage', 'sales_manage', 'inventory_manage', 'customers_manage',
          'reports_view', 'reports_export', 'users_view', 'users_update',
          'config_view', 'config_update', 'backup_create', 'notifications_view',
          'printing_use', 'printing_manage'
        ],
        isActive: true,
      },
      {
        id: ROLES.MANAGER,
        name: 'Gerente',
        description: 'Gestión operativa y supervisión',
        permissions: [
          'products_view', 'products_update', 'sales_manage', 'inventory_view',
          'inventory_update', 'customers_manage', 'reports_view', 'reports_export',
          'users_view', 'config_view', 'backup_create', 'printing_use'
        ],
        isActive: true,
      },
      {
        id: ROLES.CASHIER,
        name: 'Cajero',
        description: 'Operación de caja y ventas',
        permissions: [
          'products_view', 'sales_create', 'sales_view', 'customers_view',
          'customers_create', 'customers_update', 'inventory_view',
          'reports_view', 'printing_use'
        ],
        isActive: true,
      },
      {
        id: ROLES.INVENTORY_CLERK,
        name: 'Encargado de Inventario',
        description: 'Gestión específica del inventario',
        permissions: [
          'products_view', 'products_update', 'inventory_manage',
          'reports_view', 'printing_use'
        ],
        isActive: true,
      },
      {
        id: ROLES.VIEWER,
        name: 'Visualizador',
        description: 'Acceso de solo lectura',
        permissions: [
          'products_view', 'sales_view', 'inventory_view',
          'customers_view', 'reports_view'
        ],
        isActive: true,
      },
    ];

    for (const role of defaultRoles) {
      try {
        const roleRef = doc(db, 'roles', role.id);
        const existingRole = await getDoc(roleRef);
        
        if (!existingRole.exists()) {
          const roleDoc: FirebaseRoleDocument = {
            id: role.id,
            name: role.name,
            description: role.description,
            permissionIds: role.permissions,
            isActive: role.isActive,
            createdAt: serverTimestamp() as Timestamp,
            updatedAt: serverTimestamp() as Timestamp,
          };

          await setDoc(roleRef, roleDoc);
          console.log(`Rol creado: ${role.name}`);
        }
      } catch (error) {
        console.error(`Error creando rol ${role.id}:`, error);
      }
    }
  }

  // Verificar si los datos iniciales existen
  async checkInitializationStatus(): Promise<boolean> {
    try {
      const permissionsSnapshot = await getDocs(collection(db, 'permissions'));
      const rolesSnapshot = await getDocs(collection(db, 'roles'));
      
      return permissionsSnapshot.size > 0 && rolesSnapshot.size > 0;
    } catch (error) {
      console.error('Error verificando estado de inicialización:', error);
      return false;
    }
  }

  // Crear usuario administrador inicial
  async createInitialAdminUser(userData: {
    email: string;
    username: string;
    firstName: string;
    lastName: string;
    firebaseUid: string;
  }): Promise<void> {
    try {
      const userRef = doc(db, 'users', userData.firebaseUid);
      const existingUser = await getDoc(userRef);
      
      if (!existingUser.exists()) {
        const adminUserDoc = {
          uid: userData.firebaseUid,
          username: userData.username,
          email: userData.email,
          firstName: userData.firstName,
          lastName: userData.lastName,
          roleId: ROLES.SUPER_ADMIN,
          isActive: true,
          emailVerified: true,
          preferences: {
            theme: 'system',
            language: 'es',
            currency: 'USD',
            notifications: {
              email: true,
              push: true,
              lowStock: true,
              sales: true,
            },
          },
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        await setDoc(userRef, adminUserDoc);
        console.log('Usuario administrador inicial creado');
      }
    } catch (error) {
      console.error('Error creando usuario administrador inicial:', error);
      throw error;
    }
  }

  // Forzar reinicialización
  async forceReinitialize(): Promise<void> {
    this.initialized = false;
    await this.initializeDefaultRolesAndPermissions();
  }

  // Obtener estadísticas de inicialización
  async getInitializationStats(): Promise<{
    permissionsCount: number;
    rolesCount: number;
    isInitialized: boolean;
  }> {
    try {
      const permissionsSnapshot = await getDocs(collection(db, 'permissions'));
      const rolesSnapshot = await getDocs(collection(db, 'roles'));
      
      return {
        permissionsCount: permissionsSnapshot.size,
        rolesCount: rolesSnapshot.size,
        isInitialized: this.initialized,
      };
    } catch (error) {
      console.error('Error obteniendo estadísticas:', error);
      return {
        permissionsCount: 0,
        rolesCount: 0,
        isInitialized: false,
      };
    }
  }
}

export const rolePermissionInitService = RolePermissionInitService.getInstance();
export default rolePermissionInitService;
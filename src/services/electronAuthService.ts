/**
 * Servicio de Autenticación para Electron (Offline - SQLite)
 * Maneja autenticación sin Firebase, usando solo la base de datos local
 */

import { User, LoginCredentials, AuthResponse, RegisterData } from '../types/auth';
import { initializeDemoData, validateDemoCredentials } from './electronDemoService';

class ElectronAuthService {
  /**
   * Crear objeto Permission
   */
  createPermission(id: string, resource: string, action: string) {
    return {
      id,
      name: `${resource}:${action}`,
      description: `${action} ${resource}`,
      resource,
      action
    };
  }

  /**
   * Obtener información completa del rol
   */
  getRoleInfo(roleId: string) {
    const currentDate = new Date();
    
    const roles = {
      'super_admin': {
        id: 'super_admin',
        name: 'Super Administrador',
        description: 'Acceso completo al sistema',
        permissions: [
          this.createPermission('all', 'all', 'all')
        ],
        isActive: true,
        createdAt: currentDate,
        updatedAt: currentDate
      },
      'admin': {
        id: 'admin',
        name: 'Administrador',
        description: 'Acceso de administrador',
        permissions: [
          this.createPermission('products-read', 'products', 'read'),
          this.createPermission('products-write', 'products', 'write'),
          this.createPermission('sales-read', 'sales', 'read'),
          this.createPermission('sales-write', 'sales', 'write'),
          this.createPermission('users-read', 'users', 'read'),
          this.createPermission('users-write', 'users', 'write'),
          this.createPermission('config-read', 'config', 'read'),
          this.createPermission('config-write', 'config', 'write')
        ],
        isActive: true,
        createdAt: currentDate,
        updatedAt: currentDate
      },
      'manager': {
        id: 'manager',
        name: 'Gerente',
        description: 'Acceso de gerente',
        permissions: [
          this.createPermission('products-read', 'products', 'read'),
          this.createPermission('products-write', 'products', 'write'),
          this.createPermission('sales-read', 'sales', 'read'),
          this.createPermission('sales-write', 'sales', 'write'),
          this.createPermission('reports-read', 'reports', 'read')
        ],
        isActive: true,
        createdAt: currentDate,
        updatedAt: currentDate
      },
      'cashier': {
        id: 'cashier',
        name: 'Cajero',
        description: 'Acceso de cajero',
        permissions: [
          this.createPermission('sales-read', 'sales', 'read'),
          this.createPermission('sales-write', 'sales', 'write'),
          this.createPermission('products-read', 'products', 'read')
        ],
        isActive: true,
        createdAt: currentDate,
        updatedAt: currentDate
      },
      'viewer': {
        id: 'viewer',
        name: 'Observador',
        description: 'Solo lectura',
        permissions: [
          this.createPermission('sales-read', 'sales', 'read'),
          this.createPermission('products-read', 'products', 'read')
        ],
        isActive: true,
        createdAt: currentDate,
        updatedAt: currentDate
      }
    };

    return roles[roleId as keyof typeof roles] || roles.viewer;
  }

  /**
   * Iniciar sesión usando SQLite
   */
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      if (!window.electronAPI?.db?.users?.authenticate) {
        throw new Error('Base de datos SQLite no disponible');
      }

      // Inicializar datos de demostración si es necesario
      await initializeDemoData();

      // Primero intentar con usuarios de demostración
      const demoUser = validateDemoCredentials(credentials.email, credentials.password);
      if (demoUser) {
        console.log('🎬 Login con usuario de demostración:', demoUser.email);
        
        // Convertir a formato User con estructura de rol completa
        const roleInfo = this.getRoleInfo(demoUser.role);
        
        // Guardar sesión en localStorage si rememberMe está activo
        if (credentials.rememberMe) {
          await window.electronAPI.db.settings?.set('remembered_user', credentials.email);
        }

        // Guardar usuario actual en SQLite settings con información completa del rol
        await window.electronAPI.db.settings?.set('current_user', {
          id: demoUser.id,
          email: demoUser.email,
          username: demoUser.name,
          firstName: demoUser.name.split(' ')[0] || '',
          lastName: demoUser.name.split(' ').slice(1).join(' ') || '',
          role: roleInfo
        });

        // También guardar en localStorage para acceso inmediato
        localStorage.setItem('current_user', JSON.stringify({
          id: demoUser.id,
          email: demoUser.email,
          username: demoUser.name,
          firstName: demoUser.name.split(' ')[0] || '',
          lastName: demoUser.name.split(' ').slice(1).join(' ') || '',
          role: roleInfo
        }));
        
        const user: User = {
          id: demoUser.id,
          username: demoUser.name,
          email: demoUser.email,
          firstName: demoUser.name.split(' ')[0] || '',
          lastName: demoUser.name.split(' ').slice(1).join(' ') || '',
          role: roleInfo,
          isActive: demoUser.isActive,
          createdAt: demoUser.createdAt,
          updatedAt: new Date(),
          firebaseUid: undefined,
          emailVerified: true,
          phoneNumber: demoUser.phone
        };

        return {
          user,
          token: `electron_demo_token_${demoUser.id}`
        };
      }

      // Si no es usuario demo, autenticar con SQLite
      const result = await window.electronAPI.db.users.authenticate(
        credentials.email,
        credentials.password
      );

      if (!result.success) {
        throw new Error(result.message || 'Credenciales inválidas');
      }

      const userData = result.user;

      // Guardar sesión en localStorage si rememberMe está activo
      if (credentials.rememberMe) {
        await window.electronAPI.db.settings?.set('remembered_user', credentials.email);
      }

      // Guardar usuario actual en SQLite settings
      await window.electronAPI.db.settings?.set('current_user', {
        id: userData.id,
        email: userData.email,
        username: userData.username,
        role: userData.role
      });

      // Convertir a formato User
      const user: User = {
        id: userData.id || `user_${Date.now()}`,
        username: userData.username || userData.email.split('@')[0],
        email: userData.email,
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
        role: userData.role || 'viewer',
        isActive: userData.active !== false,
        createdAt: userData.createdAt || new Date(),
        updatedAt: new Date(),
        firebaseUid: undefined,
        emailVerified: true, // En modo offline asumimos verificado
        phoneNumber: userData.phone || undefined
      };

      return {
        user,
        token: `electron_token_${userData.id}`
      };
    } catch (error: any) {
      console.error('Error en login Electron:', error);
      throw {
        code: 'auth/invalid-credentials',
        message: error.message || 'Error al iniciar sesión'
      };
    }
  }

  /**
   * Registrar nuevo usuario (solo disponible si no hay usuarios o eres admin)
   */
  async register(data: RegisterData): Promise<AuthResponse> {
    try {
      if (!window.electronAPI?.db?.users?.save) {
        throw new Error('Base de datos SQLite no disponible');
      }

      // Generar ID único
      const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // Guardar usuario en SQLite
      await window.electronAPI.db.users.save({
        id: userId,
        username: data.username,
        email: data.email,
        firstName: data.firstName || '',
        lastName: data.lastName || '',
        role: 'cashier', // Por defecto
        password: data.password, // Se hasheará en la DB
        isActive: true,
        createdAt: new Date().toISOString()
      });

      // Obtener usuario creado
      const userData = await window.electronAPI.db.users.getByEmail(data.email);

      const user: User = {
        id: userData.id,
        username: userData.username,
        email: userData.email,
        firstName: userData.firstName || '',
        lastName: userData.lastName || '',
        role: userData.role,
        isActive: true,
        createdAt: new Date(),
        updatedAt: new Date()
      };

      return {
        user,
        token: `electron_token_${userData.id}`
      };
    } catch (error: any) {
      console.error('Error en registro Electron:', error);
      throw {
        code: 'auth/registration-failed',
        message: error.message || 'Error al registrar usuario'
      };
    }
  }

  /**
   * Cerrar sesión
   */
  async logout(): Promise<void> {
    try {
      if (window.electronAPI?.db?.settings?.set) {
        await window.electronAPI.db.settings.set('current_user', null);
      }
      
      // Limpiar localStorage
      localStorage.removeItem('currentUser');
      
      console.log('✅ Sesión cerrada en Electron');
    } catch (error) {
      console.error('Error al cerrar sesión:', error);
    }
  }

  /**
   * Obtener usuario actual desde SQLite
   */
  async getCurrentUser(): Promise<User | null> {
    try {
      if (!window.electronAPI?.db?.settings?.get) {
        return null;
      }

      const currentUser = await window.electronAPI.db.settings.get('current_user');
      
      if (!currentUser) {
        return null;
      }

      // Asegurar que el rol tenga la estructura correcta
      const roleInfo = typeof currentUser.role === 'string' 
        ? this.getRoleInfo(currentUser.role)
        : (currentUser.role || this.getRoleInfo('viewer'));

      return {
        id: currentUser.id,
        username: currentUser.username || currentUser.email.split('@')[0],
        email: currentUser.email,
        firstName: currentUser.firstName || '',
        lastName: currentUser.lastName || '',
        role: roleInfo,
        isActive: true,
        createdAt: currentUser.createdAt ? new Date(currentUser.createdAt) : new Date(),
        updatedAt: new Date(),
        emailVerified: true,
        phoneNumber: currentUser.phoneNumber
      };
    } catch (error) {
      console.error('Error al obtener usuario actual:', error);
      return null;
    }
  }

  /**
   * Cambiar contraseña
   */
  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    try {
      const currentUser = await this.getCurrentUser();
      
      if (!currentUser || !window.electronAPI?.db?.users?.authenticate) {
        throw new Error('Usuario no autenticado');
      }

      // Verificar contraseña actual
      const authResult = await window.electronAPI.db.users.authenticate(
        currentUser.email,
        currentPassword
      );

      if (!authResult.success) {
        throw new Error('Contraseña actual incorrecta');
      }

      // Actualizar contraseña (esto debería estar implementado en el backend de Electron)
      if (window.electronAPI?.db?.users) {
        // @ts-ignore - Este método debe existir en el backend
        await window.electronAPI.db.users.changePassword(currentUser.id, newPassword);
      }

      console.log('✅ Contraseña cambiada exitosamente');
    } catch (error: any) {
      console.error('Error al cambiar contraseña:', error);
      throw {
        code: 'auth/password-change-failed',
        message: error.message || 'Error al cambiar la contraseña'
      };
    }
  }

  /**
   * Verificar si el usuario tiene un permiso específico
   */
  hasPermission(permission: string): boolean {
    try {
      // En modo Electron/demo, siempre retornar true para que todas las opciones sean visibles
      return true;
    } catch (error) {
      console.error('Error verificando permisos:', error);
      return true; // En caso de error, dar acceso completo
    }
  }

  /**
   * Verificar si el usuario tiene alguno de los permisos especificados
   */
  hasAnyPermission(permissions: string[]): boolean {
    // En modo Electron/demo, siempre retornar true
    return true;
  }

  /**
   * Verificar si el usuario tiene un rol específico
   */
  hasRole(roleName: string): boolean {
    try {
      // En modo Electron/demo, consideremos que todos tienen rol Super Administrador
      if (roleName === 'Super Administrador' || roleName === 'Administrador') {
        return true;
      }
      
      // Para otros roles específicos, también retornar true para máxima compatibilidad
      return true;
    } catch (error) {
      console.error('Error verificando rol:', error);
      return true; // En caso de error, dar acceso completo
    }
  }
}

export const electronAuthService = new ElectronAuthService();

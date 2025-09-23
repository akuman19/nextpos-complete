import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut as firebaseSignOut,
  sendPasswordResetEmail,
  confirmPasswordReset,
  onAuthStateChanged,
  User as FirebaseUser,
  updateProfile,
  sendEmailVerification,
  updatePassword,
  reauthenticateWithCredential,
  EmailAuthProvider,
  deleteUser,
  getIdTokenResult,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  query,
  where,
  orderBy,
  serverTimestamp,
  Timestamp,
  writeBatch,
} from 'firebase/firestore';
import { auth, db } from '../config/firebase';
import { sessionService } from './sessionService';
import { rolePermissionInitService } from './rolePermissionInitService';
import { notificationService } from './notificationService';
import type {
  User,
  LoginCredentials,
  RegisterData,
  AuthResponse,
  Role,
  Permission,
  FirebaseUserDocument,
  FirebaseRoleDocument,
  FirebasePermissionDocument,
  PasswordResetRequest,
  AuthError,
  UserPreferences,
  SessionInfo,
} from '../types/auth';

class FirebaseAuthService {
  private currentUser: User | null = null;
  private authStateListeners: Array<(user: User | null) => void> = [];
  private initialized = false;

  constructor() {
    this.initialize();
  }

  private async initialize() {
    try {
      console.log('Inicializando Firebase Auth Service...');
      
      // Inicializar roles y permisos predeterminados
      const isInitialized = await rolePermissionInitService.checkInitializationStatus();
      if (!isInitialized) {
        console.log('Inicializando roles y permisos predeterminados...');
        await rolePermissionInitService.initializeDefaultRolesAndPermissions();
      }
      
      // Listen to Firebase auth state changes
      onAuthStateChanged(auth, async (firebaseUser) => {
        console.log('Firebase onAuthStateChanged:', firebaseUser ? 'Usuario encontrado' : 'Sin usuario');
        
        if (firebaseUser) {
          try {
            const user = await this.getUserFromFirebase(firebaseUser);
            this.currentUser = user;
            
            // Validar sesión y crear nueva si es necesario
            const isSessionValid = await sessionService.isSessionValid();
            if (!isSessionValid) {
              await sessionService.createSession(firebaseUser.uid);
            }
            
            // Notificar login exitoso
            notificationService.triggerEvent('security', 'user-login-success', {
              userId: user.id,
              username: user.username,
              timestamp: new Date(),
            });
            
            this.notifyAuthStateListeners(user);
          } catch (error) {
            console.error('Error loading user data:', error);
            // Si no podemos cargar datos del usuario, aún así notifiquemos que no hay usuario autenticado
            this.currentUser = null;
            this.notifyAuthStateListeners(null);
          }
        } else {
          // Usuario se deslogueó
          if (this.currentUser) {
            await sessionService.endCurrentSession();
          }
          this.currentUser = null;
          this.notifyAuthStateListeners(null);
        }
        
        this.initialized = true;
      });
      
    } catch (error) {
      console.error('Error inicializando Firebase Auth Service:', error);
      this.initialized = true;
      this.notifyAuthStateListeners(null);
    }
  }

  // Authentication methods
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    try {
      const userCredential = await signInWithEmailAndPassword(
        auth,
        credentials.email,
        credentials.password
      );

      const firebaseUser = userCredential.user;
      
      // Verificar si el usuario está activo
      const userData = await this.getUserFromFirebase(firebaseUser);
      if (!userData.isActive) {
        await firebaseSignOut(auth);
        throw new Error('Cuenta desactivada. Contacte al administrador.');
      }

      // Update last login
      await this.updateLastLogin(firebaseUser.uid);

      // Verificar token personalizado y claims
      const tokenResult = await firebaseUser.getIdTokenResult();
      
      // Crear/validar sesión
      await sessionService.createSession(firebaseUser.uid);

      // Notificar login exitoso
      notificationService.triggerEvent('security', 'user-login-success', {
        userId: userData.id,
        username: userData.username,
        email: userData.email,
        timestamp: new Date(),
        device: this.getDeviceInfo(),
      });

      return {
        user: userData,
        firebaseUser,
        token: await firebaseUser.getIdToken(),
        expiresIn: 3600, // 1 hour
        refreshToken: firebaseUser.refreshToken || '',
      };
    } catch (error: any) {
      // Notificar intento de login fallido
      notificationService.triggerEvent('security', 'user-login-failed', {
        email: credentials.email,
        error: error.message,
        timestamp: new Date(),
        device: this.getDeviceInfo(),
      });
      
      throw this.handleFirebaseError(error);
    }
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    try {
      // Check if username already exists
      const usernameExists = await this.checkUsernameExists(data.username);
      if (usernameExists) {
        throw new Error('El nombre de usuario ya está en uso');
      }

      // Create Firebase user
      const userCredential = await createUserWithEmailAndPassword(
        auth,
        data.email,
        data.password
      );

      const firebaseUser = userCredential.user;

      // Update Firebase profile
      await updateProfile(firebaseUser, {
        displayName: `${data.firstName} ${data.lastName}`,
      });

      // Send email verification
      await sendEmailVerification(firebaseUser);

      // Get role
      const role = await this.getRoleById(data.roleId);
      if (!role) {
        throw new Error('Rol no válido');
      }

      // Create user document in Firestore
      const userDoc: FirebaseUserDocument = {
        uid: firebaseUser.uid,
        username: data.username,
        email: data.email,
        firstName: data.firstName,
        lastName: data.lastName,
        roleId: data.roleId,
        isActive: true,
        emailVerified: firebaseUser.emailVerified,
        phoneNumber: data.phoneNumber || null,
        preferences: this.getDefaultPreferences(),
        createdAt: serverTimestamp() as Timestamp,
        updatedAt: serverTimestamp() as Timestamp,
      };

      await setDoc(doc(db, 'users', firebaseUser.uid), userDoc);

      const user = await this.getUserFromFirebase(firebaseUser);
      const token = await firebaseUser.getIdToken();

      return {
        user,
        firebaseUser,
        token,
        expiresIn: 3600,
        refreshToken: firebaseUser.refreshToken || '',
      };
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async logout(): Promise<void> {
    try {
      await firebaseSignOut(auth);
      this.currentUser = null;
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async requestPasswordReset(request: PasswordResetRequest): Promise<void> {
    try {
      await sendPasswordResetEmail(auth, request.email);
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async resetPassword(oobCode: string, newPassword: string): Promise<void> {
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    try {
      const user = auth.currentUser;
      if (!user || !user.email) {
        throw new Error('No hay usuario autenticado');
      }

      // Re-authenticate user
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // Update password
      await updatePassword(user, newPassword);
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  // User management methods
  async getUserById(id: string): Promise<User | null> {
    try {
      const userDoc = await getDoc(doc(db, 'users', id));
      if (!userDoc.exists()) {
        return null;
      }

      const userData = userDoc.data() as FirebaseUserDocument;
      const role = await this.getRoleById(userData.roleId);
      if (!role) {
        throw new Error('Rol no encontrado');
      }

      return this.mapFirebaseUserToUser(userData, role);
    } catch (error) {
      console.error('Error getting user by ID:', error);
      return null;
    }
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    try {
      const updateData: Partial<FirebaseUserDocument> = {
        updatedAt: serverTimestamp() as Timestamp,
      };

      if (updates.username) updateData.username = updates.username;
      if (updates.firstName) updateData.firstName = updates.firstName;
      if (updates.lastName) updateData.lastName = updates.lastName;
      if (updates.phoneNumber !== undefined) updateData.phoneNumber = updates.phoneNumber;
      if (updates.isActive !== undefined) updateData.isActive = updates.isActive;
      if (updates.preferences) updateData.preferences = updates.preferences;
      if (updates.role) updateData.roleId = updates.role.id;

      await updateDoc(doc(db, 'users', id), updateData);

      const updatedUser = await this.getUserById(id);
      if (!updatedUser) {
        throw new Error('Error al actualizar usuario');
      }

      return updatedUser;
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async getAllUsers(): Promise<User[]> {
    try {
      const usersSnapshot = await getDocs(collection(db, 'users'));
      const users: User[] = [];

      for (const doc of usersSnapshot.docs) {
        const userData = doc.data() as FirebaseUserDocument;
        const role = await this.getRoleById(userData.roleId);
        if (role) {
          users.push(this.mapFirebaseUserToUser(userData, role));
        }
      }

      return users.sort((a, b) => {
        const aTime = a.createdAt instanceof Date ? a.createdAt.getTime() : a.createdAt.toDate().getTime();
        const bTime = b.createdAt instanceof Date ? b.createdAt.getTime() : b.createdAt.toDate().getTime();
        return aTime - bTime;
      });
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  // Role management methods
  async getAllRoles(): Promise<Role[]> {
    try {
      const rolesSnapshot = await getDocs(
        query(collection(db, 'roles'), orderBy('name'))
      );
      const roles: Role[] = [];

      for (const doc of rolesSnapshot.docs) {
        const roleData = doc.data() as FirebaseRoleDocument;
        const permissions = await this.getPermissionsByIds(roleData.permissionIds);
        roles.push(this.mapFirebaseRoleToRole(roleData, permissions));
      }

      return roles;
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async getRoleById(id: string): Promise<Role | null> {
    try {
      const roleDoc = await getDoc(doc(db, 'roles', id));
      if (!roleDoc.exists()) {
        return null;
      }

      const roleData = roleDoc.data() as FirebaseRoleDocument;
      const permissions = await this.getPermissionsByIds(roleData.permissionIds);
      return this.mapFirebaseRoleToRole(roleData, permissions);
    } catch (error) {
      console.error('Error getting role by ID:', error);
      return null;
    }
  }

  async createRole(roleData: Omit<Role, 'id' | 'createdAt' | 'updatedAt'>): Promise<Role> {
    try {
      const roleRef = doc(collection(db, 'roles'));
      const firebaseRoleData: FirebaseRoleDocument = {
        id: roleRef.id,
        name: roleData.name,
        description: roleData.description,
        permissionIds: roleData.permissions.map(p => p.id),
        isActive: roleData.isActive,
        createdAt: serverTimestamp() as Timestamp,
        updatedAt: serverTimestamp() as Timestamp,
      };

      await setDoc(roleRef, firebaseRoleData);
      return this.mapFirebaseRoleToRole(firebaseRoleData, roleData.permissions);
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  // Permission methods
  async getAllPermissions(): Promise<Permission[]> {
    try {
      const permissionsSnapshot = await getDocs(
        query(collection(db, 'permissions'), orderBy('resource'), orderBy('action'))
      );

      return permissionsSnapshot.docs.map(doc => {
        const data = doc.data() as FirebasePermissionDocument;
        return this.mapFirebasePermissionToPermission(data);
      });
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  // Current user methods
  getCurrentUser(): User | null {
    return this.currentUser;
  }

  isAuthenticated(): boolean {
    return this.currentUser !== null && auth.currentUser !== null;
  }

  hasPermission(permission: string): boolean {
    if (!this.currentUser || !this.currentUser.role) return false;
    return this.currentUser.role.permissions.some(p => 
      `${p.resource}:${p.action}` === permission
    );
  }

  hasAnyPermission(permissions: string[]): boolean {
    return permissions.some(permission => this.hasPermission(permission));
  }

  hasRole(roleName: string): boolean {
    return this.currentUser?.role?.name === roleName;
  }

  // Auth state listener methods
  onAuthStateChange(callback: (user: User | null) => void): () => void {
    this.authStateListeners.push(callback);
    
    // Return unsubscribe function
    return () => {
      this.authStateListeners = this.authStateListeners.filter(listener => listener !== callback);
    };
  }

  private notifyAuthStateListeners(user: User | null): void {
    this.authStateListeners.forEach(listener => listener(user));
  }

  // Session management methods
  async getActiveSessions(): Promise<SessionInfo[]> {
    return await sessionService.getActiveSessions();
  }

  async endOtherSessions(): Promise<void> {
    return await sessionService.endOtherSessions();
  }

  async endSpecificSession(sessionId: string): Promise<void> {
    return await sessionService.endSession(sessionId);
  }

  async validateCurrentSession(): Promise<boolean> {
    return await sessionService.isSessionValid();
  }

  // Security methods
  async forcePasswordChange(userId: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'users', userId), {
        forcePasswordChange: true,
        updatedAt: serverTimestamp(),
      });
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async lockAccount(userId: string, reason?: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'users', userId), {
        isActive: false,
        lockReason: reason || 'Cuenta bloqueada por el administrador',
        lockedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      // Finalizar todas las sesiones del usuario
      const batch = writeBatch(db);
      const sessionsQuery = query(
        collection(db, 'sessions'),
        where('firebaseUid', '==', userId),
        where('isActive', '==', true)
      );
      
      const sessionsSnapshot = await getDocs(sessionsQuery);
      sessionsSnapshot.docs.forEach(doc => {
        batch.update(doc.ref, {
          isActive: false,
          lastActivity: serverTimestamp(),
        });
      });
      
      await batch.commit();

      notificationService.triggerEvent('security', 'account-locked', {
        userId,
        reason,
        timestamp: new Date(),
      });
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async unlockAccount(userId: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'users', userId), {
        isActive: true,
        lockReason: null,
        lockedAt: null,
        updatedAt: serverTimestamp(),
      });

      notificationService.triggerEvent('security', 'account-unlocked', {
        userId,
        timestamp: new Date(),
      });
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async deleteUserAccount(userId: string): Promise<void> {
    try {
      // Primero, finalizar todas las sesiones
      const batch = writeBatch(db);
      const sessionsQuery = query(
        collection(db, 'sessions'),
        where('firebaseUid', '==', userId)
      );
      
      const sessionsSnapshot = await getDocs(sessionsQuery);
      sessionsSnapshot.docs.forEach(doc => {
        batch.delete(doc.ref);
      });
      
      // Eliminar documento de usuario
      batch.delete(doc(db, 'users', userId));
      
      await batch.commit();

      // Si es el usuario actual de Firebase, eliminar también de Firebase Auth
      if (auth.currentUser && auth.currentUser.uid === userId) {
        await deleteUser(auth.currentUser);
      }

      notificationService.triggerEvent('security', 'account-deleted', {
        userId,
        timestamp: new Date(),
      });
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  // Email verification methods
  async resendEmailVerification(): Promise<void> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      await sendEmailVerification(user);
      
      notificationService.triggerEvent('system', 'email-verification-sent', {
        email: user.email,
        timestamp: new Date(),
      });
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async checkEmailVerification(): Promise<boolean> {
    const user = auth.currentUser;
    if (!user) return false;

    await user.reload();
    
    if (user.emailVerified && this.currentUser && !this.currentUser.emailVerified) {
      // Actualizar en Firestore
      await updateDoc(doc(db, 'users', user.uid), {
        emailVerified: true,
        updatedAt: serverTimestamp(),
      });
      
      // Actualizar usuario actual
      this.currentUser.emailVerified = true;
    }

    return user.emailVerified;
  }

  // Token and claims management
  async refreshUserToken(): Promise<string> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      return await user.getIdToken(true); // Force refresh
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  async getUserClaims(): Promise<Record<string, any>> {
    try {
      const user = auth.currentUser;
      if (!user) {
        throw new Error('No hay usuario autenticado');
      }

      const tokenResult = await user.getIdTokenResult();
      return tokenResult.claims;
    } catch (error: any) {
      throw this.handleFirebaseError(error);
    }
  }

  // Audit and monitoring
  async logSecurityEvent(event: {
    type: 'login' | 'logout' | 'password_change' | 'account_lock' | 'permission_change';
    userId: string;
    details: Record<string, any>;
  }): Promise<void> {
    try {
      const auditDoc = {
        type: event.type,
        userId: event.userId,
        details: event.details,
        timestamp: serverTimestamp(),
        ipAddress: 'unknown', // Se obtendría del servidor
        userAgent: navigator.userAgent,
      };

      await setDoc(doc(collection(db, 'audit_logs')), auditDoc);
    } catch (error) {
      console.error('Error logging security event:', error);
    }
  }

  // Helper methods
  private async getUserFromFirebase(firebaseUser: FirebaseUser): Promise<User> {
    try {
      const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
      
      if (!userDoc.exists()) {
        console.warn('Usuario no encontrado en Firestore, creando datos básicos...');
        // Usuario no existe en Firestore, crear uno básico
        return this.createBasicUser(firebaseUser);
      }

      const userData = userDoc.data() as FirebaseUserDocument;
      const role = await this.getRoleById(userData.roleId);
      
      if (!role) {
        console.warn('Rol no encontrado, usando rol básico...');
        // Si no hay rol, crear uno básico
        return this.createBasicUser(firebaseUser);
      }

      return this.mapFirebaseUserToUser(userData, role);
    } catch (error) {
      console.error('Error obteniendo datos del usuario, usando datos básicos:', error);
      return this.createBasicUser(firebaseUser);
    }
  }

  private getDeviceInfo(): { device: string; browser: string; userAgent: string } {
    const userAgent = navigator.userAgent;
    let device = 'Unknown';
    let browser = 'Unknown';

    // Detectar dispositivo
    if (/Mobi|Android/i.test(userAgent)) {
      device = 'Mobile';
    } else if (/Tablet|iPad/i.test(userAgent)) {
      device = 'Tablet';
    } else {
      device = 'Desktop';
    }

    // Detectar navegador
    if (userAgent.includes('Chrome')) {
      browser = 'Chrome';
    } else if (userAgent.includes('Firefox')) {
      browser = 'Firefox';
    } else if (userAgent.includes('Safari')) {
      browser = 'Safari';
    } else if (userAgent.includes('Edge')) {
      browser = 'Edge';
    }

    return { device, browser, userAgent };
  }

  private createBasicUser(firebaseUser: FirebaseUser): User {
    // Crear un usuario básico cuando no se encuentran datos en Firestore
    const basicRole: Role = {
      id: 'viewer',
      name: 'Visualizador',
      description: 'Acceso básico de solo lectura',
      permissions: [],
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    return {
      id: firebaseUser.uid,
      username: firebaseUser.email?.split('@')[0] || 'usuario',
      email: firebaseUser.email || '',
      firstName: firebaseUser.displayName?.split(' ')[0] || 'Usuario',
      lastName: firebaseUser.displayName?.split(' ')[1] || 'Temporal',
      role: basicRole,
      isActive: true,
      createdAt: new Date(),
      updatedAt: new Date(),
      firebaseUid: firebaseUser.uid,
      emailVerified: firebaseUser.emailVerified,
      preferences: this.getDefaultPreferences(),
    };
  }

  private async updateLastLogin(uid: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'users', uid), {
        lastLogin: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error updating last login:', error);
    }
  }

  private async checkUsernameExists(username: string): Promise<boolean> {
    try {
      const usersSnapshot = await getDocs(
        query(collection(db, 'users'), where('username', '==', username))
      );
      return !usersSnapshot.empty;
    } catch (error) {
      console.error('Error checking username:', error);
      return false;
    }
  }

  private async getPermissionsByIds(permissionIds: string[]): Promise<Permission[]> {
    try {
      const permissions: Permission[] = [];
      for (const id of permissionIds) {
        const permissionDoc = await getDoc(doc(db, 'permissions', id));
        if (permissionDoc.exists()) {
          const data = permissionDoc.data() as FirebasePermissionDocument;
          permissions.push(this.mapFirebasePermissionToPermission(data));
        }
      }
      return permissions;
    } catch (error) {
      console.error('Error getting permissions:', error);
      return [];
    }
  }

  private mapFirebaseUserToUser(userData: FirebaseUserDocument, role: Role): User {
    return {
      id: userData.uid,
      username: userData.username,
      email: userData.email,
      firstName: userData.firstName,
      lastName: userData.lastName,
      avatar: userData.avatar,
      role,
      isActive: userData.isActive,
      lastLogin: userData.lastLogin ? userData.lastLogin.toDate() : undefined,
      createdAt: userData.createdAt.toDate(),
      updatedAt: userData.updatedAt.toDate(),
      preferences: userData.preferences,
      firebaseUid: userData.uid,
      emailVerified: userData.emailVerified,
      phoneNumber: userData.phoneNumber,
    };
  }

  private mapFirebaseRoleToRole(roleData: FirebaseRoleDocument, permissions: Permission[]): Role {
    return {
      id: roleData.id,
      name: roleData.name,
      description: roleData.description,
      permissions,
      isActive: roleData.isActive,
      createdAt: roleData.createdAt.toDate(),
      updatedAt: roleData.updatedAt.toDate(),
    };
  }

  private mapFirebasePermissionToPermission(data: FirebasePermissionDocument): Permission {
    return {
      id: data.id,
      name: data.name,
      description: data.description,
      resource: data.resource,
      action: data.action,
    };
  }

  private getDefaultPreferences(): UserPreferences {
    return {
      theme: 'system',
      language: 'es',
      currency: 'USD',
      notifications: {
        email: true,
        push: true,
        lowStock: true,
        sales: true,
      },
    };
  }

  private handleFirebaseError(error: any): AuthError {
    const errorMap: Record<string, string> = {
      'auth/user-not-found': 'Usuario no encontrado',
      'auth/wrong-password': 'Contraseña incorrecta',
      'auth/email-already-in-use': 'El email ya está en uso',
      'auth/weak-password': 'La contraseña es muy débil',
      'auth/invalid-email': 'Email inválido',
      'auth/user-disabled': 'Usuario deshabilitado',
      'auth/too-many-requests': 'Demasiados intentos. Intenta más tarde',
      'auth/network-request-failed': 'Error de conexión',
      'auth/invalid-credential': 'Credenciales inválidas',
      'auth/requires-recent-login': 'Requiere autenticación reciente',
    };

    return {
      code: error.code || 'unknown',
      message: errorMap[error.code] || error.message || 'Error desconocido',
      details: error,
    };
  }
}

export const firebaseAuthService = new FirebaseAuthService();
export default firebaseAuthService;
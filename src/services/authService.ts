// AuthService - Firebase Integration
import { User, LoginCredentials, RegisterData, AuthResponse, Role, Permission, SessionInfo } from '../types/auth';
import { firebaseAuthService } from './firebaseAuthService';

class AuthService {
  private static instance: AuthService;
  
  private constructor() {}

  static getInstance(): AuthService {
    if (!AuthService.instance) {
      AuthService.instance = new AuthService();
    }
    return AuthService.instance;
  }

  // Authentication methods
  async login(credentials: LoginCredentials): Promise<AuthResponse> {
    return await firebaseAuthService.login(credentials);
  }

  async register(data: RegisterData): Promise<AuthResponse> {
    return await firebaseAuthService.register(data);
  }

  async logout(): Promise<void> {
    return await firebaseAuthService.logout();
  }

  async requestPasswordReset(email: string): Promise<void> {
    return await firebaseAuthService.requestPasswordReset({ email });
  }

  async resetPassword(oobCode: string, newPassword: string): Promise<void> {
    return await firebaseAuthService.resetPassword(oobCode, newPassword);
  }

  async changePassword(currentPassword: string, newPassword: string): Promise<void> {
    return await firebaseAuthService.changePassword(currentPassword, newPassword);
  }

  // User management
  getCurrentUser(): User | null {
    return firebaseAuthService.getCurrentUser();
  }

  isAuthenticated(): boolean {
    return firebaseAuthService.isAuthenticated();
  }

  async getAllUsers(): Promise<User[]> {
    return await firebaseAuthService.getAllUsers();
  }

  async getUserById(id: string): Promise<User | null> {
    return await firebaseAuthService.getUserById(id);
  }

  async updateUser(id: string, updates: Partial<User>): Promise<User> {
    return await firebaseAuthService.updateUser(id, updates);
  }

  async activateUser(id: string): Promise<User> {
    return await firebaseAuthService.updateUser(id, { isActive: true });
  }

  async deactivateUser(id: string): Promise<User> {
    return await firebaseAuthService.updateUser(id, { isActive: false });
  }

  // Role and permission management
  async getAllRoles(): Promise<Role[]> {
    return await firebaseAuthService.getAllRoles();
  }

  async getRoleById(id: string): Promise<Role | null> {
    return await firebaseAuthService.getRoleById(id);
  }

  async createRole(roleData: Omit<Role, 'id' | 'createdAt' | 'updatedAt'>): Promise<Role> {
    return await firebaseAuthService.createRole(roleData);
  }

  async getAllPermissions(): Promise<Permission[]> {
    return await firebaseAuthService.getAllPermissions();
  }

  // Permission checking
  hasPermission(permission: string): boolean {
    return firebaseAuthService.hasPermission(permission);
  }

  hasAnyPermission(permissions: string[]): boolean {
    return firebaseAuthService.hasAnyPermission(permissions);
  }

  hasRole(roleName: string): boolean {
    return firebaseAuthService.hasRole(roleName);
  }

  // Session management
  async getActiveSessions(): Promise<SessionInfo[]> {
    return await firebaseAuthService.getActiveSessions();
  }

  async endOtherSessions(): Promise<void> {
    return await firebaseAuthService.endOtherSessions();
  }

  async endSpecificSession(sessionId: string): Promise<void> {
    return await firebaseAuthService.endSpecificSession(sessionId);
  }

  async validateCurrentSession(): Promise<boolean> {
    return await firebaseAuthService.validateCurrentSession();
  }

  // Security methods
  async forcePasswordChange(userId: string): Promise<void> {
    return await firebaseAuthService.forcePasswordChange(userId);
  }

  async lockAccount(userId: string, reason?: string): Promise<void> {
    return await firebaseAuthService.lockAccount(userId, reason);
  }

  async unlockAccount(userId: string): Promise<void> {
    return await firebaseAuthService.unlockAccount(userId);
  }

  async deleteUserAccount(userId: string): Promise<void> {
    return await firebaseAuthService.deleteUserAccount(userId);
  }

  // Email verification
  async resendEmailVerification(): Promise<void> {
    return await firebaseAuthService.resendEmailVerification();
  }

  async checkEmailVerification(): Promise<boolean> {
    return await firebaseAuthService.checkEmailVerification();
  }

  // Token management
  async refreshUserToken(): Promise<string> {
    return await firebaseAuthService.refreshUserToken();
  }

  async getUserClaims(): Promise<Record<string, any>> {
    return await firebaseAuthService.getUserClaims();
  }

  // Auth state listener
  onAuthStateChanged(callback: (user: User | null) => void): () => void {
    return firebaseAuthService.onAuthStateChange(callback);
  }

  // Audit and monitoring
  async logSecurityEvent(event: {
    type: 'login' | 'logout' | 'password_change' | 'account_lock' | 'permission_change';
    userId: string;
    details: Record<string, any>;
  }): Promise<void> {
    return await firebaseAuthService.logSecurityEvent(event);
  }
}

export const authService = AuthService.getInstance();
export default authService;

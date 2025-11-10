import { User as FirebaseUser } from 'firebase/auth';
import { Timestamp } from 'firebase/firestore';

export interface Permission {
  id: string;
  name: string;
  description: string;
  resource: string; // 'products', 'sales', 'inventory', 'reports', etc.
  action: string; // 'create', 'read', 'update', 'delete', 'manage'
}

export interface Role {
  id: string;
  name: string;
  description: string;
  permissions: Permission[];
  isActive: boolean;
  createdAt: Date | Timestamp;
  updatedAt: Date | Timestamp;
}

export interface User {
  id: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  avatar?: string;
  role: Role;
  isActive: boolean;
  lastLogin?: Date | Timestamp;
  createdAt: Date | Timestamp;
  updatedAt: Date | Timestamp;
  preferences?: UserPreferences;
  // Firebase specific fields
  firebaseUid?: string;
  emailVerified?: boolean;
  phoneNumber?: string;
}

export interface UserPreferences {
  theme: 'light' | 'dark' | 'system';
  language: 'es' | 'en';
  currency: string;
  notifications: {
    email: boolean;
    push: boolean;
    lowStock: boolean;
    sales: boolean;
  };
}

export interface AuthState {
  user: User | null;
  firebaseUser: FirebaseUser | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;
  isEmailVerified: boolean;
}

export interface LoginCredentials {
  email: string; // Firebase uses email for login
  password: string;
  rememberMe?: boolean;
}

export interface RegisterData {
  username: string;
  email: string;
  password: string;
  confirmPassword: string;
  firstName: string;
  lastName: string;
  roleId: string;
  phoneNumber?: string;
}

export interface AuthResponse {
  user: User;
  firebaseUser?: FirebaseUser;
  token: string;
  expiresIn?: number;
  refreshToken?: string;
}

export interface SessionInfo {
  id: string;
  userId: string;
  firebaseUid: string;
  device: string;
  browser: string;
  ipAddress: string;
  location?: string;
  isActive: boolean;
  createdAt: Date | Timestamp;
  lastActivity: Date | Timestamp;
  expiresAt: Date | Timestamp;
}

export interface PasswordResetRequest {
  email: string;
}

export interface PasswordReset {
  oobCode: string; // Firebase uses oobCode instead of token
  newPassword: string;
  confirmPassword: string;
}

export interface AuthError {
  code: string;
  message: string;
  details?: any;
}

// Firebase specific types
export interface FirebaseUserDocument {
  uid: string;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  roleId: string;
  isActive: boolean;
  emailVerified: boolean;
  phoneNumber?: string;
  avatar?: string;
  preferences?: UserPreferences;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lastLogin?: Timestamp;
}

export interface FirebaseRoleDocument {
  id: string;
  name: string;
  description: string;
  permissionIds: string[];
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

export interface FirebasePermissionDocument {
  id: string;
  name: string;
  description: string;
  resource: string;
  action: string;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

// Predefined Permissions
export const PERMISSIONS = {
  // Products
  PRODUCTS_VIEW: 'products:read',
  PRODUCTS_CREATE: 'products:create',
  PRODUCTS_UPDATE: 'products:update',
  PRODUCTS_DELETE: 'products:delete',
  PRODUCTS_MANAGE: 'products:manage',
  
  // Sales
  SALES_VIEW: 'sales:read',
  SALES_CREATE: 'sales:create',
  SALES_UPDATE: 'sales:update',
  SALES_DELETE: 'sales:delete',
  SALES_MANAGE: 'sales:manage',
  
  // Inventory
  INVENTORY_VIEW: 'inventory:read',
  INVENTORY_UPDATE: 'inventory:update',
  INVENTORY_MANAGE: 'inventory:manage',
  
  // Customers
  CUSTOMERS_VIEW: 'customers:read',
  CUSTOMERS_CREATE: 'customers:create',
  CUSTOMERS_UPDATE: 'customers:update',
  CUSTOMERS_DELETE: 'customers:delete',
  CUSTOMERS_MANAGE: 'customers:manage',
  
  // Reports
  REPORTS_VIEW: 'reports:read',
  REPORTS_EXPORT: 'reports:export',
  REPORTS_MANAGE: 'reports:manage',
  
  // Users
  USERS_VIEW: 'users:read',
  USERS_CREATE: 'users:create',
  USERS_UPDATE: 'users:update',
  USERS_DELETE: 'users:delete',
  USERS_MANAGE: 'users:manage',
  
  // Configuration
  CONFIG_VIEW: 'config:read',
  CONFIG_UPDATE: 'config:update',
  CONFIG_MANAGE: 'config:manage',
  
  // System
  SYSTEM_ADMIN: 'system:admin',
  AUDIT_VIEW: 'audit:read',
} as const;

// Predefined Roles
export const ROLES = {
  SUPER_ADMIN: 'super_admin',
  ADMIN: 'admin',
  MANAGER: 'manager',
  CASHIER: 'cashier',
  INVENTORY_CLERK: 'inventory_clerk',
  VIEWER: 'viewer',
} as const;
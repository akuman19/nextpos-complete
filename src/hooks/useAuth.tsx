import React, { createContext, useContext, useReducer, useEffect, ReactNode } from 'react';
import { User as FirebaseUser } from 'firebase/auth';
import type {
  User,
  AuthState,
  LoginCredentials,
  RegisterData,
  AuthResponse,
  PasswordResetRequest,
  AuthError,
} from '../types/auth';
import { firebaseAuthService } from '../services/firebaseAuthService';
import { electronAuthService } from '../services/electronAuthService';
import { firestoreService } from '../services/firestoreService';

// Detectar si estamos en Electron
const isElectron = typeof window !== 'undefined' && window.electronAPI !== undefined;

interface AuthContextType extends AuthState {
  login: (credentials: LoginCredentials) => Promise<AuthResponse>;
  register: (data: RegisterData) => Promise<AuthResponse>;
  logout: () => Promise<void>;
  requestPasswordReset: (request: PasswordResetRequest) => Promise<void>;
  resetPassword: (oobCode: string, newPassword: string) => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
  updateUser: (id: string, updates: Partial<User>) => Promise<User>;
  updateUserProfile: (updates: Partial<User>) => Promise<User>;
  hasPermission: (permission: string) => boolean;
  hasAnyPermission: (permissions: string[]) => boolean;
  hasRole: (roleName: string) => boolean;
  clearError: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

type AuthAction =
  | { type: 'SET_LOADING'; payload: boolean }
  | { type: 'SET_USER'; payload: { user: User | null; firebaseUser: FirebaseUser | null; token: string | null } }
  | { type: 'SET_ERROR'; payload: string | null }
  | { type: 'SET_EMAIL_VERIFIED'; payload: boolean }
  | { type: 'CLEAR_ERROR' };

const initialState: AuthState = {
  user: null,
  firebaseUser: null,
  token: null,
  isAuthenticated: false,
  isLoading: true,
  error: null,
  isEmailVerified: false,
};

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case 'SET_LOADING':
      return { ...state, isLoading: action.payload };
    case 'SET_USER':
      return {
        ...state,
        user: action.payload.user,
        firebaseUser: action.payload.firebaseUser,
        token: action.payload.token,
        isAuthenticated: !!action.payload.user,
        isEmailVerified: action.payload.firebaseUser?.emailVerified || false,
        isLoading: false,
        error: null,
      };
    case 'SET_ERROR':
      return { ...state, error: action.payload, isLoading: false };
    case 'SET_EMAIL_VERIFIED':
      return { ...state, isEmailVerified: action.payload };
    case 'CLEAR_ERROR':
      return { ...state, error: null };
    default:
      return state;
  }
}

interface AuthProviderProps {
  children: ReactNode;
}

export function AuthProvider({ children }: AuthProviderProps) {
  const [state, dispatch] = useReducer(authReducer, initialState);

  // Initialize Firebase data and listen to auth state changes
  useEffect(() => {
    let mounted = true;
    let unsubscribe: (() => void) | undefined;

    const initializeAuth = async () => {
      try {
        console.log('Inicializando autenticación...');
        
        if (isElectron) {
          // Modo Electron - Usar SQLite
          console.log('🖥️ Modo Electron detectado - Usando SQLite');
          
          const currentUser = await electronAuthService.getCurrentUser();
          
          if (!mounted) return;
          
          if (currentUser) {
            console.log('✅ Usuario de Electron restaurado:', currentUser.email);
            dispatch({
              type: 'SET_USER',
              payload: { user: currentUser, firebaseUser: null, token: `electron_token_${currentUser.id}` },
            });
          } else {
            console.log('ℹ️ No hay usuario autenticado en Electron');
            dispatch({ type: 'SET_LOADING', payload: false });
          }
        } else {
          // Modo Web - Usar Firebase
          console.log('🌐 Modo Web detectado - Usando Firebase');
          
          // Set up Firebase auth state listener first
          unsubscribe = firebaseAuthService.onAuthStateChange(async (user) => {
            if (!mounted) return;
            
            console.log('Estado de autenticación cambió:', user ? 'Usuario logueado' : 'No usuario');
            
            if (user) {
              dispatch({
                type: 'SET_USER',
                payload: { user, firebaseUser: null, token: null },
              });
            } else {
              dispatch({
                type: 'SET_USER',
                payload: { user: null, firebaseUser: null, token: null },
              });
            }
          });

          // Check if user is already authenticated
          const currentUser = firebaseAuthService.getCurrentUser();
          console.log('Usuario actual:', currentUser);
          
          if (!mounted) return;

          if (currentUser) {
            dispatch({
              type: 'SET_USER',
              payload: { user: currentUser, firebaseUser: null, token: null },
            });
          } else {
            dispatch({ type: 'SET_LOADING', payload: false });
          }
        }

      } catch (error) {
        console.error('Error inicializando autenticación:', error);
        if (mounted) {
          dispatch({ type: 'SET_ERROR', payload: 'Error inicializando autenticación' });
        }
      }
    };

    initializeAuth();

    return () => {
      mounted = false;
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  const login = async (credentials: LoginCredentials): Promise<AuthResponse> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });
      
      // Usar servicio de Electron si estamos en modo offline, sino Firebase
      const response = isElectron 
        ? await electronAuthService.login(credentials)
        : await firebaseAuthService.login(credentials);
      
      dispatch({
        type: 'SET_USER',
        payload: {
          user: response.user,
          firebaseUser: response.firebaseUser || null,
          token: response.token,
        },
      });
      
      return response;
    } catch (error: any) {
      const authError = error as AuthError;
      dispatch({ type: 'SET_ERROR', payload: authError.message });
      throw error;
    }
  };

  const register = async (data: RegisterData): Promise<AuthResponse> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });
      
      // Usar servicio correcto según el entorno
      const response = isElectron
        ? await electronAuthService.register(data)
        : await firebaseAuthService.register(data);
      
      dispatch({
        type: 'SET_USER',
        payload: {
          user: response.user,
          firebaseUser: response.firebaseUser || null,
          token: response.token,
        },
      });
      
      return response;
    } catch (error: any) {
      const authError = error as AuthError;
      dispatch({ type: 'SET_ERROR', payload: authError.message });
      throw error;
    }
  };

  const logout = async (): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      
      // Usar servicio correcto según el entorno
      if (isElectron) {
        await electronAuthService.logout();
      } else {
        await firebaseAuthService.logout();
      }
      
      dispatch({
        type: 'SET_USER',
        payload: { user: null, firebaseUser: null, token: null },
      });
    } catch (error: any) {
      const authError = error as AuthError;
      dispatch({ type: 'SET_ERROR', payload: authError.message });
      throw error;
    }
  };

  const requestPasswordReset = async (request: PasswordResetRequest): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });
      await firebaseAuthService.requestPasswordReset(request);
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      const authError = error as AuthError;
      dispatch({ type: 'SET_ERROR', payload: authError.message });
      throw error;
    }
  };

  const resetPassword = async (oobCode: string, newPassword: string): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });
      await firebaseAuthService.resetPassword(oobCode, newPassword);
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      const authError = error as AuthError;
      dispatch({ type: 'SET_ERROR', payload: authError.message });
      throw error;
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string): Promise<void> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });
      
      // Usar servicio correcto según el entorno
      if (isElectron) {
        await electronAuthService.changePassword(currentPassword, newPassword);
      } else {
        await firebaseAuthService.changePassword(currentPassword, newPassword);
      }
      
      dispatch({ type: 'SET_LOADING', payload: false });
    } catch (error: any) {
      const authError = error as AuthError;
      dispatch({ type: 'SET_ERROR', payload: authError.message });
      throw error;
    }
  };

  const updateUser = async (id: string, updates: Partial<User>): Promise<User> => {
    try {
      dispatch({ type: 'SET_LOADING', payload: true });
      dispatch({ type: 'CLEAR_ERROR' });
      
      const updatedUser = await firebaseAuthService.updateUser(id, updates);
      
      // Update current user if it's the same user
      if (state.user?.id === id) {
        dispatch({
          type: 'SET_USER',
          payload: {
            user: updatedUser,
            firebaseUser: state.firebaseUser,
            token: state.token,
          },
        });
      }
      
      dispatch({ type: 'SET_LOADING', payload: false });
      return updatedUser;
    } catch (error) {
      dispatch({ type: 'SET_ERROR', payload: (error as AuthError).message });
      dispatch({ type: 'SET_LOADING', payload: false });
      throw error;
    }
  };

  const updateUserProfile = async (updates: Partial<User>): Promise<User> => {
    if (!state.user) {
      throw new Error('No hay usuario autenticado');
    }
    return updateUser(state.user.id, updates);
  };

  const hasPermission = (permission: string): boolean => {
    return isElectron 
      ? electronAuthService.hasPermission(permission)
      : firebaseAuthService.hasPermission(permission);
  };

  const hasAnyPermission = (permissions: string[]): boolean => {
    return isElectron
      ? electronAuthService.hasAnyPermission(permissions)
      : firebaseAuthService.hasAnyPermission(permissions);
  };

  const hasRole = (roleName: string): boolean => {
    return isElectron
      ? electronAuthService.hasRole(roleName)
      : firebaseAuthService.hasRole(roleName);
  };

  const clearError = (): void => {
    dispatch({ type: 'CLEAR_ERROR' });
  };

  const contextValue: AuthContextType = {
    ...state,
    login,
    register,
    logout,
    requestPasswordReset,
    resetPassword,
    changePassword,
    updateUser,
    updateUserProfile,
    hasPermission,
    hasAnyPermission,
    hasRole,
    clearError,
  };

  return <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>;
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Hook para verificar permisos específicos
export const usePermission = (permission: string) => {
  const { hasPermission } = useAuth();
  return hasPermission(permission);
};

// Hook para verificar múltiples permisos
export const useAnyPermission = (permissions: string[]) => {
  const { hasAnyPermission } = useAuth();
  return hasAnyPermission(permissions);
};

// Hook para verificar roles específicos
export const useRole = (roleName: string) => {
  const { hasRole } = useAuth();
  return hasRole(roleName);
};

export default useAuth;
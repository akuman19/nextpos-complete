import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import AuthManager from './AuthManager';
import { Alert, AlertDescription } from '../ui/alert';
import { Loader2, AlertTriangle, Shield } from 'lucide-react';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireAuth?: boolean;
  requiredPermissions?: Array<{ resource: string; action: string }>;
  requiredRoles?: string[];
  fallback?: React.ReactNode;
  adminOnly?: boolean;
}

const ProtectedRoute: React.FC<ProtectedRouteProps> = ({
  children,
  requireAuth = true,
  requiredPermissions = [],
  requiredRoles = [],
  fallback,
  adminOnly = false
}) => {
  const { 
    user, 
    isAuthenticated, 
    isLoading, 
    hasPermission, 
    hasRole
  } = useAuth();

  // Mostrar loading mientras se verifica la autenticación
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-8 w-8 animate-spin mx-auto text-blue-600" />
          <p className="text-muted-foreground">Verificando autenticación...</p>
        </div>
      </div>
    );
  }

  // Verificar autenticación requerida
  if (requireAuth && !isAuthenticated) {
    return fallback || <AuthManager onSuccess={() => window.location.reload()} />;
  }

  // Verificar si es admin only
  if (adminOnly && !(hasRole('super-admin') || hasRole('admin'))) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Alert className="max-w-md">
          <Shield className="h-4 w-4" />
          <AlertDescription>
            Esta sección requiere privilegios de administrador.
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Verificar roles requeridos
  if (requiredRoles.length > 0 && !requiredRoles.some(role => hasRole(role))) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <Alert className="max-w-md">
          <AlertTriangle className="h-4 w-4" />
          <AlertDescription>
            No tienes el rol necesario para acceder a esta sección.
            Roles requeridos: {requiredRoles.join(', ')}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  // Verificar permisos requeridos
  if (requiredPermissions.length > 0) {
    const hasAllPermissions = requiredPermissions.every(({ resource, action }) =>
      hasPermission(`${resource}:${action}`)
    );

    if (!hasAllPermissions) {
      return (
        <div className="min-h-screen flex items-center justify-center p-4">
          <Alert className="max-w-md">
            <AlertTriangle className="h-4 w-4" />
            <AlertDescription>
              No tienes los permisos necesarios para acceder a esta sección.
            </AlertDescription>
          </Alert>
        </div>
      );
    }
  }

  // Si pasa todas las verificaciones, mostrar el contenido
  return <>{children}</>;
};

export default ProtectedRoute;
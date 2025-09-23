import React from 'react';
import { useAuth } from '../../hooks/useAuth';
import { Alert, AlertDescription } from '../ui/alert';
import { Button } from '../ui/button';
import { 
  AlertTriangle, 
  Lock, 
  Shield, 
  UserX,
  ArrowLeft
} from 'lucide-react';

interface RouteGuardProps {
  children: React.ReactNode;
  // Verificaciones específicas
  checkPermission?: { resource: string; action: string };
  checkRole?: string;
  checkAdmin?: boolean;
  checkActive?: boolean;
  // Comportamiento
  showAlert?: boolean;
  redirectTo?: string;
  fallbackComponent?: React.ReactNode;
  // Mensajes personalizados
  unauthorizedMessage?: string;
  inactiveMessage?: string;
  missingPermissionMessage?: string;
  missingRoleMessage?: string;
  adminRequiredMessage?: string;
}

const RouteGuard: React.FC<RouteGuardProps> = ({
  children,
  checkPermission,
  checkRole,
  checkAdmin = false,
  checkActive = true,
  showAlert = true,
  redirectTo,
  fallbackComponent,
  unauthorizedMessage = "No tienes autorización para acceder a esta sección.",
  inactiveMessage = "Tu cuenta está inactiva. Contacta al administrador.",
  missingPermissionMessage = "No tienes los permisos necesarios para esta acción.",
  missingRoleMessage = "Tu rol no tiene acceso a esta funcionalidad.",
  adminRequiredMessage = "Se requieren privilegios de administrador."
}) => {
  const { 
    user, 
    isAuthenticated, 
    hasPermission, 
    hasRole
  } = useAuth();

  // Helper para renderizar alert
  const renderAlert = (message: string, icon: React.ReactNode) => {
    if (!showAlert) return fallbackComponent || null;

    return (
      <div className="flex items-center justify-center min-h-[400px] p-4">
        <Alert className="max-w-md">
          {icon}
          <AlertDescription className="mt-2">
            {message}
            {redirectTo && (
              <div className="mt-4">
                <Button 
                  variant="outline" 
                  size="sm"
                  onClick={() => window.history.back()}
                >
                  <ArrowLeft className="h-4 w-4 mr-2" />
                  Volver
                </Button>
              </div>
            )}
          </AlertDescription>
        </Alert>
      </div>
    );
  };

  // Verificar autenticación básica
  if (!isAuthenticated) {
    return renderAlert(unauthorizedMessage, <Lock className="h-4 w-4" />);
  }

  // Verificar usuario activo
  if (checkActive && user && !user.isActive) {
    return renderAlert(inactiveMessage, <UserX className="h-4 w-4" />);
  }

  // Verificar permisos específicos
  if (checkPermission) {
    const { resource, action } = checkPermission;
    if (!hasPermission(`${resource}:${action}`)) {
      return renderAlert(
        missingPermissionMessage, 
        <AlertTriangle className="h-4 w-4" />
      );
    }
  }

  // Verificar rol específico
  if (checkRole && !hasRole(checkRole)) {
    return renderAlert(
      missingRoleMessage, 
      <AlertTriangle className="h-4 w-4" />
    );
  }

  // Verificar admin
  if (checkAdmin && !(hasRole('super-admin') || hasRole('admin'))) {
    return renderAlert(
      adminRequiredMessage, 
      <Shield className="h-4 w-4" />
    );
  }

  // Si pasa todas las verificaciones, mostrar contenido
  return <>{children}</>;
};

// Hook de conveniencia para verificaciones rápidas
export const useRouteGuard = () => {
  const { hasPermission, hasRole, user, isAuthenticated } = useAuth();

  return {
    canAccess: (
      permission?: { resource: string; action: string },
      role?: string,
      adminRequired?: boolean
    ): boolean => {
      if (!isAuthenticated || !user?.isActive) return false;
      
      if (permission && !hasPermission(`${permission.resource}:${permission.action}`)) {
        return false;
      }
      
      if (role && !hasRole(role)) {
        return false;
      }
      
      if (adminRequired && !(hasRole('super-admin') || hasRole('admin'))) {
        return false;
      }
      
      return true;
    },
    
    checkPermission: (resource: string, action: string) => 
      hasPermission(`${resource}:${action}`),
    
    checkRole: (role: string) => hasRole(role),
    
    checkAdmin: () => hasRole('super-admin') || hasRole('admin'),
    
    checkActive: () => user?.isActive || false
  };
};

// Componente para mostrar contenido condicionalmente
interface ConditionalRenderProps {
  children: React.ReactNode;
  show: boolean;
  fallback?: React.ReactNode;
}

export const ConditionalRender: React.FC<ConditionalRenderProps> = ({
  children,
  show,
  fallback = null
}) => {
  return show ? <>{children}</> : <>{fallback}</>;
};

// Componente para verificaciones de permisos inline
interface PermissionWrapperProps {
  children: React.ReactNode;
  resource: string;
  action: string;
  fallback?: React.ReactNode;
  hideIfNoPermission?: boolean;
}

export const PermissionWrapper: React.FC<PermissionWrapperProps> = ({
  children,
  resource,
  action,
  fallback,
  hideIfNoPermission = false
}) => {
  const { hasPermission } = useAuth();
  const canAccess = hasPermission(`${resource}:${action}`);

  if (!canAccess) {
    return hideIfNoPermission ? null : <>{fallback}</>;
  }

  return <>{children}</>;
};

// Componente para verificaciones de roles inline
interface RoleWrapperProps {
  children: React.ReactNode;
  role: string;
  fallback?: React.ReactNode;
  hideIfNoRole?: boolean;
}

export const RoleWrapper: React.FC<RoleWrapperProps> = ({
  children,
  role,
  fallback,
  hideIfNoRole = false
}) => {
  const { hasRole } = useAuth();
  const hasRequiredRole = hasRole(role);

  if (!hasRequiredRole) {
    return hideIfNoRole ? null : <>{fallback}</>;
  }

  return <>{children}</>;
};

// Componente para verificaciones de admin inline
interface AdminWrapperProps {
  children: React.ReactNode;
  fallback?: React.ReactNode;
  hideIfNotAdmin?: boolean;
}

export const AdminWrapper: React.FC<AdminWrapperProps> = ({
  children,
  fallback,
  hideIfNotAdmin = false
}) => {
  const { hasRole } = useAuth();
  const userIsAdmin = hasRole('super-admin') || hasRole('admin');

  if (!userIsAdmin) {
    return hideIfNotAdmin ? null : <>{fallback}</>;
  }

  return <>{children}</>;
};

export default RouteGuard;
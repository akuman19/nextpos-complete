import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Alert, AlertDescription } from '../ui/alert';
import { Switch } from '../ui/switch';
import { Separator } from '../ui/separator';
import { useAuth } from '../../hooks/useAuth';
import { LoginCredentials } from '../../types/auth';
import { 
  Eye, 
  EyeOff, 
  Lock, 
  User, 
  Users,
  AlertTriangle,
  Loader2,
  Shield
} from 'lucide-react';
import nextPOSLogo from '../../assets/nextpos-logo.png';

interface LoginFormProps {
  onSuccess?: () => void;
  onForgotPassword?: () => void;
  onSecurityRecovery?: () => void;
  onRegister?: () => void;
}

const LoginForm: React.FC<LoginFormProps> = ({ 
  onSuccess, 
  onForgotPassword,
  onSecurityRecovery,
  onRegister 
}) => {
  const { login, isLoading, error } = useAuth();
  const [showPassword, setShowPassword] = useState(false);
  const [formData, setFormData] = useState<LoginCredentials>({
    email: '',
    password: '',
    rememberMe: false
  });
  const [formErrors, setFormErrors] = useState<Record<string, string>>({});

  const validateForm = (): boolean => {
    const errors: Record<string, string> = {};

    if (!formData.email.trim()) {
      errors.email = 'El email es requerido';
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = 'Ingresa un email válido';
    }

    if (!formData.password) {
      errors.password = 'La contraseña es requerida';
    } else if (formData.password.length < 6) {
      errors.password = 'La contraseña debe tener al menos 6 caracteres';
    }

    setFormErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!validateForm()) {
      return;
    }

    try {
      await login(formData);
      onSuccess?.();
    } catch (error) {
      // El error ya se maneja en el hook useAuth
      console.error('Login failed:', error);
    }
  };

  const handleInputChange = (field: keyof LoginCredentials, value: string | boolean) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
    
    // Limpiar error del campo al empezar a escribir
    if (formErrors[field]) {
      setFormErrors(prev => ({
        ...prev,
        [field]: ''
      }));
    }
  };

  // Función para llenar automáticamente las credenciales de demostración
  const fillDemoCredentials = (email: string, password: string) => {
    setFormData({
      email,
      password,
      rememberMe: false
    });
    setFormErrors({});
  };



  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo y título */}
        <div className="text-center space-y-4">
          <div className="mx-auto w-32 h-32 flex items-center justify-center">
            <img 
              src={nextPOSLogo} 
              alt="NextPOS Logo" 
              className="w-full h-full object-contain drop-shadow-2xl"
            />
          </div>
          <div>
            <h1 className="text-3xl font-bold text-foreground">NextPOS</h1>
            <p className="text-gray-600 dark:text-gray-400 mt-2">Inicia sesión para continuar</p>
          </div>
        </div>

        {/* Formulario de login */}
        <Card>
          <CardHeader>
            <CardTitle>Iniciar Sesión</CardTitle>
            <CardDescription>
              Ingresa tus credenciales para acceder al sistema
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Error general */}
              {error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* Campo de email */}
              <div className="space-y-2">
                <Label htmlFor="email">Email</Label>
                <div className="relative">
                  <User className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="Ingresa tu email"
                    value={formData.email}
                    onChange={(e) => handleInputChange('email', e.target.value)}
                    className={`pl-10 ${formErrors.email ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  />
                </div>
                {formErrors.email && (
                  <p className="text-sm text-red-500">{formErrors.email}</p>
                )}
              </div>

              {/* Campo de contraseña */}
              <div className="space-y-2">
                <Label htmlFor="password">Contraseña</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ingresa tu contraseña"
                    value={formData.password}
                    onChange={(e) => handleInputChange('password', e.target.value)}
                    className={`pl-10 pr-10 ${formErrors.password ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-3 text-gray-400 hover:text-gray-600"
                    disabled={isLoading}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
                {formErrors.password && (
                  <p className="text-sm text-red-500">{formErrors.password}</p>
                )}
              </div>

              {/* Recordar sesión */}
              <div className="flex items-center space-x-2">
                <Switch
                  id="rememberMe"
                  checked={formData.rememberMe}
                  onCheckedChange={(checked) => handleInputChange('rememberMe', checked)}
                  disabled={isLoading}
                />
                <Label htmlFor="rememberMe" className="text-sm">
                  Recordar mi sesión
                </Label>
              </div>

              {/* Botón de login */}
              <Button
                type="submit"
                className="w-full"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Iniciando sesión...
                  </>
                ) : (
                  'Iniciar Sesión'
                )}
              </Button>

              {/* Enlaces adicionales */}
              <div className="flex flex-col gap-2">
                <div className="flex justify-center text-sm">
                  <button
                    type="button"
                    onClick={() => {
                      // En Electron, usar recuperación offline
                      if (typeof window !== 'undefined' && window.electronAPI && onSecurityRecovery) {
                        onSecurityRecovery();
                      } else {
                        // En web, usar recuperación por email
                        onForgotPassword?.();
                      }
                    }}
                    className="text-blue-600 hover:text-blue-800 underline"
                    disabled={isLoading}
                  >
                    ¿Olvidaste tu contraseña?
                  </button>
                </div>
                
                {/* Opción de recuperación offline (solo visible en Electron, informativa) */}
                {typeof window !== 'undefined' && window.electronAPI && onSecurityRecovery && (
                  <div className="text-center">
                    <Separator className="my-2" />
                    <p className="text-xs text-gray-500 flex items-center justify-center gap-1">
                      <Shield className="w-3 h-3" />
                      Modo offline: Recuperación por preguntas de seguridad
                    </p>
                  </div>
                )}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Información adicional */}
        {/* Credenciales de Demostración */}
        <div className="bg-gradient-to-r from-blue-50 to-indigo-50 p-4 rounded-lg border border-blue-200 mb-6">
          <h3 className="text-sm font-semibold text-blue-800 mb-3 flex items-center gap-2">
            <Users className="w-4 h-4" />
            Usuarios de Demostración
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
            <button
              type="button"
              onClick={() => fillDemoCredentials('admin@nextpos.com', 'admin123')}
              className="bg-white p-3 rounded border border-blue-100 hover:bg-blue-50 hover:border-blue-200 transition-colors cursor-pointer text-left"
            >
              <div className="font-medium text-blue-900">👑 Super Admin</div>
              <div className="text-blue-700">admin@nextpos.com</div>
              <div className="text-blue-600">admin123</div>
            </button>
            <button
              type="button"
              onClick={() => fillDemoCredentials('manager@nextpos.com', 'manager123')}
              className="bg-white p-3 rounded border border-blue-100 hover:bg-blue-50 hover:border-blue-200 transition-colors cursor-pointer text-left"
            >
              <div className="font-medium text-blue-900">👔 Gerente</div>
              <div className="text-blue-700">manager@nextpos.com</div>
              <div className="text-blue-600">manager123</div>
            </button>
            <button
              type="button"
              onClick={() => fillDemoCredentials('cashier@nextpos.com', 'cashier123')}
              className="bg-white p-3 rounded border border-blue-100 hover:bg-blue-50 hover:border-blue-200 transition-colors cursor-pointer text-left"
            >
              <div className="font-medium text-blue-900">💰 Cajero</div>
              <div className="text-blue-700">cashier@nextpos.com</div>
              <div className="text-blue-600">cashier123</div>
            </button>
          </div>
          <div className="mt-3 text-xs text-blue-600 text-center">
            ✨ Haz clic en cualquier usuario para llenar automáticamente los campos
          </div>
        </div>

        <div className="text-center text-sm text-gray-500">
          <p>© 2024 NextPOS. Todos los derechos reservados.</p>
        </div>
      </div>
    </div>
  );
};

export default LoginForm;
import React, { useState } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Alert, AlertDescription } from '../ui/alert';
import { 
  Mail,
  AlertTriangle,
  Loader2,
  Shield,
  ArrowLeft,
  CheckCircle2,
  Key
} from 'lucide-react';

interface ForgotPasswordFormProps {
  onSuccess?: () => void;
  onBackToLogin?: () => void;
}

const ForgotPasswordForm: React.FC<ForgotPasswordFormProps> = ({ 
  onSuccess, 
  onBackToLogin 
}) => {
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!email.trim()) {
      setError('El email es requerido');
      return;
    }

    if (!validateEmail(email)) {
      setError('Ingresa un email válido');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Simular envío de email de recuperación
      await simulatePasswordReset(email);
      setSuccess(true);
    } catch (error: any) {
      setError(error.message || 'Error al enviar el email de recuperación');
    } finally {
      setIsLoading(false);
    }
  };

  // Simulación del envío de email (en producción se conectaría con Firebase Auth)
  const simulatePasswordReset = async (email: string): Promise<void> => {
    return new Promise((resolve, reject) => {
      setTimeout(() => {
        // Simular diferentes casos
        const demoEmails = [
          'admin@nextpos.com',
          'manager@nextpos.com',
          'cashier@nextpos.com'
        ];

        if (demoEmails.includes(email)) {
          console.log('Email de recuperación enviado a:', email);
          resolve();
        } else {
          // Para fines de demo, también aceptamos otros emails
          console.log('Email de recuperación enviado a:', email);
          resolve();
        }
      }, 2000);
    });
  };

  const handleEmailChange = (value: string) => {
    setEmail(value);
    if (error) {
      setError('');
    }
  };

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto w-16 h-16 bg-green-600 rounded-full flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-green-800">¡Email Enviado!</h2>
            <div className="space-y-3">
              <p className="text-green-600">
                Se ha enviado un enlace de recuperación a:
              </p>
              <p className="font-medium text-green-800 bg-green-100 p-2 rounded">
                {email}
              </p>
              <p className="text-sm text-green-600">
                Revisa tu bandeja de entrada y sigue las instrucciones para restablecer tu contraseña.
              </p>
            </div>
            
            <div className="space-y-3 pt-4">
              <Button 
                onClick={onBackToLogin}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al Login
              </Button>
              
              <Button 
                variant="outline"
                onClick={() => {
                  setSuccess(false);
                  setEmail('');
                }}
                className="w-full"
              >
                Enviar a otro email
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-orange-50 to-amber-100 p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo y título */}
        <div className="text-center space-y-2">
          <div className="mx-auto w-16 h-16 bg-orange-600 rounded-full flex items-center justify-center">
            <Key className="h-8 w-8 text-white" />
          </div>
          <h1 className="text-2xl font-bold text-foreground">NextPOS</h1>
          <p className="text-gray-600">Recuperar contraseña</p>
        </div>

        {/* Formulario de recuperación */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Key className="h-5 w-5" />
              Olvidé mi contraseña
            </CardTitle>
            <CardDescription>
              Ingresa tu email para recibir instrucciones de recuperación
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Error */}
              {error && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              {/* Información */}
              <Alert>
                <Mail className="h-4 w-4" />
                <AlertDescription>
                  Te enviaremos un enlace para restablecer tu contraseña de forma segura.
                </AlertDescription>
              </Alert>

              {/* Campo de email */}
              <div className="space-y-2">
                <Label htmlFor="email">Email registrado</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-3 h-4 w-4 text-gray-400" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="tu@email.com"
                    value={email}
                    onChange={(e) => handleEmailChange(e.target.value)}
                    className={`pl-10 ${error ? 'border-red-500' : ''}`}
                    disabled={isLoading}
                    autoFocus
                  />
                </div>
              </div>

              {/* Botón de envío */}
              <Button
                type="submit"
                className="w-full bg-orange-600 hover:bg-orange-700"
                disabled={isLoading || !email.trim()}
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Enviando...
                  </>
                ) : (
                  <>
                    <Mail className="mr-2 h-4 w-4" />
                    Enviar enlace de recuperación
                  </>
                )}
              </Button>

              {/* Botón para volver al login */}
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={onBackToLogin}
                disabled={isLoading}
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Volver al Login
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Cuentas de demo disponibles */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg">Cuentas de Demostración</CardTitle>
            <CardDescription>
              Usa estas cuentas si no recuerdas tus credenciales
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="font-medium">Administrador:</span>
                <span className="text-gray-600">admin@nextpos.com</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="font-medium">Gerente:</span>
                <span className="text-gray-600">manager@nextpos.com</span>
              </div>
              <div className="flex justify-between items-center p-2 bg-gray-50 rounded">
                <span className="font-medium">Cajero:</span>
                <span className="text-gray-600">cashier@nextpos.com</span>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Información adicional */}
        <div className="text-center text-sm text-gray-500">
          <p>© 2024 NextPOS. Todos los derechos reservados.</p>
        </div>
      </div>
    </div>
  );
};

export default ForgotPasswordForm;
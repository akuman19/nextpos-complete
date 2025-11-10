/**
 * Componente de Recuperación de Contraseña por Preguntas de Seguridad
 * Específico para Electron - Funciona offline
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Alert, AlertDescription } from '../ui/alert';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import {
  Key,
  AlertTriangle,
  Loader2,
  ArrowLeft,
  CheckCircle2,
  Shield,
  Eye,
  EyeOff,
  HelpCircle
} from 'lucide-react';
import { securityQuestionService } from '../../services/securityQuestionService';
import { SECURITY_QUESTIONS } from '../../types/securityQuestion';
import type { SecurityQuestion, SecurityQuestionVerification } from '../../types/securityQuestion';
import { useToast } from '../../hooks/use-toast';

interface SecurityPasswordRecoveryFormProps {
  onSuccess?: () => void;
  onBackToLogin?: () => void;
}

export const SecurityPasswordRecoveryForm: React.FC<SecurityPasswordRecoveryFormProps> = ({
  onSuccess,
  onBackToLogin
}) => {
  const [step, setStep] = useState<'email' | 'questions' | 'password' | 'success'>('email');
  const [email, setEmail] = useState('');
  const [userQuestions, setUserQuestions] = useState<SecurityQuestion[]>([]);
  const [answers, setAnswers] = useState<SecurityQuestionVerification[]>([]);
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  const { toast } = useToast();

  // Validar email
  const validateEmail = (email: string): boolean => {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
  };

  // Paso 1: Buscar usuario por email
  const handleEmailSubmit = async (e: React.FormEvent) => {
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
      // Buscar usuario por email
      const user = await securityQuestionService.findUserByEmail(email);
      
      if (!user) {
        setError('No se encontró un usuario con ese email');
        setIsLoading(false);
        return;
      }

      // Obtener preguntas de seguridad del usuario
      const questions = await securityQuestionService.getUserSecurityQuestions(user.id);
      
      if (questions.length < 3) {
        setError('Este usuario no tiene preguntas de seguridad configuradas');
        setIsLoading(false);
        return;
      }

      // Inicializar respuestas
      setUserQuestions(questions);
      setAnswers(questions.map(q => ({
        questionId: q.id,
        question: q.question,
        answer: ''
      })));
      
      setStep('questions');
      toast({
        title: '✅ Usuario encontrado',
        description: 'Por favor, responde tus preguntas de seguridad'
      });
    } catch (error: any) {
      setError(error.message || 'Error al buscar usuario');
    } finally {
      setIsLoading(false);
    }
  };

  // Paso 2: Verificar respuestas de seguridad
  const handleQuestionsSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Validar que todas las respuestas estén completadas
    const emptyAnswers = answers.filter(a => !a.answer.trim());
    if (emptyAnswers.length > 0) {
      setError(`Por favor, responde todas las preguntas (${emptyAnswers.length} pendientes)`);
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      // Buscar usuario nuevamente
      const user = await securityQuestionService.findUserByEmail(email);
      
      if (!user) {
        setError('Error al verificar usuario');
        setIsLoading(false);
        return;
      }

      // Verificar respuestas
      const isValid = await securityQuestionService.verifySecurityAnswers(user.id, answers);
      
      if (!isValid) {
        setError('Las respuestas no son correctas. Intenta nuevamente.');
        setIsLoading(false);
        return;
      }

      setStep('password');
      toast({
        title: '✅ Respuestas correctas',
        description: 'Ahora puedes establecer una nueva contraseña'
      });
    } catch (error: any) {
      setError(error.message || 'Error al verificar respuestas');
    } finally {
      setIsLoading(false);
    }
  };

  // Paso 3: Establecer nueva contraseña
  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!newPassword || newPassword.length < 8) {
      setError('La contraseña debe tener al menos 8 caracteres');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setIsLoading(true);
    setError('');

    try {
      const result = await securityQuestionService.resetPasswordWithSecurityQuestions(
        email,
        answers,
        newPassword
      );

      if (!result.success) {
        setError(result.message);
        setIsLoading(false);
        return;
      }

      setStep('success');
      toast({
        title: '🎉 Contraseña actualizada',
        description: 'Ahora puedes iniciar sesión con tu nueva contraseña'
      });
    } catch (error: any) {
      setError(error.message || 'Error al actualizar contraseña');
    } finally {
      setIsLoading(false);
    }
  };

  // Actualizar respuesta
  const updateAnswer = (questionId: string, answer: string) => {
    setAnswers(prev => prev.map(a => 
      a.questionId === questionId ? { ...a, answer } : a
    ));
    if (error) setError('');
  };

  // Renderizar paso 1: Email
  if (step === 'email') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-100 p-4">
        <div className="w-full max-w-md space-y-6">
          {/* Logo y título */}
          <div className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center">
              <Key className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">NextPOS</h1>
            <p className="text-gray-600">Recuperación por Preguntas de Seguridad</p>
          </div>

          {/* Formulario */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Paso 1: Identificación
              </CardTitle>
              <CardDescription>
                Ingresa tu email para comenzar la recuperación
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleEmailSubmit} className="space-y-4">
                {/* Error */}
                {error && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Información */}
                <Alert>
                  <HelpCircle className="h-4 w-4" />
                  <AlertDescription>
                    Este método funciona <strong>sin conexión a internet</strong> usando 
                    tus preguntas de seguridad almacenadas localmente.
                  </AlertDescription>
                </Alert>

                {/* Campo de email */}
                <div className="space-y-2">
                  <Label htmlFor="email">Email registrado</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="tu@email.com"
                    value={email}
                    onChange={(e) => {
                      setEmail(e.target.value);
                      if (error) setError('');
                    }}
                    className={error ? 'border-red-500' : ''}
                    disabled={isLoading}
                    autoFocus
                  />
                </div>

                {/* Botones */}
                <Button
                  type="submit"
                  className="w-full bg-purple-600 hover:bg-purple-700"
                  disabled={isLoading || !email.trim()}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Buscando...
                    </>
                  ) : (
                    <>
                      <Shield className="mr-2 h-4 w-4" />
                      Continuar
                    </>
                  )}
                </Button>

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
        </div>
      </div>
    );
  }

  // Renderizar paso 2: Preguntas de seguridad
  if (step === 'questions') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-100 p-4">
        <div className="w-full max-w-2xl space-y-6">
          {/* Logo y título */}
          <div className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center">
              <Key className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">NextPOS</h1>
            <p className="text-gray-600">Responde tus preguntas de seguridad</p>
          </div>

          {/* Formulario */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <HelpCircle className="h-5 w-5" />
                Paso 2: Preguntas de Seguridad
              </CardTitle>
              <CardDescription>
                Usuario: <strong>{email}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleQuestionsSubmit} className="space-y-6">
                {/* Error */}
                {error && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Preguntas */}
                <div className="space-y-4">
                  {answers.map((answer, index) => (
                    <div key={answer.questionId} className="space-y-2">
                      <Label htmlFor={`answer-${index}`}>
                        {index + 1}. {answer.question}
                      </Label>
                      <Input
                        id={`answer-${index}`}
                        type="text"
                        placeholder="Tu respuesta"
                        value={answer.answer}
                        onChange={(e) => updateAnswer(answer.questionId, e.target.value)}
                        disabled={isLoading}
                        autoFocus={index === 0}
                      />
                    </div>
                  ))}
                </div>

                {/* Ayuda */}
                <Alert>
                  <HelpCircle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Importante:</strong> Las respuestas no distinguen entre mayúsculas 
                    y minúsculas, ni tildes. Asegúrate de escribirlas exactamente como las configuraste.
                  </AlertDescription>
                </Alert>

                {/* Botones */}
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => setStep('email')}
                    disabled={isLoading}
                    className="flex-1"
                  >
                    <ArrowLeft className="mr-2 h-4 w-4" />
                    Atrás
                  </Button>

                  <Button
                    type="submit"
                    className="flex-1 bg-purple-600 hover:bg-purple-700"
                    disabled={isLoading}
                  >
                    {isLoading ? (
                      <>
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                        Verificando...
                      </>
                    ) : (
                      <>
                        <CheckCircle2 className="mr-2 h-4 w-4" />
                        Verificar Respuestas
                      </>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Renderizar paso 3: Nueva contraseña
  if (step === 'password') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-purple-50 to-blue-100 p-4">
        <div className="w-full max-w-md space-y-6">
          {/* Logo y título */}
          <div className="text-center space-y-2">
            <div className="mx-auto w-16 h-16 bg-purple-600 rounded-full flex items-center justify-center">
              <Key className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-2xl font-bold text-foreground">NextPOS</h1>
            <p className="text-gray-600">Establece tu nueva contraseña</p>
          </div>

          {/* Formulario */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Key className="h-5 w-5" />
                Paso 3: Nueva Contraseña
              </CardTitle>
              <CardDescription>
                Usuario: <strong>{email}</strong>
              </CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handlePasswordSubmit} className="space-y-4">
                {/* Error */}
                {error && (
                  <Alert variant="destructive">
                    <AlertTriangle className="h-4 w-4" />
                    <AlertDescription>{error}</AlertDescription>
                  </Alert>
                )}

                {/* Nueva contraseña */}
                <div className="space-y-2">
                  <Label htmlFor="newPassword">Nueva Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="newPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Mínimo 8 caracteres"
                      value={newPassword}
                      onChange={(e) => {
                        setNewPassword(e.target.value);
                        if (error) setError('');
                      }}
                      className="pr-10"
                      disabled={isLoading}
                      autoFocus
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {newPassword && newPassword.length < 8 && (
                    <p className="text-sm text-red-500">
                      La contraseña debe tener al menos 8 caracteres
                    </p>
                  )}
                </div>

                {/* Confirmar contraseña */}
                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">Confirmar Contraseña</Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Repite la contraseña"
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (error) setError('');
                      }}
                      className="pr-10"
                      disabled={isLoading}
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showConfirmPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                  {confirmPassword && newPassword !== confirmPassword && (
                    <p className="text-sm text-red-500">
                      Las contraseñas no coinciden
                    </p>
                  )}
                  {confirmPassword && newPassword === confirmPassword && newPassword.length >= 8 && (
                    <p className="text-sm text-green-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Las contraseñas coinciden
                    </p>
                  )}
                </div>

                {/* Botones */}
                <Button
                  type="submit"
                  className="w-full bg-purple-600 hover:bg-purple-700"
                  disabled={isLoading || newPassword.length < 8 || newPassword !== confirmPassword}
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Actualizando...
                    </>
                  ) : (
                    <>
                      <CheckCircle2 className="mr-2 h-4 w-4" />
                      Actualizar Contraseña
                    </>
                  )}
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    );
  }

  // Renderizar paso 4: Éxito
  if (step === 'success') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 to-emerald-100 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="p-8 text-center space-y-4">
            <div className="mx-auto w-16 h-16 bg-green-600 rounded-full flex items-center justify-center">
              <CheckCircle2 className="h-8 w-8 text-white" />
            </div>
            <h2 className="text-2xl font-bold text-green-800">¡Contraseña Actualizada!</h2>
            <div className="space-y-3">
              <p className="text-green-600">
                Tu contraseña ha sido cambiada exitosamente.
              </p>
              <p className="text-sm text-green-600">
                Ya puedes iniciar sesión con tu nueva contraseña.
              </p>
            </div>
            
            <div className="space-y-3 pt-4">
              <Button 
                onClick={onBackToLogin}
                className="w-full bg-green-600 hover:bg-green-700"
              >
                <ArrowLeft className="mr-2 h-4 w-4" />
                Ir al Login
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    );
  }

  return null;
};

export default SecurityPasswordRecoveryForm;

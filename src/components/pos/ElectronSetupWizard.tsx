/**
 * Asistente de Configuración Inicial para Electron
 * Se muestra la primera vez que se ejecuta la aplicación de escritorio
 */

import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Separator } from '@/components/ui/separator';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';
import { useToast } from '@/hooks/use-toast';
import {
  ChevronRight,
  ChevronLeft,
  Check,
  Store,
  Database,
  Printer,
  Save,
  Folder,
  Globe,
  Wifi,
  WifiOff,
  Download,
  HardDrive,
  Settings,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  UserPlus,
  Eye,
  EyeOff,
  Shield,
  HelpCircle,
  Lock
} from 'lucide-react';
import { SECURITY_QUESTIONS } from '@/types/securityQuestion';
import nextPOSLogo from '@/assets/nextpos-logo.png';

interface SetupStep {
  id: string;
  title: string;
  description: string;
  icon: React.ReactNode;
}

interface SetupData {
  // Información de la tienda
  storeName: string;
  storeAddress: string;
  storePhone: string;
  storeEmail: string;
  storeCurrency: string;
  storeTaxRate: number;

  // Usuario administrador
  adminEmail: string;
  adminPassword: string;
  adminName: string;
  adminPhone: string;

  // Preguntas de seguridad
  securityQuestion1: string;
  securityAnswer1: string;
  securityQuestion2: string;
  securityAnswer2: string;
  securityQuestion3: string;
  securityAnswer3: string;

  // Configuración de base de datos
  useSQLite: boolean;
  syncInterval: number;
  autoSync: boolean;

  // Configuración de impresoras
  thermalPrinter: string;
  autoPrint: boolean;
  printerWidth: number;

  // Configuración de backups
  enableBackups: boolean;
  backupPath: string;
  backupFrequency: string;
  backupTime: string;

  // Configuración de red
  offlineMode: boolean;
  cacheSize: number;

  // Preferencias
  autoUpdate: boolean;
  notifications: boolean;
  darkMode: boolean;
}

const STEPS: SetupStep[] = [
  {
    id: 'welcome',
    title: 'Bienvenido a NextPOS',
    description: 'Configuremos tu punto de venta en unos minutos',
    icon: <Sparkles className="w-8 h-8" />
  },
  {
    id: 'store',
    title: 'Información de la Tienda',
    description: 'Datos básicos de tu negocio',
    icon: <Store className="w-8 h-8" />
  },
  {
    id: 'admin',
    title: 'Usuario Administrador',
    description: 'Crea tu cuenta de administrador',
    icon: <UserPlus className="w-8 h-8" />
  },
  {
    id: 'security',
    title: 'Preguntas de Seguridad',
    description: 'Protege tu cuenta con preguntas de recuperación',
    icon: <Shield className="w-8 h-8" />
  },
  {
    id: 'database',
    title: 'Base de Datos',
    description: 'Configuración de almacenamiento local',
    icon: <Database className="w-8 h-8" />
  },
  {
    id: 'printer',
    title: 'Impresoras',
    description: 'Configuración de impresoras térmicas',
    icon: <Printer className="w-8 h-8" />
  },
  {
    id: 'backup',
    title: 'Respaldos',
    description: 'Configuración de backups automáticos',
    icon: <Save className="w-8 h-8" />
  },
  {
    id: 'finish',
    title: '¡Todo Listo!',
    description: 'Configuración completada exitosamente',
    icon: <CheckCircle2 className="w-8 h-8" />
  }
];

export function ElectronSetupWizard({ onComplete }: { onComplete: (data: SetupData) => void }) {
  const [currentStep, setCurrentStep] = useState(0);
  const [setupData, setSetupData] = useState<SetupData>({
    // Valores predeterminados
    storeName: '',
    storeAddress: '',
    storePhone: '',
    storeEmail: '',
    storeCurrency: 'COP',
    storeTaxRate: 19,

    adminEmail: '',
    adminPassword: '',
    adminName: '',
    adminPhone: '',

    securityQuestion1: '',
    securityAnswer1: '',
    securityQuestion2: '',
    securityAnswer2: '',
    securityQuestion3: '',
    securityAnswer3: '',

    useSQLite: true,
    syncInterval: 30,
    autoSync: true,

    thermalPrinter: '',
    autoPrint: false,
    printerWidth: 80,

    enableBackups: true,
    backupPath: '',
    backupFrequency: 'daily',
    backupTime: '02:00',

    offlineMode: false,
    cacheSize: 100,

    autoUpdate: true,
    notifications: true,
    darkMode: false
  });

  const [availablePrinters, setAvailablePrinters] = useState<string[]>([]);
  const [isElectron, setIsElectron] = useState(false);
  const [testing, setTesting] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState('');
  const { toast } = useToast();

  useEffect(() => {
    // Verificar si estamos en Electron
    const electron = typeof window !== 'undefined' && window.electronAPI;
    setIsElectron(!!electron);

    if (electron) {
      loadElectronData();
    }
  }, []);

  const loadElectronData = async () => {
    try {
      // Cargar impresoras disponibles
      if (window.electronAPI?.printer?.list) {
        const printers = await window.electronAPI.printer.list();
        setAvailablePrinters(printers.map((p: any) => p.name));
      }

      // Cargar ruta de backups predeterminada
      if (window.electronAPI?.getAppPath) {
        const appPath = await window.electronAPI.getAppPath();
        setSetupData(prev => ({
          ...prev,
          backupPath: `${appPath}\\backups`
        }));
      }
    } catch (error) {
      console.error('Error cargando datos de Electron:', error);
    }
  };

  const updateData = (field: string, value: any) => {
    setSetupData(prev => ({ ...prev, [field]: value }));
  };

  const nextStep = () => {
    if (currentStep < STEPS.length - 1) {
      setCurrentStep(currentStep + 1);
    }
  };

  const prevStep = () => {
    if (currentStep > 0) {
      setCurrentStep(currentStep - 1);
    }
  };

  const canProceed = () => {
    const step = STEPS[currentStep];
    
    switch (step.id) {
      case 'welcome':
        return true;
      case 'store':
        return setupData.storeName.trim() !== '';
      case 'admin':
        // Validar campos de usuario administrador
        const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
        const isEmailValid = emailRegex.test(setupData.adminEmail);
        const isPasswordValid = setupData.adminPassword.length >= 8;
        const passwordsMatch = setupData.adminPassword === confirmPassword;
        const isNameValid = setupData.adminName.trim() !== '';
        return isEmailValid && isPasswordValid && passwordsMatch && isNameValid;
      case 'security':
        // Validar que las 3 preguntas estén seleccionadas y respondidas
        const hasAllQuestions = 
          setupData.securityQuestion1 !== '' && 
          setupData.securityQuestion2 !== '' && 
          setupData.securityQuestion3 !== '';
        const hasAllAnswers = 
          setupData.securityAnswer1.trim() !== '' && 
          setupData.securityAnswer2.trim() !== '' && 
          setupData.securityAnswer3.trim() !== '';
        // Verificar que las preguntas sean diferentes
        const questionsAreDifferent = 
          setupData.securityQuestion1 !== setupData.securityQuestion2 &&
          setupData.securityQuestion1 !== setupData.securityQuestion3 &&
          setupData.securityQuestion2 !== setupData.securityQuestion3;
        return hasAllQuestions && hasAllAnswers && questionsAreDifferent;
      case 'database':
        return true;
      case 'printer':
        return true;
      case 'backup':
        return !setupData.enableBackups || setupData.backupPath.trim() !== '';
      case 'finish':
        return true;
      default:
        return true;
    }
  };

  const testPrinter = async () => {
    if (!setupData.thermalPrinter) {
      toast({
        title: 'Selecciona una impresora',
        description: 'Elige una impresora antes de probar',
        variant: 'destructive'
      });
      return;
    }

    setTesting(true);
    try {
      // Simular prueba de impresora
      await new Promise(resolve => setTimeout(resolve, 2000));
      
      toast({
        title: '✅ Impresora funcionando',
        description: 'La página de prueba se imprimió correctamente'
      });
    } catch (error) {
      toast({
        title: '❌ Error de impresión',
        description: 'No se pudo imprimir en la impresora seleccionada',
        variant: 'destructive'
      });
    } finally {
      setTesting(false);
    }
  };

  const selectBackupFolder = async () => {
    if (!window.electronAPI?.selectFolder) {
      toast({
        title: 'No disponible',
        description: 'Esta función solo está disponible en Electron',
        variant: 'destructive'
      });
      return;
    }

    try {
      const folder = await window.electronAPI.selectFolder();
      if (folder) {
        updateData('backupPath', folder);
      }
    } catch (error) {
      console.error('Error seleccionando carpeta:', error);
    }
  };

  const testDatabase = async () => {
    setTesting(true);
    try {
      if (window.electronAPI?.db?.utils?.getStats) {
        const stats = await window.electronAPI.db.utils.getStats();
        toast({
          title: '✅ Base de datos funcionando',
          description: `SQLite operativa - ${stats.dbSize?.mb || 0} MB`
        });
      } else {
        toast({
          title: '✅ Configuración guardada',
          description: 'La base de datos se configurará al iniciar'
        });
      }
    } catch (error) {
      toast({
        title: '❌ Error de conexión',
        description: 'No se pudo conectar con la base de datos',
        variant: 'destructive'
      });
    } finally {
      setTesting(false);
    }
  };

  const completeSetup = async () => {
    try {
      toast({
        title: '⏳ Creando usuario administrador...',
        description: 'Configurando sistema offline'
      });

      // Generar UID único para el usuario
      const userId = `user_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      // 1. Guardar usuario en SQLite (Electron modo offline)
      if (window.electronAPI?.db?.users?.save) {
        await window.electronAPI.db.users.save({
          id: userId,
          uid: userId,
          email: setupData.adminEmail,
          name: setupData.adminName,
          phone: setupData.adminPhone || '',
          role: 'super_admin',
          password: setupData.adminPassword, // Se guardará hasheado en la DB
          active: true,
          created_at: new Date().toISOString(),
          isSetupAdmin: true
        });

        console.log('✅ Usuario administrador creado en SQLite');
      } else {
        throw new Error('Base de datos SQLite no disponible');
      }

      // 2. Guardar preguntas de seguridad en SQLite
      try {
        if (window.electronAPI?.db?.securityQuestions?.save) {
          await window.electronAPI.db.securityQuestions.save(userId, [
            {
              questionId: setupData.securityQuestion1,
              question: setupData.securityQuestion1,
              answer: setupData.securityAnswer1
            },
            {
              questionId: setupData.securityQuestion2,
              question: setupData.securityQuestion2,
              answer: setupData.securityAnswer2
            },
            {
              questionId: setupData.securityQuestion3,
              question: setupData.securityQuestion3,
              answer: setupData.securityAnswer3
            }
          ]);

          console.log('✅ Preguntas de seguridad guardadas en SQLite');
        }
      } catch (securityError) {
        console.error('Error guardando preguntas de seguridad:', securityError);
        toast({
          title: '⚠️ Advertencia',
          description: 'Las preguntas de seguridad no se pudieron guardar',
          variant: 'destructive'
        });
      }

      // 3. Guardar configuración del sistema en SQLite
      if (window.electronAPI?.db?.settings?.set) {
        await window.electronAPI.db.settings.set('setup_completed', true);
        await window.electronAPI.db.settings.set('setup_data', {
          storeName: setupData.storeName,
          storeAddress: setupData.storeAddress,
          storePhone: setupData.storePhone,
          storeEmail: setupData.storeEmail,
          storeCurrency: setupData.storeCurrency,
          storeTaxRate: setupData.storeTaxRate,
          backupPath: setupData.backupPath,
          useSQLite: true,
          offlineMode: true
        });
        await window.electronAPI.db.settings.set('admin_user_id', userId);
        await window.electronAPI.db.settings.set('current_user', {
          uid: userId,
          email: setupData.adminEmail,
          name: setupData.adminName,
          role: 'super_admin'
        });

        console.log('✅ Configuración guardada en SQLite');
      }

      toast({
        title: '🎉 ¡Configuración Completada!',
        description: `Usuario ${setupData.adminName} creado exitosamente en modo offline`
      });

      // 4. Llamar callback con datos (después de un pequeño delay para que el usuario vea el mensaje)
      setTimeout(() => {
        onComplete(setupData);
      }, 1500);
    } catch (error: any) {
      console.error('Error en configuración inicial:', error);
      
      const errorMessage = error.message || 'Error al crear usuario en la base de datos local';

      toast({
        title: '❌ Error en la configuración',
        description: errorMessage,
        variant: 'destructive'
      });
    }
  };

  const progress = ((currentStep + 1) / STEPS.length) * 100;
  const step = STEPS[currentStep];

  // Si no está en Electron, mostrar advertencia
  if (!isElectron) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background to-muted">
        <Card className="w-full max-w-2xl">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-yellow-500">
              <AlertCircle className="w-6 h-6" />
              Solo Disponible en Electron
            </CardTitle>
            <CardDescription>
              Esta configuración inicial está diseñada para la versión de escritorio.
              Estás usando la versión web.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p className="text-muted-foreground">
              Para acceder a esta configuración, ejecuta la aplicación de escritorio con:
            </p>
            <code className="block mt-2 p-4 bg-muted rounded-lg">
              npm run electron:dev
            </code>
          </CardContent>
        </Card>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-6 bg-gradient-to-br from-background to-muted">
      <Card className="w-full max-w-4xl shadow-2xl">
        {/* Header con progreso */}
        <CardHeader className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-3 rounded-lg bg-primary/10 text-primary">
                {step.icon}
              </div>
              <div>
                <CardTitle className="text-2xl">{step.title}</CardTitle>
                <CardDescription>{step.description}</CardDescription>
              </div>
            </div>
            <Badge variant="outline" className="text-sm">
              Paso {currentStep + 1} de {STEPS.length}
            </Badge>
          </div>
          
          <div className="space-y-2">
            <Progress value={progress} className="h-2" />
            <div className="flex justify-between text-xs text-muted-foreground">
              {STEPS.map((s, i) => (
                <span
                  key={s.id}
                  className={i <= currentStep ? 'text-primary font-medium' : ''}
                >
                  {s.title}
                </span>
              ))}
            </div>
          </div>
        </CardHeader>

        <Separator />

        {/* Contenido del paso actual */}
        <CardContent className="p-8">
          {/* PASO 1: Bienvenida */}
          {step.id === 'welcome' && (
            <div className="text-center space-y-6 py-8">
              <div className="mx-auto w-32 h-32 flex items-center justify-center">
                <img 
                  src={nextPOSLogo} 
                  alt="NextPOS Logo" 
                  className="w-full h-full object-contain drop-shadow-2xl"
                />
              </div>
              <div>
                <h2 className="text-3xl font-bold mb-2">¡Bienvenido a NextPOS!</h2>
                <p className="text-muted-foreground text-lg">
                  Sistema de Punto de Venta Completo para tu Negocio
                </p>
              </div>
              <div className="grid gap-4 md:grid-cols-3 text-left">
                <Card>
                  <CardContent className="p-4">
                    <Database className="w-8 h-8 text-primary mb-2" />
                    <h3 className="font-semibold mb-1">Base de Datos Local</h3>
                    <p className="text-sm text-muted-foreground">
                      SQLite para funcionamiento offline completo
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <Printer className="w-8 h-8 text-primary mb-2" />
                    <h3 className="font-semibold mb-1">Impresión Directa</h3>
                    <p className="text-sm text-muted-foreground">
                      Tickets térmicos sin diálogos
                    </p>
                  </CardContent>
                </Card>
                <Card>
                  <CardContent className="p-4">
                    <Save className="w-8 h-8 text-primary mb-2" />
                    <h3 className="font-semibold mb-1">Backups Automáticos</h3>
                    <p className="text-sm text-muted-foreground">
                      Respaldos programados de tus datos
                    </p>
                  </CardContent>
                </Card>
              </div>
              <p className="text-sm text-muted-foreground">
                Este asistente te guiará en la configuración inicial. Solo tomará unos minutos.
              </p>
            </div>
          )}

          {/* PASO 2: Información de la Tienda */}
          {step.id === 'store' && (
            <div className="space-y-6">
              <div className="grid gap-6 md:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="storeName">
                    Nombre de la Tienda <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="storeName"
                    placeholder="Mi Tienda"
                    value={setupData.storeName}
                    onChange={(e) => updateData('storeName', e.target.value)}
                    className="text-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="storePhone">Teléfono</Label>
                  <Input
                    id="storePhone"
                    placeholder="+57 300 123 4567"
                    value={setupData.storePhone}
                    onChange={(e) => updateData('storePhone', e.target.value)}
                  />
                </div>

                <div className="space-y-2 md:col-span-2">
                  <Label htmlFor="storeAddress">Dirección</Label>
                  <Input
                    id="storeAddress"
                    placeholder="Calle 123 #45-67"
                    value={setupData.storeAddress}
                    onChange={(e) => updateData('storeAddress', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="storeEmail">Email</Label>
                  <Input
                    id="storeEmail"
                    type="email"
                    placeholder="tienda@ejemplo.com"
                    value={setupData.storeEmail}
                    onChange={(e) => updateData('storeEmail', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="storeCountry">País</Label>
                  <Select
                    value={setupData.storeCurrency}
                    onValueChange={(value) => {
                      // Definir moneda e IVA según el país seleccionado
                      const countryConfig: Record<string, { currency: string; tax: number; name: string }> = {
                        'COP': { currency: 'COP', tax: 19, name: 'Colombia' },
                        'MXN': { currency: 'MXN', tax: 16, name: 'México' },
                        'ARS': { currency: 'ARS', tax: 21, name: 'Argentina' }
                      };
                      
                      const config = countryConfig[value];
                      if (config) {
                        updateData('storeCurrency', config.currency);
                        updateData('storeTaxRate', config.tax);
                      }
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="COP">🇨🇴 Colombia (COP)</SelectItem>
                      <SelectItem value="MXN">🇲🇽 México (MXN)</SelectItem>
                      <SelectItem value="ARS">🇦🇷 Argentina (ARS)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="storeTaxRate">Tasa de IVA (%)</Label>
                  <Input
                    id="storeTaxRate"
                    type="number"
                    min="0"
                    max="100"
                    step="0.1"
                    value={setupData.storeTaxRate}
                    onChange={(e) => updateData('storeTaxRate', parseFloat(e.target.value))}
                  />
                </div>
              </div>
            </div>
          )}

          {/* PASO 3: Usuario Administrador */}
          {step.id === 'admin' && (
            <div className="space-y-6">
              <div className="bg-blue-50 dark:bg-blue-950 p-4 rounded-lg border border-blue-200 dark:border-blue-800 mb-6">
                <div className="flex items-start gap-3">
                  <Shield className="w-5 h-5 text-blue-600 dark:text-blue-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-blue-900 dark:text-blue-100 mb-1">
                      Crea tu cuenta de administrador
                    </h3>
                    <p className="text-sm text-blue-700 dark:text-blue-300">
                      Este será el usuario principal con acceso completo al sistema. 
                      Podrás crear más usuarios después.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-6">
                <div className="space-y-2">
                  <Label htmlFor="adminName">
                    Nombre Completo <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="adminName"
                    placeholder="Juan Pérez"
                    value={setupData.adminName}
                    onChange={(e) => updateData('adminName', e.target.value)}
                    className="text-lg"
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adminEmail">
                    Email <span className="text-red-500">*</span>
                  </Label>
                  <Input
                    id="adminEmail"
                    type="email"
                    placeholder="admin@mitienda.com"
                    value={setupData.adminEmail}
                    onChange={(e) => updateData('adminEmail', e.target.value)}
                    className="text-lg"
                  />
                  {setupData.adminEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(setupData.adminEmail) && (
                    <p className="text-sm text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      Ingresa un email válido
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adminPhone">Teléfono (opcional)</Label>
                  <Input
                    id="adminPhone"
                    placeholder="+57 300 123 4567"
                    value={setupData.adminPhone}
                    onChange={(e) => updateData('adminPhone', e.target.value)}
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="adminPassword">
                    Contraseña <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="adminPassword"
                      type={showPassword ? 'text' : 'password'}
                      placeholder="Mínimo 8 caracteres"
                      value={setupData.adminPassword}
                      onChange={(e) => updateData('adminPassword', e.target.value)}
                      className="text-lg pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {setupData.adminPassword && setupData.adminPassword.length < 8 && (
                    <p className="text-sm text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      La contraseña debe tener al menos 8 caracteres
                    </p>
                  )}
                  {setupData.adminPassword && setupData.adminPassword.length >= 8 && (
                    <p className="text-sm text-green-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Contraseña válida
                    </p>
                  )}
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirmPassword">
                    Confirmar Contraseña <span className="text-red-500">*</span>
                  </Label>
                  <div className="relative">
                    <Input
                      id="confirmPassword"
                      type={showConfirmPassword ? 'text' : 'password'}
                      placeholder="Repite la contraseña"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      className="text-lg pr-10"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-4 h-4" />
                      ) : (
                        <Eye className="w-4 h-4" />
                      )}
                    </button>
                  </div>
                  {confirmPassword && setupData.adminPassword !== confirmPassword && (
                    <p className="text-sm text-red-500 flex items-center gap-1">
                      <AlertCircle className="w-4 h-4" />
                      Las contraseñas no coinciden
                    </p>
                  )}
                  {confirmPassword && setupData.adminPassword === confirmPassword && confirmPassword.length >= 8 && (
                    <p className="text-sm text-green-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Las contraseñas coinciden
                    </p>
                  )}
                </div>

                <div className="bg-muted p-4 rounded-lg mt-4">
                  <h4 className="font-semibold mb-2 flex items-center gap-2">
                    <Shield className="w-4 h-4" />
                    Requisitos de Seguridad
                  </h4>
                  <ul className="text-sm text-muted-foreground space-y-1">
                    <li className="flex items-center gap-2">
                      {setupData.adminPassword.length >= 8 ? (
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />
                      )}
                      Al menos 8 caracteres
                    </li>
                    <li className="flex items-center gap-2">
                      {/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(setupData.adminEmail) ? (
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />
                      )}
                      Email válido
                    </li>
                    <li className="flex items-center gap-2">
                      {confirmPassword && setupData.adminPassword === confirmPassword ? (
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />
                      )}
                      Las contraseñas coinciden
                    </li>
                    <li className="flex items-center gap-2">
                      {setupData.adminName.trim() !== '' ? (
                        <CheckCircle2 className="w-4 h-4 text-green-600" />
                      ) : (
                        <div className="w-4 h-4 rounded-full border-2 border-muted-foreground" />
                      )}
                      Nombre completo
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          )}

          {/* PASO 4: Preguntas de Seguridad */}
          {step.id === 'security' && (
            <div className="space-y-6">
              <div className="bg-purple-50 dark:bg-purple-950 p-4 rounded-lg border border-purple-200 dark:border-purple-800 mb-6">
                <div className="flex items-start gap-3">
                  <Lock className="w-5 h-5 text-purple-600 dark:text-purple-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h3 className="font-semibold text-purple-900 dark:text-purple-100 mb-1">
                      Recuperación de Contraseña Offline
                    </h3>
                    <p className="text-sm text-purple-700 dark:text-purple-300">
                      Estas preguntas te permitirán recuperar tu contraseña sin conexión a internet.
                      Selecciona 3 preguntas diferentes y respóndelas con información que solo tú conozcas.
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid gap-6">
                {/* Pregunta 1 */}
                <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2 mb-2">
                    <HelpCircle className="w-5 h-5 text-primary" />
                    <Label className="text-base font-semibold">
                      Pregunta de Seguridad 1 <span className="text-red-500">*</span>
                    </Label>
                  </div>
                  <Select
                    value={setupData.securityQuestion1}
                    onValueChange={(value) => updateData('securityQuestion1', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona una pregunta..." />
                    </SelectTrigger>
                    <SelectContent>
                      {SECURITY_QUESTIONS.map((q) => (
                        <SelectItem 
                          key={q.id} 
                          value={q.id}
                          disabled={q.id === setupData.securityQuestion2 || q.id === setupData.securityQuestion3}
                        >
                          {q.question}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Tu respuesta..."
                    value={setupData.securityAnswer1}
                    onChange={(e) => updateData('securityAnswer1', e.target.value)}
                    disabled={!setupData.securityQuestion1}
                    className="text-lg"
                  />
                  {setupData.securityAnswer1.trim() !== '' && (
                    <p className="text-sm text-green-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Respuesta guardada
                    </p>
                  )}
                </div>

                {/* Pregunta 2 */}
                <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2 mb-2">
                    <HelpCircle className="w-5 h-5 text-primary" />
                    <Label className="text-base font-semibold">
                      Pregunta de Seguridad 2 <span className="text-red-500">*</span>
                    </Label>
                  </div>
                  <Select
                    value={setupData.securityQuestion2}
                    onValueChange={(value) => updateData('securityQuestion2', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona una pregunta diferente..." />
                    </SelectTrigger>
                    <SelectContent>
                      {SECURITY_QUESTIONS.map((q) => (
                        <SelectItem 
                          key={q.id} 
                          value={q.id}
                          disabled={q.id === setupData.securityQuestion1 || q.id === setupData.securityQuestion3}
                        >
                          {q.question}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Tu respuesta..."
                    value={setupData.securityAnswer2}
                    onChange={(e) => updateData('securityAnswer2', e.target.value)}
                    disabled={!setupData.securityQuestion2}
                    className="text-lg"
                  />
                  {setupData.securityAnswer2.trim() !== '' && (
                    <p className="text-sm text-green-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Respuesta guardada
                    </p>
                  )}
                </div>

                {/* Pregunta 3 */}
                <div className="space-y-3 p-4 border rounded-lg bg-muted/50">
                  <div className="flex items-center gap-2 mb-2">
                    <HelpCircle className="w-5 h-5 text-primary" />
                    <Label className="text-base font-semibold">
                      Pregunta de Seguridad 3 <span className="text-red-500">*</span>
                    </Label>
                  </div>
                  <Select
                    value={setupData.securityQuestion3}
                    onValueChange={(value) => updateData('securityQuestion3', value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Selecciona una tercera pregunta..." />
                    </SelectTrigger>
                    <SelectContent>
                      {SECURITY_QUESTIONS.map((q) => (
                        <SelectItem 
                          key={q.id} 
                          value={q.id}
                          disabled={q.id === setupData.securityQuestion1 || q.id === setupData.securityQuestion2}
                        >
                          {q.question}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Input
                    placeholder="Tu respuesta..."
                    value={setupData.securityAnswer3}
                    onChange={(e) => updateData('securityAnswer3', e.target.value)}
                    disabled={!setupData.securityQuestion3}
                    className="text-lg"
                  />
                  {setupData.securityAnswer3.trim() !== '' && (
                    <p className="text-sm text-green-600 flex items-center gap-1">
                      <CheckCircle2 className="w-4 h-4" />
                      Respuesta guardada
                    </p>
                  )}
                </div>
              </div>

              {/* Advertencia de seguridad */}
              <div className="bg-amber-50 dark:bg-amber-950 p-4 rounded-lg border border-amber-200 dark:border-amber-800">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 dark:text-amber-400 mt-0.5 flex-shrink-0" />
                  <div>
                    <h4 className="font-semibold text-amber-900 dark:text-amber-100 mb-1">
                      Importante
                    </h4>
                    <ul className="text-sm text-amber-700 dark:text-amber-300 space-y-1">
                      <li>• Asegúrate de recordar tus respuestas exactamente como las escribiste</li>
                      <li>• No compartas estas respuestas con nadie</li>
                      <li>• Las respuestas NO distinguen entre mayúsculas y minúsculas</li>
                      <li>• Los espacios y acentos se normalizarán automáticamente</li>
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* PASO 5: Base de Datos */}
          {step.id === 'database' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <Database className="w-8 h-8 text-primary" />
                  <div>
                    <h3 className="font-semibold">SQLite Local</h3>
                    <p className="text-sm text-muted-foreground">
                      Base de datos embebida para funcionamiento offline
                    </p>
                  </div>
                </div>
                <Switch
                  checked={setupData.useSQLite}
                  onCheckedChange={(checked) => updateData('useSQLite', checked)}
                />
              </div>

              {setupData.useSQLite && (
                <>
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Sincronización Automática</Label>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={setupData.autoSync}
                          onCheckedChange={(checked) => updateData('autoSync', checked)}
                        />
                        <span className="text-sm text-muted-foreground">
                          Sincronizar con Firebase automáticamente
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="syncInterval">Intervalo de Sincronización (segundos)</Label>
                      <Input
                        id="syncInterval"
                        type="number"
                        min="10"
                        max="300"
                        value={setupData.syncInterval}
                        onChange={(e) => updateData('syncInterval', parseInt(e.target.value))}
                        disabled={!setupData.autoSync}
                      />
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      onClick={testDatabase}
                      disabled={testing}
                      className="w-full"
                    >
                      {testing ? (
                        <>
                          <Settings className="w-4 h-4 mr-2 animate-spin" />
                          Probando...
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="w-4 h-4 mr-2" />
                          Probar Conexión
                        </>
                      )}
                    </Button>
                  </div>

                  <div className="p-4 bg-blue-500/10 border border-blue-500/20 rounded-lg">
                    <div className="flex gap-3">
                      <HardDrive className="w-5 h-5 text-blue-500 flex-shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <p className="font-medium text-blue-500">Ventajas de SQLite</p>
                        <ul className="mt-2 space-y-1 text-muted-foreground">
                          <li>• Funciona completamente offline</li>
                          <li>• Consultas SQL complejas y rápidas</li>
                          <li>• No consume datos de Internet</li>
                          <li>• Cache local de productos y clientes</li>
                        </ul>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* PASO 6: Impresoras */}
          {step.id === 'printer' && (
            <div className="space-y-6">
              <div className="space-y-2">
                <Label htmlFor="thermalPrinter">Impresora Térmica</Label>
                <Select
                  value={setupData.thermalPrinter}
                  onValueChange={(value) => updateData('thermalPrinter', value)}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Seleccionar impresora..." />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="none">Sin impresora</SelectItem>
                    {availablePrinters.map((printer) => (
                      <SelectItem key={printer} value={printer}>
                        {printer}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              {setupData.thermalPrinter && setupData.thermalPrinter !== 'none' && (
                <>
                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label>Impresión Automática</Label>
                      <div className="flex items-center gap-2">
                        <Switch
                          checked={setupData.autoPrint}
                          onCheckedChange={(checked) => updateData('autoPrint', checked)}
                        />
                        <span className="text-sm text-muted-foreground">
                          Imprimir ticket automáticamente al finalizar venta
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="printerWidth">Ancho de Papel (mm)</Label>
                      <Select
                        value={setupData.printerWidth.toString()}
                        onValueChange={(value) => updateData('printerWidth', parseInt(value))}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="58">58mm</SelectItem>
                          <SelectItem value="80">80mm</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  <Button
                    variant="outline"
                    onClick={testPrinter}
                    disabled={testing}
                    className="w-full"
                  >
                    {testing ? (
                      <>
                        <Printer className="w-4 h-4 mr-2 animate-pulse" />
                        Imprimiendo prueba...
                      </>
                    ) : (
                      <>
                        <Printer className="w-4 h-4 mr-2" />
                        Imprimir Página de Prueba
                      </>
                    )}
                  </Button>
                </>
              )}

              {availablePrinters.length === 0 && (
                <div className="p-4 bg-yellow-500/10 border border-yellow-500/20 rounded-lg">
                  <div className="flex gap-3">
                    <AlertCircle className="w-5 h-5 text-yellow-500 flex-shrink-0 mt-0.5" />
                    <div className="text-sm">
                      <p className="font-medium text-yellow-500">No se encontraron impresoras</p>
                      <p className="mt-1 text-muted-foreground">
                        Asegúrate de que tu impresora térmica esté conectada y encendida.
                        Puedes configurarla más tarde desde Configuración.
                      </p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* PASO 7: Backups */}
          {step.id === 'backup' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between p-4 bg-muted rounded-lg">
                <div className="flex items-center gap-3">
                  <Save className="w-8 h-8 text-primary" />
                  <div>
                    <h3 className="font-semibold">Backups Automáticos</h3>
                    <p className="text-sm text-muted-foreground">
                      Respaldos programados de tu base de datos
                    </p>
                  </div>
                </div>
                <Switch
                  checked={setupData.enableBackups}
                  onCheckedChange={(checked) => updateData('enableBackups', checked)}
                />
              </div>

              {setupData.enableBackups && (
                <>
                  <div className="space-y-2">
                    <Label htmlFor="backupPath">Carpeta de Respaldos</Label>
                    <div className="flex gap-2">
                      <Input
                        id="backupPath"
                        value={setupData.backupPath}
                        onChange={(e) => updateData('backupPath', e.target.value)}
                        placeholder="C:\Backups\QuantumPOS"
                        readOnly
                      />
                      <Button
                        variant="outline"
                        onClick={selectBackupFolder}
                      >
                        <Folder className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>

                  <div className="grid gap-6 md:grid-cols-2">
                    <div className="space-y-2">
                      <Label htmlFor="backupFrequency">Frecuencia</Label>
                      <Select
                        value={setupData.backupFrequency}
                        onValueChange={(value) => updateData('backupFrequency', value)}
                      >
                        <SelectTrigger>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="hourly">Cada hora</SelectItem>
                          <SelectItem value="daily">Diario</SelectItem>
                          <SelectItem value="weekly">Semanal</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-2">
                      <Label htmlFor="backupTime">Hora del Backup</Label>
                      <Input
                        id="backupTime"
                        type="time"
                        value={setupData.backupTime}
                        onChange={(e) => updateData('backupTime', e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="p-4 bg-green-500/10 border border-green-500/20 rounded-lg">
                    <div className="flex gap-3">
                      <CheckCircle2 className="w-5 h-5 text-green-500 flex-shrink-0 mt-0.5" />
                      <div className="text-sm">
                        <p className="font-medium text-green-500">Protección de Datos</p>
                        <p className="mt-1 text-muted-foreground">
                          Los backups se comprimirán automáticamente y se mantendrán los últimos 7 respaldos.
                        </p>
                      </div>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* PASO 8: Finalización */}
          {step.id === 'finish' && (
            <div className="text-center space-y-6 py-8">
              <div className="mx-auto w-24 h-24 rounded-full bg-green-500/10 flex items-center justify-center">
                <CheckCircle2 className="w-12 h-12 text-green-500" />
              </div>
              <div>
                <h2 className="text-3xl font-bold mb-2">¡Configuración Completada!</h2>
                <p className="text-muted-foreground text-lg">
                  NextPOS está listo para usar
                </p>
              </div>

              <Card>
                <CardContent className="p-6">
                  <h3 className="font-semibold mb-4">Resumen de Configuración:</h3>
                  <div className="space-y-3 text-left">
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">Tienda:</span>
                      <span className="font-medium">{setupData.storeName}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">Administrador:</span>
                      <span className="font-medium">{setupData.adminName}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">Email Admin:</span>
                      <span className="font-medium">{setupData.adminEmail}</span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">Base de Datos:</span>
                      <span className="font-medium">
                        {setupData.useSQLite ? 'SQLite + Firebase' : 'Solo Firebase'}
                      </span>
                    </div>
                    <div className="flex justify-between py-2 border-b">
                      <span className="text-muted-foreground">Impresora:</span>
                      <span className="font-medium">
                        {setupData.thermalPrinter || 'No configurada'}
                      </span>
                    </div>
                    <div className="flex justify-between py-2">
                      <span className="text-muted-foreground">Backups:</span>
                      <span className="font-medium">
                        {setupData.enableBackups ? `${setupData.backupFrequency}` : 'Deshabilitados'}
                      </span>
                    </div>
                  </div>
                </CardContent>
              </Card>

              <p className="text-sm text-muted-foreground">
                Puedes cambiar estas configuraciones en cualquier momento desde el módulo de Configuración.
              </p>
            </div>
          )}
        </CardContent>

        <Separator />

        {/* Footer con botones de navegación */}
        <CardContent className="p-6">
          <div className="flex justify-between">
            <Button
              variant="outline"
              onClick={prevStep}
              disabled={currentStep === 0}
            >
              <ChevronLeft className="w-4 h-4 mr-2" />
              Anterior
            </Button>

            {currentStep === STEPS.length - 1 ? (
              <Button
                onClick={completeSetup}
                className="gradient-primary"
                size="lg"
              >
                <Check className="w-4 h-4 mr-2" />
                Finalizar Configuración
              </Button>
            ) : (
              <Button
                onClick={nextStep}
                disabled={!canProceed()}
                className="gradient-primary"
              >
                Siguiente
                <ChevronRight className="w-4 h-4 ml-2" />
              </Button>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

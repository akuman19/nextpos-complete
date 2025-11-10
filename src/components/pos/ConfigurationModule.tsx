import React, { useState, useRef, useEffect } from 'react';
import { createPortal } from 'react-dom';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Textarea } from '../ui/textarea';
import { Switch } from '../ui/switch';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Separator } from '../ui/separator';
import { Badge } from '../ui/badge';
import { useToast } from '../../hooks/use-toast';
import { 
  Settings, 
  Building2, 
  Users, 
  Receipt, 
  CreditCard, 
  Printer, 
  Database,
  Shield,
  Bell,
  Palette,
  Save,
  Upload,
  Download,
  RefreshCw,
  DollarSign,
  Globe,
  Languages
} from 'lucide-react';

// Importar módulos específicos
import CountryConfigModule from './CountryConfigModule';
import { PrintingManagementModule } from './PrintingManagementModule';
import { PaymentGatewayConfiguration } from './PaymentGatewayConfiguration';
import SimpleInvoiceDesigner from './SimpleInvoiceDesigner';
import AdvancedPrinterModule from './AdvancedPrinterModule';
import NotificationManagementModule from './NotificationManagementModule';
import BackupManagementModule from './BackupManagementModule';
import { AdvancedUserManagementModule } from './AdvancedUserManagementModule';
import SalesGoalsConfiguration from './SalesGoalsConfiguration';

// Importar authService para gestión real de usuarios
import { authService } from '../../services/authService';
import { User } from '../../types/auth';

// Importar servicio de traducciones
import { translationService } from '../../services/translationService';
import { Translation, Language, TranslationCategory, TranslationStats } from '../../types/translations';
import { useTranslation } from '../../hooks/useTranslation';

// Importar EventBus
import { eventBus, SystemEvents } from '../../services/eventBus';

interface CompanySettings {
  name: string;
  address: string;
  phone: string;
  email: string;
  taxId: string;
  logo: string;
  website: string;
}

interface TaxSettings {
  defaultTax: number;
  taxName: string;
  includeTax: boolean;
  multiTax: boolean;
}

interface PaymentSettings {
  enableCash: boolean;
  enableCard: boolean;
  enableTransfer: boolean;
  enableCredit: boolean;
  cardFee: number;
  transferFee: number;
}

interface PrinterSettings {
  printerName: string;
  paperSize: string;
  enableLogo: boolean;
  enableFooter: boolean;
  copies: number;
}

export default function ConfigurationModule() {
  // Leer tab desde URL parameters
  const urlParams = new URLSearchParams(window.location.search);
  const initialTab = urlParams.get('tab') || 'company';
  
  const [activeTab, setActiveTab] = useState(initialTab);
  const { toast } = useToast();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { t } = useTranslation();

  // Estados para traducciones
  const [translations, setTranslations] = useState<Translation[]>([]);
  const [languages, setLanguages] = useState<Language[]>([]);
  const [categories, setCategories] = useState<TranslationCategory[]>([]);
  const [translationStats, setTranslationStats] = useState<TranslationStats | null>(null);
  const [selectedCategory, setSelectedCategory] = useState('general');
  const [selectedEditLanguage, setSelectedEditLanguage] = useState('en');
  const [translationSearch, setTranslationSearch] = useState('');
  const [loadingTranslations, setLoadingTranslations] = useState(false);
  const [editingTranslations, setEditingTranslations] = useState<Record<string, Record<string, string>>>({});
  
  // Cargar configuración desde localStorage o usar valores por defecto
  const [companySettings, setCompanySettings] = useState<CompanySettings>(() => {
    const saved = localStorage.getItem('companySettings');
    return saved ? JSON.parse(saved) : {
      name: 'Mi Empresa',
      address: 'Dirección de la empresa',
      phone: '+1234567890',
      email: 'contacto@miempresa.com',
      taxId: '12345678-9',
      logo: '',
      website: 'www.miempresa.com'
    };
  });

  const [taxSettings, setTaxSettings] = useState<TaxSettings>(() => {
    const saved = localStorage.getItem('taxSettings');
    return saved ? JSON.parse(saved) : {
      defaultTax: 16,
      taxName: 'IVA',
      includeTax: true,
      multiTax: false
    };
  });

  const [userSettings, setUserSettings] = useState(() => {
    const saved = localStorage.getItem('userSettings');
    return saved ? JSON.parse(saved) : {
      language: 'es',
      theme: 'light',
      notifications: true,
      autoBackup: false,
      sessionTimeout: 30
    };
  });

  const [systemSettings, setSystemSettings] = useState(() => {
    const saved = localStorage.getItem('systemSettings');
    return saved ? JSON.parse(saved) : {
      enableInventoryTracking: true,
      lowStockThreshold: 10,
      enableBarcodes: true,
      enableMultiCurrency: true,
      enablePromotions: true
    };
  });

  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings>({
    enableCash: true,
    enableCard: true,
    enableTransfer: true,
    enableCredit: false,
    cardFee: 0,
    transferFee: 0
  });

  const [printerSettings, setPrinterSettings] = useState<PrinterSettings>({
    printerName: 'Impresora por defecto',
    paperSize: '80mm',
    enableLogo: true,
    enableFooter: true,
    copies: 1
  });

  // Estado para usuarios usando authService
  const [users, setUsers] = useState<User[]>([]);
  const [loadingUsers, setLoadingUsers] = useState(true);
  const [userSearchTerm, setUserSearchTerm] = useState('');

  // Cargar usuarios desde Firebase al montar el componente
  useEffect(() => {
    loadUsers();
    loadTranslationData();
  }, []);

  // Cargar datos de traducciones
  const loadTranslationData = () => {
    try {
      setLoadingTranslations(true);
      const allTranslations = translationService.getAllTranslations();
      const allLanguages = translationService.getAllLanguages();
      const allCategories = translationService.getAllCategories();
      const stats = translationService.getStats();

      setTranslations(allTranslations);
      setLanguages(allLanguages);
      setCategories(allCategories);
      setTranslationStats(stats);
    } catch (error) {
      console.error('Error loading translation data:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar las traducciones',
        variant: 'destructive'
      });
    } finally {
      setLoadingTranslations(false);
    }
  };

  // Alternar estado de idioma
  const handleToggleLanguage = (languageCode: string) => {
    try {
      translationService.toggleLanguage(languageCode);
      loadTranslationData();
      toast({
        title: 'Idioma actualizado',
        description: `El idioma ${languageCode} ha sido ${languages.find(l => l.code === languageCode)?.isActive ? 'desactivado' : 'activado'}`,
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudo actualizar el idioma',
        variant: 'destructive'
      });
    }
  };

  // Manejar cambios en traducciones
  const handleTranslationChange = (key: string, language: string, value: string) => {
    setEditingTranslations(prev => ({
      ...prev,
      [key]: {
        ...prev[key],
        [language]: value
      }
    }));
  };

  // Guardar traducciones editadas
  const handleSaveTranslations = async () => {
    try {
      setLoadingTranslations(true);
      
      // Guardar cada traducción editada
      Object.entries(editingTranslations).forEach(([key, translations]) => {
        const existing = translationService.getAllTranslations().find(t => t.key === key);
        if (existing) {
          const updatedTranslations = { ...existing.translations, ...translations };
          translationService.saveTranslation(key, existing.category, updatedTranslations);
        }
      });

      setEditingTranslations({});
      loadTranslationData();
      
      toast({
        title: 'Traducciones guardadas',
        description: 'Las traducciones se han guardado exitosamente',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudieron guardar las traducciones',
        variant: 'destructive'
      });
    } finally {
      setLoadingTranslations(false);
    }
  };

  // Exportar traducciones
  const handleExportTranslations = () => {
    try {
      const exportData = translationService.exportTranslations();
      const dataStr = JSON.stringify(exportData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `translations-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      toast({
        title: 'Traducciones exportadas',
        description: 'Las traducciones se han exportado exitosamente',
      });
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudieron exportar las traducciones',
        variant: 'destructive'
      });
    }
  };

  // Importar traducciones
  const handleImportTranslations = () => {
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const data = JSON.parse(event.target?.result as string);
            translationService.importTranslations(data);
            loadTranslationData();
            
            toast({
              title: 'Traducciones importadas',
              description: 'Las traducciones se han importado exitosamente',
            });
          } catch (error) {
            toast({
              title: 'Error',
              description: 'Error al procesar el archivo de traducciones',
              variant: 'destructive'
            });
          }
        };
        reader.readAsText(file);
      };
      
      input.click();
    } catch (error) {
      toast({
        title: 'Error',
        description: 'No se pudieron importar las traducciones',
        variant: 'destructive'
      });
    }
  };

  const loadUsers = async () => {
    try {
      setLoadingUsers(true);
      const firebaseUsers = await authService.getAllUsers();
      setUsers(firebaseUsers);
    } catch (error) {
      console.error('Error loading users:', error);
      toast({
        title: 'Error',
        description: 'No se pudieron cargar los usuarios',
        variant: 'destructive'
      });
    } finally {
      setLoadingUsers(false);
    }
  };

  const handleToggleUserStatus = async (userId: string, currentStatus: boolean) => {
    try {
      if (currentStatus) {
        await authService.deactivateUser(userId);
        toast({
          title: 'Usuario desactivado',
          description: 'El usuario ha sido desactivado exitosamente',
        });
      } else {
        await authService.activateUser(userId);
        toast({
          title: 'Usuario activado',
          description: 'El usuario ha sido activado exitosamente',
        });
      }
      await loadUsers(); // Recargar la lista
    } catch (error) {
      console.error('Error toggling user status:', error);
      toast({
        title: 'Error',
        description: 'No se pudo cambiar el estado del usuario',
        variant: 'destructive'
      });
    }
  };

  // Filtrar usuarios por término de búsqueda
  const filteredUsers = users.filter(user => 
    `${user.firstName} ${user.lastName}`.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
    user.email.toLowerCase().includes(userSearchTerm.toLowerCase()) ||
    user.role.name.toLowerCase().includes(userSearchTerm.toLowerCase())
  );

  // Filtrar traducciones por categoría y búsqueda
  const filteredTranslations = translations.filter(translation => {
    const matchesCategory = translation.category === selectedCategory;
    const matchesSearch = !translationSearch || 
      translation.key.toLowerCase().includes(translationSearch.toLowerCase()) ||
      Object.values(translation.translations).some(text => 
        text.toLowerCase().includes(translationSearch.toLowerCase())
      );
    return matchesCategory && matchesSearch;
  });

  // Obtener valor de traducción (editado o original)
  const getTranslationValue = (key: string, language: string): string => {
    if (editingTranslations[key]?.[language] !== undefined) {
      return editingTranslations[key][language];
    }
    const translation = translations.find(t => t.key === key);
    return translation?.translations[language] || '';
  };

  // Estados para loading de botones
  const [loadingStates, setLoadingStates] = useState({
    saving: false,
    exporting: false,
    importing: false,
    backup: false
  });

  const setLoading = (action: keyof typeof loadingStates, state: boolean) => {
    setLoadingStates(prev => ({ ...prev, [action]: state }));
  };
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
    description?: string;
  } | null>(null);

  // Componente de notificación como portal
  const NotificationPortal = () => {
    if (!notification) return null;
    
    return createPortal(
      <div className={`
        fixed top-4 right-4 z-[9999] p-4 rounded-lg shadow-xl border-l-4 animate-in slide-in-from-right duration-300
        backdrop-blur-sm
        ${notification.type === 'success' 
          ? 'bg-gradient-to-r from-green-50/95 to-emerald-50/95 border-l-green-500 text-green-800' 
          : notification.type === 'error' 
          ? 'bg-gradient-to-r from-red-50/95 to-rose-50/95 border-l-red-500 text-red-800' 
          : 'bg-gradient-to-r from-blue-50/95 to-cyan-50/95 border-l-blue-500 text-blue-800'
        } min-w-[400px] max-w-md
      `}>
        <div className="flex items-start gap-3">
          {/* Icono */}
          <div className={`flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center ${
            notification.type === 'success' ? 'bg-green-100' :
            notification.type === 'error' ? 'bg-red-100' : 'bg-blue-100'
          }`}>
            {notification.type === 'success' ? '✅' : 
             notification.type === 'error' ? '❌' : 'ℹ️'}
          </div>
          
          {/* Contenido */}
          <div className="flex-1 min-w-0">
            <div className="font-semibold text-sm mb-1">
              {notification.message}
            </div>
            {notification.description && (
              <div className="text-xs opacity-90 leading-relaxed">
                {notification.description}
              </div>
            )}
            
            {/* Barra de progreso */}
            <div className="mt-3 h-1 bg-black/10 rounded-full overflow-hidden">
              <div 
                className={`h-full rounded-full animate-shrink-4s ${
                  notification.type === 'success' ? 'bg-green-500' :
                  notification.type === 'error' ? 'bg-red-500' : 'bg-blue-500'
                }`}
              />
            </div>
          </div>
          
          {/* Botón cerrar */}
          <button 
            onClick={() => setNotification(null)}
            className="flex-shrink-0 w-5 h-5 rounded-full hover:bg-black/10 flex items-center justify-center text-xs font-bold transition-colors"
          >
            ×
          </button>
        </div>
      </div>,
      document.body
    );
  };

  const showNotification = (type: 'success' | 'error' | 'info', message: string, description?: string) => {
    setNotification({ type, message, description });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleSaveSettings = async () => {
    setLoading('saving', true);
    try {
      // Simular tiempo de guardado para mostrar loading
      await new Promise(resolve => setTimeout(resolve, 1000));
      
      // Guardar configuración de empresa
      localStorage.setItem('companySettings', JSON.stringify(companySettings));
      localStorage.setItem('taxSettings', JSON.stringify(taxSettings));
      localStorage.setItem('userSettings', JSON.stringify(userSettings));
      localStorage.setItem('systemSettings', JSON.stringify(systemSettings));
      
      // 🔔 Emitir eventos de configuración actualizada
      eventBus.emit(SystemEvents.CONFIG_UPDATED, { 
        type: 'company', 
        settings: companySettings 
      });
      eventBus.emit(SystemEvents.TAX_SETTINGS_UPDATED, { 
        settings: taxSettings 
      });
      
      showNotification('success', '✅ Configuración guardada exitosamente', 'Todos los cambios han sido guardados en el sistema');
      console.log('Configuración guardada en localStorage');
    } catch (error) {
      showNotification('error', '❌ Error al guardar la configuración');
      console.error('Error guardando configuración:', error);
    } finally {
      setLoading('saving', false);
    }
  };

  const handleLogoUpload = () => {
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validar tipo de archivo
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Error",
        description: "Por favor selecciona un archivo de imagen válido.",
        variant: "destructive"
      });
      return;
    }

    // Validar tamaño de archivo (máximo 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "Error",
        description: "El archivo es demasiado grande. Máximo 5MB.",
        variant: "destructive"
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const base64String = e.target?.result as string;
      setCompanySettings({
        ...companySettings,
        logo: base64String
      });
      
      toast({
        title: "Logo cargado",
        description: "El logo se ha cargado exitosamente."
      });
    };
    
    reader.onerror = () => {
      toast({
        title: "Error",
        description: "Error al leer el archivo.",
        variant: "destructive"
      });
    };
    
    reader.readAsDataURL(file);
  };

  const handleExportData = async () => {
    setLoading('exporting', true);
    try {
      // Simular tiempo de procesamiento
      await new Promise(resolve => setTimeout(resolve, 800));
      
      const configData = {
        companySettings,
        taxSettings,
        userSettings,
        systemSettings,
        exportDate: new Date().toISOString(),
        version: '1.0'
      };
      
      const dataStr = JSON.stringify(configData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `pos-config-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      showNotification('success', '📁 Configuración exportada exitosamente', `Archivo descargado como pos-config-${new Date().toISOString().split('T')[0]}.json`);
      console.log('Datos exportados exitosamente');
    } catch (error) {
      showNotification('error', '❌ Error al exportar datos');
      console.error('Error exportando datos:', error);
    } finally {
      setLoading('exporting', false);
    }
  };

  const handleImportData = () => {
    try {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = '.json';
      
      input.onchange = (e) => {
        const file = (e.target as HTMLInputElement).files?.[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
          try {
            const configData = JSON.parse(event.target?.result as string);
            
            // Validar estructura del archivo
            if (!configData.companySettings || !configData.version) {
              throw new Error('Archivo de configuración inválido');
            }
            
            // Aplicar configuración importada
            setCompanySettings(configData.companySettings);
            setTaxSettings(configData.taxSettings || taxSettings);
            setUserSettings(configData.userSettings || userSettings);
            setSystemSettings(configData.systemSettings || systemSettings);
            
            // Guardar automáticamente
            localStorage.setItem('companySettings', JSON.stringify(configData.companySettings));
            localStorage.setItem('taxSettings', JSON.stringify(configData.taxSettings || taxSettings));
            localStorage.setItem('userSettings', JSON.stringify(configData.userSettings || userSettings));
            localStorage.setItem('systemSettings', JSON.stringify(configData.systemSettings || systemSettings));
            
            showNotification('success', '📥 Configuración importada exitosamente', 'La configuración ha sido aplicada y guardada automáticamente');
            console.log('Configuración importada desde archivo');
          } catch (error) {
            showNotification('error', '❌ Error al importar configuración: archivo inválido');
            console.error('Error importando configuración:', error);
          }
        };
        reader.readAsText(file);
      };
      
      input.click();
    } catch (error) {
      showNotification('error', '❌ Error al importar datos');
      console.error('Error importando datos:', error);
    }
  };

  const handleBackup = async () => {
    setLoading('backup', true);
    try {
      // Simular tiempo de procesamiento del backup
      await new Promise(resolve => setTimeout(resolve, 1500));
      
      const backupData = {
        companySettings,
        taxSettings,
        userSettings,
        systemSettings,
        currencies: JSON.parse(localStorage.getItem('currencies') || '[]'),
        products: JSON.parse(localStorage.getItem('products') || '[]'),
        customers: JSON.parse(localStorage.getItem('customers') || '[]'),
        suppliers: JSON.parse(localStorage.getItem('suppliers') || '[]'),
        backupDate: new Date().toISOString(),
        version: '1.0'
      };
      
      const dataStr = JSON.stringify(backupData, null, 2);
      const dataBlob = new Blob([dataStr], { type: 'application/json' });
      
      const url = URL.createObjectURL(dataBlob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `pos-backup-completo-${new Date().toISOString().split('T')[0]}.json`;
      link.click();
      
      URL.revokeObjectURL(url);
      showNotification('success', '💾 Respaldo completo creado exitosamente', `Archivo: pos-backup-completo-${new Date().toISOString().split('T')[0]}.json`);
      console.log('Respaldo completo creado');
    } catch (error) {
      showNotification('error', '❌ Error al crear respaldo');
      console.error('Error creando respaldo:', error);
    } finally {
      setLoading('backup', false);
    }
  };

  return (
    <>
      <NotificationPortal />
      <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Configuración</h2>
          <p className="text-muted-foreground">
            Gestiona la configuración del sistema POS
          </p>
        </div>
        <div className="flex gap-2">
          <Button 
            onClick={handleBackup} 
            variant="outline"
            disabled={loadingStates.backup}
            className="relative"
          >
            {loadingStates.backup ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                Creando respaldo...
              </>
            ) : (
              <>
                <Database className="h-4 w-4 mr-2" />
                Respaldo
              </>
            )}
          </Button>
          <Button 
            onClick={handleSaveSettings}
            disabled={loadingStates.saving}
            className="relative"
          >
            {loadingStates.saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                Guardando...
              </>
            ) : (
              <>
                <Save className="h-4 w-4 mr-2" />
                Guardar Cambios
              </>
            )}
          </Button>
        </div>
      </div>

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full grid-cols-12">
          <TabsTrigger value="company" className="flex items-center gap-2">
            <Building2 className="h-4 w-4" />
            Empresa
          </TabsTrigger>
          <TabsTrigger value="taxes" className="flex items-center gap-2">
            <Receipt className="h-4 w-4" />
            Impuestos
          </TabsTrigger>
          <TabsTrigger value="goals" className="flex items-center gap-2">
            <DollarSign className="h-4 w-4" />
            Metas
          </TabsTrigger>
          <TabsTrigger value="country" className="flex items-center gap-2">
            <Globe className="h-4 w-4" />
            País
          </TabsTrigger>
          <TabsTrigger value="languages" className="flex items-center gap-2">
            <Languages className="h-4 w-4" />
            Idiomas
          </TabsTrigger>
          <TabsTrigger value="payments" className="flex items-center gap-2">
            <CreditCard className="h-4 w-4" />
            Pagos
          </TabsTrigger>
          <TabsTrigger value="printer" className="flex items-center gap-2">
            <Printer className="h-4 w-4" />
            Impresión
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notificaciones
          </TabsTrigger>
          <TabsTrigger value="backup" className="flex items-center gap-2">
            <Database className="h-4 w-4" />
            Respaldos
          </TabsTrigger>
          <TabsTrigger value="users" className="flex items-center gap-2">
            <Users className="h-4 w-4" />
            Gestión de Usuarios
          </TabsTrigger>
          <TabsTrigger value="auth" className="flex items-center gap-2">
            <Shield className="h-4 w-4" />
            Autenticación
          </TabsTrigger>
          <TabsTrigger value="system" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Sistema
          </TabsTrigger>
        </TabsList>

        <TabsContent value="company" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Building2 className="h-5 w-5" />
                Información de la Empresa
              </CardTitle>
              <CardDescription>
                Configura los datos básicos de tu empresa
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="companyName">Nombre de la Empresa</Label>
                  <Input
                    id="companyName"
                    value={companySettings.name}
                    onChange={(e) => setCompanySettings({...companySettings, name: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="taxId">NIT/RUC</Label>
                  <Input
                    id="taxId"
                    value={companySettings.taxId}
                    onChange={(e) => setCompanySettings({...companySettings, taxId: e.target.value})}
                  />
                </div>
              </div>
              
              <div className="space-y-2">
                <Label htmlFor="address">Dirección</Label>
                <Textarea
                  id="address"
                  value={companySettings.address}
                  onChange={(e) => setCompanySettings({...companySettings, address: e.target.value})}
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="phone">Teléfono</Label>
                  <Input
                    id="phone"
                    value={companySettings.phone}
                    onChange={(e) => setCompanySettings({...companySettings, phone: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    value={companySettings.email}
                    onChange={(e) => setCompanySettings({...companySettings, email: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="website">Sitio Web</Label>
                  <Input
                    id="website"
                    value={companySettings.website}
                    onChange={(e) => setCompanySettings({...companySettings, website: e.target.value})}
                  />
                </div>
              </div>

              <div className="space-y-2">
                <Label>Logo de la Empresa</Label>
                <div className="flex items-center gap-4">
                  <div className="w-24 h-24 border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                    {companySettings.logo ? (
                      <img 
                        src={companySettings.logo} 
                        alt="Logo" 
                        className="max-w-full max-h-full object-contain rounded" 
                      />
                    ) : (
                      <Upload className="h-8 w-8 text-gray-400" />
                    )}
                  </div>
                  <div className="flex flex-col gap-2">
                    <Button variant="outline" onClick={handleLogoUpload}>
                      <Upload className="h-4 w-4 mr-2" />
                      Subir Logo
                    </Button>
                    {companySettings.logo && (
                      <Button 
                        variant="outline" 
                        size="sm"
                        onClick={() => setCompanySettings({...companySettings, logo: ''})}
                      >
                        Eliminar
                      </Button>
                    )}
                  </div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleFileChange}
                    className="hidden"
                    title="Seleccionar archivo de logo"
                    aria-label="Seleccionar archivo de logo"
                  />
                </div>
                <p className="text-sm text-muted-foreground">
                  Formatos soportados: JPG, PNG, GIF. Tamaño máximo: 5MB
                </p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="taxes" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Receipt className="h-5 w-5" />
                Configuración de Impuestos
              </CardTitle>
              <CardDescription>
                Configura los impuestos y tasas aplicables
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label htmlFor="taxName">Nombre del Impuesto</Label>
                  <Input
                    id="taxName"
                    value={taxSettings.taxName}
                    onChange={(e) => setTaxSettings({...taxSettings, taxName: e.target.value})}
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="defaultTax">Porcentaje por Defecto (%)</Label>
                  <Input
                    id="defaultTax"
                    type="number"
                    min="0"
                    max="100"
                    step="0.01"
                    value={taxSettings.defaultTax}
                    onChange={(e) => setTaxSettings({...taxSettings, defaultTax: parseFloat(e.target.value)})}
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Incluir impuestos en precios</Label>
                    <p className="text-sm text-muted-foreground">
                      Los precios mostrados incluyen impuestos
                    </p>
                  </div>
                  <Switch
                    checked={taxSettings.includeTax}
                    onCheckedChange={(checked) => setTaxSettings({...taxSettings, includeTax: checked})}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Múltiples impuestos</Label>
                    <p className="text-sm text-muted-foreground">
                      Permitir diferentes tasas de impuestos por producto
                    </p>
                  </div>
                  <Switch
                    checked={taxSettings.multiTax}
                    onCheckedChange={(checked) => setTaxSettings({...taxSettings, multiTax: checked})}
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="goals" className="space-y-4">
          <SalesGoalsConfiguration 
            onSave={(goals) => {
              showNotification('success', '✅ Metas guardadas', 'Las metas de ventas se han actualizado correctamente');
            }}
          />
        </TabsContent>

        <TabsContent value="country" className="space-y-4">
          <CountryConfigModule />
        </TabsContent>

        <TabsContent value="languages" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            {/* Configuración Principal de Idiomas */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Languages className="h-5 w-5" />
                  Configuración de Idiomas
                </CardTitle>
                <CardDescription>
                  Configure idiomas múltiples y traducciones
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Idioma Principal */}
                <div className="space-y-2">
                  <Label>Idioma Principal del Sistema</Label>
                  <select 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-background"
                    title="Seleccionar idioma principal"
                    value={userSettings.language || 'es'}
                    onChange={(e) => setUserSettings({...userSettings, language: e.target.value})}
                  >
                    <option value="es">🇪🇸 Español</option>
                    <option value="en">🇺🇸 English (Estados Unidos)</option>
                    <option value="en-gb">🇬🇧 English (Reino Unido)</option>
                    <option value="fr">🇫🇷 Français</option>
                    <option value="pt">🇧🇷 Português</option>
                    <option value="it">🇮🇹 Italiano</option>
                    <option value="de">🇩🇪 Deutsch</option>
                  </select>
                  <p className="text-xs text-muted-foreground">
                    Idioma por defecto para la interfaz del sistema
                  </p>
                </div>

                <Separator />

                {/* Configuraciones adicionales */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Detección automática</Label>
                      <p className="text-sm text-muted-foreground">
                        Detectar idioma del navegador automáticamente
                      </p>
                    </div>
                    <Switch defaultChecked={false} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Recibos multiidioma</Label>
                      <p className="text-sm text-muted-foreground">
                        Permitir recibos en diferentes idiomas
                      </p>
                    </div>
                    <Switch defaultChecked={true} />
                  </div>

                  <div className="flex items-center justify-between">
                    <div className="space-y-0.5">
                      <Label>Formato de fecha regional</Label>
                      <p className="text-sm text-muted-foreground">
                        Usar formato de fecha según idioma seleccionado
                      </p>
                    </div>
                    <Switch defaultChecked={true} />
                  </div>
                </div>

                <Separator />

                {/* Acciones rápidas */}
                <div className="grid grid-cols-2 gap-2">
                  <Button variant="outline" size="sm" onClick={handleExportTranslations}>
                    <Download className="h-4 w-4 mr-2" />
                    Exportar
                  </Button>
                  <Button variant="outline" size="sm" onClick={handleImportTranslations}>
                    <Upload className="h-4 w-4 mr-2" />
                    Importar
                  </Button>
                </div>
              </CardContent>
            </Card>

            {/* Idiomas Disponibles */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Globe className="h-5 w-5" />
                  Idiomas Disponibles
                </CardTitle>
                <CardDescription>
                  Gestiona los idiomas habilitados en el sistema
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Lista de idiomas */}
                <div className="space-y-3">
                  {languages.map((lang) => (
                    <div key={lang.code} className="flex items-center justify-between p-3 border rounded-lg">
                      <div className="flex items-center gap-3">
                        <span className="text-2xl">{lang.flag}</span>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-medium">{lang.name}</span>
                            {lang.isActive && (
                              <Badge variant="default" className="text-xs">Activo</Badge>
                            )}
                          </div>
                          <div className="flex items-center gap-2 mt-1">
                            <div className="w-16 h-1.5 bg-gray-200 rounded-full overflow-hidden">
                              <div 
                                className={`h-full transition-all duration-300 ${
                                  lang.progress >= 90 ? 'bg-green-500' :
                                  lang.progress >= 70 ? 'bg-yellow-500' :
                                  lang.progress >= 50 ? 'bg-orange-500' : 'bg-red-500'
                                } ${
                                  lang.progress >= 75 ? 'w-full' : 
                                  lang.progress >= 50 ? 'w-3/4' :
                                  lang.progress >= 25 ? 'w-1/2' : 'w-1/4'
                                }`}
                              />
                            </div>
                            <span className="text-xs text-muted-foreground">{lang.progress}%</span>
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch 
                          checked={lang.isActive}
                          onCheckedChange={() => handleToggleLanguage(lang.code)}
                        />
                      </div>
                    </div>
                  ))}
                </div>

                <Separator />

                <Button variant="outline" className="w-full">
                  <Languages className="h-4 w-4 mr-2" />
                  Agregar Nuevo Idioma
                </Button>
              </CardContent>
            </Card>
          </div>

          {/* Sección de Traducciones */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Editor de Traducciones
              </CardTitle>
              <CardDescription>
                Edita y gestiona las traducciones del sistema
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Selector de categoría */}
              <div className="flex gap-4 items-center">
                <div className="flex-1">
                  <Label>Categoría de Textos</Label>
                  <select 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-background mt-1"
                    title="Seleccionar categoría"
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                  >
                    {categories.map(category => (
                      <option key={category.id} value={category.id}>
                        {category.name} ({category.translationCount})
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <Label>Idioma a Editar</Label>
                  <select 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md bg-background mt-1"
                    title="Seleccionar idioma"
                    value={selectedEditLanguage}
                    onChange={(e) => setSelectedEditLanguage(e.target.value)}
                  >
                    {languages.filter(lang => lang.code !== 'es').map(language => (
                      <option key={language.code} value={language.code}>
                        {language.flag} {language.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="flex-1">
                  <Label>Buscar</Label>
                  <Input
                    placeholder="Buscar traducciones..."
                    value={translationSearch}
                    onChange={(e) => setTranslationSearch(e.target.value)}
                    className="mt-1"
                  />
                </div>
              </div>

              {/* Tabla de traducciones */}
              {loadingTranslations ? (
                <div className="flex items-center justify-center py-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-current" />
                  <span className="ml-2">Cargando traducciones...</span>
                </div>
              ) : (
                <div className="border rounded-lg">
                  <div className="grid grid-cols-3 gap-4 p-3 bg-muted font-medium text-sm">
                    <div>Clave</div>
                    <div>Español (Referencia)</div>
                    <div>{languages.find(l => l.code === selectedEditLanguage)?.name || 'Traducción'}</div>
                  </div>
                  <div className="divide-y max-h-96 overflow-y-auto">
                    {filteredTranslations.length === 0 ? (
                      <div className="p-8 text-center text-muted-foreground">
                        {translationSearch ? 'No se encontraron traducciones que coincidan con la búsqueda' : 'No hay traducciones en esta categoría'}
                      </div>
                    ) : (
                      filteredTranslations.map((translation) => (
                        <div key={translation.key} className="grid grid-cols-3 gap-4 p-3 items-center">
                          <div className="text-sm font-mono text-muted-foreground">
                            {translation.key}
                          </div>
                          <div className="text-sm">
                            {translation.translations.es || '-'}
                          </div>
                          <div>
                            <Input 
                              placeholder="Ingrese traducción..."
                              value={getTranslationValue(translation.key, selectedEditLanguage)}
                              onChange={(e) => handleTranslationChange(translation.key, selectedEditLanguage, e.target.value)}
                              className="text-sm"
                            />
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              )}

              {/* Estadísticas */}
              {translationStats && (
                <div className="grid grid-cols-4 gap-4 p-4 bg-muted rounded-lg">
                  <div className="text-center">
                    <div className="text-lg font-bold text-green-600">
                      {translationStats.languageStats[selectedEditLanguage]?.translated || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Traducidas</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-orange-600">
                      {translationStats.languageStats[selectedEditLanguage]?.pending || 0}
                    </div>
                    <div className="text-xs text-muted-foreground">Pendientes</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-blue-600">{translationStats.totalKeys}</div>
                    <div className="text-xs text-muted-foreground">Total</div>
                  </div>
                  <div className="text-center">
                    <div className="text-lg font-bold text-purple-600">
                      {translationStats.languageStats[selectedEditLanguage]?.progress || 0}%
                    </div>
                    <div className="text-xs text-muted-foreground">Progreso</div>
                  </div>
                </div>
              )}

              {/* Acciones */}
              <div className="flex gap-2 justify-end">
                <Button variant="outline" onClick={loadTranslationData} disabled={loadingTranslations}>
                  <RefreshCw className={`h-4 w-4 mr-2 ${loadingTranslations ? 'animate-spin' : ''}`} />
                  Recargar
                </Button>
                <Button 
                  onClick={handleSaveTranslations}
                  disabled={loadingTranslations || Object.keys(editingTranslations).length === 0}
                >
                  <Save className="h-4 w-4 mr-2" />
                  Guardar Traducciones
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="payments" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <CreditCard className="h-5 w-5" />
                Métodos de Pago
              </CardTitle>
              <CardDescription>
                Configura los métodos de pago disponibles
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Efectivo</Label>
                    <p className="text-sm text-muted-foreground">Permitir pagos en efectivo</p>
                  </div>
                  <Switch
                    checked={paymentSettings.enableCash}
                    onCheckedChange={(checked) => setPaymentSettings({...paymentSettings, enableCash: checked})}
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Tarjeta de Crédito/Débito</Label>
                    <p className="text-sm text-muted-foreground">Permitir pagos con tarjeta</p>
                  </div>
                  <Switch
                    checked={paymentSettings.enableCard}
                    onCheckedChange={(checked) => setPaymentSettings({...paymentSettings, enableCard: checked})}
                  />
                </div>

                {paymentSettings.enableCard && (
                  <div className="ml-6 space-y-2">
                    <Label htmlFor="cardFee">Comisión por tarjeta (%)</Label>
                    <Input
                      id="cardFee"
                      type="number"
                      min="0"
                      max="10"
                      step="0.01"
                      value={paymentSettings.cardFee}
                      onChange={(e) => setPaymentSettings({...paymentSettings, cardFee: parseFloat(e.target.value)})}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Transferencia Bancaria</Label>
                    <p className="text-sm text-muted-foreground">Permitir transferencias</p>
                  </div>
                  <Switch
                    checked={paymentSettings.enableTransfer}
                    onCheckedChange={(checked) => setPaymentSettings({...paymentSettings, enableTransfer: checked})}
                  />
                </div>

                {paymentSettings.enableTransfer && (
                  <div className="ml-6 space-y-2">
                    <Label htmlFor="transferFee">Comisión por transferencia (%)</Label>
                    <Input
                      id="transferFee"
                      type="number"
                      min="0"
                      max="10"
                      step="0.01"
                      value={paymentSettings.transferFee}
                      onChange={(e) => setPaymentSettings({...paymentSettings, transferFee: parseFloat(e.target.value)})}
                    />
                  </div>
                )}

                <div className="flex items-center justify-between">
                  <div className="space-y-0.5">
                    <Label>Crédito</Label>
                    <p className="text-sm text-muted-foreground">Permitir ventas a crédito</p>
                  </div>
                  <Switch
                    checked={paymentSettings.enableCredit}
                    onCheckedChange={(checked) => setPaymentSettings({...paymentSettings, enableCredit: checked})}
                  />
                </div>
              </div>
            </CardContent>
          </Card>

          {/* Configuración de Pasarelas de Pago */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Shield className="h-5 w-5" />
                Pasarelas de Pago
              </CardTitle>
              <CardDescription>
                Configura las integraciones con pasarelas de pago reales
              </CardDescription>
            </CardHeader>
            <CardContent>
              <PaymentGatewayConfiguration />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="printer" className="space-y-4">
          {/* Módulo Avanzado de Configuración de Impresoras */}
          <AdvancedPrinterModule />

          {/* Diseñador de Facturas */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Palette className="h-5 w-5" />
                Diseñador de Facturas
              </CardTitle>
              <CardDescription>
                Personaliza el diseño y formato de tus facturas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <SimpleInvoiceDesigner />
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="users" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Users className="h-5 w-5" />
                Gestión de Usuarios
              </CardTitle>
              <CardDescription>
                Administra usuarios y sus permisos en tiempo real
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between items-center">
                  <Input 
                    placeholder="Buscar usuarios..." 
                    className="max-w-sm" 
                    value={userSearchTerm}
                    onChange={(e) => setUserSearchTerm(e.target.value)}
                  />
                  <div className="flex gap-2">
                    <Button onClick={loadUsers} variant="outline" disabled={loadingUsers}>
                      <RefreshCw className={`h-4 w-4 mr-2 ${loadingUsers ? 'animate-spin' : ''}`} />
                      Actualizar
                    </Button>
                    <Button>
                      <Users className="h-4 w-4 mr-2" />
                      Nuevo Usuario
                    </Button>
                  </div>
                </div>

                {loadingUsers ? (
                  <div className="flex items-center justify-center py-8">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-current" />
                    <span className="ml-2">Cargando usuarios...</span>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {filteredUsers.length === 0 ? (
                      <div className="text-center py-8 text-muted-foreground">
                        {userSearchTerm ? 'No se encontraron usuarios que coincidan con la búsqueda' : 'No hay usuarios registrados'}
                      </div>
                    ) : (
                      filteredUsers.map((user) => (
                        <div key={user.id} className="flex items-center justify-between p-4 border rounded-lg">
                          <div className="space-y-1">
                            <div className="flex items-center gap-2">
                              <h4 className="font-medium">{user.firstName} {user.lastName}</h4>
                              <Badge variant={user.isActive ? "default" : "secondary"}>
                                {user.isActive ? "Activo" : "Inactivo"}
                              </Badge>
                            </div>
                            <p className="text-sm text-muted-foreground">{user.email}</p>
                            <p className="text-sm font-medium">{user.role.name}</p>
                            <div className="flex gap-1 mt-1">
                              {user.role.permissions.slice(0, 3).map((permission) => (
                                <Badge key={permission.id} variant="outline" className="text-xs">
                                  {permission.name}
                                </Badge>
                              ))}
                              {user.role.permissions.length > 3 && (
                                <Badge variant="outline" className="text-xs">
                                  +{user.role.permissions.length - 3} más
                                </Badge>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-2">
                            <Button 
                              variant="outline" 
                              size="sm"
                              onClick={() => handleToggleUserStatus(user.id, user.isActive)}
                            >
                              {user.isActive ? 'Desactivar' : 'Activar'}
                            </Button>
                            <Button variant="outline" size="sm">
                              <Shield className="h-4 w-4 mr-2" />
                              Permisos
                            </Button>
                            <Button variant="outline" size="sm">
                              Editar
                            </Button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="system" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-2">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Datos del Sistema
                </CardTitle>
                <CardDescription>
                  Gestiona los datos del sistema
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <Button 
                  onClick={handleExportData} 
                  variant="outline" 
                  className="w-full"
                  disabled={loadingStates.exporting}
                >
                  {loadingStates.exporting ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                      Exportando...
                    </>
                  ) : (
                    <>
                      <Download className="h-4 w-4 mr-2" />
                      Exportar Datos
                    </>
                  )}
                </Button>
                <Button 
                  onClick={handleImportData} 
                  variant="outline" 
                  className="w-full"
                  disabled={loadingStates.importing}
                >
                  {loadingStates.importing ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                      Importando...
                    </>
                  ) : (
                    <>
                      <Upload className="h-4 w-4 mr-2" />
                      Importar Datos
                    </>
                  )}
                </Button>
                <Button 
                  onClick={handleBackup} 
                  variant="outline" 
                  className="w-full"
                  disabled={loadingStates.backup}
                >
                  {loadingStates.backup ? (
                    <>
                      <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-current mr-2" />
                      Creando respaldo...
                    </>
                  ) : (
                    <>
                      <Database className="h-4 w-4 mr-2" />
                      Crear Respaldo
                    </>
                  )}
                </Button>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notificaciones
                </CardTitle>
                <CardDescription>
                  Configura las notificaciones del sistema
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label>Notificaciones de ventas</Label>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Alertas de inventario bajo</Label>
                  <Switch defaultChecked />
                </div>
                <div className="flex items-center justify-between">
                  <Label>Recordatorios de pagos</Label>
                  <Switch />
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Palette className="h-5 w-5" />
                  Apariencia
                </CardTitle>
                <CardDescription>
                  Personaliza la apariencia del sistema
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label>Tema</Label>
                  <select 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    title="Seleccionar tema"
                  >
                    <option value="light">Claro</option>
                    <option value="dark">Oscuro</option>
                    <option value="auto">Automático</option>
                  </select>
                </div>
                <div className="space-y-2">
                  <Label>Idioma</Label>
                  <select 
                    className="w-full px-3 py-2 border border-gray-300 rounded-md"
                    title="Seleccionar idioma"
                  >
                    <option value="es">Español</option>
                    <option value="en">English</option>
                  </select>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <RefreshCw className="h-5 w-5" />
                  Información del Sistema
                </CardTitle>
                <CardDescription>
                  Detalles de la versión y estado
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Versión:</span>
                  <span className="text-sm font-medium">v2.0</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Licencia:</span>
                  <span className="text-sm font-medium">Mi Empresa</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-sm text-muted-foreground">Última actualización:</span>
                  <span className="text-sm font-medium">15/09/2025</span>
                </div>
                <Separator className="my-2" />
                <Button variant="outline" className="w-full">
                  Buscar Actualizaciones
                </Button>
              </CardContent>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <NotificationManagementModule />
        </TabsContent>

        <TabsContent value="backup" className="space-y-4">
          <BackupManagementModule />
        </TabsContent>

        <TabsContent value="auth" className="space-y-4">
          <AdvancedUserManagementModule />
        </TabsContent>
      </Tabs>
    </div>
    </>
  );
}
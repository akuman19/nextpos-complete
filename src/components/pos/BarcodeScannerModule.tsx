import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Badge } from '../ui/badge';
import { Alert, AlertDescription } from '../ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Switch } from '../ui/switch';
import { Label } from '../ui/label';
import { Input } from '../ui/input';
import { Separator } from '../ui/separator';
import { Progress } from '../ui/progress';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle
} from '../ui/dialog';
import {
  Camera,
  CameraOff,
  Scan,
  Square,
  Settings,
  Volume2,
  VolumeX,
  Vibrate,
  Flashlight,
  FlashlightOff,
  RotateCcw,
  CheckCircle,
  AlertTriangle,
  Package,
  ShoppingCart,
  TrendingUp,
  Clock,
  BarChart3,
  Search,
  History,
  Zap,
  Target,
  Activity,
  Eye,
  EyeOff,
  Keyboard,
  Upload,
  FileImage,
  Usb,
  Save
} from 'lucide-react';
import {
  barcodeScannerService,
  ScanResult,
  ScanSession,
  ScanConfig,
  CameraConfig,
  Product,
  BarcodeFormat,
  ScannerStats
} from '../../services/barcodeScannerService';

interface BarcodeScannerProps {
  mode?: 'sales' | 'reception' | 'inventory' | 'general';
  onScanComplete?: (result: ScanResult) => void;
  onProductFound?: (product: Product) => void;
  className?: string;
}

export default function BarcodeScannerModule({ 
  mode = 'general',
  onScanComplete,
  onProductFound,
  className 
}: BarcodeScannerProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  
  const [isScanning, setIsScanning] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [currentSession, setCurrentSession] = useState<ScanSession | null>(null);
  const [scanConfig, setScanConfig] = useState<ScanConfig>();
  const [cameraConfig, setCameraConfig] = useState<CameraConfig>();
  const [availableCameras, setAvailableCameras] = useState<MediaDeviceInfo[]>([]);
  const [scannerStats, setScannerStats] = useState<ScannerStats>();
  const [lastScanResult, setLastScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isConfigDialogOpen, setIsConfigDialogOpen] = useState(false);
  const [isStatsDialogOpen, setIsStatsDialogOpen] = useState(false);
  
  // Estados para métodos alternativos
  const [activeInputMethod, setActiveInputMethod] = useState<'camera' | 'usb' | 'manual' | 'file'>('camera');
  const [manualCode, setManualCode] = useState('');
  const [isUSBListenerActive, setIsUSBListenerActive] = useState(false);
  const [isProcessingFile, setIsProcessingFile] = useState(false);
  
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  useEffect(() => {
    loadInitialData();
    setupEventListeners();
    
    return () => {
      cleanup();
    };
  }, []);

  useEffect(() => {
    if (currentSession) {
      setCurrentSession(barcodeScannerService.getCurrentSession());
    }
  }, [scanResults]);

  const loadInitialData = async () => {
    try {
      // Cargar configuraciones guardadas o usar las por defecto
      const savedScanConfig = localStorage.getItem('scannerScanConfig');
      const savedCameraConfig = localStorage.getItem('scannerCameraConfig');
      
      if (savedScanConfig) {
        const config = JSON.parse(savedScanConfig);
        setScanConfig(config);
        barcodeScannerService.updateScanConfig(config);
      } else {
        setScanConfig(barcodeScannerService.getScanConfig());
      }
      
      if (savedCameraConfig) {
        const config = JSON.parse(savedCameraConfig);
        setCameraConfig(config);
        barcodeScannerService.updateCameraConfig(config);
      } else {
        setCameraConfig(barcodeScannerService.getCameraConfig());
      }
      
      setScannerStats(barcodeScannerService.getSessionStats());
      
      const cameras = await barcodeScannerService.getAvailableCameras();
      setAvailableCameras(cameras);
      
      const history = barcodeScannerService.getScanHistory();
      setScanResults(history.slice(-20)); // Últimos 20 escaneos
    } catch (error) {
      console.error('Error cargando datos:', error);
      setError('Error al cargar configuración del escáner');
    }
  };

  const setupEventListeners = () => {
    barcodeScannerService.onScan((result: ScanResult) => {
      setLastScanResult(result);
      setScanResults(prev => [result, ...prev.slice(0, 19)]);
      
      if (result.product) {
        showNotification('success', `Producto encontrado: ${result.product.name}`);
        onProductFound?.(result.product);
      } else {
        showNotification('warning', `Código escaneado: ${result.code} (producto no encontrado)`);
      }
      
      onScanComplete?.(result);
    });

    barcodeScannerService.onError((error: Error) => {
      setError(error.message);
      showNotification('error', error.message);
    });
  };

  const cleanup = () => {
    stopScanning();
    barcodeScannerService.destroy();
  };

  const showNotification = (type: 'success' | 'error' | 'warning', message: string) => {
    console.log(`=== NOTIFICACION ${type.toUpperCase()} ===`);
    console.log('Mensaje:', message);
    
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 4000);
  };

  const startCamera = async () => {
    if (!videoRef.current) return;

    try {
      setError(null);
      await barcodeScannerService.initializeCamera(videoRef.current);
      setIsCameraActive(true);
      showNotification('success', 'Cámara iniciada correctamente');
    } catch (error) {
      setError(`Error al iniciar cámara: ${error.message}`);
      showNotification('error', 'No se pudo acceder a la cámara');
    }
  };

  const stopCamera = async () => {
    try {
      await barcodeScannerService.stopCamera();
      setIsCameraActive(false);
      setIsScanning(false);
    } catch (error) {
      console.error('Error al detener cámara:', error);
    }
  };

  const startScanning = () => {
    if (!isCameraActive) {
      showNotification('warning', 'Primero debe iniciar la cámara');
      return;
    }

    barcodeScannerService.startScanning(mode);
    setIsScanning(true);
    setCurrentSession(barcodeScannerService.getCurrentSession());
    showNotification('success', 'Escaneado iniciado');
  };

  const stopScanning = () => {
    barcodeScannerService.stopScanning();
    setIsScanning(false);
    setCurrentSession(null);
    showNotification('success', 'Escaneado detenido');
  };

  const switchCamera = async (deviceId: string) => {
    try {
      await barcodeScannerService.switchCamera(deviceId);
      const newConfig = barcodeScannerService.getCameraConfig();
      setCameraConfig(newConfig);
      showNotification('success', 'Cámara cambiada');
    } catch (error) {
      showNotification('error', 'Error al cambiar cámara');
    }
  };

  const toggleTorch = async () => {
    try {
      const newState = !cameraConfig?.enableTorch;
      await barcodeScannerService.enableTorch(newState);
      setCameraConfig(prev => prev ? { ...prev, enableTorch: newState } : prev);
    } catch (error) {
      showNotification('warning', 'Flash no disponible en esta cámara');
    }
  };

  const updateScanConfig = (updates: Partial<ScanConfig>) => {
    const newConfig = { ...scanConfig!, ...updates };
    barcodeScannerService.updateScanConfig(updates);
    setScanConfig(newConfig);
    showNotification('success', 'Configuración de escaneo actualizada');
  };

  const updateCameraConfig = (updates: Partial<CameraConfig>) => {
    const newConfig = { ...cameraConfig!, ...updates };
    barcodeScannerService.updateCameraConfig(updates);
    setCameraConfig(newConfig);
    showNotification('success', 'Configuración de cámara actualizada');
  };

  const saveAllConfigurations = () => {
    console.log('=== GUARDANDO CONFIGURACIONES ===');
    console.log('scanConfig:', scanConfig);
    console.log('cameraConfig:', cameraConfig);
    
    try {
      // Guardar en localStorage para persistencia
      localStorage.setItem('scannerScanConfig', JSON.stringify(scanConfig));
      localStorage.setItem('scannerCameraConfig', JSON.stringify(cameraConfig));
      
      console.log('Configuraciones guardadas exitosamente en localStorage');
      showNotification('success', 'Todas las configuraciones guardadas exitosamente');
      
      // Cerrar el diálogo después de guardar
      setIsConfigDialogOpen(false);
    } catch (error) {
      console.error('Error al guardar configuraciones:', error);
      showNotification('error', 'Error al guardar configuraciones');
    }
  };

  const resetConfigurations = () => {
    console.log('=== RESTABLECIENDO CONFIGURACIONES ===');
    
    try {
      const defaultScanConfig = barcodeScannerService.getScanConfig();
      const defaultCameraConfig = barcodeScannerService.getCameraConfig();
      
      console.log('defaultScanConfig:', defaultScanConfig);
      console.log('defaultCameraConfig:', defaultCameraConfig);
      
      setScanConfig(defaultScanConfig);
      setCameraConfig(defaultCameraConfig);
      
      // Limpiar localStorage
      localStorage.removeItem('scannerScanConfig');
      localStorage.removeItem('scannerCameraConfig');
      
      console.log('Configuraciones restablecidas exitosamente');
      showNotification('success', 'Configuraciones restablecidas a valores por defecto');
    } catch (error) {
      console.error('Error al restablecer configuraciones:', error);
      showNotification('error', 'Error al restablecer configuraciones');
    }
  };

  const refreshStats = () => {
    setScannerStats(barcodeScannerService.getSessionStats());
  };

  const getScanStatusColor = (result: ScanResult) => {
    if (result.product) return 'bg-green-100 text-green-800 border-green-200';
    return 'bg-orange-100 text-orange-800 border-orange-200';
  };

  const getModeIcon = () => {
    switch (mode) {
      case 'sales': return <ShoppingCart className="w-5 h-5" />;
      case 'reception': return <Package className="w-5 h-5" />;
      case 'inventory': return <BarChart3 className="w-5 h-5" />;
      default: return <Scan className="w-5 h-5" />;
    }
  };

  const getModeTitle = () => {
    switch (mode) {
      case 'sales': return 'Escáner para Ventas';
      case 'reception': return 'Recepción de Mercancía';
      case 'inventory': return 'Control de Inventario';
      default: return 'Escáner General';
    }
  };

  const formatBarcodeType = (format: BarcodeFormat) => {
    const formatNames = {
      'EAN13': 'EAN-13',
      'EAN8': 'EAN-8',
      'UPC_A': 'UPC-A',
      'UPC_E': 'UPC-E',
      'CODE128': 'Code 128',
      'CODE39': 'Code 39',
      'CODE93': 'Code 93',
      'CODABAR': 'Codabar',
      'ITF': 'ITF',
      'QR_CODE': 'QR Code',
      'DATA_MATRIX': 'Data Matrix',
      'PDF417': 'PDF417',
      'AZTEC': 'Aztec'
    };
    return formatNames[format] || format;
  };

  // === MÉTODOS DE ENTRADA ALTERNATIVOS ===

  const handleManualScan = () => {
    if (!manualCode.trim()) {
      showNotification('error', 'Por favor ingrese un código válido');
      return;
    }

    try {
      const result = barcodeScannerService.manualScan(manualCode.trim());
      setManualCode('');
      showNotification('success', `Código escaneado manualmente: ${result.code}`);
    } catch (error) {
      showNotification('error', 'Error al procesar código manual');
    }
  };

  const toggleUSBListener = () => {
    if (isUSBListenerActive) {
      barcodeScannerService.disableUSBListener();
      setIsUSBListenerActive(false);
      showNotification('warning', 'Escáner USB desactivado');
    } else {
      barcodeScannerService.setupUSBListener();
      setIsUSBListenerActive(true);
      showNotification('success', 'Escáner USB activado - Listo para recibir códigos');
    }
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    console.log('Archivo seleccionado:', file.name, file.type, file.size);

    // Validar tipo de archivo
    if (!file.type.startsWith('image/')) {
      showNotification('error', 'Por favor seleccione una imagen válida');
      return;
    }

    // Validar tamaño (máximo 10MB)
    if (file.size > 10 * 1024 * 1024) {
      showNotification('error', 'La imagen es demasiado grande. Máximo 10MB');
      return;
    }

    setIsProcessingFile(true);
    showNotification('warning', 'Procesando imagen, por favor espere...');
    
    try {
      console.log('Iniciando procesamiento con barcodeScannerService...');
      const result = await barcodeScannerService.fileScan(file);
      console.log('Resultado del procesamiento:', result);
      
      if (result) {
        showNotification('success', `✅ Código detectado: ${result.code} (${result.format})`);
        
        // Actualizar estado con el resultado
        setLastScanResult(result);
        setScanResults(prev => [result, ...prev]);
        
        // Callback si existe
        if (onScanComplete) {
          onScanComplete(result);
        }
        if (result.product && onProductFound) {
          onProductFound(result.product);
        }
      } else {
        showNotification('error', 'No se detectó ningún código en la imagen. Asegúrese de que el código esté visible y nítido.');
      }
    } catch (error) {
      console.error('Error al procesar la imagen:', error);
      showNotification('error', 'Error al procesar la imagen. Intente con otra imagen.');
    } finally {
      setIsProcessingFile(false);
      // Limpiar input
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const switchInputMethod = (method: typeof activeInputMethod) => {
    // Detener método anterior
    if (activeInputMethod === 'camera' && isCameraActive) {
      stopCamera();
    }
    if (activeInputMethod === 'usb' && isUSBListenerActive) {
      toggleUSBListener();
    }
    
    setActiveInputMethod(method);
    
    // Configurar nuevo método
    if (method === 'usb') {
      barcodeScannerService.setupUSBListener();
      setIsUSBListenerActive(true);
      showNotification('success', 'Método USB activado');
    } else if (method === 'camera') {
      showNotification('success', 'Método cámara seleccionado');
    } else if (method === 'manual') {
      showNotification('success', 'Entrada manual activada');
    } else if (method === 'file') {
      showNotification('success', 'Carga de archivos activada');
    }
  };

  const getInputMethodIcon = (method: typeof activeInputMethod) => {
    switch (method) {
      case 'camera': return <Camera className="w-4 h-4" />;
      case 'usb': return <Usb className="w-4 h-4" />;
      case 'manual': return <Keyboard className="w-4 h-4" />;
      case 'file': return <FileImage className="w-4 h-4" />;
      default: return <Scan className="w-4 h-4" />;
    }
  };

  const getInputMethodName = (method: typeof activeInputMethod) => {
    switch (method) {
      case 'camera': return 'Cámara';
      case 'usb': return 'Escáner USB';
      case 'manual': return 'Manual';
      case 'file': return 'Imagen';
      default: return 'Desconocido';
    }
  };

  if (!scanConfig || !cameraConfig) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <div className="text-center">
          <Scan className="w-8 h-8 mx-auto animate-pulse mb-4" />
          <p>Cargando escáner...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`space-y-6 ${className || ''}`}>
      {/* Notificaciones */}
      {notification && (
        <Alert className={`${
          notification.type === 'success' ? 'border-green-500 bg-green-50' :
          notification.type === 'error' ? 'border-red-500 bg-red-50' :
          'border-yellow-500 bg-yellow-50'
        }`}>
          {notification.type === 'success' ? <CheckCircle className="w-4 h-4" /> :
           notification.type === 'error' ? <AlertTriangle className="w-4 h-4" /> :
           <AlertTriangle className="w-4 h-4" />}
          <AlertDescription>{notification.message}</AlertDescription>
        </Alert>
      )}

      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {getModeIcon()}
          <div>
            <h1 className="text-3xl font-bold">{getModeTitle()}</h1>
            <p className="text-gray-600">
              Escaneo en tiempo real con detección automática
            </p>
          </div>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={() => setIsStatsDialogOpen(true)}
            variant="outline"
            size="sm"
          >
            <TrendingUp className="w-4 h-4 mr-2" />
            Estadísticas
          </Button>
          <Button
            onClick={() => setIsConfigDialogOpen(true)}
            variant="outline"
            size="sm"
          >
            <Settings className="w-4 h-4 mr-2" />
            Configurar
          </Button>
        </div>
      </div>

      {/* Estado de la sesión actual */}
      {currentSession && (
        <Card className="border-blue-200 bg-blue-50">
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="w-3 h-3 bg-blue-500 rounded-full animate-pulse"></div>
                <div>
                  <h3 className="font-semibold text-blue-800">Sesión Activa</h3>
                  <p className="text-sm text-blue-600">
                    {currentSession.totalScans} escaneos • {currentSession.successfulScans} exitosos
                  </p>
                </div>
              </div>
              <div className="text-sm text-blue-600">
                Iniciada: {currentSession.startTime.toLocaleTimeString()}
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <Tabs defaultValue="scanner" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="scanner">Escáner</TabsTrigger>
          <TabsTrigger value="results">Resultados</TabsTrigger>
          <TabsTrigger value="history">Historial</TabsTrigger>
        </TabsList>

        {/* Tab del Escáner */}
        <TabsContent value="scanner" className="space-y-4">
          {/* Selector de método de entrada */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Target className="w-5 h-5" />
                Método de Entrada
              </CardTitle>
              <CardDescription>
                Seleccione cómo desea ingresar los códigos de barras
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                {(['camera', 'usb', 'manual', 'file'] as const).map((method) => (
                  <Button
                    key={method}
                    variant={activeInputMethod === method ? "default" : "outline"}
                    onClick={() => switchInputMethod(method)}
                    className="flex flex-col items-center p-4 h-auto"
                  >
                    {getInputMethodIcon(method)}
                    <span className="text-xs mt-2">{getInputMethodName(method)}</span>
                  </Button>
                ))}
              </div>
              
              {/* Controles específicos por método */}
              {activeInputMethod === 'manual' && (
                <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                  <Label htmlFor="manual-code">Ingrese el código manualmente</Label>
                  <div className="flex gap-2 mt-2">
                    <Input
                      id="manual-code"
                      value={manualCode}
                      onChange={(e) => setManualCode(e.target.value)}
                      placeholder="Escriba o pegue el código aquí..."
                      onKeyPress={(e) => e.key === 'Enter' && handleManualScan()}
                    />
                    <Button onClick={handleManualScan} disabled={!manualCode.trim()}>
                      <Scan className="w-4 h-4 mr-2" />
                      Escanear
                    </Button>
                  </div>
                </div>
              )}
              
              {activeInputMethod === 'usb' && (
                <div className="mt-4 p-4 bg-blue-50 rounded-lg">
                  <div className="flex items-center justify-between">
                    <div>
                      <Label>Escáner USB/Láser</Label>
                      <p className="text-sm text-gray-600">
                        {isUSBListenerActive 
                          ? '✅ Listo para recibir códigos desde escáner USB'
                          : 'Activar para usar escáner láser o USB'
                        }
                      </p>
                    </div>
                    <Button 
                      onClick={toggleUSBListener}
                      variant={isUSBListenerActive ? "destructive" : "default"}
                    >
                      <Usb className="w-4 h-4 mr-2" />
                      {isUSBListenerActive ? 'Desactivar' : 'Activar'}
                    </Button>
                  </div>
                </div>
              )}
              
              {activeInputMethod === 'file' && (
                <div className="mt-4 p-4 bg-purple-50 rounded-lg">
                  <Label htmlFor="file-upload">Subir imagen con código de barras</Label>
                  <div className="mt-2">
                    <input
                      ref={fileInputRef}
                      id="file-upload"
                      type="file"
                      accept="image/*"
                      onChange={handleFileUpload}
                      className="hidden"
                      aria-label="Seleccionar imagen con código de barras"
                    />
                    <Button 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={isProcessingFile}
                      className="w-full"
                    >
                      {isProcessingFile ? (
                        <>
                          <Activity className="w-4 h-4 mr-2 animate-spin" />
                          Procesando...
                        </>
                      ) : (
                        <>
                          <Upload className="w-4 h-4 mr-2" />
                          Seleccionar Imagen
                        </>
                      )}
                    </Button>
                    <p className="text-xs text-gray-500 mt-1">
                      Formatos soportados: JPG, PNG, GIF, WebP
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          </Card>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            {/* Vista de la cámara */}
            <div className="lg:col-span-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Camera className="w-5 h-5" />
                    Vista de Cámara
                  </CardTitle>
                  <CardDescription>
                    Apunte la cámara hacia el código de barras para escanearlo
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="relative">
                    {/* Video element */}
                    <video
                      ref={videoRef}
                      className={`w-full h-96 bg-gray-900 rounded-lg object-cover ${
                        !isCameraActive ? 'hidden' : ''
                      }`}
                      playsInline
                      muted
                    />
                    
                    {/* Placeholder cuando no hay cámara */}
                    {!isCameraActive && (
                      <div className="w-full h-96 bg-gray-100 rounded-lg flex items-center justify-center">
                        <div className="text-center">
                          <CameraOff className="w-12 h-12 mx-auto text-gray-400 mb-4" />
                          <p className="text-gray-600">Cámara no iniciada</p>
                          <p className="text-sm text-gray-500">
                            Haga clic en "Iniciar Cámara" para comenzar
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Overlay de escaneado */}
                    {isCameraActive && (
                      <div 
                        ref={overlayRef}
                        className="absolute inset-0 pointer-events-none"
                      >
                        {/* Marco de escaneo */}
                        <div className="absolute inset-0 flex items-center justify-center">
                          <div className="relative">
                            <div className={`w-64 h-40 border-2 rounded-lg ${
                              isScanning ? 'border-green-400' : 'border-white'
                            } border-dashed opacity-80`}>
                              {/* Esquinas del marco */}
                              <div className="absolute -top-1 -left-1 w-6 h-6 border-l-4 border-t-4 border-white"></div>
                              <div className="absolute -top-1 -right-1 w-6 h-6 border-r-4 border-t-4 border-white"></div>
                              <div className="absolute -bottom-1 -left-1 w-6 h-6 border-l-4 border-b-4 border-white"></div>
                              <div className="absolute -bottom-1 -right-1 w-6 h-6 border-r-4 border-b-4 border-white"></div>
                            </div>
                          </div>
                        </div>

                        {/* Indicador de estado */}
                        <div className="absolute top-4 right-4">
                          {isScanning && (
                            <Badge className="bg-green-500 text-white">
                              <Activity className="w-3 h-3 mr-1" />
                              Escaneando
                            </Badge>
                          )}
                        </div>

                        {/* Último resultado */}
                        {lastScanResult && (
                          <div className="absolute bottom-4 left-4 right-4">
                            <div className={`p-3 rounded-lg border ${getScanStatusColor(lastScanResult)}`}>
                              <div className="flex items-center justify-between">
                                <div>
                                  <p className="font-semibold">{lastScanResult.code}</p>
                                  <p className="text-sm">
                                    {lastScanResult.product?.name || 'Producto no encontrado'}
                                  </p>
                                </div>
                                <Badge variant="outline">
                                  {formatBarcodeType(lastScanResult.format)}
                                </Badge>
                              </div>
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Controles de cámara - Solo visible cuando método activo es camera */}
                  {activeInputMethod === 'camera' && (
                    <div className="flex items-center justify-center gap-2 mt-4">
                    {!isCameraActive ? (
                      <Button onClick={startCamera} className="flex-1">
                        <Camera className="w-4 h-4 mr-2" />
                        Iniciar Cámara
                      </Button>
                    ) : (
                      <>
                        <Button
                          onClick={stopCamera}
                          variant="outline"
                          size="sm"
                        >
                          <CameraOff className="w-4 h-4 mr-2" />
                          Detener
                        </Button>
                        
                        {!isScanning ? (
                          <Button onClick={startScanning} className="flex-1">
                            <Scan className="w-4 h-4 mr-2" />
                            Iniciar Escaneo
                          </Button>
                        ) : (
                          <Button 
                            onClick={stopScanning} 
                            variant="destructive"
                            className="flex-1"
                          >
                            <Square className="w-4 h-4 mr-2" />
                            Detener Escaneo
                          </Button>
                        )}

                        <Button
                          onClick={toggleTorch}
                          variant="outline"
                          size="sm"
                        >
                          {cameraConfig.enableTorch ? 
                            <FlashlightOff className="w-4 h-4" /> : 
                            <Flashlight className="w-4 h-4" />
                          }
                        </Button>
                      </>
                    )}
                    </div>
                  )}
                </CardContent>
              </Card>
            </div>

            {/* Panel de control */}
            <div className="space-y-4">
              {/* Configuración rápida */}
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Control Rápido</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Selección de cámara */}
                  {availableCameras.length > 1 && (
                    <div>
                      <Label>Cámara</Label>
                      <Select
                        value={cameraConfig.deviceId || ''}
                        onValueChange={switchCamera}
                      >
                        <SelectTrigger>
                          <SelectValue placeholder="Seleccionar cámara" />
                        </SelectTrigger>
                        <SelectContent>
                          {availableCameras.map((camera) => (
                            <SelectItem key={camera.deviceId} value={camera.deviceId}>
                              {camera.label || `Cámara ${camera.deviceId.slice(0, 8)}`}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}

                  {/* Modo de escaneo */}
                  <div>
                    <Label>Modo de Escaneo</Label>
                    <Select
                      value={scanConfig.scanMode}
                      onValueChange={(value: 'continuous' | 'single') => 
                        updateScanConfig({ scanMode: value })
                      }
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="continuous">Continuo</SelectItem>
                        <SelectItem value="single">Individual</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Switches de configuración */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <Label className="flex items-center gap-2">
                        <Volume2 className="w-4 h-4" />
                        Sonido
                      </Label>
                      <Switch
                        checked={scanConfig.enableBeep}
                        onCheckedChange={(checked) => 
                          updateScanConfig({ enableBeep: checked })
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="flex items-center gap-2">
                        <Vibrate className="w-4 h-4" />
                        Vibración
                      </Label>
                      <Switch
                        checked={scanConfig.enableVibration}
                        onCheckedChange={(checked) => 
                          updateScanConfig({ enableVibration: checked })
                        }
                      />
                    </div>

                    <div className="flex items-center justify-between">
                      <Label className="flex items-center gap-2">
                        <Target className="w-4 h-4" />
                        Enfoque Auto
                      </Label>
                      <Switch
                        checked={scanConfig.autoFocus}
                        onCheckedChange={(checked) => 
                          updateScanConfig({ autoFocus: checked })
                        }
                      />
                    </div>
                  </div>
                </CardContent>
              </Card>

              {/* Estadísticas de sesión */}
              {currentSession && (
                <Card>
                  <CardHeader>
                    <CardTitle className="text-lg">Sesión Actual</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Total:</span>
                        <span className="font-semibold">{currentSession.totalScans}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Exitosos:</span>
                        <span className="font-semibold text-green-600">
                          {currentSession.successfulScans}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-sm text-gray-600">Fallidos:</span>
                        <span className="font-semibold text-red-600">
                          {currentSession.failedScans}
                        </span>
                      </div>
                      
                      {currentSession.totalScans > 0 && (
                        <div>
                          <div className="flex justify-between text-sm mb-1">
                            <span>Tasa de éxito</span>
                            <span>
                              {Math.round((currentSession.successfulScans / currentSession.totalScans) * 100)}%
                            </span>
                          </div>
                          <Progress 
                            value={(currentSession.successfulScans / currentSession.totalScans) * 100}
                            className="h-2"
                          />
                        </div>
                      )}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          </div>
        </TabsContent>

        {/* Tab de Resultados */}
        <TabsContent value="results" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Resultados Recientes</CardTitle>
              <CardDescription>
                Últimos códigos escaneados en esta sesión
              </CardDescription>
            </CardHeader>
            <CardContent>
              {scanResults.length === 0 ? (
                <div className="text-center py-8 text-gray-500">
                  <Search className="w-12 h-12 mx-auto mb-4" />
                  <p>No hay escaneos recientes</p>
                  <p className="text-sm">Los resultados aparecerán aquí cuando escanee códigos</p>
                </div>
              ) : (
                <div className="space-y-3 max-h-96 overflow-auto">
                  {scanResults.map((result) => (
                    <div
                      key={result.id}
                      className="flex items-center justify-between p-3 border rounded-lg hover:bg-gray-50"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${
                          result.product ? 'bg-green-500' : 'bg-orange-500'
                        }`} />
                        <div>
                          <p className="font-mono text-sm">{result.code}</p>
                          <p className="text-sm text-gray-600">
                            {result.product?.name || 'Producto no encontrado'}
                          </p>
                        </div>
                      </div>
                      
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">
                          {formatBarcodeType(result.format)}
                        </Badge>
                        <span className="text-xs text-gray-500">
                          {result.timestamp.toLocaleTimeString()}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Historial */}
        <TabsContent value="history" className="space-y-4">
          <Card>
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle>Historial de Escaneos</CardTitle>
                  <CardDescription>
                    Registro completo de actividad del escáner
                  </CardDescription>
                </div>
                <Button onClick={refreshStats} variant="outline" size="sm">
                  <RotateCcw className="w-4 h-4 mr-2" />
                  Actualizar
                </Button>
              </div>
            </CardHeader>
            <CardContent>
              {scannerStats && (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {scannerStats.totalScans}
                    </div>
                    <div className="text-sm text-gray-600">Total Escaneos</div>
                  </div>
                  
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {Math.round(scannerStats.successRate * 100)}%
                    </div>
                    <div className="text-sm text-gray-600">Tasa de Éxito</div>
                  </div>
                  
                  <div className="text-center p-4 border rounded-lg">
                    <div className="text-2xl font-bold text-purple-600">
                      {scannerStats.totalSessions}
                    </div>
                    <div className="text-sm text-gray-600">Sesiones</div>
                  </div>
                </div>
              )}

              {/* Formatos populares */}
              {scannerStats?.popularFormats && scannerStats.popularFormats.length > 0 && (
                <div className="mb-6">
                  <h4 className="font-semibold mb-3">Formatos Más Usados</h4>
                  <div className="space-y-2">
                    {scannerStats.popularFormats.slice(0, 5).map((format) => (
                      <div key={format.format} className="flex items-center justify-between">
                        <span className="text-sm">{formatBarcodeType(format.format)}</span>
                        <div className="flex items-center gap-2">
                          <Progress 
                            value={(format.count / scannerStats.totalScans) * 100}
                            className="w-24 h-2"
                          />
                          <span className="text-sm font-medium w-8">
                            {format.count}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Actividad reciente */}
              {scannerStats?.recentActivity && (
                <div>
                  <h4 className="font-semibold mb-3">Actividad Reciente</h4>
                  <div className="space-y-2">
                    {scannerStats.recentActivity.map((scan) => (
                      <div key={scan.id} className="flex items-center justify-between text-sm">
                        <span className="font-mono">{scan.code}</span>
                        <span className="text-gray-600">
                          {scan.timestamp.toLocaleString()}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog de configuración */}
      <Dialog open={isConfigDialogOpen} onOpenChange={setIsConfigDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Configuración del Escáner</DialogTitle>
            <DialogDescription>
              Personalice el comportamiento del escáner de códigos de barras
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-6">
            {/* Formatos habilitados */}
            <div>
              <Label className="text-base font-semibold">Formatos de Códigos</Label>
              <p className="text-sm text-gray-600 mb-3">
                Seleccione los tipos de códigos que desea detectar
              </p>
              <div className="grid grid-cols-2 gap-3">
                {(['EAN13', 'EAN8', 'UPC_A', 'UPC_E', 'CODE128', 'CODE39', 'QR_CODE', 'DATA_MATRIX'] as BarcodeFormat[]).map((format) => (
                  <div key={format} className="flex items-center space-x-2">
                    <Switch
                      checked={scanConfig.enabledFormats.includes(format)}
                      onCheckedChange={(checked) => {
                        const newFormats = checked
                          ? [...scanConfig.enabledFormats, format]
                          : scanConfig.enabledFormats.filter(f => f !== format);
                        updateScanConfig({ enabledFormats: newFormats });
                      }}
                    />
                    <Label className="text-sm">{formatBarcodeType(format)}</Label>
                  </div>
                ))}
              </div>
            </div>

            <Separator />

            {/* Configuración de confianza */}
            <div>
              <Label className="text-base font-semibold">Nivel de Confianza</Label>
              <p className="text-sm text-gray-600 mb-3">
                Ajuste la sensibilidad de detección (0.1 = muy sensible, 1.0 = muy estricto)
              </p>
              <div className="space-y-2">
                <div className="flex justify-between text-sm">
                  <span>Sensible</span>
                  <span>Estricto</span>
                </div>
                <Label htmlFor="confidence-slider" className="sr-only">
                  Nivel de confianza del escáner
                </Label>
                <input
                  id="confidence-slider"
                  type="range"
                  min="0.1"
                  max="1.0"
                  step="0.1"
                  value={scanConfig.confidence}
                  onChange={(e) => updateScanConfig({ confidence: parseFloat(e.target.value) })}
                  className="w-full"
                  aria-label="Ajustar nivel de confianza del escáner"
                />
                <div className="text-center text-sm font-medium">
                  {Math.round(scanConfig.confidence * 100)}%
                </div>
              </div>
            </div>

            <Separator />

            {/* Configuración de cámara */}
            <div>
              <Label className="text-base font-semibold">Resolución de Cámara</Label>
              <Select
                value={`${cameraConfig.resolution.width}x${cameraConfig.resolution.height}`}
                onValueChange={(value) => {
                  const [width, height] = value.split('x').map(Number);
                  updateCameraConfig({ resolution: { width, height } });
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="640x480">640x480 (VGA)</SelectItem>
                  <SelectItem value="1280x720">1280x720 (HD)</SelectItem>
                  <SelectItem value="1920x1080">1920x1080 (Full HD)</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex justify-between gap-2 pt-4">
              <Button
                variant="outline"
                onClick={resetConfigurations}
                className="flex items-center gap-2"
              >
                <RotateCcw className="h-4 w-4" />
                Restablecer
              </Button>
              <div className="flex gap-2">
                <Button
                  onClick={saveAllConfigurations}
                  className="flex items-center gap-2"
                >
                  <Save className="h-4 w-4" />
                  Guardar cambios
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setIsConfigDialogOpen(false)}
                >
                  Cerrar
                </Button>
              </div>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog de estadísticas */}
      <Dialog open={isStatsDialogOpen} onOpenChange={setIsStatsDialogOpen}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Estadísticas del Escáner</DialogTitle>
            <DialogDescription>
              Métricas de rendimiento y uso del escáner
            </DialogDescription>
          </DialogHeader>
          
          {scannerStats && (
            <div className="space-y-6">
              {/* Métricas generales */}
              <div className="grid grid-cols-2 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-3xl font-bold text-blue-600">
                    {scannerStats.totalScans}
                  </div>
                  <div className="text-sm text-blue-800">Total de Escaneos</div>
                </div>
                
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-3xl font-bold text-green-600">
                    {Math.round(scannerStats.successRate * 100)}%
                  </div>
                  <div className="text-sm text-green-800">Tasa de Éxito</div>
                </div>
              </div>

              {/* Métricas de rendimiento */}
              <div>
                <h4 className="font-semibold mb-3">Rendimiento</h4>
                <div className="grid grid-cols-3 gap-4 text-center">
                  <div>
                    <div className="text-lg font-semibold">
                      {scannerStats.performanceMetrics.averageScanTime}ms
                    </div>
                    <div className="text-xs text-gray-600">Tiempo Promedio</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold text-green-600">
                      {scannerStats.performanceMetrics.fastestScan}ms
                    </div>
                    <div className="text-xs text-gray-600">Más Rápido</div>
                  </div>
                  <div>
                    <div className="text-lg font-semibold text-red-600">
                      {scannerStats.performanceMetrics.slowestScan}ms
                    </div>
                    <div className="text-xs text-gray-600">Más Lento</div>
                  </div>
                </div>
              </div>

              <div className="flex justify-end">
                <Button onClick={() => setIsStatsDialogOpen(false)}>
                  Cerrar
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
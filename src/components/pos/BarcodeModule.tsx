import React, { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Alert, AlertDescription } from '../ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import {
  Keyboard,
  Usb,
  FileText,
  Search,
  AlertTriangle,
  CheckCircle,
  XCircle,
  History,
  Package,
  ShoppingCart,
  TrendingUp,
  Clock,
  BarChart3,
  Save
} from 'lucide-react';

// Importar servicio y tipos
import {
  barcodeProcessingService,
  ScanResult,
  ScanSession,
  Product,
  ScannerStats
} from '../../services/barcodeProcessingService';

interface BarcodeModuleProps {
  mode?: 'sales' | 'reception' | 'inventory' | 'general';
  onProductFound?: (product: Product) => void;
  className?: string;
}

export default function BarcodeModule({ 
  mode = 'general',
  onProductFound,
  className 
}: BarcodeModuleProps) {
  const [activeInputMethod, setActiveInputMethod] = useState<'manual' | 'usb'>('manual');
  const [manualCode, setManualCode] = useState('');
  const [isUSBListenerActive, setIsUSBListenerActive] = useState(false);
  const usbInputRef = useRef<HTMLInputElement>(null);

  const [scanResults, setScanResults] = useState<ScanResult[]>([]);
  const [currentSession, setCurrentSession] = useState<ScanSession | null>(null);
  const [scannerStats, setScannerStats] = useState<ScannerStats>();
  const [lastScanResult, setLastScanResult] = useState<ScanResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'warning';
    message: string;
  } | null>(null);

  useEffect(() => {
    // Inicializar el servicio
    barcodeProcessingService.initialize({
      onScan: handleScanResult,
      onError: (err) => {
        setError(err.message);
        showNotification('error', err.message);
      }
    });

    // Cargar datos iniciales
    setScanResults(barcodeProcessingService.getScanHistory());
    setScannerStats(barcodeProcessingService.getStats());
    setCurrentSession(barcodeProcessingService.getCurrentSession());

    // Configurar listener para USB
    if (activeInputMethod === 'usb') {
      startUSBListener();
    }

    return () => {
      stopUSBListener();
    };
  }, [activeInputMethod]);

  const showNotification = (type: 'success' | 'error' | 'warning', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleScanResult = (result: ScanResult) => {
    setLastScanResult(result);
    setScanResults(prev => [result, ...prev]);
    setScannerStats(barcodeProcessingService.getStats());
    
    if (result.product) {
      showNotification('success', `Producto encontrado: ${result.product.name}`);
      onProductFound?.(result.product);
    } else {
      showNotification('warning', `Código "${result.code}" procesado, pero no se encontró el producto.`);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!manualCode.trim()) {
      showNotification('warning', 'Por favor, ingrese un código de barras.');
      return;
    }
    await barcodeProcessingService.processCode(manualCode.trim(), 'manual');
    setManualCode('');
  };

  const startUSBListener = () => {
    if (usbInputRef.current) {
      usbInputRef.current.focus();
    }
    setIsUSBListenerActive(true);
    showNotification('success', 'Lector USB activado. Escanee un código.');
  };

  const stopUSBListener = () => {
    setIsUSBListenerActive(false);
  };

  const handleUSBInputChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const code = e.target.value.trim();
    if (code) {
      await barcodeProcessingService.processCode(code, 'usb');
      // Limpiar el input para el siguiente escaneo
      if (usbInputRef.current) {
        usbInputRef.current.value = '';
      }
    }
  };

  const renderLastScan = () => {
    if (!lastScanResult) {
      return <p className="text-sm text-gray-500">Esperando el primer escaneo...</p>;
    }

    return (
      <div className={`p-4 rounded-lg ${
        lastScanResult.product ? 'bg-green-50' : 'bg-yellow-50'
      }`}>
        <div className="flex items-start">
          {lastScanResult.product ? (
            <CheckCircle className="w-6 h-6 text-green-600 mr-3" />
          ) : (
            <AlertTriangle className="w-6 h-6 text-yellow-600 mr-3" />
          )}
          <div>
            <p className="font-bold text-lg">{lastScanResult.code}</p>
            {lastScanResult.product ? (
              <>
                <p className="text-green-800 font-semibold">{lastScanResult.product.name}</p>
                <p className="text-sm text-gray-600">Precio: ${lastScanResult.product.price.toFixed(2)} - Stock: {lastScanResult.product.stock}</p>
              </>
            ) : (
              <p className="text-yellow-800">Producto no encontrado en el inventario.</p>
            )}
            <p className="text-xs text-gray-500 mt-1">
              Fuente: {lastScanResult.source} | {new Date(lastScanResult.timestamp).toLocaleTimeString()}
            </p>
          </div>
        </div>
      </div>
    );
  };

  return (
    <Card className={`w-full ${className}`}>
      <CardHeader>
        <CardTitle className="flex items-center">
          <Package className="mr-2" />
          Procesador de Códigos de Barras
        </CardTitle>
        <CardDescription>
          Ingrese códigos de barras manualmente o use un scanner USB.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {notification && (
          <Alert className={`mb-4 ${
            notification.type === 'success' ? 'border-green-500' :
            notification.type === 'error' ? 'border-red-500' : 'border-yellow-500'
          }`}>
            <AlertDescription className="flex items-center">
              {notification.type === 'success' && <CheckCircle className="w-4 h-4 mr-2 text-green-500" />}
              {notification.type === 'error' && <XCircle className="w-4 h-4 mr-2 text-red-500" />}
              {notification.type === 'warning' && <AlertTriangle className="w-4 h-4 mr-2 text-yellow-500" />}
              {notification.message}
            </AlertDescription>
          </Alert>
        )}

        <Tabs value={activeInputMethod} onValueChange={(value) => setActiveInputMethod(value as 'manual' | 'usb')}>
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="manual"><Keyboard className="w-4 h-4 mr-2" />Manual</TabsTrigger>
            <TabsTrigger value="usb"><Usb className="w-4 h-4 mr-2" />Scanner USB</TabsTrigger>
          </TabsList>
          <TabsContent value="manual" className="mt-4">
            <form onSubmit={handleManualSubmit} className="flex items-center gap-2">
              <Input
                type="text"
                placeholder="Ingrese el código de barras"
                value={manualCode}
                onChange={(e) => setManualCode(e.target.value)}
                className="flex-grow"
              />
              <Button type="submit">
                <Search className="w-4 h-4 mr-2" />
                Buscar
              </Button>
            </form>
          </TabsContent>
          <TabsContent value="usb" className="mt-4">
            <div className="text-center p-4 border-dashed border-2 rounded-lg">
              <Usb className="w-8 h-8 mx-auto text-gray-400 mb-2" />
              <p className="font-semibold">El lector USB está {isUSBListenerActive ? 'activo' : 'inactivo'}.</p>
              <p className="text-sm text-gray-500">Haga clic en el campo de abajo y escanee un código.</p>
              <Input
                ref={usbInputRef}
                type="text"
                onChange={handleUSBInputChange}
                onFocus={startUSBListener}
                onBlur={stopUSBListener}
                placeholder="Esperando escaneo USB..."
                className="w-full mt-2"
                aria-label="Entrada de scanner USB"
              />
            </div>
          </TabsContent>
        </Tabs>

        <div className="mt-6">
          <h3 className="font-semibold mb-2">Último Resultado</h3>
          {renderLastScan()}
        </div>

        <Tabs defaultValue="history" className="mt-6">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="history"><History className="w-4 h-4 mr-2" />Historial</TabsTrigger>
            <TabsTrigger value="stats"><BarChart3 className="w-4 h-4 mr-2" />Estadísticas</TabsTrigger>
          </TabsList>
          <TabsContent value="history" className="mt-4">
            <div className="max-h-60 overflow-y-auto pr-2">
              {scanResults.length > 0 ? (
                <ul className="space-y-2">
                  {scanResults.map(result => (
                    <li key={result.id} className={`p-2 rounded-md text-sm ${
                      result.product ? 'bg-gray-50' : 'bg-red-50'
                    }`}>
                      <p className="font-mono font-semibold">{result.code}</p>
                      <p className={result.product ? 'text-green-700' : 'text-red-700'}>
                        {result.product ? result.product.name : 'No encontrado'}
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(result.timestamp).toLocaleString()} - {result.source}
                      </p>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-center text-sm text-gray-500 py-4">No hay historial de escaneos.</p>
              )}
            </div>
          </TabsContent>
          <TabsContent value="stats" className="mt-4">
            {scannerStats && (
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div className="p-3 bg-gray-50 rounded-lg">
                  <p className="font-semibold flex items-center"><ShoppingCart className="w-4 h-4 mr-2" />Escaneos Totales</p>
                  <p className="text-2xl font-bold">{scannerStats.totalScans}</p>
                </div>
                <div className="p-3 bg-green-50 rounded-lg">
                  <p className="font-semibold flex items-center"><CheckCircle className="w-4 h-4 mr-2" />Éxitos</p>
                  <p className="text-2xl font-bold">{scannerStats.successfulScans}</p>
                </div>
                <div className="p-3 bg-red-50 rounded-lg">
                  <p className="font-semibold flex items-center"><XCircle className="w-4 h-4 mr-2" />Fallos</p>
                  <p className="text-2xl font-bold">{scannerStats.failedScans}</p>
                </div>
                <div className="p-3 bg-blue-50 rounded-lg">
                  <p className="font-semibold flex items-center"><TrendingUp className="w-4 h-4 mr-2" />Tasa de Éxito</p>
                  <p className="text-2xl font-bold">{scannerStats.successRate.toFixed(1)}%</p>
                </div>
                <div className="p-3 bg-purple-50 rounded-lg col-span-2">
                  <p className="font-semibold flex items-center"><Clock className="w-4 h-4 mr-2" />Última Sesión</p>
                  <p>Inicio: {currentSession ? new Date(currentSession.startTime).toLocaleString() : 'N/A'}</p>
                  <p>Escaneos: {currentSession ? currentSession.scanCount : 'N/A'}</p>
                </div>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}

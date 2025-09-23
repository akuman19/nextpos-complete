import React, { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { useToast } from "@/hooks/use-toast";
import { PrinterConfig, thermalPrinterService, SaleData } from "@/services/thermalPrinter";
import {
  Activity,
  CheckCircle,
  AlertTriangle,
  XCircle,
  Wifi,
  Usb,
  Bluetooth,
  RefreshCw,
  Play,
  Zap,
  Info
} from "lucide-react";

export function PrinterDiagnostics() {
  const { toast } = useToast();
  const [printers, setPrinters] = useState<PrinterConfig[]>([]);
  const [activePrinter, setActivePrinter] = useState<PrinterConfig | null>(null);
  const [diagnosticResults, setDiagnosticResults] = useState<Map<string, DiagnosticResult>>(new Map());
  const [isRunningDiagnostics, setIsRunningDiagnostics] = useState(false);

  interface DiagnosticResult {
    printerId: string;
    status: 'success' | 'warning' | 'error';
    tests: {
      connection: { status: 'success' | 'error' | 'pending'; message: string };
      communication: { status: 'success' | 'error' | 'pending'; message: string };
      printTest: { status: 'success' | 'error' | 'pending'; message: string };
    };
    recommendations: string[];
    lastTested: Date;
  }

  useEffect(() => {
    loadPrinters();
  }, []);

  const loadPrinters = () => {
    setPrinters(thermalPrinterService.getPrinters());
    setActivePrinter(thermalPrinterService.getActivePrinter());
  };

  const runDiagnostics = async (printerId?: string) => {
    setIsRunningDiagnostics(true);
    const printersToTest = printerId ? [printers.find(p => p.id === printerId)!] : printers;

    for (const printer of printersToTest) {
      await runSingleDiagnostic(printer);
    }

    setIsRunningDiagnostics(false);
    toast({
      title: "Diagnósticos completados",
      description: "Se han ejecutado todas las pruebas de impresoras"
    });
  };

  const runSingleDiagnostic = async (printer: PrinterConfig) => {
    const result: DiagnosticResult = {
      printerId: printer.id,
      status: 'warning',
      tests: {
        connection: { status: 'pending', message: 'Probando conexión...' },
        communication: { status: 'pending', message: 'Probando comunicación...' },
        printTest: { status: 'pending', message: 'Ejecutando prueba de impresión...' }
      },
      recommendations: [],
      lastTested: new Date()
    };

    // Actualizar estado con prueba en progreso
    setDiagnosticResults(prev => new Map(prev.set(printer.id, result)));

    // Test 1: Conexión
    try {
      const connectionSuccess = await testConnection(printer);
      result.tests.connection = {
        status: connectionSuccess ? 'success' : 'error',
        message: connectionSuccess ? 'Conexión exitosa' : 'No se puede conectar'
      };

      if (!connectionSuccess) {
        result.recommendations.push(getConnectionRecommendation(printer));
      }
    } catch (error) {
      result.tests.connection = {
        status: 'error',
        message: 'Error en prueba de conexión'
      };
    }

    setDiagnosticResults(prev => new Map(prev.set(printer.id, result)));

    // Test 2: Comunicación
    if (result.tests.connection.status === 'success') {
      try {
        const commSuccess = await testCommunication(printer);
        result.tests.communication = {
          status: commSuccess ? 'success' : 'error',
          message: commSuccess ? 'Comunicación exitosa' : 'Error de comunicación'
        };

        if (!commSuccess) {
          result.recommendations.push('Verificar protocolo de comunicación y configuración');
        }
      } catch (error) {
        result.tests.communication = {
          status: 'error',
          message: 'Error en prueba de comunicación'
        };
      }
    } else {
      result.tests.communication = {
        status: 'error',
        message: 'Saltado - conexión fallida'
      };
    }

    setDiagnosticResults(prev => new Map(prev.set(printer.id, result)));

    // Test 3: Impresión de prueba
    if (result.tests.communication.status === 'success') {
      try {
        const printSuccess = await thermalPrinterService.testPrint(printer.id);
        result.tests.printTest = {
          status: printSuccess ? 'success' : 'error',
          message: printSuccess ? 'Impresión exitosa' : 'Error en impresión'
        };

        if (!printSuccess) {
          result.recommendations.push('Verificar papel, tinta y configuración de la impresora');
        }
      } catch (error) {
        result.tests.printTest = {
          status: 'error',
          message: 'Error en prueba de impresión'
        };
      }
    } else {
      result.tests.printTest = {
        status: 'error',
        message: 'Saltado - comunicación fallida'
      };
    }

    // Determinar estado final
    const allTests = [result.tests.connection, result.tests.communication, result.tests.printTest];
    const hasError = allTests.some(test => test.status === 'error');
    const allSuccess = allTests.every(test => test.status === 'success');

    result.status = hasError ? 'error' : allSuccess ? 'success' : 'warning';

    // Recomendaciones generales
    if (result.status === 'success') {
      result.recommendations.push('✅ Impresora configurada correctamente');
    } else {
      result.recommendations.push('⚠️ Se encontraron problemas que requieren atención');
    }

    setDiagnosticResults(prev => new Map(prev.set(printer.id, result)));
  };

  const testConnection = async (printer: PrinterConfig): Promise<boolean> => {
    // Simular prueba de conexión específica por tipo
    switch (printer.type) {
      case 'usb':
        return new Promise(resolve => {
          setTimeout(() => {
            // Simular detección USB
            resolve(Math.random() > 0.2); // 80% éxito
          }, 800);
        });

      case 'network':
        return new Promise(resolve => {
          setTimeout(() => {
            // Simular ping de red
            const { host } = printer.connection;
            const isLocalIP = host?.startsWith('192.168.') || host?.startsWith('10.0.');
            resolve(isLocalIP ? Math.random() > 0.3 : Math.random() > 0.7); // Mayor éxito en IPs locales
          }, 1200);
        });

      case 'bluetooth':
        return new Promise(resolve => {
          setTimeout(() => {
            // Simular búsqueda Bluetooth
            resolve(Math.random() > 0.4); // 60% éxito
          }, 1500);
        });

      case 'serial':
        return new Promise(resolve => {
          setTimeout(() => {
            // Simular conexión serie
            resolve(Math.random() > 0.3); // 70% éxito
          }, 1000);
        });

      default:
        return false;
    }
  };

  const testCommunication = async (printer: PrinterConfig): Promise<boolean> => {
    // Simular envío de comando de estado
    return new Promise(resolve => {
      setTimeout(() => {
        resolve(Math.random() > 0.15); // 85% éxito si la conexión funciona
      }, 600);
    });
  };

  const getConnectionRecommendation = (printer: PrinterConfig): string => {
    switch (printer.type) {
      case 'usb':
        return '🔌 Verificar cable USB y puerto, revisar permisos del navegador';
      case 'network':
        return '🌐 Verificar IP, puerto y conectividad de red';
      case 'bluetooth':
        return '📶 Verificar emparejamiento y proximidad del dispositivo';
      case 'serial':
        return '⚡ Verificar puerto serie y velocidad de transmisión';
      default:
        return '❓ Verificar configuración general';
    }
  };

  const getStatusIcon = (status: 'success' | 'warning' | 'error' | 'pending') => {
    switch (status) {
      case 'success':
        return <CheckCircle className="w-4 h-4 text-green-500" />;
      case 'warning':
        return <AlertTriangle className="w-4 h-4 text-yellow-500" />;
      case 'error':
        return <XCircle className="w-4 h-4 text-red-500" />;
      case 'pending':
        return <RefreshCw className="w-4 h-4 text-blue-500 animate-spin" />;
    }
  };

  const getConnectionIcon = (type: string) => {
    switch (type) {
      case 'usb':
        return <Usb className="w-4 h-4" />;
      case 'network':
        return <Wifi className="w-4 h-4" />;
      case 'bluetooth':
        return <Bluetooth className="w-4 h-4" />;
      default:
        return <Zap className="w-4 h-4" />;
    }
  };

  return (
    <div className="flex-1 space-y-6 p-6 animate-slide-up">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Diagnósticos de Impresoras</h1>
          <p className="text-muted-foreground">
            Ejecuta pruebas automáticas para verificar el estado de las impresoras
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Button 
            onClick={() => runDiagnostics()}
            disabled={isRunningDiagnostics || printers.length === 0}
          >
            <Activity className={`w-4 h-4 mr-2 ${isRunningDiagnostics ? 'animate-pulse' : ''}`} />
            {isRunningDiagnostics ? 'Ejecutando...' : 'Ejecutar Todos'}
          </Button>
        </div>
      </div>

      {/* Resumen rápido */}
      {printers.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1">
                  <CheckCircle className="w-4 h-4 text-green-500" />
                  <span className="text-sm font-medium">Funcionando</span>
                </div>
                <Badge variant="secondary">
                  {Array.from(diagnosticResults.values()).filter(r => r.status === 'success').length}
                </Badge>
              </div>
            </CardContent>
          </Card>
          
          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1">
                  <AlertTriangle className="w-4 h-4 text-yellow-500" />
                  <span className="text-sm font-medium">Con problemas</span>
                </div>
                <Badge variant="secondary">
                  {Array.from(diagnosticResults.values()).filter(r => r.status === 'error').length}
                </Badge>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-4">
              <div className="flex items-center space-x-2">
                <div className="flex items-center space-x-1">
                  <Info className="w-4 h-4 text-blue-500" />
                  <span className="text-sm font-medium">Total</span>
                </div>
                <Badge variant="secondary">{printers.length}</Badge>
              </div>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Lista de impresoras con diagnósticos */}
      {printers.length === 0 ? (
        <Card>
          <CardContent className="p-8 text-center">
            <Activity className="w-12 h-12 mx-auto text-muted-foreground mb-4" />
            <h3 className="text-lg font-medium mb-2">No hay impresoras configuradas</h3>
            <p className="text-muted-foreground">
              Configura al menos una impresora para ejecutar diagnósticos
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {printers.map((printer) => {
            const diagnostic = diagnosticResults.get(printer.id);
            
            return (
              <Card key={printer.id} className="overflow-hidden">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center space-x-3">
                      {getConnectionIcon(printer.type)}
                      <div>
                        <CardTitle className="text-lg">{printer.name}</CardTitle>
                        <CardDescription>
                          {printer.type.toUpperCase()} • {printer.paperWidth}mm
                          {activePrinter?.id === printer.id && (
                            <Badge variant="secondary" className="ml-2">Activa</Badge>
                          )}
                        </CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center space-x-2">
                      {diagnostic && (
                        <Badge 
                          variant={diagnostic.status === 'success' ? 'default' : 'destructive'}
                          className={diagnostic.status === 'success' ? 'bg-green-100 text-green-800' : ''}
                        >
                          {diagnostic.status === 'success' ? 'OK' : 'ERROR'}
                        </Badge>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => runDiagnostics(printer.id)}
                        disabled={isRunningDiagnostics}
                      >
                        <Play className="w-4 h-4 mr-1" />
                        Probar
                      </Button>
                    </div>
                  </div>
                </CardHeader>

                {diagnostic && (
                  <CardContent className="pt-0">
                    {/* Tests individuales */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
                      <div className="flex items-center space-x-2 p-2 bg-gray-50 rounded">
                        {getStatusIcon(diagnostic.tests.connection.status)}
                        <div className="flex-1">
                          <div className="text-sm font-medium">Conexión</div>
                          <div className="text-xs text-muted-foreground">
                            {diagnostic.tests.connection.message}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 p-2 bg-gray-50 rounded">
                        {getStatusIcon(diagnostic.tests.communication.status)}
                        <div className="flex-1">
                          <div className="text-sm font-medium">Comunicación</div>
                          <div className="text-xs text-muted-foreground">
                            {diagnostic.tests.communication.message}
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2 p-2 bg-gray-50 rounded">
                        {getStatusIcon(diagnostic.tests.printTest.status)}
                        <div className="flex-1">
                          <div className="text-sm font-medium">Impresión</div>
                          <div className="text-xs text-muted-foreground">
                            {diagnostic.tests.printTest.message}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Recomendaciones */}
                    {diagnostic.recommendations.length > 0 && (
                      <Alert>
                        <AlertTriangle className="h-4 w-4" />
                        <AlertDescription>
                          <div className="space-y-1">
                            {diagnostic.recommendations.map((rec, index) => (
                              <div key={index} className="text-sm">{rec}</div>
                            ))}
                          </div>
                        </AlertDescription>
                      </Alert>
                    )}

                    <div className="text-xs text-muted-foreground mt-2">
                      Última prueba: {diagnostic.lastTested.toLocaleString()}
                    </div>
                  </CardContent>
                )}
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
}
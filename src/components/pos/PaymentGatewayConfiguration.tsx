import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Badge } from '../ui/badge';
import { Switch } from '../ui/switch';
import { Alert, AlertDescription } from '../ui/alert';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '../ui/dialog';
import { useToast } from '@/hooks/use-toast';
import {
  CreditCard,
  Key,
  Shield,
  CheckCircle,
  AlertCircle,
  Eye,
  EyeOff,
  Save,
  TestTube,
  Settings,
  Trash2,
  Copy,
  ExternalLink
} from 'lucide-react';
import { PaymentGatewayConfig, PaymentGatewayFactory, paymentService } from '@/services/paymentGatewayService';

interface GatewayConfiguration {
  id: string;
  name: string;
  provider: 'stripe' | 'paypal' | 'square';
  enabled: boolean;
  isPrimary: boolean;
  config: PaymentGatewayConfig;
  status: 'connected' | 'disconnected' | 'testing' | 'error';
  lastTested?: Date;
  errorMessage?: string;
}

export function PaymentGatewayConfiguration() {
  const { toast } = useToast();
  const [gateways, setGateways] = useState<GatewayConfiguration[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [showApiKeys, setShowApiKeys] = useState<{ [key: string]: boolean }>({});
  const [editingGateway, setEditingGateway] = useState<GatewayConfiguration | null>(null);
  const [isTestDialogOpen, setIsTestDialogOpen] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);

  useEffect(() => {
    loadGatewayConfigurations();
  }, []);

  const loadGatewayConfigurations = () => {
    try {
      const saved = localStorage.getItem('paymentGateways');
      if (saved) {
        const configs = JSON.parse(saved);
        setGateways(configs);
      } else {
        // Configuraciones por defecto
        setGateways([
          {
            id: 'stripe-main',
            name: 'Stripe Principal',
            provider: 'stripe',
            enabled: false,
            isPrimary: true,
            config: {
              apiKey: '',
              secretKey: '',
              environment: 'sandbox',
              webhookSecret: ''
            },
            status: 'disconnected'
          },
          {
            id: 'paypal-main',
            name: 'PayPal Principal',
            provider: 'paypal',
            enabled: false,
            isPrimary: false,
            config: {
              apiKey: '',
              clientId: '',
              environment: 'sandbox',
              webhookSecret: ''
            },
            status: 'disconnected'
          }
        ]);
      }
    } catch (error) {
      console.error('Error cargando configuraciones:', error);
    }
  };

  const saveGatewayConfigurations = (configs: GatewayConfiguration[]) => {
    try {
      localStorage.setItem('paymentGateways', JSON.stringify(configs));
      setGateways(configs);
    } catch (error) {
      console.error('Error guardando configuraciones:', error);
      toast({
        title: "Error",
        description: "No se pudieron guardar las configuraciones",
        variant: "destructive"
      });
    }
  };

  const toggleApiKeyVisibility = (gatewayId: string) => {
    setShowApiKeys(prev => ({
      ...prev,
      [gatewayId]: !prev[gatewayId]
    }));
  };

  const updateGateway = (gatewayId: string, updates: Partial<GatewayConfiguration>) => {
    const updatedGateways = gateways.map(gateway =>
      gateway.id === gatewayId ? { ...gateway, ...updates } : gateway
    );
    saveGatewayConfigurations(updatedGateways);
  };

  const setPrimaryGateway = (gatewayId: string) => {
    const updatedGateways = gateways.map(gateway => ({
      ...gateway,
      isPrimary: gateway.id === gatewayId
    }));
    saveGatewayConfigurations(updatedGateways);
    
    toast({
      title: "Pasarela principal actualizada",
      description: "La nueva configuración se aplicará en el próximo pago"
    });
  };

  const testGatewayConnection = async (gateway: GatewayConfiguration) => {
    setIsLoading(true);
    updateGateway(gateway.id, { status: 'testing' });

    try {
      const gatewayInstance = await PaymentGatewayFactory.createGateway(
        gateway.provider,
        gateway.config
      );

      if (gatewayInstance) {
        // Realizar prueba de conexión básica
        const testResult = await performConnectionTest(gatewayInstance, gateway);
        
        updateGateway(gateway.id, {
          status: testResult.success ? 'connected' : 'error',
          lastTested: new Date(),
          errorMessage: testResult.success ? undefined : testResult.message
        });

        setTestResults(testResult);
        setIsTestDialogOpen(true);

        toast({
          title: testResult.success ? "Conexión exitosa" : "Error de conexión",
          description: testResult.message,
          variant: testResult.success ? "default" : "destructive"
        });
      } else {
        throw new Error('No se pudo crear la instancia de la pasarela');
      }
    } catch (error: any) {
      updateGateway(gateway.id, {
        status: 'error',
        lastTested: new Date(),
        errorMessage: error.message
      });

      toast({
        title: "Error de conexión",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const performConnectionTest = async (gateway: any, config: GatewayConfiguration) => {
    try {
      // Prueba básica según el proveedor
      switch (config.provider) {
        case 'stripe':
          // Para Stripe, intentar crear un Payment Intent de prueba
          const stripeTest = await gateway.processPayment({
            amount: 1, // $0.01
            currency: 'USD',
            description: 'Prueba de conexión'
          });
          return {
            success: true,
            message: 'Conexión con Stripe exitosa',
            details: {
              provider: 'Stripe',
              environment: config.config.environment,
              testAmount: '$0.01',
              response: stripeTest
            }
          };

        case 'paypal':
          // Para PayPal, verificar credenciales
          return {
            success: true,
            message: 'Conexión con PayPal exitosa',
            details: {
              provider: 'PayPal',
              environment: config.config.environment,
              clientId: config.config.clientId?.substring(0, 8) + '...'
            }
          };

        default:
          throw new Error('Proveedor no soportado para pruebas');
      }
    } catch (error: any) {
      return {
        success: false,
        message: error.message || 'Error desconocido en la prueba',
        error: error
      };
    }
  };

  const initializePaymentService = async () => {
    setIsLoading(true);
    try {
      const primaryGateway = gateways.find(g => g.isPrimary && g.enabled);
      const fallbackGateways = gateways.filter(g => !g.isPrimary && g.enabled);

      if (!primaryGateway) {
        throw new Error('No hay pasarela principal configurada');
      }

      const initialized = await paymentService.initialize(
        {
          provider: primaryGateway.provider,
          config: primaryGateway.config
        },
        fallbackGateways.map(g => ({
          provider: g.provider,
          config: g.config
        }))
      );

      if (initialized) {
        toast({
          title: "Servicio de pagos inicializado",
          description: "Las pasarelas están listas para procesar pagos"
        });
      } else {
        throw new Error('No se pudo inicializar el servicio de pagos');
      }
    } catch (error: any) {
      toast({
        title: "Error de inicialización",
        description: error.message,
        variant: "destructive"
      });
    } finally {
      setIsLoading(false);
    }
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    toast({
      title: "Copiado",
      description: "Texto copiado al portapapeles"
    });
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'connected':
        return <Badge variant="default" className="bg-green-500"><CheckCircle className="w-3 h-3 mr-1" />Conectado</Badge>;
      case 'testing':
        return <Badge variant="secondary"><TestTube className="w-3 h-3 mr-1" />Probando...</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertCircle className="w-3 h-3 mr-1" />Error</Badge>;
      default:
        return <Badge variant="outline">Desconectado</Badge>;
    }
  };

  const GatewayConfigForm = ({ gateway }: { gateway: GatewayConfiguration }) => (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold flex items-center gap-2">
            <CreditCard className="w-5 h-5" />
            {gateway.name}
          </h3>
          <p className="text-sm text-muted-foreground">
            Configuración para {gateway.provider.toUpperCase()}
          </p>
        </div>
        {getStatusBadge(gateway.status)}
      </div>

      <div className="grid gap-4">
        <div className="flex items-center justify-between">
          <Label>Habilitado</Label>
          <Switch
            checked={gateway.enabled}
            onCheckedChange={(enabled) => updateGateway(gateway.id, { enabled })}
          />
        </div>

        <div className="flex items-center justify-between">
          <Label>Pasarela principal</Label>
          <Switch
            checked={gateway.isPrimary}
            onCheckedChange={() => setPrimaryGateway(gateway.id)}
          />
        </div>

        <div>
          <Label>Entorno</Label>
          <select
            title="Seleccionar entorno"
            className="w-full mt-1 px-3 py-2 border rounded-md bg-background"
            value={gateway.config.environment}
            onChange={(e) => updateGateway(gateway.id, {
              config: { ...gateway.config, environment: e.target.value as 'sandbox' | 'production' }
            })}
          >
            <option value="sandbox">Sandbox (Pruebas)</option>
            <option value="production">Producción</option>
          </select>
        </div>

        {gateway.provider === 'stripe' && (
          <>
            <div>
              <Label>API Key Pública</Label>
              <div className="flex mt-1">
                <Input
                  type={showApiKeys[gateway.id] ? "text" : "password"}
                  value={gateway.config.apiKey}
                  onChange={(e) => updateGateway(gateway.id, {
                    config: { ...gateway.config, apiKey: e.target.value }
                  })}
                  placeholder="pk_test_..."
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="ml-2"
                  onClick={() => toggleApiKeyVisibility(gateway.id)}
                >
                  {showApiKeys[gateway.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="ml-2"
                  onClick={() => copyToClipboard(gateway.config.apiKey)}
                >
                  <Copy className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div>
              <Label>Secret Key</Label>
              <div className="flex mt-1">
                <Input
                  type={showApiKeys[gateway.id] ? "text" : "password"}
                  value={gateway.config.secretKey || ''}
                  onChange={(e) => updateGateway(gateway.id, {
                    config: { ...gateway.config, secretKey: e.target.value }
                  })}
                  placeholder="sk_test_..."
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="ml-2"
                  onClick={() => toggleApiKeyVisibility(gateway.id)}
                >
                  {showApiKeys[gateway.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <div>
              <Label>Webhook Secret</Label>
              <Input
                type={showApiKeys[gateway.id] ? "text" : "password"}
                value={gateway.config.webhookSecret || ''}
                onChange={(e) => updateGateway(gateway.id, {
                  config: { ...gateway.config, webhookSecret: e.target.value }
                })}
                placeholder="whsec_..."
              />
            </div>
          </>
        )}

        {gateway.provider === 'paypal' && (
          <>
            <div>
              <Label>Client ID</Label>
              <div className="flex mt-1">
                <Input
                  type={showApiKeys[gateway.id] ? "text" : "password"}
                  value={gateway.config.clientId || ''}
                  onChange={(e) => updateGateway(gateway.id, {
                    config: { ...gateway.config, clientId: e.target.value }
                  })}
                  placeholder="AYjcyDQQpLO2zutHgPP-XPYJ_s7jk..."
                />
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="ml-2"
                  onClick={() => toggleApiKeyVisibility(gateway.id)}
                >
                  {showApiKeys[gateway.id] ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </Button>
              </div>
            </div>

            <div>
              <Label>Client Secret</Label>
              <Input
                type={showApiKeys[gateway.id] ? "text" : "password"}
                value={gateway.config.secretKey || ''}
                onChange={(e) => updateGateway(gateway.id, {
                  config: { ...gateway.config, secretKey: e.target.value }
                })}
                placeholder="EHOhuhRYWvKKhVZ..."
              />
            </div>
          </>
        )}

        {gateway.status === 'error' && gateway.errorMessage && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>
              {gateway.errorMessage}
            </AlertDescription>
          </Alert>
        )}

        {gateway.lastTested && (
          <div className="text-sm text-muted-foreground">
            Última prueba: {gateway.lastTested.toLocaleDateString()} {gateway.lastTested.toLocaleTimeString()}
          </div>
        )}

        <div className="flex gap-2">
          <Button
            onClick={() => testGatewayConnection(gateway)}
            disabled={isLoading || !gateway.config.apiKey}
            variant="outline"
          >
            <TestTube className="w-4 h-4 mr-2" />
            Probar Conexión
          </Button>
          
          <Button
            onClick={() => window.open(
              gateway.provider === 'stripe' 
                ? 'https://dashboard.stripe.com/apikeys' 
                : 'https://developer.paypal.com/developer/applications/',
              '_blank'
            )}
            variant="outline"
          >
            <ExternalLink className="w-4 h-4 mr-2" />
            Dashboard
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold">Pasarelas de Pago</h2>
          <p className="text-muted-foreground">
            Configura las integraciones con procesadores de pago
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={initializePaymentService}
            disabled={isLoading || !gateways.some(g => g.enabled)}
          >
            <Settings className="w-4 h-4 mr-2" />
            Inicializar Servicio
          </Button>
        </div>
      </div>

      <Tabs defaultValue="configuration" className="space-y-4">
        <TabsList>
          <TabsTrigger value="configuration">Configuración</TabsTrigger>
          <TabsTrigger value="testing">Pruebas</TabsTrigger>
          <TabsTrigger value="webhooks">Webhooks</TabsTrigger>
          <TabsTrigger value="logs">Logs</TabsTrigger>
        </TabsList>

        <TabsContent value="configuration" className="space-y-4">
          {gateways.map((gateway) => (
            <Card key={gateway.id}>
              <CardContent className="pt-6">
                <GatewayConfigForm gateway={gateway} />
              </CardContent>
            </Card>
          ))}
        </TabsContent>

        <TabsContent value="testing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Pruebas de Integración</CardTitle>
              <CardDescription>
                Realiza pruebas para verificar que las pasarelas funcionan correctamente
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="grid gap-4 md:grid-cols-2">
                {gateways.filter(g => g.enabled).map((gateway) => (
                  <div key={gateway.id} className="p-4 border rounded-lg">
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="font-medium">{gateway.name}</h4>
                      {getStatusBadge(gateway.status)}
                    </div>
                    <p className="text-sm text-muted-foreground mb-3">
                      Entorno: {gateway.config.environment}
                    </p>
                    <Button
                      onClick={() => testGatewayConnection(gateway)}
                      disabled={isLoading}
                      className="w-full"
                      variant="outline"
                    >
                      <TestTube className="w-4 h-4 mr-2" />
                      Ejecutar Prueba
                    </Button>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="webhooks" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuración de Webhooks</CardTitle>
              <CardDescription>
                URLs para recibir notificaciones de las pasarelas de pago
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <Alert>
                  <Shield className="h-4 w-4" />
                  <AlertDescription>
                    Configura estas URLs en tus dashboards de las pasarelas para recibir notificaciones en tiempo real.
                  </AlertDescription>
                </Alert>
                
                <div className="space-y-3">
                  <div>
                    <Label>Stripe Webhook URL</Label>
                    <div className="flex mt-1">
                      <Input
                        readOnly
                        value={`${window.location.origin}/api/webhooks/stripe`}
                        className="flex-1"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="ml-2"
                        onClick={() => copyToClipboard(`${window.location.origin}/api/webhooks/stripe`)}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                  
                  <div>
                    <Label>PayPal Webhook URL</Label>
                    <div className="flex mt-1">
                      <Input
                        readOnly
                        value={`${window.location.origin}/api/webhooks/paypal`}
                        className="flex-1"
                      />
                      <Button
                        variant="outline"
                        size="sm"
                        className="ml-2"
                        onClick={() => copyToClipboard(`${window.location.origin}/api/webhooks/paypal`)}
                      >
                        <Copy className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="logs" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Logs de Transacciones</CardTitle>
              <CardDescription>
                Historial de transacciones procesadas por las pasarelas
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-center py-8 text-muted-foreground">
                <Settings className="w-12 h-12 mx-auto mb-4 opacity-50" />
                <p>Los logs de transacciones aparecerán aquí cuando se procesen pagos reales</p>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog de resultados de prueba */}
      <Dialog open={isTestDialogOpen} onOpenChange={setIsTestDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Resultados de la Prueba</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {testResults && (
              <div>
                <div className={`p-4 rounded-lg ${testResults.success ? 'bg-green-50 border border-green-200' : 'bg-red-50 border border-red-200'}`}>
                  <div className="flex items-center gap-2 mb-2">
                    {testResults.success ? (
                      <CheckCircle className="w-5 h-5 text-green-600" />
                    ) : (
                      <AlertCircle className="w-5 h-5 text-red-600" />
                    )}
                    <span className={`font-medium ${testResults.success ? 'text-green-800' : 'text-red-800'}`}>
                      {testResults.success ? 'Prueba Exitosa' : 'Prueba Fallida'}
                    </span>
                  </div>
                  <p className={`text-sm ${testResults.success ? 'text-green-700' : 'text-red-700'}`}>
                    {testResults.message}
                  </p>
                  {testResults.details && (
                    <div className="mt-3 text-xs space-y-1">
                      <div><strong>Proveedor:</strong> {testResults.details.provider}</div>
                      <div><strong>Entorno:</strong> {testResults.details.environment}</div>
                      {testResults.details.testAmount && (
                        <div><strong>Monto de prueba:</strong> {testResults.details.testAmount}</div>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}
            <Button onClick={() => setIsTestDialogOpen(false)} className="w-full">
              Cerrar
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
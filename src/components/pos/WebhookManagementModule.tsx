import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Alert, AlertDescription } from '@/components/ui/alert';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Bell, Check, X, AlertTriangle, Info, Trash2, Eye, Settings, TestTube, Globe } from 'lucide-react';
import { webhookHandler, WebhookHandlerConfig, useWebhookNotifications } from '@/services/webhookHandler';

interface WebhookNotification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  message: string;
  timestamp: string;
}

export default function WebhookManagementModule() {
  const [config, setConfig] = useState<WebhookHandlerConfig>({});
  const [isConfigValid, setIsConfigValid] = useState(false);
  const [validationErrors, setValidationErrors] = useState<string[]>([]);
  const [webhookStats, setWebhookStats] = useState({
    totalCallbacks: 0,
    activeCallbacks: [] as string[],
    lastActivity: undefined as Date | undefined
  });
  const [testPayload, setTestPayload] = useState('');
  const [testSignature, setTestSignature] = useState('');
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [isProcessingTest, setIsProcessingTest] = useState(false);
  
  // Hook personalizado para notificaciones
  const notifications = useWebhookNotifications();

  useEffect(() => {
    // Cargar configuración existente
    loadWebhookConfig();
    updateStats();
    
    // Actualizar estadísticas cada 30 segundos
    const interval = setInterval(updateStats, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    // Validar configuración cuando cambie
    const validation = webhookHandler.validateConfiguration();
    setIsConfigValid(validation.isValid);
    setValidationErrors(validation.errors);
    
    // Actualizar handler con nueva configuración
    webhookHandler.updateConfig(config);
  }, [config]);

  const loadWebhookConfig = () => {
    try {
      const stored = localStorage.getItem('pos_webhook_config');
      if (stored) {
        const loadedConfig = JSON.parse(stored);
        setConfig(loadedConfig);
      }
    } catch (error) {
      console.error('Error loading webhook config:', error);
    }
  };

  const saveWebhookConfig = () => {
    try {
      localStorage.setItem('pos_webhook_config', JSON.stringify(config));
      alert('Configuración de webhooks guardada exitosamente');
    } catch (error) {
      console.error('Error saving webhook config:', error);
      alert('Error al guardar la configuración');
    }
  };

  const updateStats = () => {
    const stats = webhookHandler.getWebhookStats();
    setWebhookStats(stats);
  };

  const testStripeWebhook = async () => {
    if (!testPayload || !testSignature) {
      alert('Por favor, proporciona tanto el payload como la firma');
      return;
    }

    setIsProcessingTest(true);
    try {
      const result = await webhookHandler.handleStripeWebhook(testPayload, testSignature);
      setTestResult(result);
    } catch (error) {
      setTestResult({
        success: false,
        message: error instanceof Error ? error.message : 'Error desconocido'
      });
    } finally {
      setIsProcessingTest(false);
    }
  };

  const testPayPalWebhook = async () => {
    if (!testPayload) {
      alert('Por favor, proporciona el payload de PayPal');
      return;
    }

    setIsProcessingTest(true);
    try {
      const result = await webhookHandler.handlePayPalWebhook(testPayload, {});
      setTestResult(result);
    } catch (error) {
      setTestResult({
        success: false,
        message: error instanceof Error ? error.message : 'Error desconocido'
      });
    } finally {
      setIsProcessingTest(false);
    }
  };

  const clearNotifications = () => {
    localStorage.removeItem('pos_webhook_notifications');
    window.location.reload(); // Recarga para limpiar el estado
  };

  const getNotificationIcon = (type: string) => {
    switch (type) {
      case 'success': return <Check className="h-4 w-4 text-green-500" />;
      case 'error': return <X className="h-4 w-4 text-red-500" />;
      case 'warning': return <AlertTriangle className="h-4 w-4 text-yellow-500" />;
      case 'info': return <Info className="h-4 w-4 text-blue-500" />;
      default: return <Bell className="h-4 w-4" />;
    }
  };

  const getNotificationColor = (type: string) => {
    switch (type) {
      case 'success': return 'text-green-700 bg-green-50 border-green-200';
      case 'error': return 'text-red-700 bg-red-50 border-red-200';
      case 'warning': return 'text-yellow-700 bg-yellow-50 border-yellow-200';
      case 'info': return 'text-blue-700 bg-blue-50 border-blue-200';
      default: return 'text-gray-700 bg-gray-50 border-gray-200';
    }
  };

  const generateSamplePayloads = () => {
    const stripePayload = {
      id: "evt_test_webhook",
      object: "event",
      api_version: "2020-08-27",
      created: 1677649934,
      data: {
        object: {
          id: "pi_test_payment",
          object: "payment_intent",
          amount: 2000,
          currency: "usd",
          status: "succeeded",
          payment_method_types: ["card"],
          description: "Test payment",
          metadata: {
            order_id: "order_123"
          }
        }
      },
      livemode: false,
      pending_webhooks: 1,
      request: {
        id: "req_test",
        idempotency_key: null
      },
      type: "payment_intent.succeeded"
    };

    const paypalPayload = {
      id: "WH-2WR32451HC0233532-67976317FL4543714",
      event_version: "1.0",
      create_time: "2018-19-12T22:20:32.000Z",
      resource_type: "capture",
      event_type: "PAYMENT.CAPTURE.COMPLETED",
      summary: "Payment completed for $ 10.00 USD",
      resource: {
        id: "WH-2WR32451HC0233532-67976317FL4543714",
        amount: {
          currency_code: "USD",
          value: "10.00"
        },
        final_capture: true,
        seller_protection: {
          status: "ELIGIBLE",
          dispute_categories: [
            "ITEM_NOT_RECEIVED",
            "UNAUTHORIZED_TRANSACTION"
          ]
        },
        seller_receivable_breakdown: {
          gross_amount: {
            currency_code: "USD",
            value: "10.00"
          },
          paypal_fee: {
            currency_code: "USD",
            value: "0.39"
          },
          net_amount: {
            currency_code: "USD",
            value: "9.61"
          }
        },
        status: "COMPLETED",
        create_time: "2018-12-19T22:20:32Z",
        update_time: "2018-12-19T22:20:32Z"
      }
    };

    return { stripePayload, paypalPayload };
  };

  const samplePayloads = generateSamplePayloads();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-3xl font-bold tracking-tight">Gestión de Webhooks</h2>
          <p className="text-muted-foreground">
            Configura y monitorea webhooks para pagos en tiempo real
          </p>
        </div>
        <div className="flex items-center space-x-2">
          <Badge variant={isConfigValid ? "default" : "destructive"} className="flex items-center gap-1">
            {isConfigValid ? <Check className="h-3 w-3" /> : <X className="h-3 w-3" />}
            {isConfigValid ? "Configurado" : "Configuración Requerida"}
          </Badge>
        </div>
      </div>

      <Tabs defaultValue="config" className="w-full">
        <TabsList className="grid w-full grid-cols-4">
          <TabsTrigger value="config" className="flex items-center gap-2">
            <Settings className="h-4 w-4" />
            Configuración
          </TabsTrigger>
          <TabsTrigger value="notifications" className="flex items-center gap-2">
            <Bell className="h-4 w-4" />
            Notificaciones ({notifications.length})
          </TabsTrigger>
          <TabsTrigger value="testing" className="flex items-center gap-2">
            <TestTube className="h-4 w-4" />
            Pruebas
          </TabsTrigger>
          <TabsTrigger value="monitoring" className="flex items-center gap-2">
            <Eye className="h-4 w-4" />
            Monitoreo
          </TabsTrigger>
        </TabsList>

        <TabsContent value="config" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Globe className="h-5 w-5" />
                Configuración de Endpoints
              </CardTitle>
              <CardDescription>
                Configura los endpoints y secretos para verificar webhooks de las pasarelas de pago
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {validationErrors.length > 0 && (
                <Alert variant="destructive">
                  <AlertTriangle className="h-4 w-4" />
                  <AlertDescription>
                    <strong>Errores de configuración:</strong>
                    <ul className="mt-2 space-y-1">
                      {validationErrors.map((error, index) => (
                        <li key={index} className="text-sm">• {error}</li>
                      ))}
                    </ul>
                  </AlertDescription>
                </Alert>
              )}

              {/* Configuración Stripe */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">Stripe Webhooks</h3>
                  <Switch
                    checked={!!config.stripeEndpointSecret}
                    onCheckedChange={(checked) => {
                      if (!checked) {
                        setConfig(prev => ({ ...prev, stripeEndpointSecret: undefined }));
                      }
                    }}
                  />
                </div>
                
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="stripe-endpoint-secret">Endpoint Secret</Label>
                    <Input
                      id="stripe-endpoint-secret"
                      type="password"
                      value={config.stripeEndpointSecret || ''}
                      onChange={(e) => setConfig(prev => ({ ...prev, stripeEndpointSecret: e.target.value }))}
                      placeholder="whsec_..."
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      Obtén este valor del dashboard de Stripe en la sección de webhooks
                    </p>
                  </div>
                </div>
              </div>

              {/* Configuración PayPal */}
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h3 className="text-lg font-semibold">PayPal Webhooks</h3>
                  <Switch
                    checked={!!config.paypalWebhookId}
                    onCheckedChange={(checked) => {
                      if (!checked) {
                        setConfig(prev => ({ ...prev, paypalWebhookId: undefined }));
                      }
                    }}
                  />
                </div>
                
                <div className="grid gap-4">
                  <div>
                    <Label htmlFor="paypal-webhook-id">Webhook ID</Label>
                    <Input
                      id="paypal-webhook-id"
                      value={config.paypalWebhookId || ''}
                      onChange={(e) => setConfig(prev => ({ ...prev, paypalWebhookId: e.target.value }))}
                      placeholder="WH-..."
                    />
                    <p className="text-sm text-muted-foreground mt-1">
                      Obtén este valor del developer dashboard de PayPal
                    </p>
                  </div>
                </div>
              </div>

              {/* Token de verificación general */}
              <div className="space-y-4">
                <h3 className="text-lg font-semibold">Configuración General</h3>
                <div>
                  <Label htmlFor="verification-token">Token de Verificación (Opcional)</Label>
                  <Input
                    id="verification-token"
                    value={config.verificationToken || ''}
                    onChange={(e) => setConfig(prev => ({ ...prev, verificationToken: e.target.value }))}
                    placeholder="Token personalizado para verificación adicional"
                  />
                  <p className="text-sm text-muted-foreground mt-1">
                    Token adicional para verificar webhooks en tu servidor
                  </p>
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={saveWebhookConfig} disabled={!isConfigValid}>
                  Guardar Configuración
                </Button>
                <Button variant="outline" onClick={loadWebhookConfig}>
                  Recargar
                </Button>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="notifications" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center justify-between">
                <span className="flex items-center gap-2">
                  <Bell className="h-5 w-5" />
                  Notificaciones de Webhooks
                </span>
                <Button variant="outline" size="sm" onClick={clearNotifications}>
                  <Trash2 className="h-4 w-4 mr-2" />
                  Limpiar
                </Button>
              </CardTitle>
              <CardDescription>
                Historial de eventos recibidos de las pasarelas de pago
              </CardDescription>
            </CardHeader>
            <CardContent>
              {notifications.length === 0 ? (
                <div className="text-center py-8">
                  <Bell className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                  <p className="text-muted-foreground">No hay notificaciones recientes</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {notifications.map((notification: WebhookNotification) => (
                    <div
                      key={notification.id}
                      className={`p-4 rounded-lg border ${getNotificationColor(notification.type)}`}
                    >
                      <div className="flex items-start gap-3">
                        {getNotificationIcon(notification.type)}
                        <div className="flex-1">
                          <p className="text-sm font-medium">{notification.message}</p>
                          <p className="text-xs opacity-75 mt-1">
                            {new Date(notification.timestamp).toLocaleString()}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="testing" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <TestTube className="h-5 w-5" />
                Pruebas de Webhooks
              </CardTitle>
              <CardDescription>
                Prueba el manejo de webhooks con payloads de ejemplo
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid gap-4">
                <div>
                  <Label htmlFor="test-payload">Payload de Prueba</Label>
                  <Textarea
                    id="test-payload"
                    value={testPayload}
                    onChange={(e) => setTestPayload(e.target.value)}
                    placeholder="Pega aquí el JSON del webhook..."
                    rows={8}
                  />
                </div>
                
                <div>
                  <Label htmlFor="test-signature">Firma del Webhook (Solo Stripe)</Label>
                  <Input
                    id="test-signature"
                    value={testSignature}
                    onChange={(e) => setTestSignature(e.target.value)}
                    placeholder="t=1234567890,v1=abc123..."
                  />
                </div>
              </div>

              <div className="flex gap-2">
                <Button onClick={testStripeWebhook} disabled={isProcessingTest || !testPayload}>
                  {isProcessingTest ? "Procesando..." : "Probar Stripe"}
                </Button>
                <Button onClick={testPayPalWebhook} disabled={isProcessingTest || !testPayload}>
                  {isProcessingTest ? "Procesando..." : "Probar PayPal"}
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setTestPayload(JSON.stringify(samplePayloads.stripePayload, null, 2))}
                >
                  Cargar Ejemplo Stripe
                </Button>
                <Button
                  variant="outline"
                  onClick={() => setTestPayload(JSON.stringify(samplePayloads.paypalPayload, null, 2))}
                >
                  Cargar Ejemplo PayPal
                </Button>
              </div>

              {testResult && (
                <Alert variant={testResult.success ? "default" : "destructive"}>
                  {testResult.success ? <Check className="h-4 w-4" /> : <X className="h-4 w-4" />}
                  <AlertDescription>
                    <strong>{testResult.success ? "Éxito:" : "Error:"}</strong> {testResult.message}
                  </AlertDescription>
                </Alert>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="monitoring" className="space-y-4">
          <div className="grid gap-4 md:grid-cols-3">
            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Callbacks Activos</CardTitle>
                <Bell className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">{webhookStats.totalCallbacks}</div>
                <p className="text-xs text-muted-foreground">
                  Pagos esperando confirmación
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Última Actividad</CardTitle>
                <Info className="h-4 w-4 text-muted-foreground" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {webhookStats.lastActivity ? 
                    webhookStats.lastActivity.toLocaleTimeString() : 
                    "N/A"
                  }
                </div>
                <p className="text-xs text-muted-foreground">
                  Último webhook recibido
                </p>
              </CardContent>
            </Card>

            <Card>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Estado del Sistema</CardTitle>
                {isConfigValid ? 
                  <Check className="h-4 w-4 text-green-500" /> : 
                  <X className="h-4 w-4 text-red-500" />
                }
              </CardHeader>
              <CardContent>
                <div className="text-2xl font-bold">
                  {isConfigValid ? "Activo" : "Inactivo"}
                </div>
                <p className="text-xs text-muted-foreground">
                  Estado de configuración
                </p>
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Callbacks de Pago Activos</CardTitle>
              <CardDescription>
                Pagos que están esperando confirmación via webhook
              </CardDescription>
            </CardHeader>
            <CardContent>
              {webhookStats.activeCallbacks.length === 0 ? (
                <p className="text-muted-foreground text-center py-4">
                  No hay callbacks activos
                </p>
              ) : (
                <div className="space-y-2">
                  {webhookStats.activeCallbacks.map((callbackId) => (
                    <div key={callbackId} className="flex items-center justify-between p-2 border rounded">
                      <span className="font-mono text-sm">{callbackId}</span>
                      <Badge variant="outline">Esperando</Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
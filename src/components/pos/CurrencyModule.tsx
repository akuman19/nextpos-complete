import React, { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '../ui/card';
import { Button } from '../ui/button';
import { Input } from '../ui/input';
import { Label } from '../ui/label';
import { Switch } from '../ui/switch';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '../ui/select';
import { Badge } from '../ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '../ui/tabs';
import { 
  Dialog, 
  DialogContent, 
  DialogDescription, 
  DialogHeader, 
  DialogTitle 
} from '../ui/dialog';
import { Alert, AlertDescription } from '../ui/alert';
import { 
  Settings,
  Plus,
  Edit,
  Trash2,
  DollarSign,
  Globe,
  RefreshCw,
  Download,
  Upload,
  Star,
  AlertCircle,
  CheckCircle,
  TrendingUp
} from 'lucide-react';
import { currencyService, Currency, CurrencyConfiguration } from '../../services/currencyService';
import { eventBus, SystemEvents } from '../../services/eventBus';

interface CurrencyModuleProps {
  className?: string;
}

export default function CurrencyModule({ className }: CurrencyModuleProps) {
  const [currencies, setCurrencies] = useState<Currency[]>([]);
  const [configuration, setConfiguration] = useState<CurrencyConfiguration>(
    currencyService.getConfiguration()
  );
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState<Currency | null>(null);
  const [isUpdatingRates, setIsUpdatingRates] = useState(false);
  const [notification, setNotification] = useState<{
    type: 'success' | 'error' | 'info';
    message: string;
  } | null>(null);

  // Estado para formulario de moneda
  const [currencyForm, setCurrencyForm] = useState<Partial<Currency>>({
    code: '',
    name: '',
    symbol: '',
    symbolPosition: 'before',
    decimalPlaces: 2,
    thousandsSeparator: ',',
    decimalSeparator: '.',
    isActive: true,
    exchangeRate: 1.0,
    country: '',
    flag: ''
  });

  useEffect(() => {
    loadCurrencies();
    loadConfiguration();

    // 🔔 Suscribirse a eventos del sistema
    const unsubscribeCurrencyChanged = eventBus.on(SystemEvents.CURRENCY_CHANGED, () => {
      loadCurrencies();
      loadConfiguration();
      showNotification('info', '✨ Moneda actualizada automáticamente');
    });

    const unsubscribeCurrencyAdded = eventBus.on(SystemEvents.CURRENCY_ADDED, () => {
      loadCurrencies();
    });

    const unsubscribeCurrencyUpdated = eventBus.on(SystemEvents.CURRENCY_UPDATED, () => {
      loadCurrencies();
    });

    const unsubscribeCurrencyDeleted = eventBus.on(SystemEvents.CURRENCY_DELETED, () => {
      loadCurrencies();
    });

    const unsubscribeRatesUpdated = eventBus.on(SystemEvents.CURRENCY_RATES_UPDATED, () => {
      loadCurrencies();
      showNotification('success', '💱 Tasas de cambio actualizadas');
    });

    const unsubscribeConfigUpdated = eventBus.on(SystemEvents.CONFIG_UPDATED, (data: any) => {
      if (data?.type === 'currency' || data?.type === 'country') {
        loadConfiguration();
      }
    });

    // Limpiar suscripciones al desmontar
    return () => {
      unsubscribeCurrencyChanged();
      unsubscribeCurrencyAdded();
      unsubscribeCurrencyUpdated();
      unsubscribeCurrencyDeleted();
      unsubscribeRatesUpdated();
      unsubscribeConfigUpdated();
    };
  }, []);

  const loadCurrencies = () => {
    setCurrencies(currencyService.getCurrencies());
  };

  const loadConfiguration = () => {
    setConfiguration(currencyService.getConfiguration());
  };

  const showNotification = (type: 'success' | 'error' | 'info', message: string) => {
    setNotification({ type, message });
    setTimeout(() => setNotification(null), 5000);
  };

  const handleAddCurrency = () => {
    const errors = currencyService.validateCurrency(currencyForm);
    if (errors.length > 0) {
      showNotification('error', errors.join(', '));
      return;
    }

    try {
      currencyService.addCurrency(currencyForm as Currency);
      loadCurrencies();
      setIsAddDialogOpen(false);
      resetForm();
      showNotification('success', 'Moneda agregada correctamente');
    } catch (error) {
      showNotification('error', 'Error al agregar la moneda');
    }
  };

  const handleEditCurrency = () => {
    if (!selectedCurrency) return;

    const errors = currencyService.validateCurrency(currencyForm);
    if (errors.length > 0) {
      showNotification('error', errors.join(', '));
      return;
    }

    try {
      currencyService.updateCurrency({ ...selectedCurrency, ...currencyForm } as Currency);
      loadCurrencies();
      setIsEditDialogOpen(false);
      setSelectedCurrency(null);
      resetForm();
      showNotification('success', 'Moneda actualizada correctamente');
    } catch (error) {
      showNotification('error', 'Error al actualizar la moneda');
    }
  };

  const handleDeleteCurrency = (currencyCode: string) => {
    if (window.confirm('¿Está seguro de eliminar esta moneda?')) {
      try {
        currencyService.deleteCurrency(currencyCode);
        loadCurrencies();
        showNotification('success', 'Moneda eliminada correctamente');
      } catch (error: any) {
        showNotification('error', error.message || 'Error al eliminar la moneda');
      }
    }
  };

  const handleToggleCurrency = (currencyCode: string, isActive: boolean) => {
    currencyService.toggleCurrency(currencyCode, isActive);
    loadCurrencies();
  };

  const handleUpdateRates = async () => {
    setIsUpdatingRates(true);
    try {
      const success = await currencyService.updateExchangeRates();
      if (success) {
        loadCurrencies();
        setConfiguration(currencyService.getConfiguration());
        showNotification('success', 'Tasas de cambio actualizadas');
      } else {
        showNotification('error', 'Error al actualizar las tasas de cambio');
      }
    } catch (error) {
      showNotification('error', 'Error al conectar con el proveedor de tasas');
    } finally {
      setIsUpdatingRates(false);
    }
  };

  const handleConfigurationChange = (field: keyof CurrencyConfiguration, value: any) => {
    try {
      const newConfig = { ...configuration, [field]: value };
      setConfiguration(newConfig);
      currencyService.updateConfiguration(newConfig);
      showNotification('success', 'Configuración actualizada');
    } catch (error) {
      showNotification('error', 'Error al actualizar la configuración');
      console.error('Configuration update error:', error);
    }
  };

  const resetForm = () => {
    setCurrencyForm({
      code: '',
      name: '',
      symbol: '',
      symbolPosition: 'before',
      decimalPlaces: 2,
      thousandsSeparator: ',',
      decimalSeparator: '.',
      isActive: true,
      exchangeRate: 1.0,
      country: '',
      flag: ''
    });
  };

  const openEditDialog = (currency: Currency) => {
    setSelectedCurrency(currency);
    setCurrencyForm(currency);
    setIsEditDialogOpen(true);
  };

  const exportConfiguration = () => {
    const config = currencyService.exportConfiguration();
    const blob = new Blob([config], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'currency-configuration.json';
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showNotification('success', 'Configuración exportada');
  };

  const importConfiguration = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      try {
        const content = e.target?.result as string;
        
        // Primero validar que sea un JSON válido
        const parsedConfig = JSON.parse(content);
        
        // Validar estructura
        if (!parsedConfig.currencies || !Array.isArray(parsedConfig.currencies)) {
          showNotification('error', 'El archivo debe contener un array de monedas en "currencies"');
          return;
        }

        // Validar que tenga al menos una moneda
        if (parsedConfig.currencies.length === 0) {
          showNotification('error', 'El archivo no contiene ninguna moneda para importar');
          return;
        }

        // Intentar importar
        const success = currencyService.importConfiguration(content);
        if (success) {
          loadCurrencies();
          loadConfiguration();
          showNotification('success', `Configuración importada: ${parsedConfig.currencies.length} monedas cargadas`);
        } else {
          showNotification('error', 'Error al procesar la configuración importada');
        }
      } catch (error) {
        console.error('Import error:', error);
        showNotification('error', 'Archivo JSON inválido. Verifique el formato del archivo.');
      }
    };
    reader.readAsText(file);
    
    // Limpiar el input para permitir seleccionar el mismo archivo de nuevo
    event.target.value = '';
  };

  const summary = currencyService.getCurrencySummary();

  return (
    <div className={`space-y-6 ${className || ''}`}>
      {/* Notificaciones */}
      {notification && (
        <Alert className={`${
          notification.type === 'success' ? 'border-green-500 bg-green-50' :
          notification.type === 'error' ? 'border-red-500 bg-red-50' :
          'border-blue-500 bg-blue-50'
        }`}>
          {notification.type === 'success' ? <CheckCircle className="w-4 h-4" /> :
           notification.type === 'error' ? <AlertCircle className="w-4 h-4" /> :
           <AlertCircle className="w-4 h-4" />}
          <AlertDescription>{notification.message}</AlertDescription>
        </Alert>
      )}

      {/* Encabezado */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold flex items-center gap-2">
            <DollarSign className="w-8 h-8" />
            Gestión de Monedas
          </h1>
          <p className="text-gray-600 mt-1">
            Configure monedas múltiples y tasas de cambio para operaciones internacionales
          </p>
        </div>
        <div className="flex gap-2">
          <Button
            onClick={handleUpdateRates}
            disabled={isUpdatingRates}
            variant="outline"
          >
            <RefreshCw className={`w-4 h-4 mr-2 ${isUpdatingRates ? 'animate-spin' : ''}`} />
            Actualizar Tasas
          </Button>
          <Button onClick={() => setIsAddDialogOpen(true)}>
            <Plus className="w-4 h-4 mr-2" />
            Agregar Moneda
          </Button>
        </div>
      </div>

      {/* Resumen */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Total Monedas</p>
                <p className="text-2xl font-bold">{summary.totalCurrencies}</p>
              </div>
              <Globe className="w-8 h-8 text-blue-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Activas</p>
                <p className="text-2xl font-bold text-green-600">{summary.activeCurrencies}</p>
              </div>
              <CheckCircle className="w-8 h-8 text-green-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Moneda Base</p>
                <p className="text-xl font-bold">{summary.baseCurrency}</p>
              </div>
              <Star className="w-8 h-8 text-yellow-500" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600">Última Actualización</p>
                <p className="text-sm font-medium">
                  {summary.lastUpdate ? 
                    new Date(summary.lastUpdate).toLocaleDateString() : 
                    'Nunca'
                  }
                </p>
              </div>
              <TrendingUp className="w-8 h-8 text-purple-500" />
            </div>
          </CardContent>
        </Card>
      </div>

      <Tabs defaultValue="currencies" className="space-y-6">
        <TabsList className="grid w-full grid-cols-3">
          <TabsTrigger value="currencies">Monedas</TabsTrigger>
          <TabsTrigger value="configuration">Configuración</TabsTrigger>
          <TabsTrigger value="import-export">Importar/Exportar</TabsTrigger>
        </TabsList>

        {/* Tab de Monedas */}
        <TabsContent value="currencies" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Lista de Monedas</CardTitle>
              <CardDescription>
                Gestione las monedas disponibles en el sistema
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                {currencies.map((currency) => (
                  <div
                    key={currency.code}
                    className="flex items-center justify-between p-4 border rounded-lg"
                  >
                    <div className="flex items-center gap-4">
                      <div className="text-2xl">{currency.flag}</div>
                      <div>
                        <div className="flex items-center gap-2">
                          <h3 className="font-semibold">{currency.name}</h3>
                          <Badge variant="outline">{currency.code}</Badge>
                          {currency.code === configuration.baseCurrency && (
                            <Badge>Base</Badge>
                          )}
                          {currency.code === configuration.defaultCurrency && (
                            <Badge variant="secondary">Por Defecto</Badge>
                          )}
                        </div>
                        <div className="text-sm text-gray-600">
                          Símbolo: {currency.symbol} | 
                          Tasa: {currency.exchangeRate.toFixed(4)} | 
                          Decimales: {currency.decimalPlaces}
                        </div>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={currency.isActive}
                        onCheckedChange={(checked) => 
                          handleToggleCurrency(currency.code, checked)
                        }
                      />
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditDialog(currency)}
                      >
                        <Edit className="w-4 h-4" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteCurrency(currency.code)}
                        disabled={currency.code === configuration.baseCurrency || 
                                 currency.code === configuration.defaultCurrency}
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Configuración */}
        <TabsContent value="configuration" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Configuración General</CardTitle>
              <CardDescription>
                Configure el comportamiento del sistema de monedas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Moneda Base</Label>
                  <Select
                    value={configuration.baseCurrency}
                    onValueChange={(value) => {
                      currencyService.setBaseCurrency(value);
                      loadConfiguration();
                      loadCurrencies();
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencies.map((currency) => (
                        <SelectItem key={currency.code} value={currency.code}>
                          {currency.flag} {currency.name} ({currency.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Select
                    value={configuration.defaultCurrency}
                    onValueChange={(value) => {
                      currencyService.setDefaultCurrency(value);
                      loadConfiguration();
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {currencies.filter(c => c.isActive).map((currency) => (
                        <SelectItem key={currency.code} value={currency.code}>
                          {currency.flag} {currency.name} ({currency.code})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Método de Redondeo</Label>
                  <Select
                    value={configuration.roundingMethod}
                    onValueChange={(value) =>
                      handleConfigurationChange('roundingMethod', value)
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="round">Redondeo Normal</SelectItem>
                      <SelectItem value="floor">Redondeo Hacia Abajo</SelectItem>
                      <SelectItem value="ceil">Redondeo Hacia Arriba</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label>Intervalo de Actualización (minutos)</Label>
                  <Input
                    type="number"
                    value={configuration.updateInterval}
                    onChange={(e) =>
                      handleConfigurationChange('updateInterval', parseInt(e.target.value))
                    }
                    min="5"
                    max="1440"
                  />
                </div>
              </div>

              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Actualización Automática de Tasas</Label>
                    <p className="text-sm text-gray-600">
                      Actualizar automáticamente las tasas de cambio
                    </p>
                  </div>
                  <Switch
                    checked={configuration.autoUpdateRates}
                    onCheckedChange={(checked) =>
                      handleConfigurationChange('autoUpdateRates', checked)
                    }
                  />
                </div>

                <div className="flex items-center justify-between">
                  <div>
                    <Label>Mostrar Selector de Moneda</Label>
                    <p className="text-sm text-gray-600">
                      Mostrar selector de moneda en la interfaz
                    </p>
                  </div>
                  <Switch
                    checked={configuration.showCurrencySelector}
                    onCheckedChange={(checked) =>
                      handleConfigurationChange('showCurrencySelector', checked)
                    }
                  />
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab de Importar/Exportar */}
        <TabsContent value="import-export" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Importar/Exportar Configuración</CardTitle>
              <CardDescription>
                Respalde o restaure la configuración de monedas
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <h3 className="font-semibold">Exportar Configuración</h3>
                  <p className="text-sm text-gray-600">
                    Descargue un archivo con toda la configuración de monedas
                  </p>
                  <Button onClick={exportConfiguration} className="w-full">
                    <Download className="w-4 h-4 mr-2" />
                    Exportar Configuración
                  </Button>
                </div>

                <div className="space-y-4">
                  <h3 className="font-semibold">Importar Configuración</h3>
                  <p className="text-sm text-gray-600">
                    Suba un archivo de configuración previamente exportado
                  </p>
                  <div className="relative">
                    <input
                      type="file"
                      accept=".json"
                      onChange={importConfiguration}
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
                      title="Seleccionar archivo de configuración"
                    />
                    <Button variant="outline" className="w-full">
                      <Upload className="w-4 h-4 mr-2" />
                      Seleccionar Archivo
                    </Button>
                  </div>
                  <div className="text-xs text-gray-500 bg-gray-50 p-3 rounded border">
                    <p className="font-medium mb-1">Formato esperado:</p>
                    <p>• Archivo JSON con estructura exportada previamente</p>
                    <p>• Debe contener array "currencies" con las monedas</p>
                    <p>• Opcionalmente "configuration" con ajustes</p>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Dialog para Agregar Moneda */}
      <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Agregar Nueva Moneda</DialogTitle>
            <DialogDescription>
              Complete los datos de la nueva moneda
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Código (ISO 4217)</Label>
                <Input
                  value={currencyForm.code}
                  onChange={(e) => setCurrencyForm({
                    ...currencyForm,
                    code: e.target.value.toUpperCase()
                  })}
                  placeholder="USD"
                  maxLength={3}
                />
              </div>
              <div className="space-y-2">
                <Label>Símbolo</Label>
                <Input
                  value={currencyForm.symbol}
                  onChange={(e) => setCurrencyForm({
                    ...currencyForm,
                    symbol: e.target.value
                  })}
                  placeholder="$"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input
                value={currencyForm.name}
                onChange={(e) => setCurrencyForm({
                  ...currencyForm,
                  name: e.target.value
                })}
                placeholder="Dólar Estadounidense"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Posición del Símbolo</Label>
                <Select
                  value={currencyForm.symbolPosition}
                  onValueChange={(value: 'before' | 'after') =>
                    setCurrencyForm({ ...currencyForm, symbolPosition: value })
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="before">Antes ($100)</SelectItem>
                    <SelectItem value="after">Después (100€)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-2">
                <Label>Decimales</Label>
                <Input
                  type="number"
                  value={currencyForm.decimalPlaces}
                  onChange={(e) => setCurrencyForm({
                    ...currencyForm,
                    decimalPlaces: parseInt(e.target.value) || 0
                  })}
                  min="0"
                  max="6"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Separador de Miles</Label>
                <Input
                  value={currencyForm.thousandsSeparator}
                  onChange={(e) => setCurrencyForm({
                    ...currencyForm,
                    thousandsSeparator: e.target.value
                  })}
                  placeholder=","
                />
              </div>

              <div className="space-y-2">
                <Label>Separador Decimal</Label>
                <Input
                  value={currencyForm.decimalSeparator}
                  onChange={(e) => setCurrencyForm({
                    ...currencyForm,
                    decimalSeparator: e.target.value
                  })}
                  placeholder="."
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Tasa de Cambio</Label>
              <Input
                type="number"
                step="0.0001"
                value={currencyForm.exchangeRate}
                onChange={(e) => setCurrencyForm({
                  ...currencyForm,
                  exchangeRate: parseFloat(e.target.value) || 1
                })}
                min="0.0001"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>País</Label>
                <Input
                  value={currencyForm.country}
                  onChange={(e) => setCurrencyForm({
                    ...currencyForm,
                    country: e.target.value
                  })}
                  placeholder="US"
                />
              </div>

              <div className="space-y-2">
                <Label>Bandera (Emoji)</Label>
                <Input
                  value={currencyForm.flag}
                  onChange={(e) => setCurrencyForm({
                    ...currencyForm,
                    flag: e.target.value
                  })}
                  placeholder="🇺🇸"
                />
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Switch
                checked={currencyForm.isActive}
                onCheckedChange={(checked) =>
                  setCurrencyForm({ ...currencyForm, isActive: checked })
                }
              />
              <Label>Moneda activa</Label>
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setIsAddDialogOpen(false);
                  resetForm();
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button onClick={handleAddCurrency} className="flex-1">
                Agregar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Dialog para Editar Moneda */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Editar Moneda</DialogTitle>
            <DialogDescription>
              Modifique los datos de la moneda
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            {/* Mismo formulario que agregar */}
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label>Código (ISO 4217)</Label>
                <Input
                  value={currencyForm.code}
                  onChange={(e) => setCurrencyForm({
                    ...currencyForm,
                    code: e.target.value.toUpperCase()
                  })}
                  placeholder="USD"
                  maxLength={3}
                  disabled
                />
              </div>
              <div className="space-y-2">
                <Label>Símbolo</Label>
                <Input
                  value={currencyForm.symbol}
                  onChange={(e) => setCurrencyForm({
                    ...currencyForm,
                    symbol: e.target.value
                  })}
                  placeholder="$"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Nombre</Label>
              <Input
                value={currencyForm.name}
                onChange={(e) => setCurrencyForm({
                  ...currencyForm,
                  name: e.target.value
                })}
                placeholder="Dólar Estadounidense"
              />
            </div>

            <div className="space-y-2">
              <Label>Tasa de Cambio</Label>
              <Input
                type="number"
                step="0.0001"
                value={currencyForm.exchangeRate}
                onChange={(e) => setCurrencyForm({
                  ...currencyForm,
                  exchangeRate: parseFloat(e.target.value) || 1
                })}
                min="0.0001"
              />
            </div>

            <div className="flex gap-2 pt-4">
              <Button
                variant="outline"
                onClick={() => {
                  setIsEditDialogOpen(false);
                  setSelectedCurrency(null);
                  resetForm();
                }}
                className="flex-1"
              >
                Cancelar
              </Button>
              <Button onClick={handleEditCurrency} className="flex-1">
                Actualizar
              </Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
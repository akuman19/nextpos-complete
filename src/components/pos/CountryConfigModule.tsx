import { useState, useEffect } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Globe, Check, DollarSign, Package, Building2, FileText } from "lucide-react";
import { COUNTRY_PRESETS, getCountryPreset, type CountryPreset } from "@/config/countryPresets";
import { currencyService } from "@/services/currencyService";
import { eventBus, SystemEvents } from "@/services/eventBus";
import { useToast } from "@/hooks/use-toast";

export function CountryConfigModule() {
  const [selectedCountry, setSelectedCountry] = useState<string>('CO');
  const [currentPreset, setCurrentPreset] = useState<CountryPreset | undefined>();
  const { toast } = useToast();

  useEffect(() => {
    loadCurrentConfig();
  }, []);

  const loadCurrentConfig = () => {
    const config = currencyService.getConfiguration();
    const currentCurrency = config.defaultCurrency;
    
    // Determinar país actual basado en la moneda
    let countryCode = 'CO'; // Por defecto Colombia
    if (currentCurrency === 'MXN') countryCode = 'MX';
    else if (currentCurrency === 'ARS') countryCode = 'AR';
    else if (currentCurrency === 'COP') countryCode = 'CO';
    
    setSelectedCountry(countryCode);
    setCurrentPreset(getCountryPreset(countryCode));
  };

  const handleApplyCountryPreset = (countryCode: string) => {
    const preset = getCountryPreset(countryCode);
    
    if (!preset) {
      toast({
        title: "Error",
        description: "No se encontró la configuración del país",
        variant: "destructive"
      });
      return;
    }

    // Aplicar configuración de moneda
    try {
      const currency = currencyService.getCurrency(preset.currency);
      if (currency) {
        currencyService.setDefaultCurrency(preset.currency);
        currencyService.setBaseCurrency(preset.currency);
      }

      setSelectedCountry(countryCode);
      setCurrentPreset(preset);

      // 🔔 Emitir evento de cambio de país
      eventBus.emit(SystemEvents.COUNTRY_CHANGED, { 
        countryCode, 
        preset,
        currency: preset.currency 
      });

      toast({
        title: "✅ Configuración aplicada",
        description: `Sistema configurado para ${preset.name} (${preset.currency}). Los cambios se reflejan automáticamente.`
      });

      // ✅ Ya NO recargamos la página - los otros módulos se actualizan automáticamente
    } catch (error) {
      console.error('Error applying country preset:', error);
      toast({
        title: "Error",
        description: "No se pudo aplicar la configuración",
        variant: "destructive"
      });
    }
  };

  const countries = Object.values(COUNTRY_PRESETS);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h2 className="text-3xl font-bold tracking-tight">Configuración por País</h2>
        <p className="text-muted-foreground mt-2">
          Selecciona tu país para aplicar automáticamente moneda, productos, proveedores y configuración fiscal
        </p>
      </div>

      {/* Alert de país actual */}
      {currentPreset && (
        <Alert>
          <Globe className="h-4 w-4" />
          <AlertDescription>
            Configuración actual: <strong>{currentPreset.flag} {currentPreset.name}</strong> - {currentPreset.currency}
          </AlertDescription>
        </Alert>
      )}

      {/* Grid de países */}
      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
        {countries.map((country) => (
          <Card 
            key={country.code}
            className={`cursor-pointer transition-all hover:shadow-lg ${
              selectedCountry === country.code ? 'ring-2 ring-primary' : ''
            }`}
          >
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <span className="text-4xl">{country.flag}</span>
                  <div>
                    <CardTitle className="text-xl">{country.name}</CardTitle>
                    <CardDescription className="flex items-center gap-1 mt-1">
                      <DollarSign className="h-3 w-3" />
                      {country.currency}
                    </CardDescription>
                  </div>
                </div>
                {selectedCountry === country.code && (
                  <Badge variant="default" className="gap-1">
                    <Check className="h-3 w-3" />
                    Activo
                  </Badge>
                )}
              </div>
            </CardHeader>
            <CardContent className="space-y-4">
              {/* Info de impuestos */}
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm">
                  <FileText className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">{country.taxConfig.name}:</span>
                  <span>{country.taxConfig.generalRate}%</span>
                </div>
                
                {/* Productos incluidos */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Package className="h-4 w-4" />
                    <span>{country.products.length} productos demo</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {country.products.slice(0, 3).map((product, idx) => (
                      <Badge key={idx} variant="secondary" className="text-xs">
                        {product.brand}
                      </Badge>
                    ))}
                    {country.products.length > 3 && (
                      <Badge variant="secondary" className="text-xs">
                        +{country.products.length - 3}
                      </Badge>
                    )}
                  </div>
                </div>

                {/* Proveedores */}
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Building2 className="h-4 w-4" />
                    <span>{country.suppliers.length} proveedores</span>
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {country.suppliers.slice(0, 3).map((supplier, idx) => (
                      <Badge key={idx} variant="outline" className="text-xs">
                        {supplier.name}
                      </Badge>
                    ))}
                    {country.suppliers.length > 3 && (
                      <Badge variant="outline" className="text-xs">
                        +{country.suppliers.length - 3}
                      </Badge>
                    )}
                  </div>
                </div>
              </div>

              {/* Botón de aplicar */}
              <Button 
                className="w-full"
                onClick={() => handleApplyCountryPreset(country.code)}
                disabled={selectedCountry === country.code}
                variant={selectedCountry === country.code ? "secondary" : "default"}
              >
                {selectedCountry === country.code ? (
                  <>
                    <Check className="mr-2 h-4 w-4" />
                    Configurado
                  </>
                ) : (
                  <>
                    <Globe className="mr-2 h-4 w-4" />
                    Aplicar configuración
                  </>
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Detalle del preset seleccionado */}
      {currentPreset && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <span className="text-2xl">{currentPreset.flag}</span>
              Configuración de {currentPreset.name}
            </CardTitle>
            <CardDescription>
              Detalles de la configuración actual aplicada al sistema
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Moneda */}
            <div>
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <DollarSign className="h-4 w-4" />
                Moneda
              </h4>
              <div className="text-sm text-muted-foreground">
                <p><strong>Código:</strong> {currentPreset.currency}</p>
                <p><strong>Símbolo:</strong> {currencyService.getCurrency(currentPreset.currency)?.symbol}</p>
                <p><strong>Separadores:</strong> Miles: "{currencyService.getCurrency(currentPreset.currency)?.thousandsSeparator}", Decimales: "{currencyService.getCurrency(currentPreset.currency)?.decimalSeparator}"</p>
              </div>
            </div>

            {/* Impuestos */}
            <div>
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <FileText className="h-4 w-4" />
                Configuración Fiscal
              </h4>
              <div className="text-sm text-muted-foreground space-y-1">
                <p><strong>Impuesto:</strong> {currentPreset.taxConfig.name} - {currentPreset.taxConfig.generalRate}%</p>
                {currentPreset.taxConfig.exemptCategories.length > 0 && (
                  <p><strong>Categorías exentas:</strong> {currentPreset.taxConfig.exemptCategories.join(', ')}</p>
                )}
              </div>
            </div>

            {/* Productos demo */}
            <div>
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Package className="h-4 w-4" />
                Productos Demo ({currentPreset.products.length})
              </h4>
              <div className="grid gap-2">
                {currentPreset.products.map((product, idx) => (
                  <div key={idx} className="flex items-center justify-between p-2 bg-muted rounded-md text-sm">
                    <div>
                      <p className="font-medium">{product.name}</p>
                      <p className="text-xs text-muted-foreground">{product.category}</p>
                    </div>
                    <Badge variant="secondary">
                      {currencyService.getCurrency(currentPreset.currency)?.symbol}
                      {product.price.toLocaleString()}
                    </Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Proveedores */}
            <div>
              <h4 className="font-semibold mb-2 flex items-center gap-2">
                <Building2 className="h-4 w-4" />
                Proveedores Configurados ({currentPreset.suppliers.length})
              </h4>
              <div className="grid gap-2 md:grid-cols-2">
                {currentPreset.suppliers.map((supplier, idx) => (
                  <div key={idx} className="p-2 bg-muted rounded-md text-sm">
                    <p className="font-medium">{supplier.name}</p>
                    <p className="text-xs text-muted-foreground">{supplier.category}</p>
                  </div>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>
      )}
    </div>
  );
}

export default CountryConfigModule;

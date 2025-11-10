/**
 * Country Presets - Configuración por País
 * Sistema que integra monedas, productos y precios específicos por país
 */

export interface CountryPreset {
  code: string;
  name: string;
  currency: string;
  flag: string;
  language: string;
  products: ProductPreset[];
  suppliers: SupplierPreset[];
  taxConfig: TaxConfig;
}

export interface ProductPreset {
  name: string;
  description: string;
  sku: string;
  barcode?: string;
  category: string;
  price: number; // En la moneda del país
  cost: number;
  brand?: string;
  supplier?: string;
}

export interface SupplierPreset {
  name: string;
  category: string;
  products: string[];
}

export interface TaxConfig {
  name: string;
  generalRate: number;
  exemptCategories: string[];
  specialRates: { category: string; rate: number }[];
}

/**
 * Preset para Colombia
 */
export const COLOMBIA_PRESET: CountryPreset = {
  code: 'CO',
  name: 'Colombia',
  currency: 'COP',
  flag: '🇨🇴',
  language: 'es-CO',
  taxConfig: {
    name: 'IVA',
    generalRate: 19,
    exemptCategories: ['Lácteos y Huevos', 'Panadería y Pastelería', 'Despensa Básica'],
    specialRates: []
  },
  suppliers: [
    { name: 'Alquería', category: 'Lácteos y Huevos', products: ['Leche', 'Yogurt', 'Queso'] },
    { name: 'Bimbo Colombia', category: 'Panadería y Pastelería', products: ['Pan Tajado', 'Pan Molde'] },
    { name: 'Diana', category: 'Despensa Básica', products: ['Arroz', 'Pasta', 'Granos'] },
    { name: 'Postobón', category: 'Bebidas y Refrescos', products: ['Coca-Cola', 'Gaseosas'] },
    { name: 'Olis', category: 'Aceites y Condimentos', products: ['Aceite'] },
    { name: 'Doña Panela', category: 'Despensa Básica', products: ['Panela', 'Azúcar'] },
    { name: 'Nacional de Chocolates', category: 'Botanas y Dulces', products: ['Chocolate', 'Galletas'] }
  ],
  products: [
    {
      name: 'Coca-Cola 400ml',
      description: 'Gaseosa Coca-Cola personal 400ml',
      sku: 'BEB-COC-400',
      barcode: '7702011057532',
      category: 'Bebidas y Refrescos',
      price: 3500,
      cost: 2200,
      brand: 'Coca-Cola',
      supplier: 'Postobón'
    },
    {
      name: 'Pan Tajado Bimbo',
      description: 'Pan tajado blanco 450g',
      sku: 'PAN-BIM-TAJ',
      barcode: '7702001050017',
      category: 'Panadería y Pastelería',
      price: 8900,
      cost: 6500,
      brand: 'Bimbo',
      supplier: 'Bimbo Colombia'
    },
    {
      name: 'Leche Alquería Entera 1L',
      description: 'Leche entera pasteurizada 1 litro',
      sku: 'LAC-ALQ-ENT',
      barcode: '7702001028795',
      category: 'Lácteos y Huevos',
      price: 5500,
      cost: 4200,
      brand: 'Alquería',
      supplier: 'Alquería'
    },
    {
      name: 'Arroz Diana 500g',
      description: 'Arroz blanco 500g',
      sku: 'DES-ARR-500',
      category: 'Despensa Básica',
      price: 3200,
      cost: 2400,
      brand: 'Diana',
      supplier: 'Diana'
    },
    {
      name: 'Aceite Olis 1L',
      description: 'Aceite de cocina 1 litro',
      sku: 'ACE-OLI-1L',
      category: 'Aceites y Condimentos',
      price: 12500,
      cost: 9800,
      brand: 'Olis',
      supplier: 'Olis'
    },
    {
      name: 'Panela Doña Panela 500g',
      description: 'Panela en bloque 500g',
      sku: 'DES-PAN-500',
      category: 'Despensa Básica',
      price: 4800,
      cost: 3600,
      brand: 'Doña Panela',
      supplier: 'Doña Panela'
    },
    {
      name: 'Chocolate Corona 500g',
      description: 'Chocolate en barra 500g',
      sku: 'BOT-CHO-500',
      category: 'Botanas y Dulces',
      price: 7900,
      cost: 5800,
      brand: 'Corona',
      supplier: 'Nacional de Chocolates'
    }
  ]
};

/**
 * Preset para México
 */
export const MEXICO_PRESET: CountryPreset = {
  code: 'MX',
  name: 'México',
  currency: 'MXN',
  flag: '🇲🇽',
  language: 'es-MX',
  taxConfig: {
    name: 'IVA',
    generalRate: 16,
    exemptCategories: ['Frutas y Verduras', 'Carnes y Embutidos', 'Lácteos y Huevos'],
    specialRates: []
  },
  suppliers: [
    { name: 'Grupo Lala', category: 'Lácteos y Huevos', products: ['Leche', 'Yogurt', 'Queso'] },
    { name: 'Grupo Bimbo', category: 'Panadería y Pastelería', products: ['Pan Blanco', 'Pan Integral'] },
    { name: 'Verde Valle', category: 'Despensa Básica', products: ['Frijol', 'Arroz', 'Lentejas'] },
    { name: 'Coca-Cola FEMSA', category: 'Bebidas y Refrescos', products: ['Coca-Cola', 'Sprite'] },
    { name: 'Capullo', category: 'Aceites y Condimentos', products: ['Aceite'] }
  ],
  products: [
    {
      name: 'Coca-Cola 600ml',
      description: 'Refresco Coca-Cola 600ml',
      sku: 'BEB-COC-600',
      barcode: '7501055300006',
      category: 'Bebidas y Refrescos',
      price: 15.50,
      cost: 10.00,
      brand: 'Coca-Cola',
      supplier: 'Coca-Cola FEMSA'
    },
    {
      name: 'Pan Blanco Bimbo',
      description: 'Pan de caja blanco grande',
      sku: 'PAN-BIM-BLA',
      barcode: '7501000100002',
      category: 'Panadería y Pastelería',
      price: 38.00,
      cost: 28.00,
      brand: 'Bimbo',
      supplier: 'Grupo Bimbo'
    },
    {
      name: 'Leche Lala Entera 1L',
      description: 'Leche entera pasteurizada 1 litro',
      sku: 'LAC-LAL-ENT',
      barcode: '7501055363889',
      category: 'Lácteos y Huevos',
      price: 23.50,
      cost: 18.00,
      brand: 'Lala',
      supplier: 'Grupo Lala'
    },
    {
      name: 'Frijol Negro Verde Valle 1kg',
      description: 'Frijol negro 1 kilogramo',
      sku: 'DES-FRI-1KG',
      category: 'Despensa Básica',
      price: 32.00,
      cost: 24.00,
      brand: 'Verde Valle',
      supplier: 'Verde Valle'
    },
    {
      name: 'Aceite Capullo 1L',
      description: 'Aceite vegetal 1 litro',
      sku: 'ACE-CAP-1L',
      category: 'Aceites y Condimentos',
      price: 45.00,
      cost: 35.00,
      brand: 'Capullo',
      supplier: 'Capullo'
    }
  ]
};

/**
 * Preset para Argentina
 */
export const ARGENTINA_PRESET: CountryPreset = {
  code: 'AR',
  name: 'Argentina',
  currency: 'ARS',
  flag: '🇦🇷',
  language: 'es-AR',
  taxConfig: {
    name: 'IVA',
    generalRate: 21,
    exemptCategories: ['Frutas y Verduras', 'Lácteos y Huevos', 'Panadería y Pastelería'],
    specialRates: [
      { category: 'Bebidas y Refrescos', rate: 10.5 }
    ]
  },
  suppliers: [
    { name: 'La Serenísima', category: 'Lácteos y Huevos', products: ['Leche', 'Yogurt', 'Queso'] },
    { name: 'Arcor', category: 'Botanas y Dulces', products: ['Chocolates', 'Galletas', 'Golosinas'] },
    { name: 'Molinos Río de la Plata', category: 'Despensa Básica', products: ['Arroz', 'Harina'] }
  ],
  products: [
    {
      name: 'Coca-Cola 500ml',
      description: 'Gaseosa Coca-Cola 500ml',
      sku: 'BEB-COC-500',
      category: 'Bebidas y Refrescos',
      price: 1200,
      cost: 800,
      brand: 'Coca-Cola',
      supplier: 'Coca-Cola Argentina'
    },
    {
      name: 'Pan Lactal Bimbo',
      description: 'Pan lactal blanco',
      sku: 'PAN-BIM-LAC',
      category: 'Panadería y Pastelería',
      price: 2500,
      cost: 1800,
      brand: 'Bimbo',
      supplier: 'Bimbo Argentina'
    },
    {
      name: 'Leche La Serenísima 1L',
      description: 'Leche entera 1 litro',
      sku: 'LAC-SER-ENT',
      category: 'Lácteos y Huevos',
      price: 1500,
      cost: 1100,
      brand: 'La Serenísima',
      supplier: 'La Serenísima'
    }
  ]
};

/**
 * Todos los presets disponibles
 */
export const COUNTRY_PRESETS: Record<string, CountryPreset> = {
  CO: COLOMBIA_PRESET,
  MX: MEXICO_PRESET,
  AR: ARGENTINA_PRESET
};

/**
 * Obtener preset por código de país
 */
export const getCountryPreset = (countryCode: string): CountryPreset | undefined => {
  return COUNTRY_PRESETS[countryCode];
};

/**
 * Obtener todos los códigos de país disponibles
 */
export const getAvailableCountries = (): string[] => {
  return Object.keys(COUNTRY_PRESETS);
};

/**
 * Aplicar preset de país al sistema
 */
export const applyCountryPreset = (countryCode: string): {
  success: boolean;
  message: string;
  preset?: CountryPreset;
} => {
  const preset = getCountryPreset(countryCode);
  
  if (!preset) {
    return {
      success: false,
      message: `No se encontró configuración para el país: ${countryCode}`
    };
  }

  return {
    success: true,
    message: `Configuración aplicada para ${preset.name}`,
    preset
  };
};

export default COUNTRY_PRESETS;

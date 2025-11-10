/**
 * Categorías estándar para tienda de abarrotes
 * Este archivo centraliza todas las categorías del sistema
 * Adaptado para Colombia y Latinoamérica
 */

export interface CategoryConfig {
  id: string;
  name: string;
  description: string;
  icon?: string;
  color?: string;
  parentId?: string;
}

/**
 * Categorías principales de abarrotes (Colombia y LATAM)
 */
export const GROCERY_CATEGORIES: CategoryConfig[] = [
  {
    id: 'frutas-verduras',
    name: 'Frutas y Verduras',
    description: 'Productos frescos del campo',
    icon: '🥬',
    color: '#22c55e'
  },
  {
    id: 'carnes-embutidos',
    name: 'Carnes y Embutidos',
    description: 'Carnes frescas, procesadas y embutidos',
    icon: '🥩',
    color: '#ef4444'
  },
  {
    id: 'lacteos-huevos',
    name: 'Lácteos y Huevos',
    description: 'Leche, quesos, yogurt y huevos',
    icon: '🥛',
    color: '#3b82f6'
  },
  {
    id: 'panaderia-pasteleria',
    name: 'Panadería y Pastelería',
    description: 'Pan, pasteles y repostería',
    icon: '🍞',
    color: '#f59e0b'
  },
  {
    id: 'bebidas-refrescos',
    name: 'Bebidas y Refrescos',
    description: 'Refrescos, jugos, aguas y bebidas',
    icon: '🥤',
    color: '#06b6d4'
  },
  {
    id: 'botanas-dulces',
    name: 'Botanas y Dulces',
    description: 'Frituras, chocolates, dulces y snacks',
    icon: '🍫',
    color: '#a855f7'
  },
  {
    id: 'congelados',
    name: 'Congelados',
    description: 'Productos congelados y helados',
    icon: '🧊',
    color: '#0ea5e9'
  },
  {
    id: 'despensa-basica',
    name: 'Despensa Básica',
    description: 'Granos, arroz, pasta, harinas',
    icon: '🌾',
    color: '#eab308'
  },
  {
    id: 'enlatados-conservas',
    name: 'Enlatados y Conservas',
    description: 'Productos enlatados y en conserva',
    icon: '🥫',
    color: '#71717a'
  },
  {
    id: 'aceites-condimentos',
    name: 'Aceites y Condimentos',
    description: 'Aceites, salsas, especias y condimentos',
    icon: '🧂',
    color: '#84cc16'
  },
  {
    id: 'limpieza-hogar',
    name: 'Limpieza del Hogar',
    description: 'Productos de limpieza y hogar',
    icon: '🧹',
    color: '#14b8a6'
  },
  {
    id: 'cuidado-personal',
    name: 'Cuidado Personal',
    description: 'Higiene y cuidado personal',
    icon: '🧴',
    color: '#ec4899'
  },
  {
    id: 'desechables',
    name: 'Desechables',
    description: 'Platos, vasos, servilletas desechables',
    icon: '🍽️',
    color: '#78716c'
  }
];

/**
 * Subcategorías detalladas (opcional)
 */
export const GROCERY_SUBCATEGORIES: CategoryConfig[] = [
  // Frutas y Verduras
  { id: 'frutas-frescas', name: 'Frutas Frescas', parentId: 'frutas-verduras', description: 'Frutas de temporada' },
  { id: 'verduras-frescas', name: 'Verduras Frescas', parentId: 'frutas-verduras', description: 'Verduras de temporada' },
  
  // Carnes y Embutidos
  { id: 'carne-res', name: 'Carne de Res', parentId: 'carnes-embutidos', description: 'Cortes de res' },
  { id: 'carne-cerdo', name: 'Carne de Cerdo', parentId: 'carnes-embutidos', description: 'Cortes de cerdo' },
  { id: 'pollo', name: 'Pollo', parentId: 'carnes-embutidos', description: 'Pollo y derivados' },
  { id: 'embutidos', name: 'Embutidos', parentId: 'carnes-embutidos', description: 'Jamón, salchichas, chorizo' },
  
  // Lácteos y Huevos
  { id: 'leche', name: 'Leche', parentId: 'lacteos-huevos', description: 'Leche entera, descremada, deslactosada' },
  { id: 'quesos', name: 'Quesos', parentId: 'lacteos-huevos', description: 'Todo tipo de quesos' },
  { id: 'yogurt', name: 'Yogurt', parentId: 'lacteos-huevos', description: 'Yogurt natural y con frutas' },
  { id: 'huevos', name: 'Huevos', parentId: 'lacteos-huevos', description: 'Huevos blancos y rojos' },
  
  // Bebidas
  { id: 'refrescos', name: 'Refrescos', parentId: 'bebidas-refrescos', description: 'Bebidas carbonatadas' },
  { id: 'jugos', name: 'Jugos', parentId: 'bebidas-refrescos', description: 'Jugos naturales y procesados' },
  { id: 'agua', name: 'Agua', parentId: 'bebidas-refrescos', description: 'Agua natural y mineral' },
  { id: 'cerveza', name: 'Cerveza', parentId: 'bebidas-refrescos', description: 'Cervezas nacionales e importadas' },
];

/**
 * Obtiene todas las categorías principales
 */
export const getAllCategories = (): string[] => {
  return ['Todas', ...GROCERY_CATEGORIES.map(cat => cat.name)];
};

/**
 * Obtiene todas las categorías principales (sin "Todas")
 */
export const getMainCategories = (): string[] => {
  return GROCERY_CATEGORIES.map(cat => cat.name);
};

/**
 * Obtiene el ID de una categoría por su nombre
 */
export const getCategoryId = (name: string): string | undefined => {
  const category = GROCERY_CATEGORIES.find(cat => cat.name === name);
  return category?.id;
};

/**
 * Obtiene el nombre de una categoría por su ID
 */
export const getCategoryName = (id: string): string | undefined => {
  const category = GROCERY_CATEGORIES.find(cat => cat.id === id);
  return category?.name;
};

/**
 * Obtiene el color de una categoría
 */
export const getCategoryColor = (nameOrId: string): string => {
  const category = GROCERY_CATEGORIES.find(
    cat => cat.name === nameOrId || cat.id === nameOrId
  );
  return category?.color || '#6b7280';
};

/**
 * Obtiene el icono de una categoría
 */
export const getCategoryIcon = (nameOrId: string): string => {
  const category = GROCERY_CATEGORIES.find(
    cat => cat.name === nameOrId || cat.id === nameOrId
  );
  return category?.icon || '📦';
};

/**
 * Obtiene las subcategorías de una categoría principal
 */
export const getSubcategories = (parentId: string): CategoryConfig[] => {
  return GROCERY_SUBCATEGORIES.filter(sub => sub.parentId === parentId);
};

/**
 * Exportar constantes para compatibilidad con código existente
 */
export const CATEGORIES = getMainCategories();
export const CATEGORIES_WITH_ALL = getAllCategories();

export default GROCERY_CATEGORIES;

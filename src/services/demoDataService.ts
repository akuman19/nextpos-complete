// Servicio para inicializar datos de demostración en Electron
import { User, Role } from '../types/auth';
import { Product, ProductCategory } from '../types/pos';

export interface DemoUser {
  id: string;
  email: string;
  password: string;
  name: string;
  role: string;
  phone?: string;
  isActive: boolean;
  createdAt: Date;
}

export interface DemoProduct {
  id: string;
  name: string;
  price: number;
  cost: number;
  stock: number;
  category: string;
  barcode?: string;
  description?: string;
  isActive: boolean;
}

// Usuarios de demostración predefinidos
export const demoUsers: DemoUser[] = [
  {
    id: 'demo-admin-001',
    email: 'admin@nextpos.com',
    password: 'admin123',
    name: 'Super Administrador',
    role: 'super_admin',
    phone: '+57 300 123 4567',
    isActive: true,
    createdAt: new Date('2024-01-01')
  },
  {
    id: 'demo-manager-001',
    email: 'manager@nextpos.com',
    password: 'manager123',
    name: 'Gerente Principal',
    role: 'manager',
    phone: '+57 300 234 5678',
    isActive: true,
    createdAt: new Date('2024-01-02')
  },
  {
    id: 'demo-cashier-001',
    email: 'cashier@nextpos.com',
    password: 'cashier123',
    name: 'Cajero Principal',
    role: 'cashier',
    phone: '+57 300 345 6789',
    isActive: true,
    createdAt: new Date('2024-01-03')
  },
  {
    id: 'demo-cashier-002',
    email: 'maria@nextpos.com',
    password: 'maria123',
    name: 'María González',
    role: 'cashier',
    phone: '+57 300 456 7890',
    isActive: true,
    createdAt: new Date('2024-01-04')
  },
  {
    id: 'demo-inventory-001',
    email: 'inventario@nextpos.com',
    password: 'inventario123',
    name: 'Carlos Inventario',
    role: 'inventory_clerk',
    phone: '+57 300 567 8901',
    isActive: true,
    createdAt: new Date('2024-01-05')
  }
];

// Productos de demostración
export const demoProducts: DemoProduct[] = [
  {
    id: 'prod-001',
    name: 'Coca Cola 350ml',
    price: 2500,
    cost: 1500,
    stock: 150,
    category: 'bebidas',
    barcode: '7702010001234',
    description: 'Bebida gaseosa sabor cola',
    isActive: true
  },
  {
    id: 'prod-002',
    name: 'Pan de Sal',
    price: 800,
    cost: 400,
    stock: 50,
    category: 'panaderia',
    barcode: '1234567890123',
    description: 'Pan fresco artesanal',
    isActive: true
  },
  {
    id: 'prod-003',
    name: 'Leche Entera 1L',
    price: 3200,
    cost: 2400,
    stock: 80,
    category: 'lacteos',
    barcode: '7702010002345',
    description: 'Leche fresca pasteurizada',
    isActive: true
  },
  {
    id: 'prod-004',
    name: 'Arroz Diana 500g',
    price: 2800,
    cost: 2000,
    stock: 200,
    category: 'granos',
    barcode: '7702010003456',
    description: 'Arroz blanco de primera calidad',
    isActive: true
  },
  {
    id: 'prod-005',
    name: 'Huevos x 12 unidades',
    price: 4500,
    cost: 3200,
    stock: 60,
    category: 'proteinas',
    barcode: '7702010004567',
    description: 'Huevos frescos tipo A',
    isActive: true
  },
  {
    id: 'prod-006',
    name: 'Aceite Girasol 500ml',
    price: 5200,
    cost: 3800,
    stock: 45,
    category: 'aceites',
    barcode: '7702010005678',
    description: 'Aceite refinado de girasol',
    isActive: true
  },
  {
    id: 'prod-007',
    name: 'Jabón de Baño',
    price: 1800,
    cost: 1200,
    stock: 120,
    category: 'aseo',
    barcode: '7702010006789',
    description: 'Jabón antibacterial',
    isActive: true
  },
  {
    id: 'prod-008',
    name: 'Café Molido 250g',
    price: 6800,
    cost: 4500,
    stock: 35,
    category: 'bebidas',
    barcode: '7702010007890',
    description: 'Café 100% colombiano',
    isActive: true
  },
  {
    id: 'prod-009',
    name: 'Papel Higiénico x4',
    price: 8500,
    cost: 6200,
    stock: 90,
    category: 'aseo',
    barcode: '7702010008901',
    description: 'Papel higiénico suave doble hoja',
    isActive: true
  },
  {
    id: 'prod-010',
    name: 'Yogurt Natural 200ml',
    price: 2200,
    cost: 1400,
    stock: 75,
    category: 'lacteos',
    barcode: '7702010009012',
    description: 'Yogurt natural sin azúcar',
    isActive: true
  }
];

// Categorías de demostración
export const demoCategories: ProductCategory[] = [
  { id: 'bebidas', name: 'Bebidas', description: 'Bebidas gaseosas, jugos y café', isActive: true },
  { id: 'panaderia', name: 'Panadería', description: 'Pan, pasteles y productos horneados', isActive: true },
  { id: 'lacteos', name: 'Lácteos', description: 'Leche, queso, yogurt y derivados', isActive: true },
  { id: 'granos', name: 'Granos y Cereales', description: 'Arroz, frijoles, lentejas', isActive: true },
  { id: 'proteinas', name: 'Proteínas', description: 'Huevos, carnes y pescados', isActive: true },
  { id: 'aceites', name: 'Aceites y Grasas', description: 'Aceites vegetales y mantequillas', isActive: true },
  { id: 'aseo', name: 'Aseo Personal', description: 'Jabones, champú y productos de higiene', isActive: true }
];

// Función para inicializar datos de demostración en Electron
export const initializeDemoData = async (): Promise<boolean> => {
  try {
    if (!window.electronAPI) {
      console.log('No está en modo Electron, saltando inicialización de datos demo');
      return false;
    }

    console.log('🎬 Inicializando datos de demostración...');

    // Verificar si ya existen datos
    const existingUsers = await window.electronAPI.db.users.getAll();
    if (existingUsers && existingUsers.length > 0) {
      console.log('✅ Ya existen usuarios, no se inicializan datos demo');
      return true;
    }

    // Inicializar usuarios
    console.log('👥 Creando usuarios de demostración...');
    for (const user of demoUsers) {
      await window.electronAPI.db.users.create({
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        phone: user.phone || '',
        isActive: user.isActive,
        password_hash: user.password, // En producción esto debería estar hasheado
        created_at: user.createdAt.toISOString(),
        updated_at: user.createdAt.toISOString()
      });
    }

    // Inicializar categorías
    console.log('📂 Creando categorías de productos...');
    for (const category of demoCategories) {
      await window.electronAPI.db.categories.create({
        id: category.id,
        name: category.name,
        description: category.description,
        is_active: category.isActive,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }

    // Inicializar productos
    console.log('📦 Creando productos de demostración...');
    for (const product of demoProducts) {
      await window.electronAPI.db.products.create({
        id: product.id,
        name: product.name,
        price: product.price,
        cost: product.cost,
        stock: product.stock,
        category_id: product.category,
        barcode: product.barcode || '',
        description: product.description || '',
        is_active: product.isActive,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString()
      });
    }

    // Crear algunas ventas de ejemplo para mostrar estadísticas
    console.log('💰 Creando ventas de ejemplo...');
    const sampleSales = [
      {
        id: 'sale-001',
        user_id: 'demo-cashier-001',
        customer_name: 'Cliente Contado',
        total: 12500,
        payment_method: 'efectivo',
        items: JSON.stringify([
          { productId: 'prod-001', name: 'Coca Cola 350ml', price: 2500, quantity: 2 },
          { productId: 'prod-002', name: 'Pan de Sal', price: 800, quantity: 3 },
          { productId: 'prod-003', name: 'Leche Entera 1L', price: 3200, quantity: 2 }
        ]),
        created_at: new Date(Date.now() - 86400000).toISOString() // Ayer
      },
      {
        id: 'sale-002',
        user_id: 'demo-cashier-002',
        customer_name: 'María Pérez',
        total: 18200,
        payment_method: 'tarjeta',
        items: JSON.stringify([
          { productId: 'prod-004', name: 'Arroz Diana 500g', price: 2800, quantity: 1 },
          { productId: 'prod-005', name: 'Huevos x 12 unidades', price: 4500, quantity: 2 },
          { productId: 'prod-008', name: 'Café Molido 250g', price: 6800, quantity: 1 }
        ]),
        created_at: new Date(Date.now() - 43200000).toISOString() // 12 horas atrás
      }
    ];

    for (const sale of sampleSales) {
      await window.electronAPI.db.sales.create(sale);
    }

    console.log('✅ Datos de demostración inicializados correctamente');
    return true;

  } catch (error) {
    console.error('❌ Error inicializando datos de demostración:', error);
    return false;
  }
};

// Función para obtener usuario por email y password
export const getDemoUserByCredentials = (email: string, password: string): DemoUser | null => {
  return demoUsers.find(user => 
    user.email.toLowerCase() === email.toLowerCase() && 
    user.password === password
  ) || null;
};

export default {
  demoUsers,
  demoProducts,
  demoCategories,
  initializeDemoData,
  getDemoUserByCredentials
};
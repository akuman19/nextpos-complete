import { User, Product, Sale, Customer } from '../types';

// Usuarios de demostración predeterminados
export const demoUsers: User[] = [
  {
    id: 'admin-demo',
    email: 'admin@nextpos.com',
    name: 'Super Administrador',
    displayName: 'Super Administrador',
    role: 'super_admin',
    permissions: ['all'],
    isActive: true,
    phone: '+1 234 567 8900',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'manager-demo',
    email: 'manager@nextpos.com',
    name: 'Gerente Principal',
    displayName: 'Gerente Principal',
    role: 'manager',
    permissions: ['products', 'sales', 'inventory', 'customers', 'reports'],
    isActive: true,
    phone: '+1 234 567 8901',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'cashier-demo',
    email: 'cashier@nextpos.com',
    name: 'Cajero Principal',
    displayName: 'Cajero Principal',
    role: 'cashier',
    permissions: ['sales', 'customers'],
    isActive: true,
    phone: '+1 234 567 8902',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Productos de demostración
export const demoProducts: Product[] = [
  {
    id: 'prod-001',
    name: 'Coca-Cola 355ml',
    description: 'Refresco de cola en lata',
    price: 1.50,
    cost: 0.80,
    barcode: '7501055300051',
    category: 'Bebidas',
    stock: 48,
    minStock: 10,
    supplier: 'Coca-Cola Company',
    image: '',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'prod-002',
    name: 'Pan Bimbo Blanco',
    description: 'Pan de caja blanco grande',
    price: 2.25,
    cost: 1.20,
    barcode: '7502210123456',
    category: 'Panadería',
    stock: 25,
    minStock: 5,
    supplier: 'Grupo Bimbo',
    image: '',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'prod-003',
    name: 'Leche Lala Entera 1L',
    description: 'Leche entera pasteurizada',
    price: 1.80,
    cost: 1.10,
    barcode: '7501031311234',
    category: 'Lácteos',
    stock: 32,
    minStock: 8,
    supplier: 'Grupo Lala',
    image: '',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'prod-004',
    name: 'Huevos San Juan 12 pzas',
    description: 'Huevos frescos de gallina',
    price: 3.50,
    cost: 2.00,
    barcode: '7501234567890',
    category: 'Lácteos',
    stock: 18,
    minStock: 6,
    supplier: 'Granjas San Juan',
    image: '',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'prod-005',
    name: 'Sabritas Original 45g',
    description: 'Papas fritas con sal',
    price: 1.00,
    cost: 0.55,
    barcode: '7501011123456',
    category: 'Snacks',
    stock: 60,
    minStock: 15,
    supplier: 'PepsiCo',
    image: '',
    isActive: true,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Clientes de demostración
export const demoCustomers: Customer[] = [
  {
    id: 'cust-001',
    name: 'María González',
    email: 'maria.gonzalez@email.com',
    phone: '+52 55 1234 5678',
    address: 'Av. Insurgentes 123, CDMX',
    isActive: true,
    totalPurchases: 15,
    lastPurchaseDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'cust-002',
    name: 'Juan Pérez',
    email: 'juan.perez@email.com',
    phone: '+52 55 2345 6789',
    address: 'Calle Reforma 456, CDMX',
    isActive: true,
    totalPurchases: 8,
    lastPurchaseDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  },
  {
    id: 'cust-003',
    name: 'Ana López',
    email: 'ana.lopez@email.com',
    phone: '+52 55 3456 7890',
    address: 'Blvd. Miguel de Cervantes 789, CDMX',
    isActive: true,
    totalPurchases: 23,
    lastPurchaseDate: new Date().toISOString(),
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  }
];

// Ventas de demostración (últimos 7 días)
export const demoSales: Sale[] = [
  {
    id: 'sale-001',
    timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // Ayer
    items: [
      { productId: 'prod-001', productName: 'Coca-Cola 355ml', quantity: 2, price: 1.50, total: 3.00 },
      { productId: 'prod-005', productName: 'Sabritas Original 45g', quantity: 1, price: 1.00, total: 1.00 }
    ],
    subtotal: 4.00,
    tax: 0.64,
    total: 4.64,
    paymentMethod: 'cash',
    cashierId: 'cashier-demo',
    cashierName: 'Cajero Principal',
    customerId: 'cust-001',
    customerName: 'María González',
    status: 'completed',
    createdAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString()
  },
  {
    id: 'sale-002',
    timestamp: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(), // Hace 6 horas
    items: [
      { productId: 'prod-002', productName: 'Pan Bimbo Blanco', quantity: 1, price: 2.25, total: 2.25 },
      { productId: 'prod-003', productName: 'Leche Lala Entera 1L', quantity: 2, price: 1.80, total: 3.60 }
    ],
    subtotal: 5.85,
    tax: 0.94,
    total: 6.79,
    paymentMethod: 'card',
    cashierId: 'cashier-demo',
    cashierName: 'Cajero Principal',
    customerId: 'cust-002',
    customerName: 'Juan Pérez',
    status: 'completed',
    createdAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    updatedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString()
  }
];

// Función para obtener los datos de demostración
export const getDemoData = () => {
  return {
    users: demoUsers,
    products: demoProducts,
    customers: demoCustomers,
    sales: demoSales
  };
};

// Función para verificar credenciales de demostración
export const validateDemoCredentials = (email: string, password: string): User | null => {
  const validCredentials = [
    { email: 'admin@nextpos.com', password: 'admin123' },
    { email: 'manager@nextpos.com', password: 'manager123' },
    { email: 'cashier@nextpos.com', password: 'cashier123' }
  ];

  const credential = validCredentials.find(c => c.email === email && c.password === password);
  if (!credential) return null;

  return demoUsers.find(user => user.email === email) || null;
};

// Función para inicializar datos de demostración en SQLite
export const initializeDemoData = async () => {
  try {
    console.log('🔄 Inicializando datos de demostración...');
    
    if (typeof window !== 'undefined' && window.electronAPI) {
      // Insertar usuarios de demostración
      for (const user of demoUsers) {
        await window.electronAPI.db.users.create(user);
      }
      
      // Insertar productos de demostración
      for (const product of demoProducts) {
        await window.electronAPI.db.products.create(product);
      }
      
      // Insertar clientes de demostración
      for (const customer of demoCustomers) {
        await window.electronAPI.db.customers.create(customer);
      }
      
      // Insertar ventas de demostración
      for (const sale of demoSales) {
        await window.electronAPI.db.sales.create(sale);
      }
      
      console.log('✅ Datos de demostración inicializados correctamente');
      return true;
    }
    
    return false;
  } catch (error) {
    console.error('❌ Error inicializando datos de demostración:', error);
    return false;
  }
};
import {
  collection,
  doc,
  getDocs,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  limit,
  onSnapshot,
  serverTimestamp,
  Timestamp
} from 'firebase/firestore';
import { db } from '../config/firebase';

// Detectar si estamos en Electron
const isElectron = typeof window !== 'undefined' && (window as any).electronAPI;

export interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  type: 'regular' | 'vip' | 'wholesale' | 'individual' | 'business';
  creditLimit?: number;
  currentCredit?: number;
  totalPurchases?: number;
  lastPurchase?: Date;
  points?: number;
  totalSpent?: number;
  visits?: number;
  lastVisit?: Date;
  registeredAt?: Date;
  notes?: string;
  credit?: number;
  isActive: boolean;
  createdAt: Date;
  updatedAt: Date;
}

export interface CustomerFilters {
  type?: 'individual' | 'business';
  isActive?: boolean;
  searchTerm?: string;
  hasCredit?: boolean;
}

interface FirebaseCustomerDocument {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
  taxId?: string;
  type: 'regular' | 'vip' | 'wholesale' | 'individual' | 'business';
  creditLimit?: number;
  currentCredit?: number;
  totalPurchases?: number;
  lastPurchase?: Timestamp;
  points?: number;
  totalSpent?: number;
  visits?: number;
  lastVisit?: Timestamp;
  registeredAt?: Timestamp;
  notes?: string;
  credit?: number;
  isActive: boolean;
  createdAt: Timestamp;
  updatedAt: Timestamp;
}

class CustomersService {
  private collectionRef = collection(db, 'customers');
  private listeners: { [key: string]: () => void } = {};

  // Create a new customer
  async createCustomer(customerData: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>): Promise<Customer> {
    try {
      const customerRef = doc(this.collectionRef);
      const timestamp = serverTimestamp() as Timestamp;

      const firebaseCustomer: FirebaseCustomerDocument = {
        ...customerData,
        id: customerRef.id,
        lastPurchase: customerData.lastPurchase ? Timestamp.fromDate(customerData.lastPurchase) : undefined,
        lastVisit: customerData.lastVisit ? Timestamp.fromDate(customerData.lastVisit) : undefined,
        registeredAt: customerData.registeredAt ? Timestamp.fromDate(customerData.registeredAt) : timestamp,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      // Guardar en Firebase
      console.log('💾 Guardando cliente en Firebase:', customerRef.id);
      await setDoc(customerRef, firebaseCustomer);
      console.log('✅ Cliente guardado en Firebase exitosamente');

      const createdCustomer = {
        ...customerData,
        id: customerRef.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 💾 GUARDAR EN SQLITE (ELECTRON)
      if (isElectron && (window as any).electronAPI) {
        try {
          const electronCustomer = {
            id: customerRef.id,
            name: customerData.name,
            email: customerData.email || null,
            phone: customerData.phone || null,
            address: customerData.address || null,
            city: null, // No está en el tipo Customer pero SQLite lo tiene
            tax_id: customerData.taxId || null,
            type: customerData.type || 'regular',
            notes: customerData.notes || null,
            points: customerData.points || 0,
            total_spent: customerData.totalSpent || 0,
            visits: customerData.visits || 0,
            total_purchases: customerData.totalPurchases || 0,
            last_purchase_date: customerData.lastPurchase?.toISOString() || null,
            last_visit: customerData.lastVisit?.toISOString() || null,
            registered_at: customerData.registeredAt?.toISOString() || new Date().toISOString(),
            is_active: customerData.isActive ? 1 : 0,
          };
          
          await (window as any).electronAPI.db.customers.cache([electronCustomer]);
          console.log('✅ Cliente guardado en SQLite:', customerRef.id);
        } catch (electronError) {
          console.error('⚠️ Error guardando en SQLite:', electronError);
          // No lanzar error, Firebase ya se guardó
        }
      } else {
        console.log('ℹ️ Modo web: SQLite no disponible, solo guardado en Firebase');
      }

      return createdCustomer;
    } catch (error: any) {
      console.error('❌ Error creating customer:', error);
      console.error('Error details:', error.message, error.code);
      
      // Mensaje de error más específico
      if (error.code === 'permission-denied') {
        throw new Error('No tienes permisos para crear clientes. Verifica las reglas de Firestore.');
      } else if (error.code === 'unavailable') {
        throw new Error('Servicio no disponible. Verifica tu conexión a internet.');
      } else {
        throw new Error(`No se pudo crear el cliente: ${error.message || 'Error desconocido'}`);
      }
    }
  }

  // Get all customers
  async getCustomers(filters?: CustomerFilters): Promise<Customer[]> {
    try {
      // 💾 LEER DE SQLITE EN ELECTRON (modo offline primero)
      if (isElectron && (window as any).electronAPI) {
        try {
          // Intentar obtener clientes de SQLite usando búsqueda vacía (devuelve todos)
          const electronCustomers = await (window as any).electronAPI.db.customers.search('');
          
          if (electronCustomers && electronCustomers.length > 0) {
            console.log('📦 Clientes cargados desde SQLite:', electronCustomers.length);
            
            // Convertir clientes de SQLite a formato Customer
            let customers = electronCustomers.map((c: any) => ({
              id: c.id,
              name: c.name,
              email: c.email || undefined,
              phone: c.phone || undefined,
              address: c.address || undefined,
              taxId: c.tax_id || undefined,
              type: c.type || 'regular',
              points: c.points || 0,
              totalSpent: c.total_spent || 0,
              visits: c.visits || 0,
              totalPurchases: c.total_purchases || 0,
              lastPurchase: c.last_purchase_date ? new Date(c.last_purchase_date) : undefined,
              lastVisit: c.last_visit ? new Date(c.last_visit) : undefined,
              registeredAt: c.registered_at ? new Date(c.registered_at) : undefined,
              notes: c.notes || undefined,
              isActive: Boolean(c.is_active),
              createdAt: new Date(c.created_at || Date.now()),
              updatedAt: new Date(c.updated_at || Date.now()),
            } as Customer));

            // Aplicar filtros
            if (filters?.type) {
              customers = customers.filter(customer => customer.type === filters.type);
            }

            if (filters?.isActive !== undefined) {
              customers = customers.filter(customer => customer.isActive === filters.isActive);
            }

            if (filters?.searchTerm) {
              const searchTerm = filters.searchTerm.toLowerCase();
              customers = customers.filter(customer =>
                customer.name.toLowerCase().includes(searchTerm) ||
                customer.email?.toLowerCase().includes(searchTerm) ||
                customer.phone?.includes(searchTerm) ||
                customer.taxId?.includes(searchTerm)
              );
            }

            if (filters?.hasCredit) {
              customers = customers.filter(customer => 
                customer.creditLimit && customer.creditLimit > 0
              );
            }

            return customers;
          }
        } catch (electronError) {
          console.warn('⚠️ Error leyendo de SQLite, intentando Firebase:', electronError);
        }
      }

      // FALLBACK: Leer de Firebase si no hay SQLite o falló
      let customerQuery = query(this.collectionRef, orderBy('name'));

      if (filters?.type) {
        customerQuery = query(customerQuery, where('type', '==', filters.type));
      }

      if (filters?.isActive !== undefined) {
        customerQuery = query(customerQuery, where('isActive', '==', filters.isActive));
      }

      const snapshot = await getDocs(customerQuery);
      let customers = snapshot.docs.map(doc => this.mapFirebaseCustomerToCustomer(doc.data() as FirebaseCustomerDocument));

      // Apply client-side filters
      if (filters?.searchTerm) {
        const searchTerm = filters.searchTerm.toLowerCase();
        customers = customers.filter(customer =>
          customer.name.toLowerCase().includes(searchTerm) ||
          customer.email?.toLowerCase().includes(searchTerm) ||
          customer.phone?.includes(searchTerm) ||
          customer.taxId?.includes(searchTerm)
        );
      }

      if (filters?.hasCredit) {
        customers = customers.filter(customer => 
          customer.creditLimit && customer.creditLimit > 0
        );
      }

      return customers;
    } catch (error) {
      console.error('Error getting customers:', error);
      throw new Error('No se pudieron obtener los clientes');
    }
  }

  // Get customer by ID
  async getCustomerById(id: string): Promise<Customer | null> {
    try {
      const customerDoc = await getDoc(doc(this.collectionRef, id));
      
      if (!customerDoc.exists()) {
        return null;
      }

      return this.mapFirebaseCustomerToCustomer(customerDoc.data() as FirebaseCustomerDocument);
    } catch (error) {
      console.error('Error getting customer by ID:', error);
      throw new Error('No se pudo obtener el cliente');
    }
  }

  // Get customer by email
  async getCustomerByEmail(email: string): Promise<Customer | null> {
    try {
      const customerQuery = query(this.collectionRef, where('email', '==', email), limit(1));
      const snapshot = await getDocs(customerQuery);

      if (snapshot.empty) {
        return null;
      }

      return this.mapFirebaseCustomerToCustomer(snapshot.docs[0].data() as FirebaseCustomerDocument);
    } catch (error) {
      console.error('Error getting customer by email:', error);
      throw new Error('No se pudo obtener el cliente por email');
    }
  }

  // Update customer
  async updateCustomer(id: string, updates: Partial<Customer>): Promise<Customer> {
    try {
      const customerRef = doc(this.collectionRef, id);
      const timestamp = serverTimestamp() as Timestamp;

      const updateData = {
        ...updates,
        lastPurchase: updates.lastPurchase ? Timestamp.fromDate(updates.lastPurchase) : undefined,
        updatedAt: timestamp,
      };

      await updateDoc(customerRef, updateData);

      const updatedDoc = await getDoc(customerRef);
      if (!updatedDoc.exists()) {
        throw new Error('Cliente no encontrado después de actualizar');
      }

      return this.mapFirebaseCustomerToCustomer(updatedDoc.data() as FirebaseCustomerDocument);
    } catch (error) {
      console.error('Error updating customer:', error);
      throw new Error('No se pudo actualizar el cliente');
    }
  }

  // Update customer credit
  async updateCredit(id: string, newCredit: number): Promise<void> {
    try {
      const customerRef = doc(this.collectionRef, id);
      await updateDoc(customerRef, {
        currentCredit: newCredit,
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      console.error('Error updating customer credit:', error);
      throw new Error('No se pudo actualizar el crédito del cliente');
    }
  }

  // Record a purchase
  async recordPurchase(id: string, amount: number): Promise<void> {
    try {
      const customer = await this.getCustomerById(id);
      if (!customer) {
        throw new Error('Cliente no encontrado');
      }

      const updates = {
        totalPurchases: (customer.totalPurchases || 0) + amount,
        lastPurchase: new Date(),
      };

      await this.updateCustomer(id, updates);
    } catch (error) {
      console.error('Error recording purchase:', error);
      throw new Error('No se pudo registrar la compra');
    }
  }

  // Delete customer (soft delete by setting isActive to false)
  async deleteCustomer(id: string): Promise<void> {
    try {
      await this.updateCustomer(id, { isActive: false });
    } catch (error) {
      console.error('Error deleting customer:', error);
      throw new Error('No se pudo eliminar el cliente');
    }
  }

  // Get customers with credit
  async getCustomersWithCredit(): Promise<Customer[]> {
    try {
      const customers = await this.getCustomers({ isActive: true });
      return customers.filter(customer => 
        customer.creditLimit && customer.creditLimit > 0
      );
    } catch (error) {
      console.error('Error getting customers with credit:', error);
      throw new Error('No se pudieron obtener los clientes con crédito');
    }
  }

  // Get top customers by purchases
  async getTopCustomers(limitCount: number = 10): Promise<Customer[]> {
    try {
      const customers = await this.getCustomers({ isActive: true });
      return customers
        .filter(customer => customer.totalPurchases && customer.totalPurchases > 0)
        .sort((a, b) => (b.totalPurchases || 0) - (a.totalPurchases || 0))
        .slice(0, limitCount);
    } catch (error) {
      console.error('Error getting top customers:', error);
      throw new Error('No se pudieron obtener los mejores clientes');
    }
  }

  // Real-time listener for customers
  subscribeToCustomers(callback: (customers: Customer[]) => void, filters?: CustomerFilters): () => void {
    const listenerId = `customers_${Date.now()}`;
    
    let customerQuery = query(this.collectionRef, orderBy('name'));

    if (filters?.type) {
      customerQuery = query(customerQuery, where('type', '==', filters.type));
    }

    if (filters?.isActive !== undefined) {
      customerQuery = query(customerQuery, where('isActive', '==', filters.isActive));
    }

    const unsubscribe = onSnapshot(customerQuery, (snapshot) => {
      let customers = snapshot.docs.map(doc => 
        this.mapFirebaseCustomerToCustomer(doc.data() as FirebaseCustomerDocument)
      );

      // Apply client-side filters
      if (filters?.searchTerm) {
        const searchTerm = filters.searchTerm.toLowerCase();
        customers = customers.filter(customer =>
          customer.name.toLowerCase().includes(searchTerm) ||
          customer.email?.toLowerCase().includes(searchTerm) ||
          customer.phone?.includes(searchTerm)
        );
      }

      callback(customers);
    }, (error) => {
      console.error('Error in customers subscription:', error);
    });

    this.listeners[listenerId] = unsubscribe;
    
    return () => {
      unsubscribe();
      delete this.listeners[listenerId];
    };
  }

  // Initialize with default customers
  async initializeDefaultCustomers(): Promise<void> {
    try {
      const existingCustomers = await this.getCustomers();
      if (existingCustomers.length > 0) {
        console.log('Customers already exist, skipping initialization');
        return;
      }

      const defaultCustomers: Omit<Customer, 'id' | 'createdAt' | 'updatedAt'>[] = [
        {
          name: "Cliente General",
          type: "individual",
          isActive: true
        },
        {
          name: "Juan Pérez",
          email: "juan.perez@email.com",
          phone: "+1234567890",
          type: "individual",
          creditLimit: 500,
          currentCredit: 0,
          isActive: true
        },
        {
          name: "Empresa ABC S.A.",
          email: "contacto@empresaabc.com",
          phone: "+1234567891",
          address: "Av. Principal 123",
          taxId: "20123456789",
          type: "business",
          creditLimit: 2000,
          currentCredit: 0,
          isActive: true
        }
      ];

      for (const customer of defaultCustomers) {
        await this.createCustomer(customer);
      }

      console.log('Default customers initialized');
    } catch (error) {
      console.error('Error initializing default customers:', error);
    }
  }

  // Cleanup all listeners
  cleanup(): void {
    Object.values(this.listeners).forEach(unsubscribe => unsubscribe());
    this.listeners = {};
  }

  // Helper method to map Firebase document to Customer
  private mapFirebaseCustomerToCustomer(doc: FirebaseCustomerDocument): Customer {
    return {
      id: doc.id,
      name: doc.name,
      email: doc.email,
      phone: doc.phone,
      address: doc.address,
      taxId: doc.taxId,
      type: doc.type,
      creditLimit: doc.creditLimit,
      currentCredit: doc.currentCredit,
      totalPurchases: doc.totalPurchases,
      lastPurchase: doc.lastPurchase?.toDate(),
      points: doc.points,
      totalSpent: doc.totalSpent,
      visits: doc.visits,
      lastVisit: doc.lastVisit?.toDate(),
      registeredAt: doc.registeredAt?.toDate(),
      notes: doc.notes,
      credit: doc.credit,
      isActive: doc.isActive,
      createdAt: doc.createdAt.toDate(),
      updatedAt: doc.updatedAt.toDate(),
    };
  }
}

export const customersService = new CustomersService();
export default customersService;
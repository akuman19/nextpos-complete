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
  Timestamp,
  DocumentReference
} from 'firebase/firestore';
import { db } from '../config/firebase';
import { Product } from '../types/inventory';
import { eventBus, SystemEvents } from './eventBus';
import { isDemoMode, wrapFirebaseCall } from '../config/demoConfig';
import { demoProducts } from './electronDemoService';
import { ErrorHandler } from '../utils/errorHandler';

// Detectar si estamos en Electron
const isElectron = typeof window !== 'undefined' && (window as any).electronAPI;

// Helper para mapear productos de demo a formato Product
const mapDemoProductToProduct = (p: any) => ({
  id: p.id,
  name: p.name,
  description: p.description || '',
  shortDescription: p.description?.substring(0, 100) || '',
  sku: p.barcode || p.id,
  barcode: p.barcode || '',
  qrCode: '',
  categoryId: p.category || 'general',
  tags: [p.category || 'general'],
  brand: p.supplier || '',
  price: p.price,
  cost: p.cost || 0,
  wholesalePrice: p.price * 0.8,
  compareAtPrice: p.price * 1.2,
  profitMargin: ((p.price - (p.cost || 0)) / p.price) * 100,
  stock: p.stock || 0,
  minStock: p.minStock || 0,
  maxStock: (p.stock || 0) * 10,
  reorderPoint: p.minStock || 0,
  reorderQuantity: (p.minStock || 0) * 2,
  reservedStock: 0,
  availableStock: p.stock || 0,
  committedStock: 0,
  images: [],
  thumbnail: '',
  status: p.isActive ? 'active' : 'inactive',
  isVisible: true,
  isFeatured: false,
  trackStock: true,
  allowBackorder: false,
  taxable: true,
  taxRate: 16,
  weight: 0,
  weightUnit: 'kg' as const,
  dimensions: { length: 0, width: 0, height: 0 },
  dimensionUnit: 'cm' as const,
  supplierId: p.supplier || '',
  supplierSku: '',
  location: '',
  notes: '',
  seoTitle: p.name,
  seoDescription: p.description || '',
  slug: p.name.toLowerCase().replace(/\s+/g, '-'),
  metaTags: [],
  customFields: {},
  createdAt: new Date(p.createdAt),
  updatedAt: new Date(p.updatedAt)
});

export interface ProductFilters {
  category?: string;
  minPrice?: number;
  maxPrice?: number;
  inStock?: boolean;
  isActive?: boolean;
  searchTerm?: string;
}

interface FirebaseProductDocument {
  id: string;
  name: string;
  description: string;
  shortDescription?: string;
  sku: string;
  barcode?: string;
  qrCode?: string;
  categoryId: string;
  tags: string[];
  brand?: string;
  price: number;
  cost: number;
  wholesalePrice?: number;
  compareAtPrice?: number;
  profitMargin: number;
  stock: number;
  minStock: number;
  maxStock?: number;
  reorderPoint: number;
  reorderQuantity: number;
  reservedStock: number;
  availableStock: number;
  weight?: number;
  dimensions?: {
    length: number;
    width: number;
    height: number;
  };
  trackStock: boolean;
  allowBackorder: boolean;
  taxable: boolean;
  isDigital: boolean;
  requiresShipping: boolean;
  hasVariants: boolean;
  supplierId?: string;
  alternativeSuppliers: string[];
  trackBatches: boolean;
  hasExpirationDate?: boolean;
  expirationDate?: Timestamp;
  manufacturingDate?: Timestamp;
  daysToExpireAlert?: number;
  images: string[];
  thumbnail?: string;
  metaTitle?: string;
  metaDescription?: string;
  searchKeywords: string[];
  status: 'active' | 'inactive' | 'draft' | 'archived';
  isVisible: boolean;
  isFeatured: boolean;
  allowReviews: boolean;
  viewCount: number;
  salesCount: number;
  averageRating?: number;
  reviewCount: number;
  createdAt: Timestamp;
  updatedAt: Timestamp;
  lastSoldAt?: Timestamp;
  lastReceivedAt?: Timestamp;
}

class ProductsService {
  private collectionRef = collection(db, 'products');
  private listeners: { [key: string]: () => void } = {};

  // Create a new product
  async createProduct(productData: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>): Promise<Product> {
    try {
      // 🎬 MODO DEMO/ELECTRON: Usar SQLite o datos locales
      if (isDemoMode()) {
        console.log('🎬 Modo demo - creando producto en SQLite');
        
        if (typeof window !== 'undefined' && window.electronAPI) {
          // Modo Electron - guardar en SQLite
          const newProduct: Product = {
            ...productData,
            id: `prod-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            createdAt: new Date(),
            updatedAt: new Date()
          };
          
          await window.electronAPI.db.products.create(newProduct);
          console.log('✅ Producto creado en SQLite:', newProduct.id);
          
          // Emitir evento
          eventBus.emit(SystemEvents.PRODUCT_ADDED, { product: newProduct });
          return newProduct;
        } else {
          // Modo web demo - simular creación
          const demoProduct: Product = {
            ...productData,
            id: `demo-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
            createdAt: new Date(),
            updatedAt: new Date()
          };
          
          console.log('✅ Producto demo creado:', demoProduct.id);
          eventBus.emit(SystemEvents.PRODUCT_ADDED, { product: demoProduct });
          return demoProduct;
        }
      }

      // 🌐 MODO FIREBASE: Crear en Firestore
      const productRef = doc(this.collectionRef);
      const timestamp = serverTimestamp() as Timestamp;

      // Crear el documento Firebase con las propiedades requeridas
      const firebaseProduct: Omit<FirebaseProductDocument, 'id' | 'createdAt' | 'updatedAt'> = {
        name: productData.name,
        description: productData.description,
        shortDescription: productData.shortDescription,
        sku: productData.sku,
        barcode: productData.barcode,
        qrCode: productData.qrCode,
        categoryId: productData.categoryId,
        tags: productData.tags || [],
        brand: productData.brand,
        price: productData.price,
        cost: productData.cost,
        wholesalePrice: productData.wholesalePrice,
        compareAtPrice: productData.compareAtPrice,
        profitMargin: productData.profitMargin,
        stock: productData.stock,
        minStock: productData.minStock,
        maxStock: productData.maxStock,
        reorderPoint: productData.reorderPoint,
        reorderQuantity: productData.reorderQuantity,
        reservedStock: productData.reservedStock || 0,
        availableStock: productData.availableStock || productData.stock,
        weight: productData.weight,
        dimensions: productData.dimensions,
        trackStock: productData.trackStock,
        allowBackorder: productData.allowBackorder,
        taxable: productData.taxable,
        isDigital: productData.isDigital,
        requiresShipping: productData.requiresShipping,
        hasVariants: productData.hasVariants,
        supplierId: productData.supplierId,
        alternativeSuppliers: productData.alternativeSuppliers || [],
        trackBatches: productData.trackBatches,
        hasExpirationDate: productData.hasExpirationDate || false,
        expirationDate: productData.expirationDate ? Timestamp.fromDate(productData.expirationDate) : undefined,
        manufacturingDate: productData.manufacturingDate ? Timestamp.fromDate(productData.manufacturingDate) : undefined,
        daysToExpireAlert: productData.daysToExpireAlert || 7,
        images: productData.images || [],
        thumbnail: productData.thumbnail,
        metaTitle: productData.metaTitle,
        metaDescription: productData.metaDescription,
        searchKeywords: productData.searchKeywords || [],
        status: productData.status,
        isVisible: productData.isVisible,
        isFeatured: productData.isFeatured,
        allowReviews: productData.allowReviews,
        viewCount: productData.viewCount || 0,
        salesCount: productData.salesCount || 0,
        averageRating: productData.averageRating,
        reviewCount: productData.reviewCount || 0,
        lastSoldAt: productData.lastSoldAt ? Timestamp.fromDate(productData.lastSoldAt) : undefined,
        lastReceivedAt: productData.lastReceivedAt ? Timestamp.fromDate(productData.lastReceivedAt) : undefined,
      };

      const docData = {
        ...firebaseProduct,
        id: productRef.id,
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      // Guardar en Firebase
      await setDoc(productRef, docData);

      const createdProduct = {
        ...productData,
        id: productRef.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };

      // 💾 GUARDAR EN SQLITE (ELECTRON)
      if (isElectron && (window as any).electronAPI) {
        try {
          const electronProduct = {
            id: productRef.id,
            name: productData.name,
            description: productData.description || '',
            sku: productData.sku,
            barcode: productData.barcode || null,
            price: productData.price,
            cost: productData.cost,
            stock: productData.stock,
            category: productData.categoryId,
            image_url: productData.images?.[0] || null,
            active: productData.status === 'active' ? 1 : 0,
            // Campos de vencimiento
            has_expiration_date: productData.hasExpirationDate ? 1 : 0,
            expiration_date: productData.expirationDate?.toISOString() || null,
            manufacturing_date: productData.manufacturingDate?.toISOString() || null,
            days_to_expire_alert: productData.daysToExpireAlert || 7,
          };
          
          await (window as any).electronAPI.db.products.cache([electronProduct]);
          console.log('✅ Producto guardado en SQLite:', productRef.id);
        } catch (electronError) {
          console.error('⚠️ Error guardando en SQLite:', electronError);
          // No lanzar error, Firebase ya se guardó
        }
      }

      // 🔔 Emitir evento de producto creado
      eventBus.emit(SystemEvents.PRODUCT_ADDED, { product: createdProduct });

      return createdProduct;
    } catch (error) {
      const appError = ErrorHandler.handle(error, {
        service: 'ProductsService',
        operation: 'createProduct'
      }, false);
      throw appError;
    }
  }

  // Get all products
  async getProducts(filters?: ProductFilters): Promise<Product[]> {
    try {
      // 🎬 MODO DEMO: Usar productos de demostración
      if (isDemoMode()) {
        console.log('🎬 Modo demo - usando productos de demostración');
        let products = demoProducts.map(mapDemoProductToProduct);

        // Aplicar filtros si existen
        if (filters) {
          if (filters.category) {
            products = products.filter(product => product.categoryId === filters.category);
          }
          if (filters.searchTerm) {
            const term = filters.searchTerm.toLowerCase();
            products = products.filter(product => 
              product.name.toLowerCase().includes(term) ||
              product.description.toLowerCase().includes(term) ||
              product.barcode.includes(term)
            );
          }
          if (filters.inStock) {
            products = products.filter(product => product.stock > 0);
          }
          if (filters.minPrice !== undefined) {
            products = products.filter(product => product.price >= filters.minPrice!);
          }
          if (filters.maxPrice !== undefined) {
            products = products.filter(product => product.price <= filters.maxPrice!);
          }
        }

        return products;
      }

      // 💾 LEER DE SQLITE EN ELECTRON (modo offline)
      if (isElectron && (window as any).electronAPI) {
        try {
          const electronProducts = await (window as any).electronAPI.db.products.getAllActive();
          
          if (electronProducts && electronProducts.length > 0) {
            console.log('📦 Productos cargados desde SQLite:', electronProducts.length);
            
            // Convertir productos de SQLite a formato Product
            let products = electronProducts.map((p: any) => ({
              id: p.id,
              name: p.name,
              description: p.description || '',
              sku: p.sku,
              barcode: p.barcode || '',
              categoryId: p.category || '',
              price: p.price,
              cost: p.cost || 0,
              stock: p.stock || 0,
              minStock: 0,
              reorderPoint: 0,
              reorderQuantity: 0,
              images: p.image_url ? [p.image_url] : [],
              status: p.active ? 'active' : 'inactive',
              isVisible: true,
              isFeatured: false,
              trackStock: true,
              allowBackorder: false,
              taxable: true,
              isDigital: false,
              requiresShipping: true,
              hasVariants: false,
              trackBatches: false,
              profitMargin: 0,
              tags: [],
              alternativeSuppliers: [],
              searchKeywords: [],
              allowReviews: true,
              viewCount: 0,
              salesCount: 0,
              reviewCount: 0,
              reservedStock: 0,
              availableStock: p.stock || 0,
              // Campos de vencimiento
              hasExpirationDate: Boolean(p.has_expiration_date),
              expirationDate: p.expiration_date ? new Date(p.expiration_date) : undefined,
              manufacturingDate: p.manufacturing_date ? new Date(p.manufacturing_date) : undefined,
              daysToExpireAlert: p.days_to_expire_alert || 7,
              createdAt: new Date(p.created_at || Date.now()),
              updatedAt: new Date(p.updated_at || Date.now()),
            } as Product));

            // Aplicar filtros
            if (filters?.searchTerm) {
              const searchTerm = filters.searchTerm.toLowerCase();
              products = products.filter(product =>
                product.name.toLowerCase().includes(searchTerm) ||
                product.sku.toLowerCase().includes(searchTerm) ||
                product.barcode?.toLowerCase().includes(searchTerm)
              );
            }

            if (filters?.category) {
              products = products.filter(product => product.categoryId === filters.category);
            }

            if (filters?.inStock) {
              products = products.filter(product => product.stock > 0);
            }

            if (filters?.minPrice !== undefined) {
              products = products.filter(product => product.price >= filters.minPrice!);
            }

            if (filters?.maxPrice !== undefined) {
              products = products.filter(product => product.price <= filters.maxPrice!);
            }

            return products;
          }
        } catch (electronError) {
          console.warn('⚠️ Error leyendo de SQLite, intentando Firebase:', electronError);
        }
      }

      // FALLBACK: Leer de Firebase si no hay SQLite o falló
      let productQuery = query(this.collectionRef, orderBy('name'));

      if (filters?.category) {
        productQuery = query(productQuery, where('category', '==', filters.category));
      }

      if (filters?.isActive !== undefined) {
        productQuery = query(productQuery, where('isActive', '==', filters.isActive));
      }

      if (filters?.inStock) {
        productQuery = query(productQuery, where('stock', '>', 0));
      }

      const snapshot = await getDocs(productQuery);
      let products = snapshot.docs.map(doc => this.mapFirebaseProductToProduct(doc.data() as FirebaseProductDocument));

      // Apply client-side filters
      if (filters?.searchTerm) {
        const searchTerm = filters.searchTerm.toLowerCase();
        products = products.filter(product =>
          product.name.toLowerCase().includes(searchTerm) ||
          product.sku.toLowerCase().includes(searchTerm) ||
          product.barcode?.toLowerCase().includes(searchTerm)
        );
      }

      if (filters?.minPrice !== undefined) {
        products = products.filter(product => product.price >= filters.minPrice!);
      }

      if (filters?.maxPrice !== undefined) {
        products = products.filter(product => product.price <= filters.maxPrice!);
      }

      return products;
    } catch (error) {
      // En caso de error, si estamos en modo demo, retornar productos de demostración
      if (isDemoMode()) {
        console.log('🎬 Error en productos - usando datos de demostración');
        return demoProducts.map(mapDemoProductToProduct);
      }
      
      const appError = ErrorHandler.handle(error, {
        service: 'ProductsService',
        operation: 'getProducts',
        filters
      }, false);
      throw appError;
    }
  }

  // Get product by ID
  async getProductById(id: string): Promise<Product | null> {
    try {
      // 🎬 MODO DEMO: Buscar en productos de demostración
      if (isDemoMode()) {
        const demoProduct = demoProducts.find(p => p.id === id);
        return demoProduct ? mapDemoProductToProduct(demoProduct) : null;
      }

      const productDoc = await getDoc(doc(this.collectionRef, id));
      
      if (!productDoc.exists()) {
        return null;
      }

      return this.mapFirebaseProductToProduct(productDoc.data() as FirebaseProductDocument);
    } catch (error) {
      // En modo demo, buscar en productos de demostración como fallback
      if (isDemoMode()) {
        const demoProduct = demoProducts.find(p => p.id === id);
        return demoProduct ? mapDemoProductToProduct(demoProduct) : null;
      }
      
      const appError = ErrorHandler.handle(error, {
        service: 'ProductsService',
        operation: 'getProductById',
        productId: id
      }, false);
      throw appError;
    }
  }

  // Get product by barcode or SKU
  async findProductByBarcode(barcode: string): Promise<Product | null> {
    try {
      // 🎬 MODO DEMO: Buscar en productos de demostración
      if (isDemoMode()) {
        const demoProduct = demoProducts.find(p => p.barcode === barcode);
        return demoProduct ? mapDemoProductToProduct(demoProduct) : null;
      }

      // Try barcode first
      let productQuery = query(this.collectionRef, where('barcode', '==', barcode), limit(1));
      let snapshot = await getDocs(productQuery);

      if (snapshot.empty) {
        return null;
      }

      return this.mapFirebaseProductToProduct(snapshot.docs[0].data() as FirebaseProductDocument);
    } catch (error) {
      console.error('Error getting product by barcode:', error);
      
      // En modo demo, buscar en productos de demostración como fallback
      if (isDemoMode()) {
        const demoProduct = demoProducts.find(p => p.barcode === barcode);
        return demoProduct ? mapDemoProductToProduct(demoProduct) : null;
      }
      
      throw new Error('No se pudo obtener el producto por código de barras');
    }
  }

  // Get product by barcode or SKU
  async getProductByCode(code: string): Promise<Product | null> {
    try {
      // Try barcode first
      let productQuery = query(this.collectionRef, where('barcode', '==', code), limit(1));
      let snapshot = await getDocs(productQuery);

      if (snapshot.empty) {
        // Try SKU
        productQuery = query(this.collectionRef, where('sku', '==', code), limit(1));
        snapshot = await getDocs(productQuery);
      }

      if (snapshot.empty) {
        return null;
      }

      return this.mapFirebaseProductToProduct(snapshot.docs[0].data() as FirebaseProductDocument);
    } catch (error) {
      console.error('Error getting product by code:', error);
      throw new Error('No se pudo obtener el producto por código');
    }
  }

  // Update product
  async updateProduct(id: string, updates: Partial<Product>): Promise<Product> {
    try {
      const productRef = doc(this.collectionRef, id);
      const timestamp = serverTimestamp() as Timestamp;

      const updateData = {
        ...updates,
        updatedAt: timestamp,
      };

      await updateDoc(productRef, updateData);

      const updatedDoc = await getDoc(productRef);
      if (!updatedDoc.exists()) {
        throw new Error('Producto no encontrado después de actualizar');
      }

      const updatedProduct = this.mapFirebaseProductToProduct(updatedDoc.data() as FirebaseProductDocument);

      // 🔔 Emitir evento de producto actualizado
      eventBus.emit(SystemEvents.PRODUCT_UPDATED, { product: updatedProduct });

      return updatedProduct;
    } catch (error) {
      console.error('Error updating product:', error);
      throw new Error('No se pudo actualizar el producto');
    }
  }

  // Update product stock
  async updateStock(id: string, newStock: number): Promise<void> {
    try {
      const productRef = doc(this.collectionRef, id);
      await updateDoc(productRef, {
        stock: newStock,
        updatedAt: serverTimestamp(),
      });

      // 🔔 Emitir evento de stock actualizado
      eventBus.emit(SystemEvents.STOCK_UPDATED, { 
        productId: id, 
        newStock,
        timestamp: new Date() 
      });
    } catch (error) {
      console.error('Error updating stock:', error);
      throw new Error('No se pudo actualizar el stock');
    }
  }

  // Reduce stock (for sales)
  async reduceStock(id: string, quantity: number): Promise<void> {
    try {
      const product = await this.getProductById(id);
      if (!product) {
        throw new Error('Producto no encontrado');
      }

      const newStock = Math.max(0, product.stock - quantity);
      await this.updateStock(id, newStock);

      // Verificar si el stock está bajo
      if (newStock <= product.minStock && newStock > 0) {
        // 🔔 Emitir alerta de stock bajo
        eventBus.emit(SystemEvents.STOCK_LOW, { 
          product, 
          currentStock: newStock,
          minStock: product.minStock 
        });
      }
    } catch (error) {
      console.error('Error reducing stock:', error);
      throw new Error('No se pudo reducir el stock');
    }
  }

  // Delete product (soft delete by setting status to inactive)
  async deleteProduct(id: string): Promise<void> {
    try {
      await this.updateProduct(id, { status: 'inactive' });
      
      // 🔔 Emitir evento de producto eliminado
      eventBus.emit(SystemEvents.PRODUCT_DELETED, { productId: id });
    } catch (error) {
      console.error('Error deleting product:', error);
      throw new Error('No se pudo eliminar el producto');
    }
  }

  // Get categories
  async getCategories(): Promise<string[]> {
    try {
      const snapshot = await getDocs(this.collectionRef);
      const categories = new Set<string>();
      
      snapshot.docs.forEach(doc => {
        const data = doc.data() as FirebaseProductDocument;
        if (data.categoryId) {
          categories.add(data.categoryId);
        }
      });

      return Array.from(categories).sort();
    } catch (error) {
      console.error('Error getting categories:', error);
      throw new Error('No se pudieron obtener las categorías');
    }
  }

  // Get low stock products
  async getLowStockProducts(): Promise<Product[]> {
    try {
      const products = await this.getProducts({ isActive: true });
      return products.filter(product => 
        product.stock <= (product.minStock || 5)
      );
    } catch (error) {
      console.error('Error getting low stock products:', error);
      throw new Error('No se pudieron obtener los productos con stock bajo');
    }
  }

  // Real-time listener for products
  subscribeToProducts(callback: (products: Product[]) => void, filters?: ProductFilters): () => void {
    const listenerId = `products_${Date.now()}`;
    
    let productQuery = query(this.collectionRef, orderBy('name'));

    if (filters?.category) {
      productQuery = query(productQuery, where('category', '==', filters.category));
    }

    if (filters?.isActive !== undefined) {
      productQuery = query(productQuery, where('isActive', '==', filters.isActive));
    }

    const unsubscribe = onSnapshot(productQuery, (snapshot) => {
      let products = snapshot.docs.map(doc => 
        this.mapFirebaseProductToProduct(doc.data() as FirebaseProductDocument)
      );

      // Apply client-side filters
      if (filters?.searchTerm) {
        const searchTerm = filters.searchTerm.toLowerCase();
        products = products.filter(product =>
          product.name.toLowerCase().includes(searchTerm) ||
          product.sku.toLowerCase().includes(searchTerm) ||
          product.barcode?.toLowerCase().includes(searchTerm)
        );
      }

      callback(products);
    }, (error) => {
      console.error('Error in products subscription:', error);
    });

    this.listeners[listenerId] = unsubscribe;
    
    return () => {
      unsubscribe();
      delete this.listeners[listenerId];
    };
  }

  // Initialize with default products
  async initializeDefaultProducts(): Promise<void> {
    try {
      const existingProducts = await this.getProducts();
      if (existingProducts.length > 0) {
        console.log('Products already exist, skipping initialization');
        return;
      }

      const defaultProducts: Omit<Product, 'id' | 'createdAt' | 'updatedAt'>[] = [
        {
          name: "Coca-Cola 400ml",
          price: 3500,
          categoryId: "Bebidas y Refrescos",
          stock: 120,
          sku: "BEB-COC-400",
          description: "Gaseosa Coca-Cola personal 400ml",
          minStock: 20,
          barcode: "7702011057532",
          status: 'active',
          // Propiedades requeridas por Product
          shortDescription: "Coca-Cola 400ml",
          tags: ["gaseosa", "bebida", "coca-cola"],
          cost: 2200,
          profitMargin: 37,
          reorderPoint: 30,
          reorderQuantity: 200,
          reservedStock: 0,
          availableStock: 120,
          trackStock: true,
          allowBackorder: false,
          taxable: true,
          isDigital: false,
          requiresShipping: false,
          hasVariants: false,
          alternativeSuppliers: [],
          trackBatches: false,
          hasExpirationDate: false,
          images: [],
          searchKeywords: ["coca", "cola", "gaseosa", "bebida"],
          isVisible: true,
          isFeatured: false,
          allowReviews: true,
          viewCount: 0,
          salesCount: 0,
          reviewCount: 0,
          variants: [],
          batches: []
        },
        {
          name: "Pan Tajado Bimbo",
          price: 8900,
          categoryId: "Panadería y Pastelería",
          stock: 45,
          sku: "PAN-BIM-TAJ",
          description: "Pan tajado blanco 450g",
          minStock: 10,
          barcode: "7702001050017",
          status: 'active',
          // Propiedades requeridas por Product
          shortDescription: "Pan tajado 450g",
          tags: ["pan", "tajado", "bimbo"],
          cost: 6500,
          profitMargin: 27,
          reorderPoint: 15,
          reorderQuantity: 60,
          reservedStock: 0,
          availableStock: 45,
          trackStock: true,
          allowBackorder: false,
          taxable: true,
          isDigital: false,
          requiresShipping: false,
          hasVariants: false,
          alternativeSuppliers: [],
          trackBatches: false,
          hasExpirationDate: true,
          expirationDate: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // 5 días desde hoy
          daysToExpireAlert: 3,
          images: [],
          searchKeywords: ["pan", "tajado", "bimbo", "blanco"],
          isVisible: true,
          isFeatured: false,
          allowReviews: true,
          viewCount: 0,
          salesCount: 0,
          reviewCount: 0,
          variants: [],
          batches: []
        },
        {
          name: "Leche Alquería Entera 1L",
          price: 5500,
          categoryId: "Lácteos y Huevos",
          stock: 80,
          sku: "LAC-ALQ-ENT",
          description: "Leche entera pasteurizada Alquería 1 litro",
          minStock: 15,
          barcode: "7702001028795",
          status: 'active',
          // Propiedades requeridas por Product
          shortDescription: "Leche Alquería 1L",
          tags: ["leche", "alqueria", "lacteos"],
          cost: 4200,
          profitMargin: 24,
          reorderPoint: 20,
          reorderQuantity: 100,
          reservedStock: 0,
          availableStock: 80,
          trackStock: true,
          allowBackorder: false,
          taxable: true,
          isDigital: false,
          requiresShipping: false,
          hasVariants: false,
          alternativeSuppliers: [],
          trackBatches: false,
          hasExpirationDate: true,
          expirationDate: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000), // 10 días desde hoy
          daysToExpireAlert: 7,
          images: [],
          searchKeywords: ["leche", "alqueria", "entera", "litro"],
          isVisible: true,
          isFeatured: false,
          allowReviews: true,
          viewCount: 0,
          salesCount: 0,
          reviewCount: 0,
          variants: [],
          batches: []
        }
      ];

      for (const product of defaultProducts) {
        await this.createProduct(product);
      }

      console.log('Default products initialized');
    } catch (error) {
      console.error('Error initializing default products:', error);
    }
  }

  // Cleanup all listeners
  cleanup(): void {
    Object.values(this.listeners).forEach(unsubscribe => unsubscribe());
    this.listeners = {};
  }

  // Helper method to map Firebase document to Product
  private mapFirebaseProductToProduct(doc: FirebaseProductDocument): Product {
    return {
      id: doc.id,
      name: doc.name,
      price: doc.price,
      categoryId: doc.categoryId,
      stock: doc.stock,
      sku: doc.sku,
      description: doc.description,
      shortDescription: doc.shortDescription,
      minStock: doc.minStock,
      barcode: doc.barcode,
      qrCode: doc.qrCode,
      tags: doc.tags || [],
      brand: doc.brand,
      cost: doc.cost,
      wholesalePrice: doc.wholesalePrice,
      compareAtPrice: doc.compareAtPrice,
      profitMargin: doc.profitMargin,
      maxStock: doc.maxStock,
      reorderPoint: doc.reorderPoint,
      reorderQuantity: doc.reorderQuantity,
      reservedStock: doc.reservedStock,
      availableStock: doc.availableStock,
      weight: doc.weight,
      dimensions: doc.dimensions,
      trackStock: doc.trackStock,
      allowBackorder: doc.allowBackorder,
      taxable: doc.taxable,
      isDigital: doc.isDigital,
      requiresShipping: doc.requiresShipping,
      hasVariants: doc.hasVariants,
      variants: [], // Se llenarían desde otra consulta si es necesario
      supplierId: doc.supplierId,
      alternativeSuppliers: doc.alternativeSuppliers || [],
      trackBatches: doc.trackBatches,
      batches: [], // Se llenarían desde otra consulta si es necesario
      hasExpirationDate: doc.hasExpirationDate || false,
      expirationDate: doc.expirationDate?.toDate(),
      manufacturingDate: doc.manufacturingDate?.toDate(),
      daysToExpireAlert: doc.daysToExpireAlert || 7,
      images: doc.images || [],
      thumbnail: doc.thumbnail,
      metaTitle: doc.metaTitle,
      metaDescription: doc.metaDescription,
      searchKeywords: doc.searchKeywords || [],
      status: doc.status,
      isVisible: doc.isVisible,
      isFeatured: doc.isFeatured,
      allowReviews: doc.allowReviews,
      viewCount: doc.viewCount || 0,
      salesCount: doc.salesCount || 0,
      averageRating: doc.averageRating,
      reviewCount: doc.reviewCount || 0,
      createdAt: doc.createdAt.toDate(),
      updatedAt: doc.updatedAt.toDate(),
      lastSoldAt: doc.lastSoldAt?.toDate(),
      lastReceivedAt: doc.lastReceivedAt?.toDate(),
    };
  }
}

export const productsService = new ProductsService();
export default productsService;
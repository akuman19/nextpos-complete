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

      await setDoc(productRef, docData);

      return {
        ...productData,
        id: productRef.id,
        createdAt: new Date(),
        updatedAt: new Date(),
      };
    } catch (error) {
      console.error('Error creating product:', error);
      throw new Error('No se pudo crear el producto');
    }
  }

  // Get all products
  async getProducts(filters?: ProductFilters): Promise<Product[]> {
    try {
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
      console.error('Error getting products:', error);
      throw new Error('No se pudieron obtener los productos');
    }
  }

  // Get product by ID
  async getProductById(id: string): Promise<Product | null> {
    try {
      const productDoc = await getDoc(doc(this.collectionRef, id));
      
      if (!productDoc.exists()) {
        return null;
      }

      return this.mapFirebaseProductToProduct(productDoc.data() as FirebaseProductDocument);
    } catch (error) {
      console.error('Error getting product by ID:', error);
      throw new Error('No se pudo obtener el producto');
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

      return this.mapFirebaseProductToProduct(updatedDoc.data() as FirebaseProductDocument);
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
    } catch (error) {
      console.error('Error reducing stock:', error);
      throw new Error('No se pudo reducir el stock');
    }
  }

  // Delete product (soft delete by setting status to inactive)
  async deleteProduct(id: string): Promise<void> {
    try {
      await this.updateProduct(id, { status: 'inactive' });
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
          name: "Café Americano Grande",
          price: 4.50,
          categoryId: "bebidas-calientes",
          stock: 50,
          sku: "CAF-AME-GRA",
          description: "Café americano de 16oz con granos premium",
          minStock: 10,
          barcode: "7501234567890",
          status: 'active',
          // Propiedades requeridas por Product
          shortDescription: "Café americano premium",
          tags: ["cafe", "bebida", "caliente"],
          cost: 2.25,
          profitMargin: 50,
          reorderPoint: 10,
          reorderQuantity: 25,
          reservedStock: 0,
          availableStock: 50,
          trackStock: true,
          allowBackorder: false,
          taxable: true,
          isDigital: false,
          requiresShipping: false,
          hasVariants: false,
          alternativeSuppliers: [],
          trackBatches: false,
          images: [],
          searchKeywords: ["cafe", "americano", "bebida"],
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
          name: "Croissant de Mantequilla",
          price: 3.00,
          categoryId: "panaderia",
          stock: 25,
          sku: "PAN-CRO-MAN",
          description: "Croissant francés recién horneado",
          minStock: 5,
          barcode: "7501234567891",
          status: 'active',
          // Propiedades requeridas por Product
          shortDescription: "Croissant francés",
          tags: ["pan", "croissant", "frances"],
          cost: 1.50,
          profitMargin: 50,
          reorderPoint: 5,
          reorderQuantity: 15,
          reservedStock: 0,
          availableStock: 25,
          trackStock: true,
          allowBackorder: false,
          taxable: true,
          isDigital: false,
          requiresShipping: false,
          hasVariants: false,
          alternativeSuppliers: [],
          trackBatches: false,
          images: [],
          searchKeywords: ["croissant", "pan", "mantequilla"],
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
          name: "Sandwich Club Premium",
          price: 12.50,
          categoryId: "comida",
          stock: 15,
          sku: "COM-SAN-CLU",
          description: "Sandwich club con pavo, jamón y queso",
          minStock: 3,
          barcode: "7501234567892",
          status: 'active',
          // Propiedades requeridas por Product
          shortDescription: "Sandwich club premium",
          tags: ["sandwich", "club", "comida"],
          cost: 6.25,
          profitMargin: 50,
          reorderPoint: 3,
          reorderQuantity: 10,
          reservedStock: 0,
          availableStock: 15,
          trackStock: true,
          allowBackorder: false,
          taxable: true,
          isDigital: false,
          requiresShipping: false,
          hasVariants: false,
          alternativeSuppliers: [],
          trackBatches: false,
          images: [],
          searchKeywords: ["sandwich", "club", "pavo", "jamon"],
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
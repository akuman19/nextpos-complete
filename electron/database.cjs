/**
 * Base de Datos SQLite para Electron - Quantum POS
 * Almacenamiento local persistente para la aplicación de escritorio
 */

const Database = require('better-sqlite3');
const path = require('path');
const { app } = require('electron');
const fs = require('fs');
const crypto = require('crypto');

class ElectronDatabase {
  constructor() {
    this.db = null;
    this.dbPath = null;
    this.currentVersion = 2; // ⬆️ Incrementar versión para ejecutar migraciones
  }

  /**
   * Hashear contraseña usando SHA-256
   */
  hashPassword(password) {
    return crypto.createHash('sha256').update(password).digest('hex');
  }

  /**
   * Verificar contraseña
   */
  verifyPassword(password, hash) {
    return this.hashPassword(password) === hash;
  }

  /**
   * Limpiar datos de usuario (eliminar password_hash)
   */
  sanitizeUser(user) {
    if (!user) return null;
    
    const { password_hash, ...sanitizedUser } = user;
    return {
      ...sanitizedUser,
      permissions: sanitizedUser.permissions ? 
        (typeof sanitizedUser.permissions === 'string' ? JSON.parse(sanitizedUser.permissions) : sanitizedUser.permissions) 
        : {},
      active: Boolean(sanitizedUser.active)
    };
  }

  /**
   * Limpiar array de usuarios
   */
  sanitizeUsers(users) {
    return users.map(user => this.sanitizeUser(user));
  }

  /**
   * Inicializar base de datos
   */
  initialize() {
    try {
      // Obtener ruta de datos de usuario
      const userDataPath = app.getPath('userData');
      const dbFolder = path.join(userDataPath, 'database');
      
      // Crear carpeta si no existe
      if (!fs.existsSync(dbFolder)) {
        fs.mkdirSync(dbFolder, { recursive: true });
      }

      // Ruta de la base de datos
      this.dbPath = path.join(dbFolder, 'quantum-pos.db');
      
      console.log(`📁 Base de datos SQLite: ${this.dbPath}`);

      // Abrir o crear base de datos
      this.db = new Database(this.dbPath, {
        verbose: process.env.NODE_ENV === 'development' ? console.log : null
      });

      // Habilitar foreign keys
      this.db.pragma('foreign_keys = ON');
      this.db.pragma('journal_mode = WAL'); // Write-Ahead Logging para mejor performance

      // Crear tablas
      this.createTables();

      // Ejecutar migraciones
      this.migrate();

      console.log('✅ Base de datos SQLite inicializada correctamente');
      return true;
    } catch (error) {
      console.error('❌ Error inicializando base de datos SQLite:', error);
      throw error;
    }
  }

  /**
   * Crear tablas iniciales
   */
  createTables() {
    // Tabla de versión de base de datos
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS db_version (
        version INTEGER PRIMARY KEY,
        applied_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Tabla de ventas
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sales (
        id TEXT PRIMARY KEY,
        customer_id TEXT,
        employee_id TEXT,
        items TEXT NOT NULL,
        subtotal REAL NOT NULL,
        tax REAL DEFAULT 0,
        discount REAL DEFAULT 0,
        tip_amount REAL DEFAULT 0,
        tip_type TEXT,
        tip_percentage REAL,
        total REAL NOT NULL,
        payment_method TEXT NOT NULL,
        payment_status TEXT DEFAULT 'completed',
        notes TEXT,
        synced INTEGER DEFAULT 0,
        sync_attempts INTEGER DEFAULT 0,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Índices para ventas
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_sales_customer ON sales(customer_id);
      CREATE INDEX IF NOT EXISTS idx_sales_synced ON sales(synced);
      CREATE INDEX IF NOT EXISTS idx_sales_created ON sales(created_at);
    `);

    // Tabla de productos (cache)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS products (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        description TEXT,
        sku TEXT,
        barcode TEXT,
        price REAL NOT NULL,
        cost REAL,
        stock INTEGER DEFAULT 0,
        category TEXT,
        image_url TEXT,
        active INTEGER DEFAULT 1,
        has_expiration_date INTEGER DEFAULT 0,
        expiration_date TEXT,
        manufacturing_date TEXT,
        days_to_expire_alert INTEGER DEFAULT 7,
        last_synced DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Índices para productos
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_products_barcode ON products(barcode);
      CREATE INDEX IF NOT EXISTS idx_products_sku ON products(sku);
      CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);
      CREATE INDEX IF NOT EXISTS idx_products_active ON products(active);
    `);

    // Tabla de clientes (cache)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS customers (
        id TEXT PRIMARY KEY,
        name TEXT NOT NULL,
        email TEXT,
        phone TEXT,
        address TEXT,
        city TEXT,
        tax_id TEXT,
        type TEXT DEFAULT 'regular',
        notes TEXT,
        points INTEGER DEFAULT 0,
        total_spent REAL DEFAULT 0,
        visits INTEGER DEFAULT 0,
        total_purchases REAL DEFAULT 0,
        last_purchase_date DATETIME,
        last_visit DATETIME,
        registered_at DATETIME,
        is_active INTEGER DEFAULT 1,
        last_synced DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Índices para clientes
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_customers_email ON customers(email);
      CREATE INDEX IF NOT EXISTS idx_customers_phone ON customers(phone);
      CREATE INDEX IF NOT EXISTS idx_customers_name ON customers(name);
    `);

    // Tabla de cola de sincronización
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS sync_queue (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        operation TEXT NOT NULL,
        table_name TEXT NOT NULL,
        record_id TEXT NOT NULL,
        data TEXT NOT NULL,
        synced INTEGER DEFAULT 0,
        attempts INTEGER DEFAULT 0,
        error TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        synced_at DATETIME
      );
    `);

    // Índices para sync_queue
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_sync_queue_synced ON sync_queue(synced);
      CREATE INDEX IF NOT EXISTS idx_sync_queue_table ON sync_queue(table_name);
    `);

    // Tabla de configuración
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
      );
    `);

    // Tabla de propinas
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS tips (
        id TEXT PRIMARY KEY,
        sale_id TEXT NOT NULL,
        amount REAL NOT NULL,
        tip_type TEXT NOT NULL,
        percentage REAL,
        employee_id TEXT,
        payment_method TEXT,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY (sale_id) REFERENCES sales(id) ON DELETE CASCADE
      );
    `);

    // Índices para propinas
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_tips_sale ON tips(sale_id);
      CREATE INDEX IF NOT EXISTS idx_tips_employee ON tips(employee_id);
      CREATE INDEX IF NOT EXISTS idx_tips_created ON tips(created_at);
    `);

    // Tabla de preguntas de seguridad
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS security_questions (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        user_id TEXT NOT NULL,
        question_id TEXT NOT NULL,
        answer_hash TEXT NOT NULL,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        UNIQUE(user_id, question_id)
      );
    `);

    // Índices para preguntas de seguridad
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_security_questions_user ON security_questions(user_id);
      CREATE INDEX IF NOT EXISTS idx_security_questions_question ON security_questions(question_id);
    `);

    // Tabla de usuarios (cache local)
    this.db.exec(`
      CREATE TABLE IF NOT EXISTS users (
        id TEXT PRIMARY KEY,
        uid TEXT NOT NULL UNIQUE,
        email TEXT NOT NULL UNIQUE,
        name TEXT NOT NULL,
        phone TEXT,
        password_hash TEXT NOT NULL,
        role TEXT NOT NULL DEFAULT 'cashier',
        permissions TEXT,
        active INTEGER DEFAULT 1,
        created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        updated_at DATETIME DEFAULT CURRENT_TIMESTAMP,
        last_login DATETIME,
        last_synced DATETIME DEFAULT CURRENT_TIMESTAMP,
        created_by TEXT
      );
    `);

    // Índices para usuarios
    this.db.exec(`
      CREATE INDEX IF NOT EXISTS idx_users_uid ON users(uid);
      CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
      CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
      CREATE INDEX IF NOT EXISTS idx_users_active ON users(active);
    `);

    console.log('✅ Tablas creadas correctamente');
  }

  /**
   * Sistema de migraciones
   */
  migrate() {
    const currentVersion = this.getCurrentVersion();
    
    if (currentVersion < this.currentVersion) {
      console.log(`🔄 Migrando base de datos de v${currentVersion} a v${this.currentVersion}`);
      
      // Ejecutar migraciones según versión
      for (let version = currentVersion + 1; version <= this.currentVersion; version++) {
        this.executeMigration(version);
      }
      
      // Actualizar versión
      this.setVersion(this.currentVersion);
      console.log(`✅ Migración completada a v${this.currentVersion}`);
    }
  }

  /**
   * Obtener versión actual
   */
  getCurrentVersion() {
    try {
      const row = this.db.prepare('SELECT MAX(version) as version FROM db_version').get();
      return row?.version || 0;
    } catch (error) {
      return 0;
    }
  }

  /**
   * Establecer versión
   */
  setVersion(version) {
    this.db.prepare('INSERT INTO db_version (version) VALUES (?)').run(version);
  }

  /**
   * Ejecutar migración específica
   */
  executeMigration(version) {
    console.log(`📦 Ejecutando migración v${version}`);
    
    switch (version) {
      case 1:
        // Migración inicial (ya creada en createTables)
        break;
      
      case 2:
        // Migración v2: Agregar campos de vencimiento a productos
        try {
          console.log('🔄 Migrando productos: agregando campos de vencimiento');
          
          // Verificar si la columna ya existe
          const columnsCheck = this.db.prepare("PRAGMA table_info(products)").all();
          const hasExpirationField = columnsCheck.some(col => col.name === 'has_expiration_date');
          
          if (!hasExpirationField) {
            this.db.exec(`
              ALTER TABLE products ADD COLUMN has_expiration_date INTEGER DEFAULT 0;
              ALTER TABLE products ADD COLUMN expiration_date TEXT;
              ALTER TABLE products ADD COLUMN manufacturing_date TEXT;
              ALTER TABLE products ADD COLUMN days_to_expire_alert INTEGER DEFAULT 7;
            `);
            console.log('✅ Campos de vencimiento agregados a productos');
          }
          
          // Migrar clientes: agregar campos nuevos
          console.log('🔄 Migrando clientes: agregando campos adicionales');
          const customerColumns = this.db.prepare("PRAGMA table_info(customers)").all();
          const hasTaxId = customerColumns.some(col => col.name === 'tax_id');
          
          if (!hasTaxId) {
            this.db.exec(`
              ALTER TABLE customers ADD COLUMN tax_id TEXT;
              ALTER TABLE customers ADD COLUMN type TEXT DEFAULT 'regular';
              ALTER TABLE customers ADD COLUMN points INTEGER DEFAULT 0;
              ALTER TABLE customers ADD COLUMN total_spent REAL DEFAULT 0;
              ALTER TABLE customers ADD COLUMN visits INTEGER DEFAULT 0;
              ALTER TABLE customers ADD COLUMN last_visit DATETIME;
              ALTER TABLE customers ADD COLUMN registered_at DATETIME;
              ALTER TABLE customers ADD COLUMN is_active INTEGER DEFAULT 1;
            `);
            console.log('✅ Campos adicionales agregados a clientes');
          }
        } catch (error) {
          console.error('❌ Error en migración v2:', error);
        }
        break;
      
      default:
        console.warn(`⚠️ No hay migración definida para versión ${version}`);
    }
  }

  // ==================== VENTAS ====================

  /**
   * Crear venta
   */
  createSale(sale) {
    const stmt = this.db.prepare(`
      INSERT INTO sales (
        id, customer_id, employee_id, items, subtotal, tax, discount,
        tip_amount, tip_type, tip_percentage, total, payment_method,
        payment_status, notes, synced
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);

    const result = stmt.run(
      sale.id,
      sale.customerId || null,
      sale.employeeId || null,
      JSON.stringify(sale.items),
      sale.subtotal,
      sale.tax || 0,
      sale.discount || 0,
      sale.tip?.amount || 0,
      sale.tip?.type || null,
      sale.tip?.percentage || null,
      sale.total,
      sale.paymentMethod,
      sale.paymentStatus || 'completed',
      sale.notes || null,
      0 // no sincronizado
    );

    return result.changes > 0;
  }

  /**
   * Obtener ventas no sincronizadas
   */
  getUnsyncedSales() {
    const stmt = this.db.prepare('SELECT * FROM sales WHERE synced = 0 ORDER BY created_at ASC');
    const rows = stmt.all();
    
    return rows.map(row => ({
      ...row,
      items: JSON.parse(row.items)
    }));
  }

  /**
   * Marcar venta como sincronizada
   */
  markSaleSynced(saleId) {
    const stmt = this.db.prepare('UPDATE sales SET synced = 1, updated_at = CURRENT_TIMESTAMP WHERE id = ?');
    return stmt.run(saleId).changes > 0;
  }

  /**
   * Obtener ventas por rango de fechas
   */
  getSalesByDateRange(startDate, endDate) {
    const stmt = this.db.prepare(`
      SELECT * FROM sales 
      WHERE DATE(created_at) BETWEEN DATE(?) AND DATE(?)
      ORDER BY created_at DESC
    `);
    
    const rows = stmt.all(startDate, endDate);
    return rows.map(row => ({
      ...row,
      items: JSON.parse(row.items)
    }));
  }

  /**
   * Obtener estadísticas de ventas del día
   */
  getDailySalesStats(date = new Date().toISOString().split('T')[0]) {
    const stmt = this.db.prepare(`
      SELECT 
        COUNT(*) as total_sales,
        SUM(total) as total_amount,
        SUM(tip_amount) as total_tips,
        AVG(total) as average_sale
      FROM sales
      WHERE DATE(created_at) = DATE(?)
    `);
    
    return stmt.get(date);
  }

  // ==================== PRODUCTOS ====================

  /**
   * Cachear productos
   */
  cacheProducts(products) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO products (
        id, name, description, sku, barcode, price, cost, stock, 
        category, image_url, active, 
        has_expiration_date, expiration_date, manufacturing_date, days_to_expire_alert,
        last_synced, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);

    const transaction = this.db.transaction((products) => {
      for (const product of products) {
        stmt.run(
          product.id,
          product.name,
          product.description || null,
          product.sku || null,
          product.barcode || null,
          product.price,
          product.cost || null,
          product.stock || 0,
          product.category || null,
          product.image_url || null,
          product.active ? 1 : 0,
          product.has_expiration_date ? 1 : 0,
          product.expiration_date || null,
          product.manufacturing_date || null,
          product.days_to_expire_alert || 7
        );
      }
    });

    transaction(products);
    return products.length;
  }

  /**
   * Buscar producto por código de barras
   */
  findProductByBarcode(barcode) {
    const stmt = this.db.prepare('SELECT * FROM products WHERE barcode = ? AND active = 1');
    return stmt.get(barcode);
  }

  /**
   * Buscar productos
   */
  searchProducts(query) {
    const stmt = this.db.prepare(`
      SELECT * FROM products 
      WHERE active = 1 AND (
        name LIKE ? OR 
        sku LIKE ? OR 
        barcode LIKE ?
      )
      LIMIT 50
    `);
    
    const searchTerm = `%${query}%`;
    return stmt.all(searchTerm, searchTerm, searchTerm);
  }

  /**
   * Obtener todos los productos activos
   */
  getAllActiveProducts() {
    const stmt = this.db.prepare('SELECT * FROM products WHERE active = 1 ORDER BY name');
    return stmt.all();
  }

  // ==================== CLIENTES ====================

  /**
   * Cachear clientes
   */
  cacheCustomers(customers) {
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO customers (
        id, name, email, phone, address, city, tax_id, type, notes,
        points, total_spent, visits, total_purchases, last_purchase_date, 
        last_visit, registered_at, is_active, last_synced, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    `);

    const transaction = this.db.transaction((customers) => {
      for (const customer of customers) {
        stmt.run(
          customer.id,
          customer.name,
          customer.email || null,
          customer.phone || null,
          customer.address || null,
          customer.city || null,
          customer.tax_id || customer.taxId || null,
          customer.type || 'regular',
          customer.notes || null,
          customer.points || 0,
          customer.total_spent || customer.totalSpent || 0,
          customer.visits || 0,
          customer.total_purchases || customer.totalPurchases || 0,
          customer.last_purchase_date || customer.lastPurchaseDate || null,
          customer.last_visit || customer.lastVisit || null,
          customer.registered_at || customer.registeredAt || null,
          customer.is_active !== undefined ? customer.is_active : (customer.isActive ? 1 : 0)
        );
      }
    });

    transaction(customers);
    return customers.length;
  }

  /**
   * Buscar clientes
   */
  searchCustomers(query) {
    // Si no hay query, devolver todos los clientes
    if (!query || query.trim() === '') {
      const stmt = this.db.prepare('SELECT * FROM customers ORDER BY name');
      return stmt.all();
    }
    
    const stmt = this.db.prepare(`
      SELECT * FROM customers 
      WHERE name LIKE ? OR email LIKE ? OR phone LIKE ?
      ORDER BY name
      LIMIT 50
    `);
    
    const searchTerm = `%${query}%`;
    return stmt.all(searchTerm, searchTerm, searchTerm);
  }

  /**
   * Obtener todos los clientes
   */
  getAllCustomers() {
    const stmt = this.db.prepare('SELECT * FROM customers ORDER BY name');
    return stmt.all();
  }

  /**
   * Obtener clientes activos
   */
  getActiveCustomers() {
    const stmt = this.db.prepare('SELECT * FROM customers WHERE is_active = 1 ORDER BY name');
    return stmt.all();
  }

  // ==================== COLA DE SINCRONIZACIÓN ====================

  /**
   * Agregar a cola de sincronización
   */
  addToSyncQueue(operation, tableName, recordId, data) {
    const stmt = this.db.prepare(`
      INSERT INTO sync_queue (operation, table_name, record_id, data)
      VALUES (?, ?, ?, ?)
    `);

    return stmt.run(operation, tableName, recordId, JSON.stringify(data)).lastInsertRowid;
  }

  /**
   * Obtener items pendientes de sincronización
   */
  getSyncQueue() {
    const stmt = this.db.prepare('SELECT * FROM sync_queue WHERE synced = 0 ORDER BY created_at ASC');
    const rows = stmt.all();
    
    return rows.map(row => ({
      ...row,
      data: JSON.parse(row.data)
    }));
  }

  /**
   * Marcar item como sincronizado
   */
  markSyncQueueItemSynced(id) {
    const stmt = this.db.prepare(`
      UPDATE sync_queue 
      SET synced = 1, synced_at = CURRENT_TIMESTAMP 
      WHERE id = ?
    `);
    
    return stmt.run(id).changes > 0;
  }

  // ==================== PROPINAS ====================

  /**
   * Registrar propina
   */
  recordTip(tip) {
    const stmt = this.db.prepare(`
      INSERT INTO tips (id, sale_id, amount, tip_type, percentage, employee_id, payment_method)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);

    return stmt.run(
      tip.id,
      tip.saleId,
      tip.amount,
      tip.tipType,
      tip.percentage || null,
      tip.employeeId || null,
      tip.paymentMethod || null
    ).changes > 0;
  }

  /**
   * Obtener propinas de un empleado
   */
  getEmployeeTips(employeeId, startDate, endDate) {
    const stmt = this.db.prepare(`
      SELECT * FROM tips 
      WHERE employee_id = ? 
      AND DATE(created_at) BETWEEN DATE(?) AND DATE(?)
      ORDER BY created_at DESC
    `);
    
    return stmt.all(employeeId, startDate, endDate);
  }

  // ==================== CONFIGURACIÓN ====================

  /**
   * Guardar configuración
   */
  setSetting(key, value) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return false;
    }
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO settings (key, value, updated_at)
      VALUES (?, ?, CURRENT_TIMESTAMP)
    `);
    
    return stmt.run(key, JSON.stringify(value)).changes > 0;
  }

  /**
   * Obtener configuración
   */
  getSetting(key) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return null;
    }
    const stmt = this.db.prepare('SELECT value FROM settings WHERE key = ?');
    const row = stmt.get(key);
    
    return row ? JSON.parse(row.value) : null;
  }

  // ==================== PREGUNTAS DE SEGURIDAD ====================

  /**
   * Guardar preguntas de seguridad
   */
  saveSecurityQuestions(userId, questions) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return false;
    }
    const stmt = this.db.prepare(`
      INSERT OR REPLACE INTO security_questions (user_id, question_id, answer_hash, updated_at)
      VALUES (?, ?, ?, CURRENT_TIMESTAMP)
    `);

    const transaction = this.db.transaction((questions) => {
      for (const question of questions) {
        stmt.run(userId, question.questionId, question.answerHash);
      }
    });

    try {
      transaction(questions);
      return true;
    } catch (error) {
      console.error('Error guardando preguntas de seguridad:', error);
      return false;
    }
  }

  /**
   * Obtener preguntas de seguridad de un usuario
   */
  getSecurityQuestions(userId) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return [];
    }
    const stmt = this.db.prepare(`
      SELECT id, user_id, question_id, answer_hash, created_at, updated_at
      FROM security_questions
      WHERE user_id = ?
    `);
    
    return stmt.all(userId);
  }

  /**
   * Verificar si un usuario tiene preguntas de seguridad
   */
  hasSecurityQuestions(userId) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return false;
    }
    const stmt = this.db.prepare(`
      SELECT COUNT(*) as count
      FROM security_questions
      WHERE user_id = ?
    `);
    
    const row = stmt.get(userId);
    return row && row.count >= 3;
  }

  /**
   * Eliminar preguntas de seguridad de un usuario
   */
  deleteSecurityQuestions(userId) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return false;
    }
    const stmt = this.db.prepare('DELETE FROM security_questions WHERE user_id = ?');
    return stmt.run(userId).changes > 0;
  }

  /**
   * Contar preguntas de seguridad de un usuario
   */
  countSecurityQuestions(userId) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return 0;
    }
    const stmt = this.db.prepare(`
      SELECT COUNT(*) as count
      FROM security_questions
      WHERE user_id = ?
    `);
    
    const row = stmt.get(userId);
    return row ? row.count : 0;
  }

  // ==================== USUARIOS ====================

  /**
   * Obtener todos los usuarios
   */
  getAllUsers() {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return [];
    }
    const stmt = this.db.prepare('SELECT * FROM users ORDER BY created_at DESC');
    const users = stmt.all();
    return this.sanitizeUsers(users);
  }

  /**
   * Obtener un usuario por ID
   */
  getUserById(userId) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return null;
    }
    const stmt = this.db.prepare('SELECT * FROM users WHERE id = ?');
    const user = stmt.get(userId);
    return this.sanitizeUser(user);
  }

  /**
   * Obtener un usuario por UID de Firebase
   */
  getUserByUid(uid) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return null;
    }
    const stmt = this.db.prepare('SELECT * FROM users WHERE uid = ?');
    const user = stmt.get(uid);
    return this.sanitizeUser(user);
  }

  /**
   * Obtener un usuario por email
   */
  getUserByEmail(email) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return null;
    }
    const stmt = this.db.prepare('SELECT * FROM users WHERE email = ?');
    const user = stmt.get(email);
    return this.sanitizeUser(user);
  }

  /**
   * Crear o actualizar usuario
   */
  saveUser(userData) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return null;
    }

    try {
      // Hashear contraseña si se proporciona
      let passwordHash = userData.password_hash;
      if (userData.password && !userData.password_hash) {
        passwordHash = this.hashPassword(userData.password);
      }

      const stmt = this.db.prepare(`
        INSERT INTO users (id, uid, email, name, phone, password_hash, role, permissions, active, created_at, updated_at, created_by)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        ON CONFLICT(id) DO UPDATE SET
          name = excluded.name,
          phone = excluded.phone,
          password_hash = excluded.password_hash,
          role = excluded.role,
          permissions = excluded.permissions,
          active = excluded.active,
          updated_at = excluded.updated_at,
          last_synced = CURRENT_TIMESTAMP
      `);

      const now = new Date().toISOString();
      const permissionsJson = typeof userData.permissions === 'string' 
        ? userData.permissions 
        : JSON.stringify(userData.permissions || {});

      stmt.run(
        userData.id,
        userData.uid,
        userData.email,
        userData.name,
        userData.phone || null,
        passwordHash,
        userData.role || 'cashier',
        permissionsJson,
        userData.active ? 1 : 0,
        userData.created_at || now,
        userData.updated_at || now,
        userData.created_by || null
      );

      return this.getUserById(userData.id);
    } catch (error) {
      console.error('❌ Error guardando usuario:', error);
      return null;
    }
  }

  /**
   * Actualizar usuario
   */
  updateUser(userId, updates) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return false;
    }

    try {
      const fields = [];
      const values = [];

      if (updates.name !== undefined) {
        fields.push('name = ?');
        values.push(updates.name);
      }
      if (updates.phone !== undefined) {
        fields.push('phone = ?');
        values.push(updates.phone);
      }
      if (updates.role !== undefined) {
        fields.push('role = ?');
        values.push(updates.role);
      }
      if (updates.permissions !== undefined) {
        fields.push('permissions = ?');
        values.push(typeof updates.permissions === 'string' 
          ? updates.permissions 
          : JSON.stringify(updates.permissions));
      }
      if (updates.active !== undefined) {
        fields.push('active = ?');
        values.push(updates.active ? 1 : 0);
      }

      fields.push('updated_at = ?');
      values.push(new Date().toISOString());

      values.push(userId);

      const stmt = this.db.prepare(`
        UPDATE users 
        SET ${fields.join(', ')}
        WHERE id = ?
      `);

      const result = stmt.run(...values);
      return result.changes > 0;
    } catch (error) {
      console.error('❌ Error actualizando usuario:', error);
      return false;
    }
  }

  /**
   * Eliminar usuario
   */
  deleteUser(userId) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return false;
    }
    const stmt = this.db.prepare('DELETE FROM users WHERE id = ?');
    return stmt.run(userId).changes > 0;
  }

  /**
   * Buscar usuarios por término
   */
  searchUsers(searchTerm) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return [];
    }
    
    const stmt = this.db.prepare(`
      SELECT * FROM users 
      WHERE name LIKE ? OR email LIKE ?
      ORDER BY name ASC
    `);
    
    const pattern = `%${searchTerm}%`;
    const users = stmt.all(pattern, pattern);
    return this.sanitizeUsers(users);
  }

  /**
   * Obtener usuarios por rol
   */
  getUsersByRole(role) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return [];
    }
    
    const stmt = this.db.prepare('SELECT * FROM users WHERE role = ? ORDER BY name ASC');
    const users = stmt.all(role);
    return this.sanitizeUsers(users);
  }

  /**
   * Obtener usuarios activos
   */
  getActiveUsers() {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return [];
    }
    
    const stmt = this.db.prepare('SELECT * FROM users WHERE active = 1 ORDER BY name ASC');
    const users = stmt.all();
    return this.sanitizeUsers(users);
  }

  /**
   * Autenticar usuario con email y contraseña
   */
  authenticateUser(email, password) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return null;
    }

    try {
      const stmt = this.db.prepare('SELECT * FROM users WHERE email = ? AND active = 1');
      const user = stmt.get(email);

      if (!user) {
        return null;
      }

      // Verificar contraseña
      const passwordHash = this.hashPassword(password);
      if (user.password_hash !== passwordHash) {
        return null;
      }

      // Actualizar último login
      const updateStmt = this.db.prepare('UPDATE users SET last_login = ? WHERE id = ?');
      updateStmt.run(new Date().toISOString(), user.id);

      // Retornar usuario sin password_hash
      const { password_hash, ...userWithoutPassword } = user;
      return {
        ...userWithoutPassword,
        permissions: user.permissions ? JSON.parse(user.permissions) : {},
        active: Boolean(user.active)
      };
    } catch (error) {
      console.error('❌ Error autenticando usuario:', error);
      return null;
    }
  }

  /**
   * Cambiar contraseña de usuario
   */
  changeUserPassword(userId, newPassword) {
    if (!this.db) {
      console.warn('⚠️ Base de datos no inicializada');
      return false;
    }

    try {
      const passwordHash = this.hashPassword(newPassword);
      const stmt = this.db.prepare('UPDATE users SET password_hash = ?, updated_at = ? WHERE id = ?');
      const result = stmt.run(passwordHash, new Date().toISOString(), userId);
      return result.changes > 0;
    } catch (error) {
      console.error('❌ Error cambiando contraseña:', error);
      return false;
    }
  }

  // ==================== UTILIDADES ====================

  /**
   * Obtener estadísticas de la base de datos
   */
  getStats() {
    return {
      sales: this.db.prepare('SELECT COUNT(*) as count FROM sales').get(),
      unsyncedSales: this.db.prepare('SELECT COUNT(*) as count FROM sales WHERE synced = 0').get(),
      products: this.db.prepare('SELECT COUNT(*) as count FROM products').get(),
      customers: this.db.prepare('SELECT COUNT(*) as count FROM customers').get(),
      syncQueue: this.db.prepare('SELECT COUNT(*) as count FROM sync_queue WHERE synced = 0').get(),
      dbSize: this.getDbSize()
    };
  }

  /**
   * Obtener estadísticas detalladas del sistema
   */
  getDetailedStats() {
    try {
      const salesStats = this.db.prepare(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN synced = 0 THEN 1 END) as unsynced,
          COALESCE(SUM(total), 0) as total_amount,
          MIN(created_at) as first_sale,
          MAX(created_at) as last_sale
        FROM sales
      `).get();

      const productsStats = this.db.prepare(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN active = 1 THEN 1 END) as active,
          COUNT(CASE WHEN stock <= 0 THEN 1 END) as out_of_stock,
          COALESCE(SUM(stock), 0) as total_stock
        FROM products
      `).get();

      const customersStats = this.db.prepare(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN is_active = 1 THEN 1 END) as active,
          COALESCE(SUM(total_purchases), 0) as total_purchases
        FROM customers
      `).get();

      const tipsStats = this.db.prepare(`
        SELECT 
          COUNT(*) as total,
          COALESCE(SUM(amount), 0) as total_amount
        FROM tips
      `).get();

      const usersStats = this.db.prepare(`
        SELECT 
          COUNT(*) as total,
          COUNT(CASE WHEN active = 1 THEN 1 END) as active
        FROM users
      `).get();

      const syncQueueCount = this.db.prepare('SELECT COUNT(*) as count FROM sync_queue WHERE synced = 0').get();

      return {
        sales: salesStats || { total: 0, unsynced: 0, total_amount: 0, first_sale: null, last_sale: null },
        products: productsStats || { total: 0, active: 0, out_of_stock: 0, total_stock: 0 },
        customers: customersStats || { total: 0, active: 0, total_purchases: 0 },
        tips: tipsStats || { total: 0, total_amount: 0 },
        users: usersStats || { total: 0, active: 0 },
        syncQueue: syncQueueCount || { count: 0 },
        dbSize: this.getDbSize()
      };
    } catch (error) {
      console.error('❌ Error obteniendo estadísticas detalladas:', error);
      return null;
    }
  }

  /**
   * Borrar todos los datos del sistema (excepto usuarios y configuración)
   */
  clearAllData(options = {}) {
    try {
      const { keepUsers = true, keepSettings = true } = options;
      
      this.db.exec('BEGIN TRANSACTION');
      
      try {
        // Borrar ventas
        this.db.prepare('DELETE FROM sales').run();
        
        // Borrar productos
        this.db.prepare('DELETE FROM products').run();
        
        // Borrar clientes
        this.db.prepare('DELETE FROM customers').run();
        
        // Borrar propinas
        this.db.prepare('DELETE FROM tips').run();
        
        // Borrar cola de sincronización
        this.db.prepare('DELETE FROM sync_queue').run();
        
        // Borrar preguntas de seguridad si se solicita
        if (!keepUsers) {
          this.db.prepare('DELETE FROM security_questions').run();
        }
        
        // Borrar usuarios si se solicita (excepto si keepUsers es true)
        if (!keepUsers) {
          this.db.prepare('DELETE FROM users').run();
        }
        
        // Borrar configuración si se solicita
        if (!keepSettings) {
          this.db.prepare('DELETE FROM settings').run();
        }
        
        // Vaciar base de datos para liberar espacio
        this.db.exec('VACUUM');
        
        this.db.exec('COMMIT');
        
      console.log('✅ Todos los datos fueron borrados exitosamente');
      return { success: true, message: 'Datos borrados exitosamente' };
      } catch (error) {
        this.db.exec('ROLLBACK');
        throw error;
      }
    } catch (error) {
      console.error('❌ Error borrando datos:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Optimizar base de datos
   */
  optimizeDatabase() {
    try {
      const startTime = Date.now();
      
      // Analizar tablas para mejorar el plan de consultas
      this.db.exec('ANALYZE');
      
      // Reindexar todas las tablas
      this.db.exec('REINDEX');
      
      // Vaciar base de datos para liberar espacio
      this.db.exec('VACUUM');
      
      const duration = Date.now() - startTime;
      
      console.log(`✅ Base de datos optimizada en ${duration}ms`);
      return { 
        success: true, 
        message: 'Base de datos optimizada exitosamente',
        duration 
      };
    } catch (error) {
      console.error('❌ Error optimizando base de datos:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Verificar integridad de la base de datos
   */
  verifyIntegrity() {
    try {
      const integrityCheck = this.db.prepare('PRAGMA integrity_check').get();
      const foreignKeyCheck = this.db.prepare('PRAGMA foreign_key_check').all();
      
      const issues = [];
      
      if (integrityCheck && integrityCheck.integrity_check !== 'ok') {
        issues.push('Problemas de integridad detectados');
      }
      
      if (foreignKeyCheck && foreignKeyCheck.length > 0) {
        issues.push(`Se encontraron ${foreignKeyCheck.length} violaciones de claves foráneas`);
      }
      
      // Verificar consistencia de datos
      const salesWithoutItems = this.db.prepare(`
        SELECT COUNT(*) as count 
        FROM sales 
        WHERE items IS NULL OR items = ''
      `).get();
      
      if (salesWithoutItems.count > 0) {
        issues.push(`${salesWithoutItems.count} ventas sin items`);
      }
      
      return {
        status: issues.length === 0 ? 'ok' : 'issues',
        issues: issues.length,
        details: issues,
        integrityCheck: integrityCheck?.integrity_check || 'unknown',
        foreignKeyViolations: foreignKeyCheck.length
      };
    } catch (error) {
      console.error('❌ Error verificando integridad:', error);
      return {
        status: 'error',
        issues: 1,
        details: [error.message],
        integrityCheck: 'error',
        foreignKeyViolations: 0
      };
    }
  }

  /**
   * Limpiar datos antiguos
   */
  cleanupOldData(daysToKeep = 365) {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - daysToKeep);
      const cutoffDateStr = cutoffDate.toISOString();
      
      let deletedCount = 0;
      
      // Borrar ventas antiguas que ya están sincronizadas
      const deletedSales = this.db.prepare(`
        DELETE FROM sales 
        WHERE synced = 1 AND created_at < ?
      `).run(cutoffDateStr);
      deletedCount += deletedSales.changes;
      
      // Borrar items antiguos de la cola de sincronización que ya fueron sincronizados
      const deletedSyncQueue = this.db.prepare(`
        DELETE FROM sync_queue 
        WHERE synced = 1 AND created_at < ?
      `).run(cutoffDateStr);
      deletedCount += deletedSyncQueue.changes;
      
      console.log(`✅ ${deletedCount} registros antiguos fueron eliminados`);
      return { 
        success: true, 
        message: `${deletedCount} registros antiguos eliminados`,
        deletedCount 
      };
    } catch (error) {
      console.error('❌ Error limpiando datos antiguos:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Limpiar caché
   */
  clearCache() {
    try {
      // En SQLite, el caché se maneja automáticamente
      // Pero podemos limpiar datos temporales y optimizar
      this.db.exec('PRAGMA shrink_memory');
      
      console.log('✅ Caché limpiado');
      return { success: true, message: 'Caché limpiado exitosamente' };
    } catch (error) {
      console.error('❌ Error limpiando caché:', error);
      return { success: false, message: error.message };
    }
  }

  /**
   * Obtener tamaño de base de datos
   */
  getDbSize() {
    try {
      const stats = fs.statSync(this.dbPath);
      return {
        bytes: stats.size,
        mb: (stats.size / (1024 * 1024)).toFixed(2)
      };
    } catch (error) {
      return { bytes: 0, mb: '0.00' };
    }
  }

  /**
   * Hacer backup de la base de datos
   */
  backup(backupPath) {
    try {
      fs.copyFileSync(this.dbPath, backupPath);
      console.log(`✅ Backup creado: ${backupPath}`);
      return true;
    } catch (error) {
      console.error('❌ Error creando backup:', error);
      return false;
    }
  }

  /**
   * Cerrar base de datos
   */
  close() {
    if (this.db) {
      this.db.close();
      console.log('🔒 Base de datos cerrada');
    }
  }
}

// Exportar instancia singleton
const electronDB = new ElectronDatabase();

module.exports = electronDB;

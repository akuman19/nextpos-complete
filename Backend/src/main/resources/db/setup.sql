-- Crear base de datos
CREATE DATABASE IF NOT EXISTS quantum_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;

-- Crear usuario
CREATE USER IF NOT EXISTS 'quantum_pos'@'localhost' IDENTIFIED BY 'quantum_pos_password';
CREATE USER IF NOT EXISTS 'quantum_pos'@'%' IDENTIFIED BY 'quantum_pos_password';

-- Otorgar permisos
GRANT ALL PRIVILEGES ON quantum_pos.* TO 'quantum_pos'@'localhost';
GRANT ALL PRIVILEGES ON quantum_pos.* TO 'quantum_pos'@'%';

-- Aplicar cambios
FLUSH PRIVILEGES;

-- Usar la base de datos
USE quantum_pos;

-- Crear tabla de configuración del sistema
CREATE TABLE IF NOT EXISTS system_config (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    config_key VARCHAR(100) NOT NULL UNIQUE,
    config_value TEXT,
    description VARCHAR(500),
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

-- Insertar configuraciones por defecto
INSERT INTO system_config (config_key, config_value, description) VALUES
('company_name', 'Quantum POS System', 'Nombre de la empresa'),
('company_address', 'Dirección de la empresa', 'Dirección física de la empresa'),
('company_phone', '+1 234 567 8900', 'Teléfono de la empresa'),
('company_email', 'info@quantumpos.com', 'Correo electrónico de la empresa'),
('tax_rate', '16.0', 'Tasa de impuesto por defecto (%)'),
('currency', 'MXN', 'Moneda del sistema'),
('currency_symbol', '$', 'Símbolo de la moneda'),
('low_stock_threshold', '10', 'Umbral de stock bajo'),
('receipt_footer', 'Gracias por su preferencia', 'Pie de página del recibo'),
('backup_enabled', 'true', 'Respaldos automáticos habilitados');

-- Crear índices para optimizar consultas
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_role_id ON users(role_id);
CREATE INDEX idx_products_sku ON products(sku);
CREATE INDEX idx_products_barcode ON products(barcode);
CREATE INDEX idx_products_category_id ON products(category_id);
CREATE INDEX idx_sales_receipt_number ON sales(receipt_number);
CREATE INDEX idx_sales_date ON sales(sale_date);
CREATE INDEX idx_sales_customer_id ON sales(customer_id);
CREATE INDEX idx_sales_employee_id ON sales(employee_id);
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_tax_id ON customers(tax_id);

-- Crear tabla de auditoría
CREATE TABLE IF NOT EXISTS audit_log (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    table_name VARCHAR(100) NOT NULL,
    record_id BIGINT NOT NULL,
    action VARCHAR(20) NOT NULL, -- INSERT, UPDATE, DELETE
    old_values JSON,
    new_values JSON,
    user_id BIGINT,
    ip_address VARCHAR(45),
    user_agent TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_audit_table_record (table_name, record_id),
    INDEX idx_audit_user_id (user_id),
    INDEX idx_audit_created_at (created_at)
);

-- Crear triggers para auditoría en tabla users
DELIMITER $$

CREATE TRIGGER users_audit_insert
AFTER INSERT ON users
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, new_values, user_id)
    VALUES ('users', NEW.id, 'INSERT', JSON_OBJECT(
        'username', NEW.username,
        'email', NEW.email,
        'first_name', NEW.first_name,
        'last_name', NEW.last_name,
        'role_id', NEW.role_id,
        'is_active', NEW.is_active
    ), NEW.id);
END$$

CREATE TRIGGER users_audit_update
AFTER UPDATE ON users
FOR EACH ROW
BEGIN
    INSERT INTO audit_log (table_name, record_id, action, old_values, new_values, user_id)
    VALUES ('users', NEW.id, 'UPDATE', 
    JSON_OBJECT(
        'username', OLD.username,
        'email', OLD.email,
        'first_name', OLD.first_name,
        'last_name', OLD.last_name,
        'role_id', OLD.role_id,
        'is_active', OLD.is_active
    ),
    JSON_OBJECT(
        'username', NEW.username,
        'email', NEW.email,
        'first_name', NEW.first_name,
        'last_name', NEW.last_name,
        'role_id', NEW.role_id,
        'is_active', NEW.is_active
    ), NEW.id);
END$$

DELIMITER ;
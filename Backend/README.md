# Quantum POS Backend - Java Spring Boot

Este es el backend completo del sistema Quantum Point of Sale, construido con Java Spring Boot que replica toda la funcionalidad de Firebase.

## 🚀 Características

- **Autenticación JWT** - Reemplaza Firebase Auth
- **Base de datos relacional** - MySQL/PostgreSQL en lugar de Firestore
- **API REST completa** - Todos los endpoints necesarios
- **Sistema de roles y permisos** - Control granular de acceso
- **Gestión de usuarios** - Registro, login, recuperación de contraseña
- **Gestión de productos** - CRUD completo con variantes y lotes
- **Sistema de ventas** - Procesamiento completo de transacciones
- **Gestión de inventario** - Control de stock con movimientos
- **Gestión de clientes** - Base de datos de clientes
- **Reportes y analíticas** - Dashboard con métricas
- **Sistema de respaldos** - Respaldos automáticos
- **Auditoría completa** - Registro de todas las acciones

## 🛠️ Tecnologías

- **Java 17**
- **Spring Boot 3.2**
- **Spring Security** (JWT)
- **Spring Data JPA**
- **MySQL 8.0**
- **Maven**
- **MapStruct** (Mapeo DTOs)
- **JavaMailSender** (Emails)

## 📋 Requisitos

- Java 17 o superior
- Maven 3.6+
- MySQL 8.0 o superior
- Git

## 🔧 Instalación

### 1. Clonar el repositorio
```bash
git clone <repository-url>
cd Backend
```

### 2. Configurar la base de datos

#### Instalar MySQL
```bash
# Ubuntu/Debian
sudo apt update
sudo apt install mysql-server

# Windows
# Descargar desde https://dev.mysql.com/downloads/mysql/

# macOS
brew install mysql
```

#### Configurar la base de datos
```bash
# Conectar a MySQL
mysql -u root -p

# Ejecutar el script de configuración
source src/main/resources/db/setup.sql
```

### 3. Configurar variables de entorno

#### Para desarrollo:
```bash
export SPRING_PROFILES_ACTIVE=dev
```

#### Para producción:
```bash
export SPRING_PROFILES_ACTIVE=prod
export DB_USERNAME=quantum_pos
export DB_PASSWORD=quantum_pos_password
export JWT_SECRET=tu-clave-secreta-muy-larga-y-segura-2025
export MAIL_USERNAME=tu-email@gmail.com
export MAIL_PASSWORD=tu-app-password
export ADMIN_EMAIL=admin@tudominio.com
export ADMIN_PASSWORD=TuPasswordSeguro123!
```

### 4. Compilar y ejecutar

```bash
# Compilar
mvn clean compile

# Ejecutar en desarrollo
mvn spring-boot:run -Dspring-boot.run.profiles=dev

# Ejecutar en producción
mvn spring-boot:run -Dspring-boot.run.profiles=prod

# O crear JAR y ejecutar
mvn clean package
java -jar target/pos-backend-1.0.0.jar
```

## 🌐 API Endpoints

### Autenticación (`/auth`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| POST | `/auth/login` | Iniciar sesión |
| POST | `/auth/register` | Registrar usuario |
| POST | `/auth/logout` | Cerrar sesión |
| POST | `/auth/refresh-token` | Renovar token |
| POST | `/auth/forgot-password` | Solicitar recuperación |
| POST | `/auth/reset-password` | Restablecer contraseña |
| POST | `/auth/verify-email` | Verificar email |
| GET | `/auth/profile` | Obtener perfil |
| PUT | `/auth/profile` | Actualizar perfil |

### Productos (`/products`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/products` | Listar productos |
| GET | `/products/{id}` | Obtener producto |
| POST | `/products` | Crear producto |
| PUT | `/products/{id}` | Actualizar producto |
| DELETE | `/products/{id}` | Eliminar producto |
| GET | `/products/search` | Buscar productos |
| GET | `/products/low-stock` | Productos con stock bajo |

### Ventas (`/sales`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/sales` | Listar ventas |
| GET | `/sales/{id}` | Obtener venta |
| POST | `/sales` | Crear venta |
| PUT | `/sales/{id}` | Actualizar venta |
| DELETE | `/sales/{id}` | Cancelar venta |
| GET | `/sales/receipt/{receiptNumber}` | Buscar por recibo |
| GET | `/sales/analytics` | Analíticas de ventas |

### Clientes (`/customers`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/customers` | Listar clientes |
| GET | `/customers/{id}` | Obtener cliente |
| POST | `/customers` | Crear cliente |
| PUT | `/customers/{id}` | Actualizar cliente |
| DELETE | `/customers/{id}` | Eliminar cliente |
| GET | `/customers/search` | Buscar clientes |

### Inventario (`/inventory`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/inventory` | Ver inventario |
| POST | `/inventory/adjustment` | Ajustar stock |
| GET | `/inventory/movements` | Movimientos de stock |
| GET | `/inventory/alerts` | Alertas de inventario |

### Reportes (`/reports`)

| Método | Endpoint | Descripción |
|--------|----------|-------------|
| GET | `/reports/sales` | Reporte de ventas |
| GET | `/reports/inventory` | Reporte de inventario |
| GET | `/reports/customers` | Reporte de clientes |
| POST | `/reports/export` | Exportar reportes |

## 🔐 Sistema de Autenticación

### Registro de usuario
```bash
curl -X POST http://localhost:8080/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "cajero1",
    "email": "cajero1@ejemplo.com",
    "password": "Password123!",
    "confirmPassword": "Password123!",
    "firstName": "Juan",
    "lastName": "Pérez",
    "roleName": "CASHIER"
  }'
```

### Iniciar sesión
```bash
curl -X POST http://localhost:8080/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@quantum-pos.dev",
    "password": "Admin123!"
  }'
```

### Usar token en requests
```bash
curl -X GET http://localhost:8080/api/products \
  -H "Authorization: Bearer TU_TOKEN_AQUI"
```

## 👤 Roles y Permisos

### Roles disponibles:

1. **SUPER_ADMIN** - Acceso completo al sistema
2. **ADMIN** - Administrador con la mayoría de permisos
3. **MANAGER** - Gerente con permisos de gestión
4. **CASHIER** - Cajero con permisos de venta
5. **INVENTORY_CLERK** - Encargado de inventario
6. **VIEWER** - Solo lectura

### Usuario por defecto:
- **Email:** admin@quantum-pos.dev (dev) / admin@quantumpos.com (prod)
- **Password:** Admin123!
- **Rol:** SUPER_ADMIN

## 📊 Base de Datos

### Tablas principales:

- `users` - Usuarios del sistema
- `roles` - Roles de usuario
- `permissions` - Permisos del sistema
- `products` - Catálogo de productos
- `categories` - Categorías de productos
- `customers` - Base de datos de clientes
- `sales` - Registro de ventas
- `sale_items` - Items de cada venta
- `payments` - Pagos realizados
- `stock_movements` - Movimientos de inventario
- `suppliers` - Proveedores
- `audit_log` - Registro de auditoría

## 🔧 Configuración

### Variables de entorno importantes:

```bash
# Base de datos
DB_USERNAME=quantum_pos
DB_PASSWORD=quantum_pos_password
DB_HOST=localhost
DB_PORT=3306
DB_NAME=quantum_pos

# Seguridad
JWT_SECRET=tu-clave-secreta-muy-larga
JWT_EXPIRATION=86400000

# Email
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_USERNAME=tu-email@gmail.com
MAIL_PASSWORD=tu-app-password

# Admin por defecto
ADMIN_EMAIL=admin@tudominio.com
ADMIN_PASSWORD=PasswordSeguro123!
```

## 🚀 Despliegue

### Docker (Próximamente)
```bash
# Construir imagen
docker build -t quantum-pos-backend .

# Ejecutar con docker-compose
docker-compose up -d
```

### JAR ejecutable
```bash
# Crear JAR
mvn clean package -Dmaven.test.skip=true

# Ejecutar en producción
java -jar -Dspring.profiles.active=prod target/pos-backend-1.0.0.jar
```

## 🧪 Testing

```bash
# Ejecutar todos los tests
mvn test

# Ejecutar tests específicos
mvn test -Dtest=AuthServiceTest

# Ejecutar con cobertura
mvn clean test jacoco:report
```

## 📝 Logs

Los logs se guardan en:
- **Desarrollo:** Consola
- **Producción:** `./logs/quantum-pos.log`

## 🤝 Comparación con Firebase

| Firebase | Spring Boot Backend |
|----------|-------------------|
| Firebase Auth | JWT + Spring Security |
| Firestore | MySQL + JPA |
| Firebase Functions | Spring Boot Services |
| Firebase Storage | Local/Cloud Storage |
| Firebase Analytics | Custom Analytics Service |
| Real-time Database | WebSocket (future feature) |

## 📞 Soporte

Para soporte técnico:
- Email: support@quantumpos.com
- Documentación: [Wiki del proyecto]
- Issues: [GitHub Issues]

## 📄 Licencia

Este proyecto está bajo la licencia MIT. Ver el archivo `LICENSE` para más detalles.

---

**Developed with ❤️ for Quantum POS System**
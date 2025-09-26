#!/bin/bash

# Quantum POS Backend - Instalación automática

echo "=== Quantum POS Backend - Instalador ==="
echo "Este script instalará y configurará el backend completo"

# Función para detectar el OS
detect_os() {
    if [[ "$OSTYPE" == "linux-gnu"* ]]; then
        if [ -f /etc/debian_version ]; then
            echo "debian"
        elif [ -f /etc/redhat-release ]; then
            echo "redhat"
        else
            echo "linux"
        fi
    elif [[ "$OSTYPE" == "darwin"* ]]; then
        echo "macos"
    else
        echo "unknown"
    fi
}

# Instalar Java 17
install_java() {
    echo "📦 Instalando Java 17..."
    
    case $(detect_os) in
        "debian")
            sudo apt update
            sudo apt install -y openjdk-17-jdk
            ;;
        "redhat")
            sudo yum install -y java-17-openjdk-devel
            ;;
        "macos")
            if command -v brew &> /dev/null; then
                brew install openjdk@17
            else
                echo "❌ Homebrew no encontrado. Instala Java manualmente desde:"
                echo "https://adoptium.net/"
                exit 1
            fi
            ;;
        *)
            echo "❌ OS no soportado para instalación automática"
            echo "Por favor instala Java 17 manualmente"
            exit 1
            ;;
    esac
}

# Instalar Maven
install_maven() {
    echo "📦 Instalando Maven..."
    
    case $(detect_os) in
        "debian")
            sudo apt install -y maven
            ;;
        "redhat")
            sudo yum install -y maven
            ;;
        "macos")
            if command -v brew &> /dev/null; then
                brew install maven
            else
                echo "❌ Homebrew no encontrado"
                exit 1
            fi
            ;;
    esac
}

# Instalar MySQL
install_mysql() {
    echo "📦 Instalando MySQL..."
    
    case $(detect_os) in
        "debian")
            sudo apt install -y mysql-server mysql-client
            sudo systemctl start mysql
            sudo systemctl enable mysql
            ;;
        "redhat")
            sudo yum install -y mysql-server mysql
            sudo systemctl start mysqld
            sudo systemctl enable mysqld
            ;;
        "macos")
            if command -v brew &> /dev/null; then
                brew install mysql
                brew services start mysql
            else
                echo "❌ Homebrew no encontrado"
                exit 1
            fi
            ;;
    esac
}

# Configurar base de datos
setup_database() {
    echo "🗄️ Configurando base de datos..."
    
    # Pedir contraseña de root de MySQL
    read -s -p "Ingresa la contraseña de root de MySQL (presiona Enter si no tiene): " mysql_root_password
    echo
    
    # Ejecutar script de configuración
    if [ -z "$mysql_root_password" ]; then
        mysql -u root < src/main/resources/db/setup.sql
    else
        mysql -u root -p$mysql_root_password < src/main/resources/db/setup.sql
    fi
    
    if [ $? -eq 0 ]; then
        echo "✅ Base de datos configurada exitosamente"
    else
        echo "❌ Error al configurar la base de datos"
        echo "Por favor ejecuta manualmente: mysql -u root -p < src/main/resources/db/setup.sql"
    fi
}

# Configurar variables de entorno
setup_environment() {
    echo "🔧 Configurando variables de entorno..."
    
    # Crear archivo .env local
    cat > .env << EOF
# Quantum POS Backend - Variables de entorno
export SPRING_PROFILES_ACTIVE=dev
export DB_USERNAME=quantum_pos
export DB_PASSWORD=quantum_pos_password
export JWT_SECRET=quantum-pos-secret-key-$(date +%s)-very-long-secret
export ADMIN_EMAIL=admin@quantum-pos.local
export ADMIN_PASSWORD=Admin123!
EOF
    
    echo "✅ Archivo .env creado"
    echo "Para cargar las variables: source .env"
}

# Función principal
main() {
    echo "🚀 Iniciando instalación..."
    
    # Verificar si ya están instalados
    if ! command -v java &> /dev/null; then
        install_java
    else
        echo "✅ Java ya está instalado"
    fi
    
    if ! command -v mvn &> /dev/null; then
        install_maven
    else
        echo "✅ Maven ya está instalado"
    fi
    
    if ! command -v mysql &> /dev/null; then
        echo "⚠️ MySQL no encontrado"
        read -p "¿Deseas instalar MySQL? (y/n): " install_mysql_choice
        if [[ $install_mysql_choice =~ ^[Yy]$ ]]; then
            install_mysql
        else
            echo "⚠️ Necesitarás MySQL para usar la aplicación"
        fi
    else
        echo "✅ MySQL ya está instalado"
    fi
    
    # Configurar base de datos
    setup_database
    
    # Configurar variables de entorno
    setup_environment
    
    # Crear directorios
    mkdir -p logs uploads backups
    
    # Hacer ejecutables los scripts
    chmod +x start.sh
    
    echo ""
    echo "🎉 ¡Instalación completada!"
    echo ""
    echo "Para iniciar el backend:"
    echo "  ./start.sh dev     # Modo desarrollo"
    echo "  ./start.sh prod    # Modo producción"
    echo ""
    echo "Credenciales por defecto:"
    echo "  Email: admin@quantum-pos.local"
    echo "  Password: Admin123!"
    echo ""
    echo "URL del API: http://localhost:8080/api"
    echo ""
}

# Ejecutar función principal
main "$@"
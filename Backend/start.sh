#!/bin/bash

echo "=== Quantum POS Backend - Script de Inicio ==="

# Verificar Java
if ! command -v java &> /dev/null; then
    echo "❌ Java no está instalado. Por favor instala Java 17 o superior."
    exit 1
fi

echo "✅ Java encontrado: $(java -version 2>&1 | head -n 1)"

# Verificar Maven
if ! command -v mvn &> /dev/null; then
    echo "❌ Maven no está instalado. Por favor instala Maven 3.6+."
    exit 1
fi

echo "✅ Maven encontrado: $(mvn -version | head -n 1)"

# Verificar MySQL
if ! command -v mysql &> /dev/null; then
    echo "⚠️ MySQL no encontrado. Asegúrate de tener MySQL instalado y ejecutándose."
fi

# Crear directorios necesarios
echo "📁 Creando directorios..."
mkdir -p logs
mkdir -p uploads
mkdir -p backups

# Configurar perfil
PROFILE=${1:-dev}
echo "🚀 Iniciando en modo: $PROFILE"

# Configurar variables de entorno para desarrollo
if [ "$PROFILE" = "dev" ]; then
    export SPRING_PROFILES_ACTIVE=dev
    echo "🔧 Configuración de desarrollo activada"
    echo "📧 Email: admin@quantum-pos.dev"
    echo "🔑 Password: Admin123!"
fi

# Compilar y ejecutar
echo "🔨 Compilando proyecto..."
if mvn clean compile -q; then
    echo "✅ Compilación exitosa"
    echo "🚀 Iniciando servidor..."
    mvn spring-boot:run -Dspring-boot.run.profiles=$PROFILE
else
    echo "❌ Error en la compilación"
    exit 1
fi
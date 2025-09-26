@echo off
echo === Quantum POS Backend - Script de Inicio ===

REM Verificar Java
java -version >nul 2>&1
if errorlevel 1 (
    echo ❌ Java no está instalado. Por favor instala Java 17 o superior.
    pause
    exit /b 1
)

echo ✅ Java encontrado
java -version 2>&1 | findstr "version"

REM Verificar Maven
mvn -version >nul 2>&1
if errorlevel 1 (
    echo ❌ Maven no está instalado. Por favor instala Maven 3.6+
    pause
    exit /b 1
)

echo ✅ Maven encontrado
mvn -version | findstr "Apache Maven"

REM Crear directorios necesarios
echo 📁 Creando directorios...
if not exist "logs" mkdir logs
if not exist "uploads" mkdir uploads
if not exist "backups" mkdir backups

REM Configurar perfil
set PROFILE=%1
if "%PROFILE%"=="" set PROFILE=dev

echo 🚀 Iniciando en modo: %PROFILE%

REM Configurar variables de entorno para desarrollo
if "%PROFILE%"=="dev" (
    set SPRING_PROFILES_ACTIVE=dev
    echo 🔧 Configuración de desarrollo activada
    echo 📧 Email: admin@quantum-pos.dev
    echo 🔑 Password: Admin123!
)

REM Compilar y ejecutar
echo 🔨 Compilando proyecto...
mvn clean compile -q
if errorlevel 1 (
    echo ❌ Error en la compilación
    pause
    exit /b 1
)

echo ✅ Compilación exitosa
echo 🚀 Iniciando servidor...
mvn spring-boot:run -Dspring-boot.run.profiles=%PROFILE%

pause
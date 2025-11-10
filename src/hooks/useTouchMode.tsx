import { useState, useEffect, useCallback } from 'react';

interface TouchModeConfig {
  enabled: boolean;
  autoDetect: boolean;
  buttonSize: 'normal' | 'large' | 'xlarge';
  gridColumns: number;
  showKeypad: boolean;
  enableGestures: boolean;
  hapticFeedback: boolean;
}

const TOUCH_MODE_KEY = 'quantum-pos-touch-mode';
const TOUCH_DETECTION_TIMEOUT = 1000; // 1 segundo para detectar touch

export function useTouchMode() {
  // Cargar configuración guardada
  const loadConfig = (): TouchModeConfig => {
    try {
      const stored = localStorage.getItem(TOUCH_MODE_KEY);
      if (stored) {
        return JSON.parse(stored);
      }
    } catch (error) {
      console.error('Error cargando configuración táctil:', error);
    }

    // Configuración por defecto
    return {
      enabled: false,
      autoDetect: true,
      buttonSize: 'large',
      gridColumns: 3,
      showKeypad: true,
      enableGestures: true,
      hapticFeedback: true
    };
  };

  const [config, setConfig] = useState<TouchModeConfig>(loadConfig);
  const [isTouchDevice, setIsTouchDevice] = useState(false);
  const [lastTouchTime, setLastTouchTime] = useState(0);

  // Detectar si es un dispositivo táctil
  useEffect(() => {
    const hasTouchScreen = 
      ('ontouchstart' in window) ||
      (navigator.maxTouchPoints > 0) ||
      // @ts-ignore
      (navigator.msMaxTouchPoints > 0);

    setIsTouchDevice(hasTouchScreen);

    // Auto-activar modo táctil si se detecta touch
    if (hasTouchScreen && config.autoDetect && !config.enabled) {
      setConfig(prev => ({ ...prev, enabled: true }));
    }
  }, []);

  // Guardar configuración en localStorage
  useEffect(() => {
    try {
      localStorage.setItem(TOUCH_MODE_KEY, JSON.stringify(config));
    } catch (error) {
      console.error('Error guardando configuración táctil:', error);
    }
  }, [config]);

  // Detectar eventos touch para confirmar uso táctil
  useEffect(() => {
    const handleTouchStart = () => {
      setLastTouchTime(Date.now());
      
      // Auto-habilitar si se detecta uso táctil repetido
      if (config.autoDetect && !config.enabled) {
        const timeSinceLastTouch = Date.now() - lastTouchTime;
        if (timeSinceLastTouch < TOUCH_DETECTION_TIMEOUT) {
          setConfig(prev => ({ ...prev, enabled: true }));
        }
      }
    };

    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    return () => window.removeEventListener('touchstart', handleTouchStart);
  }, [config.autoDetect, config.enabled, lastTouchTime]);

  // Toggle modo táctil
  const toggleTouchMode = useCallback((enabled?: boolean) => {
    setConfig(prev => ({
      ...prev,
      enabled: enabled !== undefined ? enabled : !prev.enabled
    }));
  }, []);

  // Actualizar configuración
  const updateConfig = useCallback((updates: Partial<TouchModeConfig>) => {
    setConfig(prev => ({ ...prev, ...updates }));
  }, []);

  // Reset a valores por defecto
  const resetConfig = useCallback(() => {
    setConfig({
      enabled: false,
      autoDetect: true,
      buttonSize: 'large',
      gridColumns: 3,
      showKeypad: true,
      enableGestures: true,
      hapticFeedback: true
    });
  }, []);

  // Feedback háptico (si está disponible)
  const triggerHaptic = useCallback((type: 'light' | 'medium' | 'heavy' = 'light') => {
    if (!config.hapticFeedback) return;

    if ('vibrate' in navigator) {
      const patterns = {
        light: [10],
        medium: [20],
        heavy: [30]
      };
      navigator.vibrate(patterns[type]);
    }
  }, [config.hapticFeedback]);

  // Obtener clases CSS según configuración
  const getTouchClasses = useCallback(() => {
    if (!config.enabled) return '';

    const classes: string[] = ['touch-optimized'];

    // Tamaño de botones
    switch (config.buttonSize) {
      case 'large':
        classes.push('touch-buttons-lg');
        break;
      case 'xlarge':
        classes.push('touch-buttons-xl');
        break;
      default:
        classes.push('touch-buttons-md');
    }

    // Grid columns
    classes.push(`touch-grid-cols-${config.gridColumns}`);

    return classes.join(' ');
  }, [config.enabled, config.buttonSize, config.gridColumns]);

  // Estilos inline para elementos táctiles
  const getTouchStyles = useCallback(() => {
    if (!config.enabled) return {};

    return {
      minHeight: config.buttonSize === 'xlarge' ? '64px' : config.buttonSize === 'large' ? '56px' : '48px',
      minWidth: config.buttonSize === 'xlarge' ? '64px' : config.buttonSize === 'large' ? '56px' : '48px',
      fontSize: config.buttonSize === 'xlarge' ? '18px' : config.buttonSize === 'large' ? '16px' : '14px',
      touchAction: 'manipulation', // Previene zoom en doble tap
      userSelect: 'none' // Previene selección de texto
    };
  }, [config.enabled, config.buttonSize]);

  return {
    // Estado
    config,
    isTouchDevice,
    isTouchEnabled: config.enabled,
    
    // Acciones
    toggleTouchMode,
    updateConfig,
    resetConfig,
    triggerHaptic,
    
    // Utilidades
    getTouchClasses,
    getTouchStyles,
    
    // Propiedades individuales (acceso rápido)
    buttonSize: config.buttonSize,
    gridColumns: config.gridColumns,
    showKeypad: config.showKeypad,
    enableGestures: config.enableGestures,
    hapticFeedback: config.hapticFeedback
  };
}

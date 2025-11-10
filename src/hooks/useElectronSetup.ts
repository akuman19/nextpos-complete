/**
 * Hook para gestionar la configuración inicial de Electron
 */

import { useState, useEffect } from 'react';

interface SetupStatus {
  completed: boolean;
  loading: boolean;
  data: any | null;
}

export const useElectronSetup = () => {
  const [setupStatus, setSetupStatus] = useState<SetupStatus>({
    completed: false,
    loading: true,
    data: null
  });

  useEffect(() => {
    checkSetupStatus();
  }, []);

  const checkSetupStatus = async () => {
    const isElectron = typeof window !== 'undefined' && window.electronAPI;
    
    if (!isElectron) {
      setSetupStatus({ completed: true, loading: false, data: null });
      return;
    }

    try {
      // Verificar si la configuración inicial ya se completó
      const completed = await window.electronAPI.db.settings.get('setup_completed');
      const data = await window.electronAPI.db.settings.get('setup_data');

      setSetupStatus({
        completed: !!completed,
        loading: false,
        data: data || null
      });
    } catch (error) {
      console.error('Error verificando estado de configuración:', error);
      setSetupStatus({ completed: false, loading: false, data: null });
    }
  };

  const markSetupComplete = async (data: any) => {
    try {
      if (window.electronAPI?.db?.settings) {
        await window.electronAPI.db.settings.set('setup_completed', true);
        await window.electronAPI.db.settings.set('setup_data', data);
        
        setSetupStatus({
          completed: true,
          loading: false,
          data
        });
      }
    } catch (error) {
      console.error('Error guardando configuración:', error);
    }
  };

  const resetSetup = async () => {
    try {
      if (window.electronAPI?.db?.settings) {
        await window.electronAPI.db.settings.set('setup_completed', false);
        setSetupStatus({ completed: false, loading: false, data: null });
      }
    } catch (error) {
      console.error('Error reseteando configuración:', error);
    }
  };

  return {
    needsSetup: !setupStatus.completed && !setupStatus.loading,
    isLoading: setupStatus.loading,
    setupData: setupStatus.data,
    markSetupComplete,
    resetSetup
  };
};

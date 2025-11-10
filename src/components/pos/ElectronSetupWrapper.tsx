/**
 * Wrapper para la aplicación que maneja la configuración inicial de Electron
 */

import React from 'react';
import { ElectronSetupWizard } from './ElectronSetupWizard';
import { useElectronSetup } from '@/hooks/useElectronSetup';
import { Loader2 } from 'lucide-react';

interface ElectronSetupWrapperProps {
  children: React.ReactNode;
}

export function ElectronSetupWrapper({ children }: ElectronSetupWrapperProps) {
  const { needsSetup, isLoading, markSetupComplete } = useElectronSetup();

  // Mostrar loading mientras verifica
  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="text-center space-y-4">
          <Loader2 className="w-12 h-12 animate-spin text-primary mx-auto" />
          <p className="text-muted-foreground">Verificando configuración...</p>
        </div>
      </div>
    );
  }

  // Mostrar wizard si necesita configuración
  if (needsSetup) {
    return (
      <ElectronSetupWizard
        onComplete={(data) => {
          console.log('Configuración completada:', data);
          markSetupComplete(data);
          // Recargar la aplicación para aplicar cambios
          window.location.reload();
        }}
      />
    );
  }

  // Mostrar aplicación normal
  return <>{children}</>;
}

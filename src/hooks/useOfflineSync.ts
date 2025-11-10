import { useState, useEffect } from 'react';
import { offlineSyncService, type ConnectionStatus, type SyncStatus } from '@/services/offlineSyncService';
import { offlineStorage } from '@/services/offlineStorageService';
import { useToast } from './use-toast';

export function useOfflineSync() {
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('online');
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [pendingSales, setPendingSales] = useState(0);
  const [pendingOperations, setPendingOperations] = useState(0);
  const [lastSyncTime, setLastSyncTime] = useState<number | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    // Inicializar almacenamiento offline
    offlineStorage.initialize().catch(console.error);

    // Suscribirse a cambios de conexión
    const unsubscribeConnection = offlineSyncService.onConnectionChange((status) => {
      setConnectionStatus(status);
      
      if (status === 'online') {
        toast({
          title: "🌐 Conexión Restaurada",
          description: "Sincronizando datos pendientes...",
        });
      } else if (status === 'offline') {
        toast({
          title: "📡 Modo Offline",
          description: "Los datos se guardarán localmente",
          variant: "destructive"
        });
      }
    });

    // Suscribirse a cambios de sincronización
    const unsubscribeSync = offlineSyncService.onSyncStatusChange((status) => {
      setSyncStatus(status);
      
      if (status === 'success') {
        toast({
          title: "✅ Sincronización Completa",
          description: "Todos los datos están actualizados",
        });
        updateStats();
      } else if (status === 'error') {
        toast({
          title: "⚠️ Error en Sincronización",
          description: "Algunos datos no pudieron sincronizarse",
          variant: "destructive"
        });
      }
    });

    // Actualizar estadísticas
    updateStats();
    const statsInterval = setInterval(updateStats, 30000); // Cada 30 segundos

    return () => {
      unsubscribeConnection();
      unsubscribeSync();
      clearInterval(statsInterval);
    };
  }, [toast]);

  const updateStats = async () => {
    try {
      const stats = await offlineSyncService.getSyncStats();
      setPendingSales(stats.pendingSales);
      setPendingOperations(stats.pendingOperations);
      setLastSyncTime(stats.lastSyncTime);
    } catch (error) {
      console.error('Error actualizando estadísticas offline:', error);
    }
  };

  const forceSync = async () => {
    try {
      const result = await offlineSyncService.forceSyncAsync();
      
      if (result.success) {
        toast({
          title: "✅ Sincronización Manual Completa",
          description: `${result.syncedSales} ventas y ${result.syncedOperations} operaciones sincronizadas`,
        });
      } else {
        toast({
          title: "⚠️ Sincronización Parcial",
          description: `Se encontraron ${result.errors.length} errores`,
          variant: "destructive"
        });
      }
      
      await updateStats();
      return result;
    } catch (error: any) {
      toast({
        title: "❌ Error en Sincronización",
        description: error.message,
        variant: "destructive"
      });
      throw error;
    }
  };

  const clearOfflineData = async () => {
    try {
      await offlineStorage.clearAll();
      await updateStats();
      toast({
        title: "🗑️ Datos Offline Eliminados",
        description: "El almacenamiento local ha sido limpiado",
      });
    } catch (error: any) {
      toast({
        title: "❌ Error",
        description: error.message,
        variant: "destructive"
      });
    }
  };

  return {
    isOnline: connectionStatus === 'online',
    isOffline: connectionStatus === 'offline',
    isSyncing: connectionStatus === 'syncing' || syncStatus === 'syncing',
    connectionStatus,
    syncStatus,
    pendingSales,
    pendingOperations,
    lastSyncTime,
    forceSync,
    clearOfflineData,
    updateStats
  };
}

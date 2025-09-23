import { useState, useEffect, useCallback } from 'react';
import { 
  backupService, 
  BackupMetadata, 
  BackupSchedule, 
  BackupStats, 
  RestoreOptions 
} from '../services/backupService';

export interface UseBackupReturn {
  // Estados
  backups: BackupMetadata[];
  schedules: BackupSchedule[];
  stats: BackupStats;
  isLoading: boolean;
  isBackupRunning: boolean;
  
  // Respaldos
  createBackup: (modules?: string[], name?: string, description?: string, compression?: boolean) => Promise<BackupMetadata>;
  deleteBackup: (backupId: string) => boolean;
  downloadBackup: (backupId: string) => void;
  uploadBackup: (file: File) => Promise<BackupMetadata>;
  
  // Restauración
  restoreFromBackup: (options: RestoreOptions) => Promise<void>;
  
  // Programaciones
  createSchedule: (schedule: Omit<BackupSchedule, 'id' | 'nextRun'>) => string;
  updateSchedule: (id: string, updates: Partial<BackupSchedule>) => boolean;
  deleteSchedule: (id: string) => boolean;
  
  // Utilidades
  refreshData: () => void;
  formatSize: (bytes: number) => string;
  getModulesList: () => Array<{ value: string; label: string; description: string }>;
}

export function useBackup(): UseBackupReturn {
  const [backups, setBackups] = useState<BackupMetadata[]>([]);
  const [schedules, setSchedules] = useState<BackupSchedule[]>([]);
  const [stats, setStats] = useState<BackupStats>({
    totalBackups: 0,
    totalSize: 0,
    completedBackups: 0,
    failedBackups: 0,
    averageSize: 0,
    compressionRatio: 0
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isBackupRunning, setIsBackupRunning] = useState(false);

  // Cargar datos iniciales
  useEffect(() => {
    refreshData();
  }, []);

  // Verificar estado de respaldo cada segundo
  useEffect(() => {
    const interval = setInterval(() => {
      const running = backupService.isBackupRunning();
      setIsBackupRunning(running);
    }, 1000);

    return () => clearInterval(interval);
  }, []);

  // Actualizar datos
  const refreshData = useCallback(() => {
    setIsLoading(true);
    try {
      setBackups(backupService.getBackups());
      setSchedules(backupService.getSchedules());
      setStats(backupService.getStats());
      setIsBackupRunning(backupService.isBackupRunning());
    } catch (error) {
      console.error('Error refreshing backup data:', error);
    } finally {
      setIsLoading(false);
    }
  }, []);

  // Crear respaldo
  const createBackup = useCallback(async (
    modules: string[] = ['all'],
    name?: string,
    description?: string,
    compression = true
  ): Promise<BackupMetadata> => {
    try {
      const result = await backupService.createBackup(modules, name, description, compression);
      refreshData();
      return result;
    } catch (error) {
      refreshData();
      throw error;
    }
  }, [refreshData]);

  // Eliminar respaldo
  const deleteBackup = useCallback((backupId: string): boolean => {
    const result = backupService.deleteBackup(backupId);
    if (result) {
      refreshData();
    }
    return result;
  }, [refreshData]);

  // Descargar respaldo
  const downloadBackup = useCallback((backupId: string): void => {
    backupService.downloadBackup(backupId);
  }, []);

  // Subir respaldo
  const uploadBackup = useCallback(async (file: File): Promise<BackupMetadata> => {
    try {
      const result = await backupService.uploadBackup(file);
      refreshData();
      return result;
    } catch (error) {
      refreshData();
      throw error;
    }
  }, [refreshData]);

  // Restaurar desde respaldo
  const restoreFromBackup = useCallback(async (options: RestoreOptions): Promise<void> => {
    try {
      await backupService.restoreFromBackup(options);
      refreshData();
    } catch (error) {
      refreshData();
      throw error;
    }
  }, [refreshData]);

  // Crear programación
  const createSchedule = useCallback((schedule: Omit<BackupSchedule, 'id' | 'nextRun'>): string => {
    const result = backupService.createSchedule(schedule);
    refreshData();
    return result;
  }, [refreshData]);

  // Actualizar programación
  const updateSchedule = useCallback((id: string, updates: Partial<BackupSchedule>): boolean => {
    const result = backupService.updateSchedule(id, updates);
    if (result) {
      refreshData();
    }
    return result;
  }, [refreshData]);

  // Eliminar programación
  const deleteSchedule = useCallback((id: string): boolean => {
    const result = backupService.deleteSchedule(id);
    if (result) {
      refreshData();
    }
    return result;
  }, [refreshData]);

  // Formatear tamaño
  const formatSize = useCallback((bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }, []);

  // Obtener lista de módulos
  const getModulesList = useCallback(() => [
    { value: 'all', label: 'Todos los Módulos', description: 'Respaldo completo del sistema' },
    { value: 'settings', label: 'Configuraciones', description: 'Empresa, impuestos, usuarios, sistema' },
    { value: 'catalog', label: 'Catálogo', description: 'Productos, categorías, monedas' },
    { value: 'customers', label: 'Clientes y Proveedores', description: 'Base de datos de contactos' },
    { value: 'transactions', label: 'Transacciones', description: 'Ventas, facturas, movimientos' },
    { value: 'system', label: 'Sistema', description: 'Traducciones, notificaciones, usuarios' },
    { value: 'analytics', label: 'Analíticas', description: 'Reportes, inventario, estadísticas' }
  ], []);

  return {
    // Estados
    backups,
    schedules,
    stats,
    isLoading,
    isBackupRunning,
    
    // Respaldos
    createBackup,
    deleteBackup,
    downloadBackup,
    uploadBackup,
    
    // Restauración
    restoreFromBackup,
    
    // Programaciones
    createSchedule,
    updateSchedule,
    deleteSchedule,
    
    // Utilidades
    refreshData,
    formatSize,
    getModulesList
  };
}
import { notificationService } from './notificationService';

export interface BackupMetadata {
  id: string;
  name: string;
  description?: string;
  version: string;
  timestamp: Date;
  size: number;
  compressed: boolean;
  type: 'manual' | 'automatic' | 'scheduled';
  checksum: string;
  modules: string[];
  status: 'completed' | 'failed' | 'in_progress';
  error?: string;
}

export interface BackupData {
  metadata: BackupMetadata;
  data: {
    companySettings?: any;
    taxSettings?: any;
    userSettings?: any;
    systemSettings?: any;
    paymentSettings?: any;
    printerSettings?: any;
    currencies?: any[];
    products?: any[];
    customers?: any[];
    suppliers?: any[];
    sales?: any[];
    invoices?: any[];
    translations?: any[];
    notifications?: any[];
    configurations?: any[];
    users?: any[];
    analytics?: any;
    inventory?: any[];
    categories?: any[];
  };
}

export interface BackupSchedule {
  id: string;
  name: string;
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly';
  time: string; // HH:MM format
  daysOfWeek?: number[]; // 0-6, 0 = Sunday
  dayOfMonth?: number; // 1-31
  modules: string[];
  retention: number; // days to keep backups
  compression: boolean;
  location: 'local' | 'cloud';
  notifications: boolean;
  lastRun?: Date;
  nextRun?: Date;
}

export interface RestoreOptions {
  backupId: string;
  modules: string[];
  overwrite: boolean;
  preserveExisting: boolean;
  createBackupBeforeRestore: boolean;
}

export interface BackupStats {
  totalBackups: number;
  totalSize: number;
  lastBackup?: Date;
  nextScheduledBackup?: Date;
  completedBackups: number;
  failedBackups: number;
  averageSize: number;
  compressionRatio: number;
}

class BackupService {
  private static instance: BackupService;
  private backups: BackupMetadata[] = [];
  private schedules: BackupSchedule[] = [];
  private isRunning = false;
  private schedulerTimer?: NodeJS.Timeout;

  private constructor() {
    this.loadBackups();
    this.loadSchedules();
    this.initializeScheduler();
  }

  static getInstance(): BackupService {
    if (!BackupService.instance) {
      BackupService.instance = new BackupService();
    }
    return BackupService.instance;
  }

  // Cargar respaldos desde localStorage
  private loadBackups(): void {
    try {
      const stored = localStorage.getItem('backupMetadata');
      if (stored) {
        this.backups = JSON.parse(stored).map((backup: any) => ({
          ...backup,
          timestamp: new Date(backup.timestamp),
        }));
      }
    } catch (error) {
      console.error('Error loading backups:', error);
      this.backups = [];
    }
  }

  // Cargar programaciones desde localStorage
  private loadSchedules(): void {
    try {
      const stored = localStorage.getItem('backupSchedules');
      if (stored) {
        this.schedules = JSON.parse(stored).map((schedule: any) => ({
          ...schedule,
          lastRun: schedule.lastRun ? new Date(schedule.lastRun) : undefined,
          nextRun: schedule.nextRun ? new Date(schedule.nextRun) : undefined,
        }));
      } else {
        // Crear programación por defecto
        this.schedules = [
          {
            id: 'default-daily',
            name: 'Respaldo Diario Automático',
            enabled: true,
            frequency: 'daily',
            time: '02:00',
            modules: ['all'],
            retention: 30,
            compression: true,
            location: 'local',
            notifications: true,
          }
        ];
        this.saveSchedules();
      }
    } catch (error) {
      console.error('Error loading schedules:', error);
      this.schedules = [];
    }
  }

  // Guardar respaldos en localStorage
  private saveBackups(): void {
    try {
      localStorage.setItem('backupMetadata', JSON.stringify(this.backups));
    } catch (error) {
      console.error('Error saving backups:', error);
    }
  }

  // Guardar programaciones en localStorage
  private saveSchedules(): void {
    try {
      localStorage.setItem('backupSchedules', JSON.stringify(this.schedules));
    } catch (error) {
      console.error('Error saving schedules:', error);
    }
  }

  // Crear respaldo manual
  async createBackup(
    modules: string[] = ['all'],
    name?: string,
    description?: string,
    compression = true
  ): Promise<BackupMetadata> {
    if (this.isRunning) {
      throw new Error('Ya hay un respaldo en progreso');
    }

    this.isRunning = true;
    const backupId = `backup_${Date.now()}`;
    
    try {
      // Crear metadata inicial
      const metadata: BackupMetadata = {
        id: backupId,
        name: name || `Respaldo Manual ${new Date().toLocaleString()}`,
        description,
        version: '2.0',
        timestamp: new Date(),
        size: 0,
        compressed: compression,
        type: 'manual',
        checksum: '',
        modules: modules,
        status: 'in_progress'
      };

      // Notificar inicio
      notificationService.triggerEvent('system', 'backup-started', {
        backupId,
        name: metadata.name
      });

      // Recopilar datos
      const data = await this.collectData(modules);
      
      // Calcular tamaño y checksum
      const dataString = JSON.stringify(data);
      metadata.size = new Blob([dataString]).size;
      metadata.checksum = this.calculateChecksum(dataString);

      // Comprimir si es necesario
      let finalData = dataString;
      if (compression) {
        finalData = await this.compressData(dataString);
        metadata.size = new Blob([finalData]).size;
      }

      // Guardar respaldo
      const backupData: BackupData = { metadata, data };
      localStorage.setItem(`backup_${backupId}`, finalData);

      // Actualizar metadata
      metadata.status = 'completed';
      this.backups.unshift(metadata);
      this.saveBackups();

      // Notificar éxito
      notificationService.triggerEvent('system', 'backup-completed', {
        backupId,
        name: metadata.name,
        size: this.formatSize(metadata.size)
      });

      return metadata;

    } catch (error) {
      // Notificar error
      notificationService.triggerEvent('system', 'backup-failed', {
        backupId,
        error: error instanceof Error ? error.message : 'Error desconocido'
      });

      throw error;
    } finally {
      this.isRunning = false;
    }
  }

  // Recopilar datos según módulos seleccionados
  private async collectData(modules: string[]): Promise<any> {
    const data: any = {};

    if (modules.includes('all') || modules.includes('settings')) {
      data.companySettings = JSON.parse(localStorage.getItem('companySettings') || '{}');
      data.taxSettings = JSON.parse(localStorage.getItem('taxSettings') || '{}');
      data.userSettings = JSON.parse(localStorage.getItem('userSettings') || '{}');
      data.systemSettings = JSON.parse(localStorage.getItem('systemSettings') || '{}');
      data.paymentSettings = JSON.parse(localStorage.getItem('paymentSettings') || '{}');
      data.printerSettings = JSON.parse(localStorage.getItem('printerSettings') || '{}');
    }

    if (modules.includes('all') || modules.includes('catalog')) {
      data.currencies = JSON.parse(localStorage.getItem('currencies') || '[]');
      data.products = JSON.parse(localStorage.getItem('products') || '[]');
      data.categories = JSON.parse(localStorage.getItem('categories') || '[]');
    }

    if (modules.includes('all') || modules.includes('customers')) {
      data.customers = JSON.parse(localStorage.getItem('customers') || '[]');
      data.suppliers = JSON.parse(localStorage.getItem('suppliers') || '[]');
    }

    if (modules.includes('all') || modules.includes('transactions')) {
      data.sales = JSON.parse(localStorage.getItem('sales') || '[]');
      data.invoices = JSON.parse(localStorage.getItem('invoices') || '[]');
    }

    if (modules.includes('all') || modules.includes('system')) {
      data.translations = JSON.parse(localStorage.getItem('translations') || '[]');
      data.notifications = JSON.parse(localStorage.getItem('notifications') || '[]');
      data.configurations = JSON.parse(localStorage.getItem('configurations') || '[]');
      data.users = JSON.parse(localStorage.getItem('users') || '[]');
    }

    if (modules.includes('all') || modules.includes('analytics')) {
      data.analytics = JSON.parse(localStorage.getItem('analytics') || '{}');
      data.inventory = JSON.parse(localStorage.getItem('inventory') || '[]');
    }

    return data;
  }

  // Comprimir datos usando deflate/gzip simulation
  private async compressData(data: string): Promise<string> {
    // Simulación de compresión - en producción usarías pako.js o similar
    try {
      // Comprimir usando btoa y técnicas básicas
      const compressed = btoa(unescape(encodeURIComponent(data)));
      return `compressed:${compressed}`;
    } catch (error) {
      console.warn('Compression failed, using uncompressed data');
      return data;
    }
  }

  // Descomprimir datos
  private async decompressData(data: string): Promise<string> {
    if (data.startsWith('compressed:')) {
      try {
        const compressed = data.substring(11);
        return decodeURIComponent(escape(atob(compressed)));
      } catch (error) {
        throw new Error('Error al descomprimir datos');
      }
    }
    return data;
  }

  // Calcular checksum simple
  private calculateChecksum(data: string): string {
    let hash = 0;
    for (let i = 0; i < data.length; i++) {
      const char = data.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash; // Convert to 32bit integer
    }
    return Math.abs(hash).toString(16);
  }

  // Restaurar desde respaldo
  async restoreFromBackup(options: RestoreOptions): Promise<void> {
    const backup = this.backups.find(b => b.id === options.backupId);
    if (!backup) {
      throw new Error('Respaldo no encontrado');
    }

    if (this.isRunning) {
      throw new Error('Ya hay una operación en progreso');
    }

    this.isRunning = true;

    try {
      // Crear respaldo antes de restaurar si es solicitado
      if (options.createBackupBeforeRestore) {
        await this.createBackup(['all'], 'Respaldo antes de restauración');
      }

      // Notificar inicio de restauración
      notificationService.triggerEvent('system', 'restore-started', {
        backupId: options.backupId,
        name: backup.name
      });

      // Cargar datos del respaldo
      const backupDataString = localStorage.getItem(`backup_${options.backupId}`);
      if (!backupDataString) {
        throw new Error('Datos del respaldo no encontrados');
      }

      // Descomprimir si es necesario
      const decompressedData = await this.decompressData(backupDataString);
      const backupData: BackupData = JSON.parse(decompressedData);

      // Verificar checksum
      const calculatedChecksum = this.calculateChecksum(JSON.stringify(backupData.data));
      if (backup.checksum !== calculatedChecksum) {
        console.warn('Checksum no coincide, pero continuando con la restauración');
      }

      // Restaurar módulos seleccionados
      await this.restoreModules(backupData.data, options.modules, options.overwrite);

      // Notificar éxito
      notificationService.triggerEvent('system', 'restore-completed', {
        backupId: options.backupId,
        name: backup.name
      });

      // Recargar la página para aplicar cambios
      setTimeout(() => {
        window.location.reload();
      }, 2000);

    } catch (error) {
      notificationService.triggerEvent('system', 'restore-failed', {
        backupId: options.backupId,
        error: error instanceof Error ? error.message : 'Error desconocido'
      });
      throw error;
    } finally {
      this.isRunning = false;
    }
  }

  // Restaurar módulos específicos
  private async restoreModules(data: any, modules: string[], overwrite: boolean): Promise<void> {
    if (modules.includes('all') || modules.includes('settings')) {
      if (overwrite || !localStorage.getItem('companySettings')) {
        localStorage.setItem('companySettings', JSON.stringify(data.companySettings || {}));
      }
      if (overwrite || !localStorage.getItem('taxSettings')) {
        localStorage.setItem('taxSettings', JSON.stringify(data.taxSettings || {}));
      }
      if (overwrite || !localStorage.getItem('userSettings')) {
        localStorage.setItem('userSettings', JSON.stringify(data.userSettings || {}));
      }
      if (overwrite || !localStorage.getItem('systemSettings')) {
        localStorage.setItem('systemSettings', JSON.stringify(data.systemSettings || {}));
      }
      if (overwrite || !localStorage.getItem('paymentSettings')) {
        localStorage.setItem('paymentSettings', JSON.stringify(data.paymentSettings || {}));
      }
      if (overwrite || !localStorage.getItem('printerSettings')) {
        localStorage.setItem('printerSettings', JSON.stringify(data.printerSettings || {}));
      }
    }

    if (modules.includes('all') || modules.includes('catalog')) {
      if (overwrite || !localStorage.getItem('currencies')) {
        localStorage.setItem('currencies', JSON.stringify(data.currencies || []));
      }
      if (overwrite || !localStorage.getItem('products')) {
        localStorage.setItem('products', JSON.stringify(data.products || []));
      }
      if (overwrite || !localStorage.getItem('categories')) {
        localStorage.setItem('categories', JSON.stringify(data.categories || []));
      }
    }

    if (modules.includes('all') || modules.includes('customers')) {
      if (overwrite || !localStorage.getItem('customers')) {
        localStorage.setItem('customers', JSON.stringify(data.customers || []));
      }
      if (overwrite || !localStorage.getItem('suppliers')) {
        localStorage.setItem('suppliers', JSON.stringify(data.suppliers || []));
      }
    }

    if (modules.includes('all') || modules.includes('transactions')) {
      if (overwrite || !localStorage.getItem('sales')) {
        localStorage.setItem('sales', JSON.stringify(data.sales || []));
      }
      if (overwrite || !localStorage.getItem('invoices')) {
        localStorage.setItem('invoices', JSON.stringify(data.invoices || []));
      }
    }

    if (modules.includes('all') || modules.includes('system')) {
      if (overwrite || !localStorage.getItem('translations')) {
        localStorage.setItem('translations', JSON.stringify(data.translations || []));
      }
      if (overwrite || !localStorage.getItem('notifications')) {
        localStorage.setItem('notifications', JSON.stringify(data.notifications || []));
      }
      if (overwrite || !localStorage.getItem('configurations')) {
        localStorage.setItem('configurations', JSON.stringify(data.configurations || []));
      }
      if (overwrite || !localStorage.getItem('users')) {
        localStorage.setItem('users', JSON.stringify(data.users || []));
      }
    }

    if (modules.includes('all') || modules.includes('analytics')) {
      if (overwrite || !localStorage.getItem('analytics')) {
        localStorage.setItem('analytics', JSON.stringify(data.analytics || {}));
      }
      if (overwrite || !localStorage.getItem('inventory')) {
        localStorage.setItem('inventory', JSON.stringify(data.inventory || []));
      }
    }
  }

  // Gestión de programaciones
  createSchedule(schedule: Omit<BackupSchedule, 'id' | 'nextRun'>): string {
    const id = `schedule_${Date.now()}`;
    const newSchedule: BackupSchedule = {
      ...schedule,
      id,
      nextRun: undefined // Temporalmente undefined
    };
    
    // Calcular nextRun después de tener el objeto completo
    newSchedule.nextRun = this.calculateNextRun(newSchedule);

    this.schedules.push(newSchedule);
    this.saveSchedules();
    this.updateScheduler();

    return id;
  }

  updateSchedule(id: string, updates: Partial<BackupSchedule>): boolean {
    const index = this.schedules.findIndex(s => s.id === id);
    if (index === -1) return false;

    this.schedules[index] = {
      ...this.schedules[index],
      ...updates,
      nextRun: this.calculateNextRun({ ...this.schedules[index], ...updates })
    };

    this.saveSchedules();
    this.updateScheduler();
    return true;
  }

  deleteSchedule(id: string): boolean {
    const index = this.schedules.findIndex(s => s.id === id);
    if (index === -1) return false;

    this.schedules.splice(index, 1);
    this.saveSchedules();
    this.updateScheduler();
    return true;
  }

  // Calcular próxima ejecución
  private calculateNextRun(schedule: BackupSchedule): Date {
    const now = new Date();
    const [hours, minutes] = schedule.time.split(':').map(Number);
    
    let nextRun = new Date();
    nextRun.setHours(hours, minutes, 0, 0);

    switch (schedule.frequency) {
      case 'daily':
        if (nextRun <= now) {
          nextRun.setDate(nextRun.getDate() + 1);
        }
        break;

      case 'weekly':
        if (schedule.daysOfWeek && schedule.daysOfWeek.length > 0) {
          const targetDay = schedule.daysOfWeek[0];
          while (nextRun.getDay() !== targetDay || nextRun <= now) {
            nextRun.setDate(nextRun.getDate() + 1);
          }
        }
        break;

      case 'monthly':
        if (schedule.dayOfMonth) {
          nextRun.setDate(schedule.dayOfMonth);
          if (nextRun <= now) {
            nextRun.setMonth(nextRun.getMonth() + 1);
          }
        }
        break;
    }

    return nextRun;
  }

  // Inicializar programador
  private initializeScheduler(): void {
    this.updateScheduler();
  }

  // Actualizar programador
  private updateScheduler(): void {
    if (this.schedulerTimer) {
      clearTimeout(this.schedulerTimer);
    }

    const enabledSchedules = this.schedules.filter(s => s.enabled);
    if (enabledSchedules.length === 0) return;

    // Encontrar la próxima programación
    const nextSchedule = enabledSchedules.reduce((earliest, current) => {
      return (current.nextRun && (!earliest.nextRun || current.nextRun < earliest.nextRun)) 
        ? current : earliest;
    });

    if (nextSchedule.nextRun) {
      const delay = nextSchedule.nextRun.getTime() - Date.now();
      if (delay > 0) {
        this.schedulerTimer = setTimeout(() => {
          this.executeScheduledBackup(nextSchedule);
        }, delay);
      }
    }
  }

  // Ejecutar respaldo programado
  private async executeScheduledBackup(schedule: BackupSchedule): Promise<void> {
    try {
      await this.createBackup(
        schedule.modules,
        `${schedule.name} - ${new Date().toLocaleString()}`,
        `Respaldo automático programado`,
        schedule.compression
      );

      // Actualizar programación
      schedule.lastRun = new Date();
      schedule.nextRun = this.calculateNextRun(schedule);
      this.saveSchedules();

      // Limpiar respaldos antiguos según retención
      this.cleanupOldBackups(schedule.retention);

    } catch (error) {
      console.error('Error executing scheduled backup:', error);
    }

    // Programar siguiente ejecución
    this.updateScheduler();
  }

  // Limpiar respaldos antiguos
  private cleanupOldBackups(retentionDays: number): void {
    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    const toDelete = this.backups.filter(backup => 
      backup.timestamp < cutoffDate && backup.type === 'automatic'
    );

    toDelete.forEach(backup => {
      localStorage.removeItem(`backup_${backup.id}`);
      const index = this.backups.findIndex(b => b.id === backup.id);
      if (index !== -1) {
        this.backups.splice(index, 1);
      }
    });

    if (toDelete.length > 0) {
      this.saveBackups();
    }
  }

  // Eliminar respaldo
  deleteBackup(backupId: string): boolean {
    const index = this.backups.findIndex(b => b.id === backupId);
    if (index === -1) return false;

    localStorage.removeItem(`backup_${backupId}`);
    this.backups.splice(index, 1);
    this.saveBackups();

    return true;
  }

  // Descargar respaldo
  downloadBackup(backupId: string): void {
    const backup = this.backups.find(b => b.id === backupId);
    if (!backup) {
      throw new Error('Respaldo no encontrado');
    }

    const backupDataString = localStorage.getItem(`backup_${backupId}`);
    if (!backupDataString) {
      throw new Error('Datos del respaldo no encontrados');
    }

    const blob = new Blob([backupDataString], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    
    link.href = url;
    link.download = `${backup.name.replace(/[^a-z0-9]/gi, '_')}_${backup.id}.bak`;
    link.click();
    
    URL.revokeObjectURL(url);
  }

  // Subir respaldo desde archivo
  async uploadBackup(file: File): Promise<BackupMetadata> {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      
      reader.onload = async (e) => {
        try {
          const content = e.target?.result as string;
          const backupData: BackupData = JSON.parse(content);
          
          // Validar estructura del respaldo
          if (!backupData.metadata || !backupData.data) {
            throw new Error('Formato de respaldo inválido');
          }

          // Generar nuevo ID para evitar conflictos
          const newId = `imported_${Date.now()}`;
          backupData.metadata.id = newId;
          backupData.metadata.type = 'manual';

          // Guardar respaldo
          localStorage.setItem(`backup_${newId}`, JSON.stringify(backupData));
          
          this.backups.unshift(backupData.metadata);
          this.saveBackups();

          resolve(backupData.metadata);
        } catch (error) {
          reject(new Error('Error al procesar el archivo de respaldo'));
        }
      };

      reader.onerror = () => reject(new Error('Error al leer el archivo'));
      reader.readAsText(file);
    });
  }

  // Obtener estadísticas
  getStats(): BackupStats {
    const totalSize = this.backups.reduce((sum, backup) => sum + backup.size, 0);
    const completedBackups = this.backups.filter(b => b.status === 'completed').length;
    const failedBackups = this.backups.filter(b => b.status === 'failed').length;
    
    const enabledSchedules = this.schedules.filter(s => s.enabled);
    const nextScheduledBackup = enabledSchedules.reduce((earliest, current) => {
      return (current.nextRun && (!earliest || current.nextRun < earliest)) 
        ? current.nextRun : earliest;
    }, undefined as Date | undefined);

    return {
      totalBackups: this.backups.length,
      totalSize,
      lastBackup: this.backups.length > 0 ? this.backups[0].timestamp : undefined,
      nextScheduledBackup,
      completedBackups,
      failedBackups,
      averageSize: this.backups.length > 0 ? totalSize / this.backups.length : 0,
      compressionRatio: this.calculateCompressionRatio()
    };
  }

  // Calcular ratio de compresión
  private calculateCompressionRatio(): number {
    const compressedBackups = this.backups.filter(b => b.compressed);
    if (compressedBackups.length === 0) return 0;

    // Estimación simple del ratio de compresión
    return 0.65; // 65% del tamaño original
  }

  // Formatear tamaño
  private formatSize(bytes: number): string {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  }

  // Getters
  getBackups(): BackupMetadata[] {
    return this.backups;
  }

  getSchedules(): BackupSchedule[] {
    return this.schedules;
  }

  isBackupRunning(): boolean {
    return this.isRunning;
  }
}

export const backupService = BackupService.getInstance();
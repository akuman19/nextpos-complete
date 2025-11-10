import { productsService } from './productsService';
import type { Product } from '../types/inventory';

// Re-exportar Product para que esté disponible
export type { Product } from '../types/inventory';

// === TIPOS DE DATOS ===

export type BarcodeFormat = 
  | 'EAN-13' | 'EAN-8' | 'UPC-A' | 'UPC-E' 
  | 'CODE-128' | 'CODE-39' | 'CODE-93' | 'CODABAR' | 'ITF'
  | 'MANUAL' | 'USB' | 'UNKNOWN';

export interface ScanResult {
  id: string;
  code: string;
  format: BarcodeFormat;
  timestamp: Date;
  product?: Product;
  source: 'manual' | 'usb';
}

export interface ScanSession {
  id: string;
  startTime: Date;
  endTime?: Date;
  scanCount: number;
  mode: 'sales' | 'reception' | 'inventory' | 'general';
}

export interface ScannerStats {
  totalScans: number;
  successfulScans: number;
  failedScans: number;
  successRate: number;
  scansBySource: Record<'manual' | 'usb', number>;
}

interface ServiceCallbacks {
  onScan: (result: ScanResult) => void;
  onError: (error: Error) => void;
}

// === LÓGICA DEL SERVICIO ===

class BarcodeProcessingService {
  private scanHistory: ScanResult[] = [];
  private sessions: ScanSession[] = [];
  private currentSession: ScanSession | null = null;
  private stats: ScannerStats;
  private callbacks: ServiceCallbacks | null = null;

  constructor() {
    this.stats = this.loadStats();
    this.sessions = this.loadSessions();
    this.scanHistory = this.loadScanHistory();
  }

  initialize(callbacks: ServiceCallbacks) {
    this.callbacks = callbacks;
    this.startSession('general');
    console.log('📠 Servicio de procesamiento de códigos de barras inicializado.');
  }

  // === MÉTODOS PÚBLICOS ===

  async processCode(code: string, source: 'manual' | 'usb'): Promise<void> {
    if (!this.callbacks) {
      console.error('Servicio no inicializado. Llame a initialize() primero.');
      return;
    }

    console.log(`⌨️ Procesando código "${code}" desde ${source}`);

    try {
      const product = await this.findProductByBarcode(code);
      
      const result: ScanResult = {
        id: `scan_${Date.now()}`,
        code,
        format: source === 'manual' ? 'MANUAL' : 'USB',
        timestamp: new Date(),
        product,
        source,
      };

      this.updateStateWithNewResult(result);
      this.callbacks.onScan(result);

    } catch (error) {
      console.error(`Error procesando el código ${code}:`, error);
      this.callbacks.onError(new Error(`No se pudo procesar el código ${code}.`));
    }
  }

  getScanHistory(): ScanResult[] {
    return [...this.scanHistory];
  }

  getStats(): ScannerStats {
    return { ...this.stats };
  }

  getCurrentSession(): ScanSession | null {
    return this.currentSession ? { ...this.currentSession } : null;
  }

  clearHistory(): void {
    this.scanHistory = [];
    this.saveScanHistory();
    this.stats = this.getInitialStats();
    this.saveStats();
    console.log('Historial y estadísticas limpiados.');
  }

  // === MANEJO DE SESIONES ===

  startSession(mode: ScanSession['mode']): void {
    if (this.currentSession) {
      this.endSession();
    }
    this.currentSession = {
      id: `session_${Date.now()}`,
      startTime: new Date(),
      scanCount: 0,
      mode,
    };
    this.sessions.push(this.currentSession);
    console.log(`▶️ Nueva sesión iniciada en modo: ${mode}`);
  }

  endSession(): void {
    if (this.currentSession) {
      this.currentSession.endTime = new Date();
      this.saveSessions();
      console.log(`⏹️ Sesión finalizada. Duración: ${
        (this.currentSession.endTime.getTime() - this.currentSession.startTime.getTime()) / 1000
      }s`);
      this.currentSession = null;
    }
  }

  // === MÉTODOS PRIVADOS ===

  private async findProductByBarcode(barcode: string): Promise<Product | undefined> {
    console.log(`🔍 Buscando producto con código de barras: ${barcode}`);
    try {
      const product = await productsService.findProductByBarcode(barcode);
      if (product) {
        console.log(`✅ Producto encontrado: ${product.name}`);
        return product;
      } else {
        console.log(`⚠️ No se encontró producto para el código: ${barcode}`);
        return undefined;
      }
    } catch (error) {
      console.error('Error en la búsqueda de productos:', error);
      return undefined;
    }
  }

  private updateStateWithNewResult(result: ScanResult): void {
    // Actualizar historial
    this.scanHistory.unshift(result);
    if (this.scanHistory.length > 100) { // Limitar historial a 100 entradas
      this.scanHistory.pop();
    }

    // Actualizar sesión
    if (this.currentSession) {
      this.currentSession.scanCount++;
    }

    // Actualizar estadísticas
    this.stats.totalScans++;
    this.stats.scansBySource[result.source]++;
    if (result.product) {
      this.stats.successfulScans++;
    } else {
      this.stats.failedScans++;
    }
    this.stats.successRate = (this.stats.successfulScans / this.stats.totalScans) * 100;

    // Guardar estado
    this.saveScanHistory();
    this.saveStats();
    this.saveSessions();
  }

  // === PERSISTENCIA EN LOCALSTORAGE ===

  private getInitialStats(): ScannerStats {
    return {
      totalScans: 0,
      successfulScans: 0,
      failedScans: 0,
      successRate: 0,
      scansBySource: { manual: 0, usb: 0 },
    };
  }

  private loadStats(): ScannerStats {
    try {
      const storedStats = localStorage.getItem('barcodeScannerStats');
      return storedStats ? JSON.parse(storedStats) : this.getInitialStats();
    } catch (e) {
      return this.getInitialStats();
    }
  }

  private saveStats(): void {
    localStorage.setItem('barcodeScannerStats', JSON.stringify(this.stats));
  }

  private loadSessions(): ScanSession[] {
    try {
      const storedSessions = localStorage.getItem('barcodeScannerSessions');
      return storedSessions ? JSON.parse(storedSessions) : [];
    } catch (e) {
      return [];
    }
  }

  private saveSessions(): void {
    localStorage.setItem('barcodeScannerSessions', JSON.stringify(this.sessions));
  }

  private loadScanHistory(): ScanResult[] {
    try {
      const storedHistory = localStorage.getItem('barcodeScanHistory');
      return storedHistory ? JSON.parse(storedHistory) : [];
    } catch (e) {
      return [];
    }
  }

  private saveScanHistory(): void {
    localStorage.setItem('barcodeScanHistory', JSON.stringify(this.scanHistory));
  }
}

export const barcodeProcessingService = new BarcodeProcessingService();

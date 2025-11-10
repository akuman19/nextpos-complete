// Servicio para el manejo real de cajones de dinero
export interface CashDrawerConfig {
  id: string;
  name: string;
  type: 'printer_connected' | 'standalone_usb' | 'serial' | 'network';
  connection: {
    // Para cajón conectado a impresora
    printerId?: string;
    pin?: number; // Pin de activación (1 o 2)
    
    // Para cajón USB independiente
    vendorId?: number;
    productId?: number;
    
    // Para cajón serie
    path?: string;
    baudRate?: number;
    
    // Para cajón de red
    host?: string;
    port?: number;
  };
  timing: {
    pulseDuration: number; // Duración del pulso en ms (50-200ms típico)
    openDelay: number;     // Delay antes de abrir en ms
    autoCloseDelay?: number; // Auto-cerrar después de X ms (opcional)
  };
  commands: {
    openCommand: string;   // Comando ESC/POS o bytes hex
    statusCommand?: string; // Comando para verificar estado
  };
  alerts: {
    beepOnOpen: boolean;
    alertOnLongOpen: boolean;
    maxOpenTime: number; // Tiempo máximo abierto en segundos
  };
  active: boolean;
  isDefault: boolean;
}

export interface CashDrawerStatus {
  isOpen: boolean;
  openedAt?: Date;
  openDuration?: number; // en segundos
  lastCommand?: Date;
  batteryLevel?: number; // Para cajones con batería
  connectionStatus: 'connected' | 'disconnected' | 'error';
  errorMessage?: string;
}

export interface DrawerTransaction {
  id: string;
  timestamp: Date;
  action: 'open' | 'close' | 'manual_open' | 'forced_open';
  reason: string;
  userId?: string;
  saleId?: string;
  amount?: number;
  duration?: number; // Tiempo que estuvo abierto
}

class CashDrawerService {
  private static instance: CashDrawerService;
  private drawers: CashDrawerConfig[] = [];
  private activeDrawer: CashDrawerConfig | null = null;
  private drawerStatus: Map<string, CashDrawerStatus> = new Map();
  private transactionHistory: DrawerTransaction[] = [];
  private statusCheckInterval: NodeJS.Timeout | null = null;
  private openTimeouts: Map<string, NodeJS.Timeout> = new Map();

  private constructor() {
    this.loadDrawers();
    this.startStatusMonitoring();
  }

  static getInstance(): CashDrawerService {
    if (!CashDrawerService.instance) {
      CashDrawerService.instance = new CashDrawerService();
    }
    return CashDrawerService.instance;
  }

  // Cargar configuración de cajones
  private loadDrawers() {
    const saved = localStorage.getItem('cashDrawers');
    if (saved) {
      this.drawers = JSON.parse(saved);
      const activeId = localStorage.getItem('activeCashDrawer');
      this.activeDrawer = this.drawers.find(d => d.id === activeId) || null;
    } else {
      // Configuración por defecto
      this.drawers = [{
        id: 'drawer-001',
        name: 'Cajón Principal',
        type: 'printer_connected',
        connection: {
          pin: 2, // Pin estándar para cajones
        },
        timing: {
          pulseDuration: 120, // 120ms pulso estándar
          openDelay: 50,
        },
        commands: {
          openCommand: '\x1B\x70\x00\x19\x19', // ESC p 0 25 25 (estándar)
        },
        alerts: {
          beepOnOpen: true,
          alertOnLongOpen: true,
          maxOpenTime: 60, // 60 segundos
        },
        active: true,
        isDefault: true
      }];
      this.activeDrawer = this.drawers[0];
    }
  }

  // Guardar configuración
  private saveDrawers() {
    localStorage.setItem('cashDrawers', JSON.stringify(this.drawers));
    if (this.activeDrawer) {
      localStorage.setItem('activeCashDrawer', this.activeDrawer.id);
    }
  }

  // Detectar cajones disponibles
  async detectDrawers(): Promise<CashDrawerConfig[]> {
    const detectedDrawers: CashDrawerConfig[] = [];

    try {
      // 1. Detectar cajones USB (usando WebUSB)
      if ('usb' in navigator) {
        try {
          const device = await navigator.usb.requestDevice({
            filters: [
              { classCode: 3 }, // HID class (algunos cajones)
              { vendorId: 0x0482 }, // Star Micronics
              { vendorId: 0x04b8 }, // Epson (cajones conectados)
              { vendorId: 0x1504 }, // APG Cash Drawer
              { vendorId: 0x0B00 }, // MMF POS
            ]
          });

          if (device) {
            detectedDrawers.push({
              id: `usb-drawer-${device.vendorId}-${device.productId}-${Date.now()}`,
              name: device.productName || `Cajón USB (${device.vendorId}:${device.productId})`,
              type: 'standalone_usb',
              connection: {
                vendorId: device.vendorId,
                productId: device.productId,
              },
              timing: {
                pulseDuration: 120,
                openDelay: 50,
              },
              commands: {
                openCommand: '\x1B\x70\x00\x19\x19',
              },
              alerts: {
                beepOnOpen: true,
                alertOnLongOpen: true,
                maxOpenTime: 60,
              },
              active: false,
              isDefault: false
            });
          }
        } catch (error) {
          console.log('Detección USB de cajón cancelada:', error);
        }
      }

      // 2. Detectar cajones serie (usando Web Serial API)
      if ('serial' in navigator) {
        try {
          const port = await (navigator as any).serial.requestPort();
          detectedDrawers.push({
            id: `serial-drawer-${Date.now()}`,
            name: 'Cajón Puerto Serie',
            type: 'serial',
            connection: {
              path: port.path || 'COM1',
              baudRate: 9600,
            },
            timing: {
              pulseDuration: 120,
              openDelay: 50,
            },
            commands: {
              openCommand: '\x1B\x70\x00\x19\x19',
            },
            alerts: {
              beepOnOpen: true,
              alertOnLongOpen: true,
              maxOpenTime: 60,
            },
            active: false,
            isDefault: false
          });
        } catch (error) {
          console.log('Detección serie de cajón cancelada:', error);
        }
      }

    } catch (error) {
      console.error('Error detectando cajones:', error);
    }

    return detectedDrawers;
  }

  // Abrir cajón de dinero
  async openDrawer(reason: string = 'manual', saleId?: string, amount?: number): Promise<boolean> {
    if (!this.activeDrawer) {
      throw new Error('No hay cajón configurado');
    }

    const drawerId = this.activeDrawer.id;
    const transaction: DrawerTransaction = {
      id: `TXN-${Date.now()}`,
      timestamp: new Date(),
      action: 'open',
      reason,
      saleId,
      amount,
    };

    try {
      let success = false;

      // Ejecutar comando según tipo de conexión
      switch (this.activeDrawer.type) {
        case 'printer_connected':
          success = await this.openViaConnectedPrinter();
          break;
        case 'standalone_usb':
          success = await this.openViaUSB();
          break;  
        case 'serial':
          success = await this.openViaSerial();
          break;
        case 'network':
          success = await this.openViaNetwork();
          break;
      }

      if (success) {
        // Actualizar estado
        this.drawerStatus.set(drawerId, {
          isOpen: true,
          openedAt: new Date(),
          lastCommand: new Date(),
          connectionStatus: 'connected'
        });

        // Configurar auto-cierre si está habilitado
        if (this.activeDrawer.timing.autoCloseDelay) {
          this.scheduleAutoClose(drawerId, this.activeDrawer.timing.autoCloseDelay);
        }

        // Configurar alerta de tiempo máximo abierto
        if (this.activeDrawer.alerts.alertOnLongOpen) {
          this.scheduleOpenAlert(drawerId, this.activeDrawer.alerts.maxOpenTime * 1000);
        }

        // Reproducir sonido si está habilitado
        if (this.activeDrawer.alerts.beepOnOpen) {
          this.playBeep();
        }

        // Guardar transacción
        this.transactionHistory.unshift(transaction);
        if (this.transactionHistory.length > 1000) {
          this.transactionHistory = this.transactionHistory.slice(0, 1000);
        }

        console.log(`Cajón ${this.activeDrawer.name} abierto - Razón: ${reason}`);
      }

      return success;
    } catch (error) {
      transaction.action = 'forced_open';
      this.transactionHistory.unshift(transaction);
      
      this.drawerStatus.set(drawerId, {
        isOpen: false,
        connectionStatus: 'error',
        errorMessage: error instanceof Error ? error.message : 'Error desconocido'
      });

      throw error;
    }
  }

  // Abrir vía impresora conectada (método más común)
  private async openViaConnectedPrinter(): Promise<boolean> {
    try {
      // Importar el servicio de impresoras
      const { thermalPrinterService } = await import('./thermalPrinter');
      const activePrinter = thermalPrinterService.getActivePrinter();
      
      if (!activePrinter) {
        throw new Error('No hay impresora activa para controlar el cajón');
      }

      // Comando estándar ESC/POS para abrir cajón
      const openCommand = this.activeDrawer!.commands.openCommand;
      
      // Delay antes de abrir
      if (this.activeDrawer!.timing.openDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, this.activeDrawer!.timing.openDelay));
      }

      // Enviar comando según tipo de impresora
      switch (activePrinter.type) {
        case 'usb':
          return await this.sendUSBCommand(activePrinter, openCommand);
        case 'network':
          return await this.sendNetworkCommand(activePrinter, openCommand);
        case 'serial':
          return await this.sendSerialCommand(activePrinter, openCommand);
        default:
          throw new Error(`Tipo de impresora no soportado: ${activePrinter.type}`);
      }
    } catch (error) {
      console.error('Error abriendo cajón vía impresora:', error);
      return false;
    }
  }

  // Abrir vía USB directo
  private async openViaUSB(): Promise<boolean> {
    try {
      if (!('usb' in navigator)) {
        throw new Error('WebUSB no está soportado');
      }

      const devices = await navigator.usb.getDevices();
      const drawer = devices.find(device => 
        device.vendorId === this.activeDrawer?.connection.vendorId &&
        device.productId === this.activeDrawer?.connection.productId
      );

      if (!drawer) {
        throw new Error('Cajón USB no encontrado');
      }

      await drawer.open();
      await drawer.selectConfiguration(1);
      await drawer.claimInterface(0);

      // Enviar comando de apertura
      const encoder = new TextEncoder();
      const command = encoder.encode(this.activeDrawer!.commands.openCommand);
      
      // Encontrar endpoint de salida
      const interface0 = drawer.configuration!.interfaces[0];
      const endpoint = interface0.alternate.endpoints.find(ep => ep.direction === 'out');
      
      if (!endpoint) {
        throw new Error('No se encontró endpoint de salida');
      }

      await drawer.transferOut(endpoint.endpointNumber, command);
      
      // Mantener el pulso por la duración especificada
      await new Promise(resolve => setTimeout(resolve, this.activeDrawer!.timing.pulseDuration));
      
      await drawer.close();
      return true;
    } catch (error) {
      console.error('Error abriendo cajón USB:', error);
      return false;
    }
  }

  // Abrir vía puerto serie
  private async openViaSerial(): Promise<boolean> {
    try {
      if (!('serial' in navigator)) {
        throw new Error('Web Serial API no está soportado');
      }

      const port = await (navigator as any).serial.requestPort();
      await port.open({ 
        baudRate: this.activeDrawer?.connection.baudRate || 9600,
        dataBits: 8,
        parity: 'none',
        stopBits: 1,
        flowControl: 'none'
      });

      const writer = port.writable.getWriter();
      const encoder = new TextEncoder();
      
      // Delay antes de enviar
      if (this.activeDrawer!.timing.openDelay > 0) {
        await new Promise(resolve => setTimeout(resolve, this.activeDrawer!.timing.openDelay));
      }

      await writer.write(encoder.encode(this.activeDrawer!.commands.openCommand));
      
      // Mantener el pulso
      await new Promise(resolve => setTimeout(resolve, this.activeDrawer!.timing.pulseDuration));
      
      writer.releaseLock();
      await port.close();
      return true;
    } catch (error) {
      console.error('Error abriendo cajón serie:', error);
      return false;
    }
  }

  // Abrir vía red (para cajones IP)
  private async openViaNetwork(): Promise<boolean> {
    try {
      const { host, port } = this.activeDrawer?.connection || {};
      if (!host || !port) {
        throw new Error('Configuración de red incompleta');
      }

      // En navegador, necesitamos un proxy server para TCP
      // Por ahora implementamos WebSocket o fetch a un endpoint
      const response = await fetch(`http://${host}:${port}/open`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          command: this.activeDrawer!.commands.openCommand,
          duration: this.activeDrawer!.timing.pulseDuration,
          delay: this.activeDrawer!.timing.openDelay
        })
      });

      return response.ok;
    } catch (error) {
      console.error('Error abriendo cajón de red:', error);
      return false;
    }
  }

  // Comandos auxiliares para diferentes tipos de impresora
  private async sendUSBCommand(printer: any, command: string): Promise<boolean> {
    try {
      const devices = await navigator.usb.getDevices();
      const device = devices.find(d => 
        d.vendorId === printer.connection.vendorId &&
        d.productId === printer.connection.productId
      );

      if (!device) return false;

      await device.open();
      await device.selectConfiguration(1);
      await device.claimInterface(0);

      const encoder = new TextEncoder();
      await device.transferOut(1, encoder.encode(command));
      
      await new Promise(resolve => setTimeout(resolve, this.activeDrawer!.timing.pulseDuration));
      await device.close();
      return true;
    } catch (error) {
      console.error('Error enviando comando USB:', error);
      return false;
    }
  }

  private async sendNetworkCommand(printer: any, command: string): Promise<boolean> {
    try {
      const response = await fetch(`http://${printer.connection.host}:${printer.connection.port}/drawer`, {
        method: 'POST',
        headers: { 'Content-Type': 'text/plain' },
        body: command
      });
      return response.ok;
    } catch (error) {
      console.error('Error enviando comando de red:', error);
      return false;
    }
  }

  private async sendSerialCommand(printer: any, command: string): Promise<boolean> {
    try {
      const port = await (navigator as any).serial.requestPort();
      await port.open({ baudRate: printer.connection.baudRate || 9600 });

      const writer = port.writable.getWriter();
      const encoder = new TextEncoder();
      await writer.write(encoder.encode(command));
      
      await new Promise(resolve => setTimeout(resolve, this.activeDrawer!.timing.pulseDuration));
      writer.releaseLock();
      await port.close();
      return true;
    } catch (error) {
      console.error('Error enviando comando serie:', error);
      return false;
    }
  }

  // Verificar estado del cajón
  async checkDrawerStatus(drawerId?: string): Promise<CashDrawerStatus | null> {
    const id = drawerId || this.activeDrawer?.id;
    if (!id) return null;

    const status = this.drawerStatus.get(id);
    if (!status) return null;

    // Calcular duración si está abierto
    if (status.isOpen && status.openedAt) {
      status.openDuration = Math.floor((Date.now() - status.openedAt.getTime()) / 1000);
    }

    return status;
  }

  // Cerrar cajón (marcar como cerrado)
  closeDrawer(drawerId?: string): void {
    const id = drawerId || this.activeDrawer?.id;
    if (!id) return;

    const status = this.drawerStatus.get(id);
    if (status && status.isOpen) {
      const duration = status.openedAt ? 
        Math.floor((Date.now() - status.openedAt.getTime()) / 1000) : 0;

      // Registrar transacción de cierre
      const transaction: DrawerTransaction = {
        id: `TXN-${Date.now()}`,
        timestamp: new Date(),
        action: 'close',
        reason: 'manual_close',
        duration
      };
      this.transactionHistory.unshift(transaction);

      // Actualizar estado
      this.drawerStatus.set(id, {
        ...status,
        isOpen: false,
        openDuration: duration
      });

      // Limpiar timeouts
      const timeout = this.openTimeouts.get(id);
      if (timeout) {
        clearTimeout(timeout);
        this.openTimeouts.delete(id);
      }
    }
  }

  // Programar auto-cierre
  private scheduleAutoClose(drawerId: string, delay: number): void {
    const timeout = setTimeout(() => {
      this.closeDrawer(drawerId);
    }, delay);
    
    this.openTimeouts.set(drawerId, timeout);
  }

  // Programar alerta de tiempo máximo
  private scheduleOpenAlert(drawerId: string, maxTime: number): void {
    setTimeout(() => {
      const status = this.drawerStatus.get(drawerId);
      if (status?.isOpen) {
        // Emitir evento de alerta
        window.dispatchEvent(new CustomEvent('drawerLongOpen', {
          detail: { drawerId, duration: maxTime / 1000 }
        }));
        
        // Reproducir sonido de alerta
        this.playAlertBeep();
      }
    }, maxTime);
  }

  // Reproducir sonido
  private playBeep(): void {
    // Crear beep usando Web Audio API
    try {
      const audioContext = new (window.AudioContext || (window as any).webkitAudioContext)();
      const oscillator = audioContext.createOscillator();
      const gainNode = audioContext.createGain();
      
      oscillator.connect(gainNode);
      gainNode.connect(audioContext.destination);
      
      oscillator.frequency.value = 800; // 800Hz
      gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
      gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
      
      oscillator.start(audioContext.currentTime);
      oscillator.stop(audioContext.currentTime + 0.1);
    } catch (error) {
      console.log('No se pudo reproducir sonido:', error);
    }
  }

  private playAlertBeep(): void {
    // Beep más largo y repetitivo para alertas
    for (let i = 0; i < 3; i++) {
      setTimeout(() => this.playBeep(), i * 200);
    }
  }

  // Monitoreo de estado
  private startStatusMonitoring(): void {
    this.statusCheckInterval = setInterval(() => {
      // Verificar estado de cajones activos
      this.drawers.filter(d => d.active).forEach(drawer => {
        // Aquí podríamos implementar verificación real del estado
        // Por ahora solo mantenemos los estados locales
      });
    }, 5000); // Cada 5 segundos
  }

  // Obtener historial de transacciones
  getTransactionHistory(limit: number = 100): DrawerTransaction[] {
    return this.transactionHistory.slice(0, limit);
  }

  // Obtener estadísticas
  getDrawerStats(): {
    totalOpens: number;
    averageOpenTime: number;
    longestOpenTime: number;
    todayOpens: number;
  } {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const openTransactions = this.transactionHistory.filter(t => t.action === 'open');
    const todayTransactions = openTransactions.filter(t => t.timestamp >= today);
    const durationsWithTime = openTransactions.filter(t => t.duration !== undefined);

    return {
      totalOpens: openTransactions.length,
      averageOpenTime: durationsWithTime.length > 0 ? 
        durationsWithTime.reduce((sum, t) => sum + (t.duration || 0), 0) / durationsWithTime.length : 0,
      longestOpenTime: Math.max(...durationsWithTime.map(t => t.duration || 0), 0),
      todayOpens: todayTransactions.length
    };
  }

  // Gestión de configuración
  getDrawers(): CashDrawerConfig[] {
    return [...this.drawers];
  }

  getActiveDrawer(): CashDrawerConfig | null {
    return this.activeDrawer;
  }

  setActiveDrawer(drawerId: string): boolean {
    const drawer = this.drawers.find(d => d.id === drawerId);
    if (drawer) {
      this.activeDrawer = drawer;
      this.saveDrawers();
      return true;
    }
    return false;
  }

  addDrawer(config: Omit<CashDrawerConfig, 'id'>): string {
    const drawer: CashDrawerConfig = {
      ...config,
      id: `drawer-${Date.now()}`
    };
    
    this.drawers.push(drawer);
    this.saveDrawers();
    return drawer.id;
  }

  updateDrawer(id: string, updates: Partial<CashDrawerConfig>): boolean {
    const index = this.drawers.findIndex(d => d.id === id);
    if (index >= 0) {
      this.drawers[index] = { ...this.drawers[index], ...updates };
      if (this.activeDrawer?.id === id) {
        this.activeDrawer = this.drawers[index];
      }
      this.saveDrawers();
      return true;
    }
    return false;
  }

  removeDrawer(id: string): boolean {
    const index = this.drawers.findIndex(d => d.id === id);
    if (index >= 0) {
      this.drawers.splice(index, 1);
      if (this.activeDrawer?.id === id) {
        this.activeDrawer = this.drawers.find(d => d.isDefault) || this.drawers[0] || null;
      }
      this.saveDrawers();
      return true;
    }
    return false;
  }

  // Cleanup
  dispose(): void {
    if (this.statusCheckInterval) {
      clearInterval(this.statusCheckInterval);
    }
    
    this.openTimeouts.forEach(timeout => clearTimeout(timeout));
    this.openTimeouts.clear();
  }
}

// Exportar instancia singleton
export const cashDrawerService = CashDrawerService.getInstance();
export default cashDrawerService;
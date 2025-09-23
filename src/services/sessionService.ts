// Servicio de gestión de sesiones activas para Firebase Auth
import {
  collection,
  doc,
  setDoc,
  getDoc,
  getDocs,
  updateDoc,
  deleteDoc,
  query,
  where,
  orderBy,
  onSnapshot,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { onAuthStateChanged } from 'firebase/auth';
import { auth, db } from '../config/firebase';
import type { SessionInfo, User } from '../types/auth';

interface SessionData {
  id: string;
  userId: string;
  firebaseUid: string;
  device: string;
  browser: string;
  ipAddress: string;
  location?: string;
  userAgent: string;
  isActive: boolean;
  createdAt: Timestamp;
  lastActivity: Timestamp;
  expiresAt: Timestamp;
}

class SessionService {
  private static instance: SessionService;
  private currentSessionId: string | null = null;
  private sessionListeners: Array<(sessions: SessionInfo[]) => void> = [];
  private heartbeatInterval: NodeJS.Timeout | null = null;
  private readonly HEARTBEAT_INTERVAL = 30000; // 30 segundos
  private readonly SESSION_TIMEOUT = 24 * 60 * 60 * 1000; // 24 horas

  private constructor() {
    this.initializeSessionTracking();
  }

  static getInstance(): SessionService {
    if (!SessionService.instance) {
      SessionService.instance = new SessionService();
    }
    return SessionService.instance;
  }

  private initializeSessionTracking(): void {
    // Escuchar cambios en el estado de autenticación
    onAuthStateChanged(auth, async (firebaseUser) => {
      if (firebaseUser) {
        await this.createSession(firebaseUser.uid);
        this.startHeartbeat();
      } else {
        await this.endCurrentSession();
        this.stopHeartbeat();
      }
    });

    // Limpiar sesión al cerrar la pestaña/navegador
    window.addEventListener('beforeunload', () => {
      if (this.currentSessionId) {
        // Usar sendBeacon para enviar la solicitud de manera confiable
        this.endSessionOnUnload();
      }
    });

    // Detectar cambios de visibilidad para pausar/reanudar heartbeat
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) {
        this.stopHeartbeat();
      } else if (auth.currentUser && this.currentSessionId) {
        this.startHeartbeat();
      }
    });
  }

  // Crear nueva sesión
  async createSession(firebaseUid: string): Promise<string> {
    try {
      const sessionId = this.generateSessionId();
      const deviceInfo = this.getDeviceInfo();
      const location = await this.getLocationInfo();

      const sessionData: SessionData = {
        id: sessionId,
        userId: firebaseUid, // En Firebase, usamos el UID como userId
        firebaseUid,
        device: deviceInfo.device,
        browser: deviceInfo.browser,
        ipAddress: deviceInfo.ipAddress,
        location: location?.city,
        userAgent: navigator.userAgent,
        isActive: true,
        createdAt: serverTimestamp() as Timestamp,
        lastActivity: serverTimestamp() as Timestamp,
        expiresAt: new Timestamp(
          Math.floor((Date.now() + this.SESSION_TIMEOUT) / 1000),
          0
        ),
      };

      await setDoc(doc(db, 'sessions', sessionId), sessionData);
      this.currentSessionId = sessionId;

      console.log('Nueva sesión creada:', sessionId);
      return sessionId;
    } catch (error) {
      console.error('Error creando sesión:', error);
      throw error;
    }
  }

  // Actualizar actividad de la sesión (heartbeat)
  async updateSessionActivity(): Promise<void> {
    if (!this.currentSessionId || !auth.currentUser) {
      return;
    }

    try {
      await updateDoc(doc(db, 'sessions', this.currentSessionId), {
        lastActivity: serverTimestamp(),
        isActive: true,
      });
    } catch (error) {
      console.error('Error actualizando actividad de sesión:', error);
    }
  }

  // Finalizar sesión actual
  async endCurrentSession(): Promise<void> {
    if (!this.currentSessionId) {
      return;
    }

    try {
      await updateDoc(doc(db, 'sessions', this.currentSessionId), {
        isActive: false,
        lastActivity: serverTimestamp(),
      });

      console.log('Sesión finalizada:', this.currentSessionId);
      this.currentSessionId = null;
    } catch (error) {
      console.error('Error finalizando sesión:', error);
    }
  }

  // Finalizar sesión específica
  async endSession(sessionId: string): Promise<void> {
    try {
      await updateDoc(doc(db, 'sessions', sessionId), {
        isActive: false,
        lastActivity: serverTimestamp(),
      });

      if (this.currentSessionId === sessionId) {
        this.currentSessionId = null;
      }
    } catch (error) {
      console.error('Error finalizando sesión específica:', error);
      throw error;
    }
  }

  // Obtener sesiones activas del usuario actual
  async getActiveSessions(): Promise<SessionInfo[]> {
    if (!auth.currentUser) {
      return [];
    }

    try {
      const sessionsQuery = query(
        collection(db, 'sessions'),
        where('firebaseUid', '==', auth.currentUser.uid),
        where('isActive', '==', true),
        orderBy('lastActivity', 'desc')
      );

      const snapshot = await getDocs(sessionsQuery);
      return snapshot.docs.map(doc => this.mapSessionDataToSessionInfo(doc.data() as SessionData));
    } catch (error) {
      console.error('Error obteniendo sesiones activas:', error);
      return [];
    }
  }

  // Obtener todas las sesiones del usuario (activas e inactivas)
  async getAllUserSessions(userId?: string): Promise<SessionInfo[]> {
    const targetUserId = userId || auth.currentUser?.uid;
    if (!targetUserId) {
      return [];
    }

    try {
      const sessionsQuery = query(
        collection(db, 'sessions'),
        where('firebaseUid', '==', targetUserId),
        orderBy('lastActivity', 'desc')
      );

      const snapshot = await getDocs(sessionsQuery);
      return snapshot.docs.map(doc => this.mapSessionDataToSessionInfo(doc.data() as SessionData));
    } catch (error) {
      console.error('Error obteniendo sesiones del usuario:', error);
      return [];
    }
  }

  // Finalizar todas las sesiones excepto la actual
  async endOtherSessions(): Promise<void> {
    if (!auth.currentUser || !this.currentSessionId) {
      return;
    }

    try {
      const sessions = await this.getActiveSessions();
      const otherSessions = sessions.filter(s => s.id !== this.currentSessionId);

      const promises = otherSessions.map(session => this.endSession(session.id));
      await Promise.all(promises);

      console.log(`Finalizadas ${otherSessions.length} sesiones adicionales`);
    } catch (error) {
      console.error('Error finalizando otras sesiones:', error);
      throw error;
    }
  }

  // Verificar si la sesión actual es válida
  async isSessionValid(): Promise<boolean> {
    if (!this.currentSessionId || !auth.currentUser) {
      return false;
    }

    try {
      const sessionDoc = await getDoc(doc(db, 'sessions', this.currentSessionId));
      if (!sessionDoc.exists()) {
        return false;
      }

      const sessionData = sessionDoc.data() as SessionData;
      const now = Date.now();
      const expiresAt = sessionData.expiresAt.toDate().getTime();

      return sessionData.isActive && now < expiresAt;
    } catch (error) {
      console.error('Error verificando validez de sesión:', error);
      return false;
    }
  }

  // Limpiar sesiones expiradas
  async cleanupExpiredSessions(): Promise<number> {
    try {
      const now = new Timestamp(Math.floor(Date.now() / 1000), 0);
      const expiredQuery = query(
        collection(db, 'sessions'),
        where('expiresAt', '<', now)
      );

      const snapshot = await getDocs(expiredQuery);
      const deletePromises = snapshot.docs.map(doc => deleteDoc(doc.ref));
      await Promise.all(deletePromises);

      console.log(`Limpiadas ${snapshot.docs.length} sesiones expiradas`);
      return snapshot.docs.length;
    } catch (error) {
      console.error('Error limpiando sesiones expiradas:', error);
      return 0;
    }
  }

  // Escuchar cambios en sesiones
  onSessionsChange(userId: string, callback: (sessions: SessionInfo[]) => void): () => void {
    const sessionsQuery = query(
      collection(db, 'sessions'),
      where('firebaseUid', '==', userId),
      where('isActive', '==', true),
      orderBy('lastActivity', 'desc')
    );

    return onSnapshot(sessionsQuery, (snapshot) => {
      const sessions = snapshot.docs.map(doc => 
        this.mapSessionDataToSessionInfo(doc.data() as SessionData)
      );
      callback(sessions);
    });
  }

  // Obtener información de la sesión actual
  getCurrentSession(): SessionInfo | null {
    // Esta información se mantendría en memoria o se consultaría
    return null; // Implementar según necesidades
  }

  // Métodos privados
  private generateSessionId(): string {
    return `session_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
  }

  private getDeviceInfo(): { device: string; browser: string; ipAddress: string } {
    const userAgent = navigator.userAgent;
    let device = 'Unknown';
    let browser = 'Unknown';

    // Detectar dispositivo
    if (/Mobi|Android/i.test(userAgent)) {
      device = 'Mobile';
    } else if (/Tablet|iPad/i.test(userAgent)) {
      device = 'Tablet';
    } else {
      device = 'Desktop';
    }

    // Detectar navegador
    if (userAgent.includes('Chrome')) {
      browser = 'Chrome';
    } else if (userAgent.includes('Firefox')) {
      browser = 'Firefox';
    } else if (userAgent.includes('Safari')) {
      browser = 'Safari';
    } else if (userAgent.includes('Edge')) {
      browser = 'Edge';
    }

    return {
      device,
      browser,
      ipAddress: 'Unknown', // Se podría obtener del servidor
    };
  }

  private async getLocationInfo(): Promise<{ city?: string; country?: string } | null> {
    try {
      // En un entorno real, esto se obtendría del servidor usando la IP
      // Por ahora, retornamos información básica
      return {
        city: 'Unknown',
        country: 'Unknown',
      };
    } catch (error) {
      console.error('Error obteniendo información de ubicación:', error);
      return null;
    }
  }

  private startHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
    }

    this.heartbeatInterval = setInterval(() => {
      this.updateSessionActivity();
    }, this.HEARTBEAT_INTERVAL);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  private endSessionOnUnload(): void {
    // Usar sendBeacon para enviar datos de manera confiable al cerrar la página
    if (this.currentSessionId && navigator.sendBeacon) {
      const data = JSON.stringify({
        sessionId: this.currentSessionId,
        action: 'end_session',
        timestamp: Date.now(),
      });

      // En un entorno real, esto se enviaría a un endpoint del servidor
      navigator.sendBeacon('/api/sessions/end', data);
    }
  }

  private mapSessionDataToSessionInfo(data: SessionData): SessionInfo {
    return {
      id: data.id,
      userId: data.userId,
      firebaseUid: data.firebaseUid,
      device: data.device,
      browser: data.browser,
      ipAddress: data.ipAddress,
      location: data.location,
      isActive: data.isActive,
      createdAt: data.createdAt.toDate(),
      lastActivity: data.lastActivity.toDate(),
      expiresAt: data.expiresAt.toDate(),
    };
  }
}

export const sessionService = SessionService.getInstance();
export default sessionService;
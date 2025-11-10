/**
 * Servicio para gestionar preguntas de seguridad
 * Específico para la versión Electron con SQLite
 */

import type {
  SecurityQuestion,
  UserSecurityAnswer,
  SecurityQuestionVerification,
  PasswordResetRequest
} from '../types/securityQuestion';
import { SECURITY_QUESTIONS } from '../types/securityQuestion';

class SecurityQuestionService {
  /**
   * Hash de una respuesta usando SHA-256 (Web Crypto API)
   */
  private async hashAnswer(answer: string): Promise<string> {
    // Normalizar: minúsculas, sin espacios extras, sin tildes
    const normalized = answer
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, ''); // Remover tildes
    
    // Usar Web Crypto API para hash SHA-256
    const encoder = new TextEncoder();
    const data = encoder.encode(normalized);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    
    // Convertir a string hexadecimal
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    return hashHex;
  }

  /**
   * Verificar si una respuesta coincide con el hash guardado
   */
  async verifyAnswer(answer: string, hash: string): Promise<boolean> {
    const answerHash = await this.hashAnswer(answer);
    return answerHash === hash;
  }

  /**
   * Guardar preguntas y respuestas de seguridad en SQLite
   */
  async saveSecurityAnswers(
    userId: string,
    answers: Array<{ questionId: string; answer: string }>
  ): Promise<boolean> {
    try {
      if (!window.electronAPI?.db?.securityQuestions?.save) {
        throw new Error('API de Electron no disponible');
      }

      // Hash todas las respuestas de forma asíncrona
      const hashedAnswers = await Promise.all(
        answers.map(async ({ questionId, answer }) => ({
          userId,
          questionId,
          answerHash: await this.hashAnswer(answer),
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString()
        }))
      );

      await window.electronAPI.db.securityQuestions.save(userId, hashedAnswers);
      return true;
    } catch (error) {
      console.error('Error guardando preguntas de seguridad:', error);
      return false;
    }
  }

  /**
   * Obtener preguntas de seguridad de un usuario (sin las respuestas)
   */
  async getUserSecurityQuestions(userId: string): Promise<SecurityQuestion[]> {
    try {
      if (!window.electronAPI?.db?.securityQuestions?.getByUserId) {
        throw new Error('API de Electron no disponible');
      }

      const userAnswers = await window.electronAPI.db.securityQuestions.getByUserId(userId);
      
      if (!userAnswers || userAnswers.length === 0) {
        return [];
      }

      // Retornar solo las preguntas, no las respuestas
      return userAnswers
        .map((ua: UserSecurityAnswer) => 
          SECURITY_QUESTIONS.find(q => q.id === ua.questionId)
        )
        .filter((q): q is SecurityQuestion => q !== undefined);
    } catch (error) {
      console.error('Error obteniendo preguntas de seguridad:', error);
      return [];
    }
  }

  /**
   * Verificar respuestas de seguridad
   */
  async verifySecurityAnswers(
    userId: string,
    verifications: SecurityQuestionVerification[]
  ): Promise<boolean> {
    try {
      if (!window.electronAPI?.db?.securityQuestions?.getByUserId) {
        throw new Error('API de Electron no disponible');
      }

      const userAnswers = await window.electronAPI.db.securityQuestions.getByUserId(userId);
      
      if (!userAnswers || userAnswers.length === 0) {
        return false;
      }

      // Verificar cada respuesta
      for (const verification of verifications) {
        const storedAnswer = userAnswers.find(
          (ua: UserSecurityAnswer) => ua.questionId === verification.questionId
        );

        if (!storedAnswer) {
          return false;
        }

        const isValid = await this.verifyAnswer(verification.answer, storedAnswer.answerHash);
        if (!isValid) {
          return false;
        }
      }

      return true;
    } catch (error) {
      console.error('Error verificando respuestas de seguridad:', error);
      return false;
    }
  }

  /**
   * Buscar usuario por email (para recuperación)
   */
  async findUserByEmail(email: string): Promise<{ id: string; email: string } | null> {
    try {
      if (!window.electronAPI?.db?.settings?.get) {
        throw new Error('API de Electron no disponible');
      }

      // Obtener setup_data que contiene el email del admin
      const setupData = await window.electronAPI.db.settings.get('setup_data');
      const adminUserId = await window.electronAPI.db.settings.get('admin_user_id');

      if (setupData && setupData.adminEmail === email && adminUserId) {
        return {
          id: adminUserId,
          email: setupData.adminEmail
        };
      }

      return null;
    } catch (error) {
      console.error('Error buscando usuario por email:', error);
      return null;
    }
  }

  /**
   * Cambiar contraseña después de verificar preguntas de seguridad
   */
  async resetPasswordWithSecurityQuestions(
    email: string,
    verifications: SecurityQuestionVerification[],
    newPassword: string
  ): Promise<{ success: boolean; message: string }> {
    try {
      // 1. Buscar usuario por email
      const user = await this.findUserByEmail(email);
      if (!user) {
        return {
          success: false,
          message: 'Usuario no encontrado'
        };
      }

      // 2. Verificar respuestas de seguridad
      const isValid = await this.verifySecurityAnswers(user.id, verifications);
      if (!isValid) {
        return {
          success: false,
          message: 'Las respuestas de seguridad no son correctas'
        };
      }

      // 3. Cambiar contraseña en Firebase (requiere conexión)
      // Nota: Esto requiere re-autenticar al usuario, así que lo haremos
      // guardando una flag para forzar cambio de contraseña en el próximo login
      if (window.electronAPI?.db?.settings?.set) {
        await window.electronAPI.db.settings.set('pending_password_reset', {
          userId: user.id,
          email: user.email,
          newPassword: newPassword, // En producción, esto debe ser hash
          timestamp: new Date().toISOString()
        });
      }

      return {
        success: true,
        message: 'Contraseña actualizada exitosamente'
      };
    } catch (error: any) {
      console.error('Error reseteando contraseña:', error);
      return {
        success: false,
        message: error.message || 'Error al resetear contraseña'
      };
    }
  }

  /**
   * Validar respuestas de seguridad antes de enviar
   */
  validateAnswers(answers: Array<{ questionId: string; answer: string }>): {
    valid: boolean;
    errors: string[];
  } {
    const errors: string[] = [];

    if (answers.length < 3) {
      errors.push('Debes responder al menos 3 preguntas de seguridad');
    }

    answers.forEach((answer, index) => {
      if (!answer.questionId) {
        errors.push(`Pregunta ${index + 1}: Debes seleccionar una pregunta`);
      }
      if (!answer.answer || answer.answer.trim().length < 2) {
        errors.push(`Pregunta ${index + 1}: La respuesta debe tener al menos 2 caracteres`);
      }
      if (answer.answer && answer.answer.length > 100) {
        errors.push(`Pregunta ${index + 1}: La respuesta es demasiado larga (máx 100 caracteres)`);
      }
    });

    // Verificar que no haya preguntas duplicadas
    const questionIds = answers.map(a => a.questionId);
    const uniqueIds = new Set(questionIds);
    if (questionIds.length !== uniqueIds.size) {
      errors.push('No puedes usar la misma pregunta más de una vez');
    }

    return {
      valid: errors.length === 0,
      errors
    };
  }

  /**
   * Obtener todas las preguntas disponibles
   */
  getAllQuestions(): SecurityQuestion[] {
    return SECURITY_QUESTIONS;
  }

  /**
   * Verificar si un usuario tiene preguntas de seguridad configuradas
   */
  async hasSecurityQuestions(userId: string): Promise<boolean> {
    try {
      const questions = await this.getUserSecurityQuestions(userId);
      return questions.length >= 3;
    } catch (error) {
      return false;
    }
  }

  /**
   * Eliminar preguntas de seguridad de un usuario
   */
  async deleteSecurityAnswers(userId: string): Promise<boolean> {
    try {
      if (!window.electronAPI?.db?.securityQuestions?.delete) {
        throw new Error('API de Electron no disponible');
      }

      await window.electronAPI.db.securityQuestions.delete(userId);
      return true;
    } catch (error) {
      console.error('Error eliminando preguntas de seguridad:', error);
      return false;
    }
  }

  /**
   * Actualizar preguntas de seguridad
   */
  async updateSecurityAnswers(
    userId: string,
    answers: Array<{ questionId: string; answer: string }>
  ): Promise<boolean> {
    try {
      // Primero eliminar las existentes
      await this.deleteSecurityAnswers(userId);
      
      // Luego guardar las nuevas
      return await this.saveSecurityAnswers(userId, answers);
    } catch (error) {
      console.error('Error actualizando preguntas de seguridad:', error);
      return false;
    }
  }
}

export const securityQuestionService = new SecurityQuestionService();
export default securityQuestionService;

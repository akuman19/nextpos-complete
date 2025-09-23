// Servicio de gestión de traducciones
import { Translation, Language, TranslationCategory, TranslationStats, ImportExportData } from '../types/translations';

class TranslationService {
  private static instance: TranslationService;
  private translations: Map<string, Translation> = new Map();
  private languages: Map<string, Language> = new Map();
  private categories: Map<string, TranslationCategory> = new Map();
  private currentLanguage: string = 'es';

  private constructor() {
    this.initializeDefaultData();
    this.loadFromStorage();
  }

  static getInstance(): TranslationService {
    if (!TranslationService.instance) {
      TranslationService.instance = new TranslationService();
    }
    return TranslationService.instance;
  }

  // Inicializar datos por defecto
  private initializeDefaultData(): void {
    // Idiomas por defecto
    const defaultLanguages: Language[] = [
      { code: 'es', name: 'Español', nativeName: 'Español', flag: '🇪🇸', isActive: true, progress: 100 },
      { code: 'en', name: 'English', nativeName: 'English', flag: '🇺🇸', isActive: true, progress: 95 },
      { code: 'fr', name: 'Français', nativeName: 'Français', flag: '🇫🇷', isActive: false, progress: 75 },
      { code: 'pt', name: 'Português', nativeName: 'Português', flag: '🇧🇷', isActive: false, progress: 60 },
      { code: 'it', name: 'Italiano', nativeName: 'Italiano', flag: '🇮🇹', isActive: false, progress: 45 },
      { code: 'de', name: 'Deutsch', nativeName: 'Deutsch', flag: '🇩🇪', isActive: false, progress: 30 }
    ];

    defaultLanguages.forEach(lang => this.languages.set(lang.code, lang));

    // Categorías por defecto
    const defaultCategories: TranslationCategory[] = [
      { id: 'general', name: 'Textos Generales', description: 'Textos comunes del sistema', translationCount: 0 },
      { id: 'buttons', name: 'Botones', description: 'Textos de botones y acciones', translationCount: 0 },
      { id: 'messages', name: 'Mensajes', description: 'Mensajes del sistema y notificaciones', translationCount: 0 },
      { id: 'forms', name: 'Formularios', description: 'Labels y placeholders de formularios', translationCount: 0 },
      { id: 'reports', name: 'Reportes', description: 'Textos de reportes y estadísticas', translationCount: 0 },
      { id: 'errors', name: 'Errores', description: 'Mensajes de error y validación', translationCount: 0 },
      { id: 'navigation', name: 'Navegación', description: 'Menús y navegación', translationCount: 0 },
      { id: 'products', name: 'Productos', description: 'Gestión de productos e inventario', translationCount: 0 }
    ];

    defaultCategories.forEach(cat => this.categories.set(cat.id, cat));

    // Traducciones por defecto
    this.initializeDefaultTranslations();
  }

  private initializeDefaultTranslations(): void {
    const defaultTranslations = [
      // Botones
      { key: 'save', category: 'buttons', es: 'Guardar', en: 'Save', fr: 'Enregistrer', pt: 'Salvar', it: 'Salvare' },
      { key: 'cancel', category: 'buttons', es: 'Cancelar', en: 'Cancel', fr: 'Annuler', pt: 'Cancelar', it: 'Annullare' },
      { key: 'delete', category: 'buttons', es: 'Eliminar', en: 'Delete', fr: 'Supprimer', pt: 'Excluir', it: 'Eliminare' },
      { key: 'edit', category: 'buttons', es: 'Editar', en: 'Edit', fr: 'Modifier', pt: 'Editar', it: 'Modificare' },
      { key: 'close', category: 'buttons', es: 'Cerrar', en: 'Close', fr: 'Fermer', pt: 'Fechar', it: 'Chiudere' },
      { key: 'add', category: 'buttons', es: 'Agregar', en: 'Add', fr: 'Ajouter', pt: 'Adicionar', it: 'Aggiungere' },
      { key: 'search', category: 'buttons', es: 'Buscar', en: 'Search', fr: 'Rechercher', pt: 'Pesquisar', it: 'Cercare' },
      { key: 'update', category: 'buttons', es: 'Actualizar', en: 'Update', fr: 'Mettre à jour', pt: 'Atualizar', it: 'Aggiornare' },

      // Textos generales
      { key: 'welcome', category: 'general', es: 'Bienvenido', en: 'Welcome', fr: 'Bienvenue', pt: 'Bem-vindo', it: 'Benvenuto' },
      { key: 'loading', category: 'general', es: 'Cargando...', en: 'Loading...', fr: 'Chargement...', pt: 'Carregando...', it: 'Caricamento...' },
      { key: 'total', category: 'general', es: 'Total', en: 'Total', fr: 'Total', pt: 'Total', it: 'Totale' },
      { key: 'price', category: 'general', es: 'Precio', en: 'Price', fr: 'Prix', pt: 'Preço', it: 'Prezzo' },
      { key: 'quantity', category: 'general', es: 'Cantidad', en: 'Quantity', fr: 'Quantité', pt: 'Quantidade', it: 'Quantità' },
      { key: 'date', category: 'general', es: 'Fecha', en: 'Date', fr: 'Date', pt: 'Data', it: 'Data' },

      // Formularios
      { key: 'email', category: 'forms', es: 'Correo electrónico', en: 'Email', fr: 'E-mail', pt: 'E-mail', it: 'E-mail' },
      { key: 'password', category: 'forms', es: 'Contraseña', en: 'Password', fr: 'Mot de passe', pt: 'Senha', it: 'Password' },
      { key: 'name', category: 'forms', es: 'Nombre', en: 'Name', fr: 'Nom', pt: 'Nome', it: 'Nome' },
      { key: 'phone', category: 'forms', es: 'Teléfono', en: 'Phone', fr: 'Téléphone', pt: 'Telefone', it: 'Telefono' },
      { key: 'address', category: 'forms', es: 'Dirección', en: 'Address', fr: 'Adresse', pt: 'Endereço', it: 'Indirizzo' },

      // Mensajes
      { key: 'success_save', category: 'messages', es: 'Guardado exitosamente', en: 'Successfully saved', fr: 'Enregistré avec succès', pt: 'Salvo com sucesso', it: 'Salvato con successo' },
      { key: 'error_save', category: 'messages', es: 'Error al guardar', en: 'Error saving', fr: 'Erreur de sauvegarde', pt: 'Erro ao salvar', it: 'Errore nel salvare' },
      { key: 'confirm_delete', category: 'messages', es: '¿Estás seguro de eliminar?', en: 'Are you sure you want to delete?', fr: 'Êtes-vous sûr de vouloir supprimer?', pt: 'Tem certeza que deseja excluir?', it: 'Sei sicuro di voler eliminare?' }
    ];

    defaultTranslations.forEach(item => {
      const translation: Translation = {
        key: item.key,
        category: item.category,
        translations: {
          es: item.es,
          en: item.en,
          fr: item.fr || '',
          pt: item.pt || '',
          it: item.it || ''
        },
        createdAt: new Date(),
        updatedAt: new Date()
      };
      this.translations.set(item.key, translation);
    });

    this.updateCategoryStats();
  }

  // Cargar datos desde localStorage
  private loadFromStorage(): void {
    try {
      const savedTranslations = localStorage.getItem('translations');
      if (savedTranslations) {
        const data = JSON.parse(savedTranslations);
        data.forEach((item: Translation) => {
          this.translations.set(item.key, item);
        });
      }

      const savedLanguages = localStorage.getItem('languages');
      if (savedLanguages) {
        const data = JSON.parse(savedLanguages);
        this.languages.clear();
        data.forEach((lang: Language) => {
          this.languages.set(lang.code, lang);
        });
      }

      const savedCategories = localStorage.getItem('translation_categories');
      if (savedCategories) {
        const data = JSON.parse(savedCategories);
        this.categories.clear();
        data.forEach((cat: TranslationCategory) => {
          this.categories.set(cat.id, cat);
        });
      }

      this.currentLanguage = localStorage.getItem('current_language') || 'es';
    } catch (error) {
      console.error('Error loading translations from storage:', error);
    }
  }

  // Guardar en localStorage
  private saveToStorage(): void {
    try {
      localStorage.setItem('translations', JSON.stringify(Array.from(this.translations.values())));
      localStorage.setItem('languages', JSON.stringify(Array.from(this.languages.values())));
      localStorage.setItem('translation_categories', JSON.stringify(Array.from(this.categories.values())));
      localStorage.setItem('current_language', this.currentLanguage);
    } catch (error) {
      console.error('Error saving translations to storage:', error);
    }
  }

  // Obtener traducción
  translate(key: string, language?: string): string {
    const lang = language || this.currentLanguage;
    const translation = this.translations.get(key);
    
    if (!translation) {
      console.warn(`Translation key not found: ${key}`);
      return key; // Devolver la clave si no existe traducción
    }

    return translation.translations[lang] || translation.translations['es'] || key;
  }

  // Obtener todas las traducciones
  getAllTranslations(): Translation[] {
    return Array.from(this.translations.values());
  }

  // Obtener traducciones por categoría
  getTranslationsByCategory(category: string): Translation[] {
    return Array.from(this.translations.values()).filter(t => t.category === category);
  }

  // Agregar/actualizar traducción
  saveTranslation(key: string, category: string, translations: Record<string, string>): void {
    const existing = this.translations.get(key);
    const translation: Translation = {
      key,
      category,
      translations,
      createdAt: existing?.createdAt || new Date(),
      updatedAt: new Date()
    };
    
    this.translations.set(key, translation);
    this.updateCategoryStats();
    this.saveToStorage();
  }

  // Eliminar traducción
  deleteTranslation(key: string): void {
    this.translations.delete(key);
    this.updateCategoryStats();
    this.saveToStorage();
  }

  // Gestión de idiomas
  getAllLanguages(): Language[] {
    return Array.from(this.languages.values());
  }

  getActiveLanguages(): Language[] {
    return Array.from(this.languages.values()).filter(lang => lang.isActive);
  }

  toggleLanguage(code: string): void {
    const language = this.languages.get(code);
    if (language) {
      language.isActive = !language.isActive;
      this.updateLanguageProgress(code);
      this.saveToStorage();
    }
  }

  // Gestión de categorías
  getAllCategories(): TranslationCategory[] {
    return Array.from(this.categories.values());
  }

  // Actualizar estadísticas de categorías
  private updateCategoryStats(): void {
    this.categories.forEach(category => {
      const count = Array.from(this.translations.values())
        .filter(t => t.category === category.id).length;
      category.translationCount = count;
    });
  }

  // Actualizar progreso de idioma
  private updateLanguageProgress(languageCode: string): void {
    const language = this.languages.get(languageCode);
    if (!language) return;

    const totalTranslations = this.translations.size;
    const translatedCount = Array.from(this.translations.values())
      .filter(t => t.translations[languageCode] && t.translations[languageCode].trim() !== '')
      .length;

    language.progress = totalTranslations > 0 ? Math.round((translatedCount / totalTranslations) * 100) : 0;
    this.languages.set(languageCode, language);
  }

  // Obtener estadísticas
  getStats(): TranslationStats {
    const totalKeys = this.translations.size;
    const languageStats: Record<string, any> = {};

    this.languages.forEach(language => {
      const translated = Array.from(this.translations.values())
        .filter(t => t.translations[language.code] && t.translations[language.code].trim() !== '')
        .length;
      const pending = totalKeys - translated;
      const progress = totalKeys > 0 ? Math.round((translated / totalKeys) * 100) : 0;

      languageStats[language.code] = { translated, pending, progress };
    });

    const primaryLangStats = languageStats[this.currentLanguage] || { translated: 0, pending: 0 };

    return {
      totalKeys,
      translatedKeys: primaryLangStats.translated,
      pendingKeys: primaryLangStats.pending,
      progressPercentage: totalKeys > 0 ? Math.round((primaryLangStats.translated / totalKeys) * 100) : 0,
      languageStats
    };
  }

  // Exportar traducciones
  exportTranslations(): ImportExportData {
    return {
      version: '1.0',
      exportDate: new Date().toISOString(),
      languages: Array.from(this.languages.values()),
      translations: Array.from(this.translations.values()),
      categories: Array.from(this.categories.values())
    };
  }

  // Importar traducciones
  importTranslations(data: ImportExportData): void {
    try {
      // Importar idiomas
      data.languages.forEach(lang => {
        this.languages.set(lang.code, lang);
      });

      // Importar categorías
      data.categories.forEach(cat => {
        this.categories.set(cat.id, cat);
      });

      // Importar traducciones
      data.translations.forEach(translation => {
        this.translations.set(translation.key, translation);
      });

      this.updateCategoryStats();
      this.saveToStorage();
    } catch (error) {
      console.error('Error importing translations:', error);
      throw new Error('Error al importar traducciones');
    }
  }

  // Cambiar idioma actual
  setCurrentLanguage(languageCode: string): void {
    if (this.languages.has(languageCode)) {
      this.currentLanguage = languageCode;
      this.saveToStorage();
    }
  }

  getCurrentLanguage(): string {
    return this.currentLanguage;
  }

  // Validar traducciones faltantes
  getMissingTranslations(languageCode: string): string[] {
    return Array.from(this.translations.values())
      .filter(t => !t.translations[languageCode] || t.translations[languageCode].trim() === '')
      .map(t => t.key);
  }

  // Buscar traducciones
  searchTranslations(query: string): Translation[] {
    const lowercaseQuery = query.toLowerCase();
    return Array.from(this.translations.values()).filter(t => 
      t.key.toLowerCase().includes(lowercaseQuery) ||
      Object.values(t.translations).some(translation => 
        translation.toLowerCase().includes(lowercaseQuery)
      )
    );
  }
}

export const translationService = TranslationService.getInstance();
export default translationService;
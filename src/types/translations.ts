// Tipos para el sistema de traducciones
export interface Translation {
  key: string;
  category: string;
  translations: Record<string, string>; // { 'es': 'Hola', 'en': 'Hello' }
  createdAt: Date;
  updatedAt: Date;
}

export interface Language {
  code: string;
  name: string;
  nativeName: string;
  flag: string;
  isActive: boolean;
  progress: number; // Porcentaje de traducción completado
  isRTL?: boolean; // Para idiomas de derecha a izquierda
}

export interface TranslationCategory {
  id: string;
  name: string;
  description: string;
  translationCount: number;
}

export interface TranslationStats {
  totalKeys: number;
  translatedKeys: number;
  pendingKeys: number;
  progressPercentage: number;
  languageStats: Record<string, {
    translated: number;
    pending: number;
    progress: number;
  }>;
}

export interface ImportExportData {
  version: string;
  exportDate: string;
  languages: Language[];
  translations: Translation[];
  categories: TranslationCategory[];
}
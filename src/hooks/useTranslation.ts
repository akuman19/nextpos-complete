// Hook para usar traducciones
import { useState, useEffect } from 'react';
import { translationService } from '../services/translationService';

export const useTranslation = () => {
  const [currentLanguage, setCurrentLanguage] = useState(translationService.getCurrentLanguage());

  const t = (key: string, language?: string): string => {
    return translationService.translate(key, language);
  };

  const changeLanguage = (languageCode: string) => {
    translationService.setCurrentLanguage(languageCode);
    setCurrentLanguage(languageCode);
  };

  const getCurrentLanguage = () => {
    return currentLanguage;
  };

  return {
    t,
    changeLanguage,
    currentLanguage,
    getCurrentLanguage
  };
};

export default useTranslation;
/**
 * Tipos para preguntas de seguridad
 */

export interface SecurityQuestion {
  id: string;
  question: string;
  category: 'personal' | 'history' | 'preferences';
}

export interface UserSecurityAnswer {
  userId: string;
  questionId: string;
  answerHash: string; // SHA-256 hash de la respuesta
  createdAt: Date;
  updatedAt: Date;
}

export interface SecurityQuestionVerification {
  questionId: string;
  question: string;
  answer: string;
}

export interface PasswordResetRequest {
  userId?: string;
  email?: string;
  securityAnswers: SecurityQuestionVerification[];
  newPassword: string;
}

// Preguntas predefinidas
export const SECURITY_QUESTIONS: SecurityQuestion[] = [
  // Preguntas personales
  {
    id: 'mother_maiden',
    question: '¿Cuál es el apellido de soltera de tu madre?',
    category: 'personal'
  },
  {
    id: 'first_pet',
    question: '¿Cuál fue el nombre de tu primera mascota?',
    category: 'personal'
  },
  {
    id: 'birth_city',
    question: '¿En qué ciudad naciste?',
    category: 'personal'
  },
  {
    id: 'childhood_friend',
    question: '¿Cuál es el nombre de tu mejor amigo de la infancia?',
    category: 'personal'
  },
  {
    id: 'father_middle',
    question: '¿Cuál es el segundo nombre de tu padre?',
    category: 'personal'
  },
  
  // Historia personal
  {
    id: 'first_school',
    question: '¿Cuál fue el nombre de tu primera escuela?',
    category: 'history'
  },
  {
    id: 'first_job',
    question: '¿Cuál fue tu primer trabajo?',
    category: 'history'
  },
  {
    id: 'first_car',
    question: '¿Cuál fue la marca de tu primer auto?',
    category: 'history'
  },
  {
    id: 'childhood_hero',
    question: '¿Quién era tu héroe de la infancia?',
    category: 'history'
  },
  {
    id: 'memorable_year',
    question: '¿Cuál fue el año más memorable de tu vida?',
    category: 'history'
  },
  
  // Preferencias
  {
    id: 'favorite_food',
    question: '¿Cuál es tu comida favorita?',
    category: 'preferences'
  },
  {
    id: 'favorite_color',
    question: '¿Cuál es tu color favorito?',
    category: 'preferences'
  },
  {
    id: 'favorite_book',
    question: '¿Cuál es tu libro favorito?',
    category: 'preferences'
  },
  {
    id: 'favorite_movie',
    question: '¿Cuál es tu película favorita?',
    category: 'preferences'
  },
  {
    id: 'favorite_sport',
    question: '¿Cuál es tu deporte favorito?',
    category: 'preferences'
  }
];

export const getQuestionById = (id: string): SecurityQuestion | undefined => {
  return SECURITY_QUESTIONS.find(q => q.id === id);
};

export const getQuestionsByCategory = (category: SecurityQuestion['category']): SecurityQuestion[] => {
  return SECURITY_QUESTIONS.filter(q => q.category === category);
};

export const getRandomQuestions = (count: number = 3): SecurityQuestion[] => {
  const shuffled = [...SECURITY_QUESTIONS].sort(() => Math.random() - 0.5);
  return shuffled.slice(0, count);
};

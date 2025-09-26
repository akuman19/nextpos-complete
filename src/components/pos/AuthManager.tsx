import React, { useState } from 'react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import ForgotPasswordForm from './ForgotPasswordForm';

type AuthMode = 'login' | 'register' | 'forgot-password';

interface AuthManagerProps {
  onSuccess?: () => void;
  initialMode?: AuthMode;
}

const AuthManager: React.FC<AuthManagerProps> = ({ 
  onSuccess,
  initialMode = 'login'
}) => {
  const [currentMode, setCurrentMode] = useState<AuthMode>(initialMode);

  const handleSuccess = () => {
    onSuccess?.();
  };

  const switchToLogin = () => {
    setCurrentMode('login');
  };

  const switchToRegister = () => {
    setCurrentMode('register');
  };

  const switchToForgotPassword = () => {
    setCurrentMode('forgot-password');
  };

  switch (currentMode) {
    case 'register':
      return (
        <RegisterForm
          onSuccess={handleSuccess}
          onBackToLogin={switchToLogin}
        />
      );
    
    case 'forgot-password':
      return (
        <ForgotPasswordForm
          onSuccess={handleSuccess}
          onBackToLogin={switchToLogin}
        />
      );
    
    case 'login':
    default:
      return (
        <LoginForm
          onSuccess={handleSuccess}
          onForgotPassword={switchToForgotPassword}
          onRegister={switchToRegister}
        />
      );
  }
};

export default AuthManager;
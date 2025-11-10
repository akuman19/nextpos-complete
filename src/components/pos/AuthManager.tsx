import React, { useState } from 'react';
import LoginForm from './LoginForm';
import RegisterForm from './RegisterForm';
import ForgotPasswordForm from './ForgotPasswordForm';
import { SecurityPasswordRecoveryForm } from './SecurityPasswordRecoveryForm';

type AuthMode = 'login' | 'register' | 'forgot-password' | 'security-recovery';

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

  const switchToSecurityRecovery = () => {
    setCurrentMode('security-recovery');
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
    
    case 'security-recovery':
      return (
        <SecurityPasswordRecoveryForm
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
          onSecurityRecovery={switchToSecurityRecovery}
          onRegister={switchToRegister}
        />
      );
  }
};

export default AuthManager;
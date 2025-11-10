import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';

interface CashSession {
  hasInitialCash: boolean;
  initialAmount: number;
  sessionDate: string;
  cashier: string;
  openingTime: Date | null;
}

interface CashSessionContextType {
  session: CashSession;
  setInitialCash: (amount: number, cashier: string) => void;
  clearSession: () => void;
  needsInitialCash: boolean;
}

const CashSessionContext = createContext<CashSessionContextType | undefined>(undefined);

export function CashSessionProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<CashSession>(() => {
    // Intentar cargar sesión desde localStorage
    const stored = localStorage.getItem('cashSession');
    if (stored) {
      const parsed = JSON.parse(stored);
      const sessionDate = new Date(parsed.sessionDate);
      const today = new Date();
      
      // Verificar si la sesión es del día actual
      if (
        sessionDate.getDate() === today.getDate() &&
        sessionDate.getMonth() === today.getMonth() &&
        sessionDate.getFullYear() === today.getFullYear()
      ) {
        return {
          ...parsed,
          openingTime: parsed.openingTime ? new Date(parsed.openingTime) : null
        };
      }
    }
    
    // Si no hay sesión válida o es de otro día, crear nueva
    return {
      hasInitialCash: false,
      initialAmount: 0,
      sessionDate: new Date().toISOString(),
      cashier: '',
      openingTime: null
    };
  });

  const [needsInitialCash, setNeedsInitialCash] = useState(!session.hasInitialCash);

  useEffect(() => {
    // Guardar sesión en localStorage cuando cambie
    localStorage.setItem('cashSession', JSON.stringify(session));
  }, [session]);

  const setInitialCash = (amount: number, cashier: string) => {
    const newSession: CashSession = {
      hasInitialCash: true,
      initialAmount: amount,
      sessionDate: new Date().toISOString(),
      cashier: cashier,
      openingTime: new Date()
    };
    
    setSession(newSession);
    setNeedsInitialCash(false);
  };

  const clearSession = () => {
    setSession({
      hasInitialCash: false,
      initialAmount: 0,
      sessionDate: new Date().toISOString(),
      cashier: '',
      openingTime: null
    });
    setNeedsInitialCash(true);
    localStorage.removeItem('cashSession');
  };

  return (
    <CashSessionContext.Provider value={{ session, setInitialCash, clearSession, needsInitialCash }}>
      {children}
    </CashSessionContext.Provider>
  );
}

export function useCashSession() {
  const context = useContext(CashSessionContext);
  if (context === undefined) {
    throw new Error('useCashSession must be used within a CashSessionProvider');
  }
  return context;
}

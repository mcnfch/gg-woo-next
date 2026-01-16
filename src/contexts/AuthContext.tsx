"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

interface AuthContextType {
  isAuthOpen: boolean;
  openAuth: () => void;
  closeAuth: () => void;
  loggedIn: boolean | null;
  refreshAuth: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [isAuthOpen, setIsAuthOpen] = useState(false);
  const [loggedIn, setLoggedIn] = useState<boolean | null>(null);

  const openAuth = () => setIsAuthOpen(true);
  const closeAuth = () => setIsAuthOpen(false);

  const refreshAuth = async () => {
    try {
      const res = await fetch('/api/auth/session', { cache: 'no-store' });
      const data = await res.json();
      setLoggedIn(!!data?.loggedIn);
    } catch {
      setLoggedIn(false);
    }
  };

  useEffect(() => {
    // Initialize auth status on mount
    refreshAuth();
  }, []);

  return (
    <AuthContext.Provider value={{ isAuthOpen, openAuth, closeAuth, loggedIn, refreshAuth }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuthModal() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuthModal must be used within an AuthProvider");
  return ctx;
}

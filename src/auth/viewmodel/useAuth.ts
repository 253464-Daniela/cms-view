import { createContext, useContext } from 'react';
import type { LoginPayload, RegisterPayload, UserPublic, UserRole } from '@auth/model/auth.model';

export interface AuthContextValue {
  user: UserPublic | null;
  role: UserRole | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  canEdit: boolean;
  isAdmin: boolean;
  login: (payload: LoginPayload) => Promise<UserPublic>;
  register: (payload: RegisterPayload) => Promise<UserPublic>;
  logout: () => void;
  refreshMe: () => Promise<void>;
  clearSession: () => void;
}

export const AuthContext = createContext<AuthContextValue | null>(null);

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth debe usarse dentro de AuthProvider.');
  }
  return ctx;
}

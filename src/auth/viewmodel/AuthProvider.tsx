import { useCallback, useEffect, useMemo, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { registerApiAuthCallbacks } from '@core/service/api-client.service';
import type { LoginPayload, RegisterPayload, UserPublic } from '@auth/model/auth.model';
import { AuthService } from '@auth/service/auth.service';
import { AuthContext } from '@auth/viewmodel/useAuth';

interface AuthProviderProps {
  children: ReactNode;
  onNotifyForbidden?: (msg: string) => void;
}

export function AuthProvider({ children, onNotifyForbidden }: AuthProviderProps) {
  const navigate = useNavigate();
  const [user, setUser] = useState<UserPublic | null>(null);
  const [isBootstrapping, setIsBootstrapping] = useState<boolean>(AuthService.hasStoredSession());

  const clearSession = useCallback(() => {
    AuthService.logout();
    setUser(null);
  }, []);

  useEffect(() => {
    registerApiAuthCallbacks({
      onUnauthorized: () => {
        setUser(null);
        navigate('/login', { replace: true });
      },
      onForbidden: (detail) => {
        onNotifyForbidden?.(detail || 'Accion restringida para tu rol actual.');
      },
    });
  }, [navigate, onNotifyForbidden]);

  useEffect(() => {
    let active = true;
    if (!AuthService.hasStoredSession()) {
      setIsBootstrapping(false);
      return;
    }
    AuthService.getMe()
      .then((me) => {
        if (active) setUser(me);
      })
      .catch(() => {
        if (active) {
          AuthService.logout();
          setUser(null);
        }
      })
      .finally(() => {
        if (active) setIsBootstrapping(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const login = useCallback(async (payload: LoginPayload): Promise<UserPublic> => {
    const authenticatedUser = await AuthService.login(payload);
    setUser(authenticatedUser);
    return authenticatedUser;
  }, []);

  const register = useCallback(async (payload: RegisterPayload): Promise<UserPublic> => {
    return AuthService.register(payload);
  }, []);

  const logout = useCallback(() => {
    clearSession();
    navigate('/login', { replace: true });
  }, [clearSession, navigate]);

  const refreshMe = useCallback(async () => {
    const me = await AuthService.getMe();
    setUser(me);
  }, []);

  const value = useMemo(() => {
    const role = user?.role ?? null;
    return {
      user,
      role,
      isAuthenticated: Boolean(user),
      isBootstrapping,
      canEdit: role === 'admin' || role === 'editor',
      isAdmin: role === 'admin',
      login,
      register,
      logout,
      refreshMe,
      clearSession,
    };
  }, [user, isBootstrapping, login, register, logout, refreshMe, clearSession]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

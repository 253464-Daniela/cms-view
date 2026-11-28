import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import {
  ApiError,
  apiRequest,
  clearStoredTokens,
  getStoredTokens,
  registerApiAuthCallbacks,
  setStoredTokens,
} from '@core/service/api-client.service';
import { AuthService } from '@auth/service/auth.service';
import { AuthContext, type AuthContextValue } from '@auth/viewmodel/useAuth';
import { ProtectedRoute } from '@auth/view/ProtectedRoute';

describe('API Client & Auth RBAC Guards', () => {
  beforeEach(() => {
    clearStoredTokens();
    vi.restoreAllMocks();
    registerApiAuthCallbacks({});
  });

  it('attaches Bearer token and triggers warmup on login', async () => {
    const fetchMock = vi.spyOn(globalThis, 'fetch').mockImplementation(async (input) => {
      const url = String(input);
      if (url.endsWith('/api/v1/auth/login')) {
        return new Response(
          JSON.stringify({
            access_token: 'jwt-access-123',
            refresh_token: 'jwt-refresh-456',
            token_type: 'bearer',
            expires_in: 1800,
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/v1/auth/me')) {
        return new Response(
          JSON.stringify({
            id: 'u1',
            email: 'admin@test.local',
            full_name: 'Admin User',
            role: 'admin',
            is_active: true,
            created_at: '2026-01-01T00:00:00Z',
          }),
          { status: 200 },
        );
      }
      if (url.endsWith('/api/v1/system/warmup')) {
        return new Response(JSON.stringify({ status: 'ok', services: {} }), { status: 200 });
      }
      return new Response('{}', { status: 404 });
    });

    const user = await AuthService.login({ email: 'admin@test.local', password: 'secret' });
    expect(user.role).toBe('admin');
    expect(getStoredTokens()?.accessToken).toBe('jwt-access-123');

    await Promise.resolve();
    const calledUrls = fetchMock.mock.calls.map((c) => String(c[0]));
    expect(calledUrls.some((u) => u.endsWith('/api/v1/system/warmup'))).toBe(true);

    const meCall = fetchMock.mock.calls.find((c) => String(c[0]).endsWith('/api/v1/auth/me'));
    const headers = (meCall?.[1]?.headers ?? {}) as Record<string, string>;
    expect(headers.Authorization).toBe('Bearer jwt-access-123');
  });

  it('clears session and invokes onUnauthorized on 401 and onForbidden on 403', async () => {
    setStoredTokens({ accessToken: 'expired-token', refreshToken: '' });
    const onUnauthorized = vi.fn();
    const onForbidden = vi.fn();
    registerApiAuthCallbacks({ onUnauthorized, onForbidden });

    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Token expired' }), { status: 401 }),
    );

    await expect(apiRequest('/api/v1/sites')).rejects.toBeInstanceOf(ApiError);
    expect(getStoredTokens()).toBeNull();
    expect(onUnauthorized).toHaveBeenCalledTimes(1);

    setStoredTokens({ accessToken: 'viewer-token', refreshToken: '' });
    vi.spyOn(globalThis, 'fetch').mockResolvedValueOnce(
      new Response(JSON.stringify({ detail: 'Forbidden role' }), { status: 403 }),
    );

    await expect(apiRequest('/api/v1/users')).rejects.toMatchObject({ status: 403 });
    expect(onForbidden).toHaveBeenCalledWith('Forbidden role');
  });

  it('blocks viewer role from admin-only ProtectedRoute and allows admin', () => {
    const baseCtx: AuthContextValue = {
      user: {
        id: 'u2',
        email: 'viewer@test.local',
        full_name: 'Viewer User',
        role: 'viewer',
        is_active: true,
        created_at: '2026-01-01T00:00:00Z',
      },
      role: 'viewer',
      isAuthenticated: true,
      isBootstrapping: false,
      canEdit: false,
      isAdmin: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
      refreshMe: vi.fn(),
      clearSession: vi.fn(),
    };

    const { rerender } = render(
      <AuthContext.Provider value={baseCtx}>
        <MemoryRouter initialEntries={['/settings/security']}>
          <Routes>
            <Route
              path="/settings/security"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <div>Secret Admin Area</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByRole('alert')).toHaveTextContent('Acceso restringido (403)');
    expect(screen.queryByText('Secret Admin Area')).not.toBeInTheDocument();

    rerender(
      <AuthContext.Provider
        value={{
          ...baseCtx,
          user: { ...baseCtx.user!, role: 'admin' },
          role: 'admin',
          canEdit: true,
          isAdmin: true,
        }}
      >
        <MemoryRouter initialEntries={['/settings/security']}>
          <Routes>
            <Route
              path="/settings/security"
              element={
                <ProtectedRoute allowedRoles={['admin']}>
                  <div>Secret Admin Area</div>
                </ProtectedRoute>
              }
            />
          </Routes>
        </MemoryRouter>
      </AuthContext.Provider>,
    );

    expect(screen.getByText('Secret Admin Area')).toBeInTheDocument();
  });
});

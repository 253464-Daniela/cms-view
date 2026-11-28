import {
  apiRequest,
  clearStoredTokens,
  getStoredTokens,
  setStoredTokens,
} from '@core/service/api-client.service';
import type {
  LoginPayload,
  RegisterPayload,
  TokenPairResponse,
  UserPublic,
} from '@auth/model/auth.model';

export const AuthService = {
  hasStoredSession(): boolean {
    return Boolean(getStoredTokens()?.accessToken);
  },

  async login(payload: LoginPayload): Promise<UserPublic> {
    const tokens = await apiRequest<TokenPairResponse>('/api/v1/auth/login', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    });
    setStoredTokens({
      accessToken: tokens.access_token,
      refreshToken: tokens.refresh_token,
    });
    const user = await AuthService.getMe();
    void AuthService.warmupServices();
    return user;
  },

  async register(payload: RegisterPayload): Promise<UserPublic> {
    return apiRequest<UserPublic>('/api/v1/auth/register', {
      method: 'POST',
      body: payload,
      skipAuth: true,
    });
  },

  async getMe(): Promise<UserPublic> {
    return apiRequest<UserPublic>('/api/v1/auth/me');
  },

  async warmupServices(): Promise<void> {
    try {
      await apiRequest('/api/v1/system/warmup', {
        method: 'POST',
        timeoutMs: 12000,
      });
    } catch {
      // Silencioso y no bloqueante para mitigar cold starts en Render
    }
  },

  logout(): void {
    clearStoredTokens();
  },
};

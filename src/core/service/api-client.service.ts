declare global {
  interface Window {
    __ENV__?: {
      VITE_API_BASE_URL?: string;
    };
  }
}

function resolveApiBaseUrl(): string {
  // 1. Runtime window config (útil para inyección directa o Docker/Vercel)
  if (typeof window !== 'undefined' && window.__ENV__?.VITE_API_BASE_URL) {
    return window.__ENV__.VITE_API_BASE_URL.replace(/\/+$/, '');
  }
  // 2. Variable build-time Vite
  const viteEnv = import.meta.env.VITE_API_BASE_URL as string | undefined;
  if (viteEnv && viteEnv.trim() !== '' && viteEnv !== 'undefined') {
    return viteEnv.replace(/\/+$/, '');
  }
  // 3. Si estamos en producción en navegador (no localhost), intentar inferir o fallback
  return 'http://localhost:8080';
}

export const API_BASE_URL = resolveApiBaseUrl();

const AUTH_SESSION_STORAGE_KEY = 'inkstack_auth_session_v1';

export interface StoredAuthTokens {
  accessToken: string;
  refreshToken: string;
}

export class ApiError extends Error {
  readonly status: number;
  readonly detail: string;
  readonly headers?: Headers;

  constructor(status: number, detail: string, headers?: Headers) {
    super(detail);
    this.name = 'ApiError';
    this.status = status;
    this.detail = detail;
    this.headers = headers;
  }
}

interface AuthCallbacks {
  onUnauthorized?: () => void;
  onForbidden?: (message: string) => void;
}

let callbacks: AuthCallbacks = {};
let refreshInFlight: Promise<string | null> | null = null;

export function registerApiAuthCallbacks(next: AuthCallbacks): void {
  callbacks = next;
}

export function getStoredTokens(): StoredAuthTokens | null {
  try {
    const raw = localStorage.getItem(AUTH_SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredAuthTokens>;
    if (!parsed.accessToken || typeof parsed.accessToken !== 'string') return null;
    return {
      accessToken: parsed.accessToken,
      refreshToken: typeof parsed.refreshToken === 'string' ? parsed.refreshToken : '',
    };
  } catch {
    return null;
  }
}

export function setStoredTokens(tokens: StoredAuthTokens): void {
  try {
    localStorage.setItem(AUTH_SESSION_STORAGE_KEY, JSON.stringify(tokens));
  } catch {
    // ignore storage failures in restricted contexts
  }
}

export function clearStoredTokens(): void {
  try {
    localStorage.removeItem(AUTH_SESSION_STORAGE_KEY);
  } catch {
    // ignore
  }
}

async function extractErrorDetail(res: Response): Promise<string> {
  try {
    const text = await res.text();
    if (!text) return `Error HTTP ${res.status}`;
    try {
      const parsed = JSON.parse(text) as { detail?: unknown; message?: unknown };
      if (typeof parsed.detail === 'string') return parsed.detail;
      if (Array.isArray(parsed.detail) && parsed.detail.length > 0) {
        const first = parsed.detail[0] as { msg?: string };
        return first?.msg || JSON.stringify(parsed.detail);
      }
      if (typeof parsed.message === 'string') return parsed.message;
    } catch {
      // plain text error
    }
    return text.slice(0, 240);
  } catch {
    return `Error HTTP ${res.status}`;
  }
}

async function tryRefreshAccessToken(): Promise<string | null> {
  if (refreshInFlight) return refreshInFlight;

  refreshInFlight = (async () => {
    const tokens = getStoredTokens();
    if (!tokens?.refreshToken) return null;

    try {
      const res = await fetch(`${API_BASE_URL}/api/v1/auth/refresh`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ refresh_token: tokens.refreshToken }),
      });
      if (!res.ok) return null;
      const body = (await res.json()) as { access_token?: string };
      if (!body.access_token) return null;
      setStoredTokens({ accessToken: body.access_token, refreshToken: tokens.refreshToken });
      return body.access_token;
    } catch {
      return null;
    } finally {
      refreshInFlight = null;
    }
  })();

  return refreshInFlight;
}

export interface ApiRequestOptions {
  method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
  body?: unknown;
  headers?: Record<string, string>;
  skipAuth?: boolean;
  responseType?: 'json' | 'text' | 'void';
  timeoutMs?: number;
  retryOnUnauthorized?: boolean;
}

export interface ApiTextResponse {
  text: string;
  headers: Headers;
}

export async function apiRequest<T>(path: string, options: ApiRequestOptions = {}): Promise<T> {
  const {
    method = 'GET',
    body,
    headers = {},
    skipAuth = false,
    responseType = 'json',
    timeoutMs = 30000,
    retryOnUnauthorized = true,
  } = options;

  const url = path.startsWith('http://') || path.startsWith('https://')
    ? path
    : `${API_BASE_URL}${path.startsWith('/') ? path : `/${path}`}`;

  const controller = new AbortController();
  const timeoutId = window.setTimeout(() => controller.abort(), timeoutMs);

  const reqHeaders: Record<string, string> = { ...headers };
  if (body !== undefined && !reqHeaders['Content-Type']) {
    reqHeaders['Content-Type'] = 'application/json';
  }
  if (!skipAuth) {
    const tokens = getStoredTokens();
    if (tokens?.accessToken) {
      reqHeaders.Authorization = `Bearer ${tokens.accessToken}`;
    }
  }

  let response: Response;
  try {
    response = await fetch(url, {
      method,
      headers: reqHeaders,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
    });
  } catch (err) {
    window.clearTimeout(timeoutId);
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw new ApiError(408, 'La solicitud excedio el tiempo de espera (posible cold start del servidor).');
    }
    throw new ApiError(0, 'No fue posible conectar con cms-core-api.');
  }
  window.clearTimeout(timeoutId);

  if (response.status === 401 && !skipAuth) {
    if (retryOnUnauthorized) {
      const refreshed = await tryRefreshAccessToken();
      if (refreshed) {
        return apiRequest<T>(path, { ...options, retryOnUnauthorized: false });
      }
    }
    clearStoredTokens();
    callbacks.onUnauthorized?.();
    const detail = await extractErrorDetail(response);
    throw new ApiError(401, detail, response.headers);
  }

  if (response.status === 403) {
    const detail = await extractErrorDetail(response);
    callbacks.onForbidden?.(detail || 'No tienes permisos para realizar esta accion.');
    throw new ApiError(403, detail, response.headers);
  }

  if (!response.ok) {
    const detail = await extractErrorDetail(response);
    throw new ApiError(response.status, detail, response.headers);
  }

  if (responseType === 'void' || response.status === 204) {
    return undefined as T;
  }

  if (responseType === 'text') {
    const text = await response.text();
    return { text, headers: response.headers } as T;
  }

  return (await response.json()) as T;
}

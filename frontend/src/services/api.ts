// Base API Client connecting to API Gateway (Port 8080)
// Supports JWT token forwarding, custom timeouts, and error handling.

const RAW_GATEWAY_URL = import.meta.env.VITE_API_GATEWAY_URL?.trim() || '';
const GATEWAY_URL = (RAW_GATEWAY_URL || 'http://localhost:8080').replace(/\/+$/, '');
const USE_MOCK_FALLBACK =
  import.meta.env.VITE_ENABLE_MOCK_FALLBACK === 'true' ||
  (import.meta.env.DEV && import.meta.env.VITE_ENABLE_MOCK_FALLBACK !== 'false');

/**
 * Resolves API requests: uses the Vite dev proxy in local development when pointing at localhost,
 * and targets VITE_API_GATEWAY_URL directly in production builds (Vercel / Docker).
 */
export function resolveApiUrl(endpoint: string): string {
  if (endpoint.startsWith('http://') || endpoint.startsWith('https://')) {
    return endpoint;
  }
  const normalized = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
  const isLocalProxyDev = import.meta.env.DEV && (!RAW_GATEWAY_URL || RAW_GATEWAY_URL.includes('localhost:8080'));
  return isLocalProxyDev ? normalized : `${GATEWAY_URL}${normalized}`;
}

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

let isBackendReachable = true;
type HealthListener = (connected: boolean) => void;
const healthListeners = new Set<HealthListener>();

export function getIsBackendReachable(): boolean {
  return isBackendReachable;
}

export function setIsBackendReachable(reachable: boolean): void {
  if (isBackendReachable !== reachable) {
    isBackendReachable = reachable;
    healthListeners.forEach((listener) => {
      try {
        listener(reachable);
      } catch {
        // ignore listener errors
      }
    });
  }
}

export function subscribeToBackendHealth(listener: HealthListener): () => void {
  healthListeners.add(listener);
  return () => {
    healthListeners.delete(listener);
  };
}

export async function checkBackendHealth(): Promise<{
  connected: boolean;
  latencyMs: number;
  gatewayUrl: string;
  timestamp: Date;
  details?: string;
}> {
  const start = performance.now();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 2500);

  try {
    const res = await fetch(resolveApiUrl('/api/restaurants'), {
      method: 'GET',
      headers: { Accept: 'application/json' },
      signal: controller.signal,
    });
    clearTimeout(timeoutId);
    const latency = Math.round(performance.now() - start);
    const connected = res.ok || res.status === 401 || res.status === 403;
    setIsBackendReachable(connected);
    return {
      connected,
      latencyMs: latency,
      gatewayUrl: GATEWAY_URL,
      timestamp: new Date(),
      details: connected ? `HTTP ${res.status} OK` : `HTTP ${res.status}`,
    };
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    const latency = Math.round(performance.now() - start);
    setIsBackendReachable(false);
    return {
      connected: false,
      latencyMs: latency,
      gatewayUrl: GATEWAY_URL,
      timestamp: new Date(),
      details: (err as Error)?.message || 'Connection refused',
    };
  }
}

const TOKEN_KEY = 'quickbite_auth_token';

type UnauthorizedListener = () => void;
const unauthorizedListeners = new Set<UnauthorizedListener>();

export function subscribeToUnauthorized(listener: UnauthorizedListener): () => void {
  unauthorizedListeners.add(listener);
  return () => {
    unauthorizedListeners.delete(listener);
  };
}

export function getAuthToken(): string | null {
  return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
}

export function setAuthToken(token: string | null, rememberMe = true): void {
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  if (token) {
    if (rememberMe) {
      localStorage.setItem(TOKEN_KEY, token);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
    }
  }
}

export async function apiClient<T>(
  endpoint: string,
  options: RequestInit & { timeoutMs?: number } = {}
): Promise<T> {
  const { timeoutMs = 15000, ...fetchOptions } = options;
  const token = getAuthToken();
  const headers = new Headers(fetchOptions.headers || {});

  if (!headers.has('Content-Type') && !(fetchOptions.body instanceof FormData)) {
    headers.set('Content-Type', 'application/json');
  }

  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = resolveApiUrl(endpoint);

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      ...fetchOptions,
      headers,
      signal: controller.signal,
    });

    clearTimeout(timeoutId);
    isBackendReachable = true;

    if (!response.ok) {
      let errorData: unknown;
      try {
        errorData = await response.json();
      } catch {
        errorData = await response.text();
      }
      if (response.status === 401 && !url.includes('/api/auth/login') && !url.includes('/api/auth/register')) {
        unauthorizedListeners.forEach((listener) => {
          try {
            listener();
          } catch {
            // ignore
          }
        });
      }
      throw new ApiError(
        typeof errorData === 'object' && errorData && 'message' in errorData
          ? String((errorData as { message: string }).message)
          : `HTTP error ${response.status}`,
        response.status,
        errorData
      );
    }

    if (response.status === 204) {
      return {} as T;
    }

    return (await response.json()) as T;
  } catch (err: unknown) {
    clearTimeout(timeoutId);
    if ((err as Error)?.name === 'AbortError' || (err as Error)?.message?.includes('Failed to fetch')) {
      isBackendReachable = false;
    }
    throw err;
  }
}

export { USE_MOCK_FALLBACK, GATEWAY_URL };

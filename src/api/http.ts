import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios';
import type { AuthResponse } from '@/types/api';
import { getVisitorId } from '@/lib/visitor';

/**
 * In dev, Vite proxies /api and /uploads to the Quarkus backend.
 * In production, nginx proxies them (see frontend/nginx.conf).
 */
export const API_BASE_URL: string = (import.meta.env.VITE_API_BASE_URL as string | undefined) ?? '';

export interface AuthBridge {
  getAccessToken(): string | null;
  getRefreshToken(): string | null;
  getGuestToken(): string | null;
  onRefreshed(auth: AuthResponse): void;
  onAuthFailure(): void;
}

let bridge: AuthBridge = {
  getAccessToken: () => null,
  getRefreshToken: () => null,
  getGuestToken: () => null,
  onRefreshed: () => undefined,
  onAuthFailure: () => undefined,
};

export function setAuthBridge(next: AuthBridge): void {
  bridge = next;
}

interface RetriableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

export const http = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { Accept: 'application/json' },
  paramsSerializer: { indexes: null },
});

/** Separate instance for token refresh so interceptors never recurse. */
const refreshClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { Accept: 'application/json' },
});

let refreshInFlight: Promise<AuthResponse> | null = null;

export function refreshSession(refreshToken: string): Promise<AuthResponse> {
  if (!refreshInFlight) {
    refreshInFlight = refreshClient
      .post<AuthResponse>('/api/v1/auth/refresh', { refreshToken })
      .then((response) => {
        bridge.onRefreshed(response.data);
        return response.data;
      })
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

http.interceptors.request.use((config) => {
  const token = bridge.getAccessToken();
  const headers = config.headers;
  if (token) {
    headers.set('Authorization', `Bearer ${token}`);
  }
  const guestToken = bridge.getGuestToken();
  if (!token && guestToken && !headers.has('X-Guest-Token')) {
    headers.set('X-Guest-Token', guestToken);
  }
  if (!headers.has('X-Visitor-Id')) {
    headers.set('X-Visitor-Id', getVisitorId());
  }
  if (!headers.has('Accept') || headers.get('Accept') === 'application/json, text/plain, */*') {
    headers.set('Accept', 'application/json');
  }
  return config;
});

function isAuthCall(url: string | undefined): boolean {
  if (!url) return false;
  return (
    url.includes('/auth/login') ||
    url.includes('/auth/register') ||
    url.includes('/auth/refresh') ||
    url.includes('/auth/forgot-password') ||
    url.includes('/auth/reset-password') ||
    url.includes('/auth/verify-email')
  );
}

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const config = error.config as RetriableConfig | undefined;
    const status = error.response?.status;
    if (
      status !== 401 ||
      !config ||
      config._retry ||
      isAuthCall(config.url) ||
      config.headers?.has?.('X-Skip-Refresh')
    ) {
      return Promise.reject(error);
    }
    const refreshToken = bridge.getRefreshToken();
    if (!refreshToken) {
      return Promise.reject(error);
    }
    config._retry = true;
    try {
      const auth = await refreshSession(refreshToken);
      config.headers.set('Authorization', `Bearer ${auth.accessToken}`);
      return http(config);
    } catch (refreshError) {
      bridge.onAuthFailure();
      return Promise.reject(refreshError);
    }
  },
);

/** Downloads a binary response and triggers a browser download. */
export async function downloadFromApi(
  url: string,
  fallbackFilename: string,
  accept: string,
): Promise<void> {
  const response = await http.get<Blob>(url, {
    responseType: 'blob',
    headers: { Accept: accept },
  });
  const disposition = String(response.headers['content-disposition'] ?? '');
  const match = /filename="?([^";]+)"?/i.exec(disposition);
  const filename = match?.[1] ?? fallbackFilename;
  const blobUrl = URL.createObjectURL(response.data);
  const link = document.createElement('a');
  link.href = blobUrl;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(blobUrl), 1000);
}

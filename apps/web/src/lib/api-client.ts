import type { AuthSessionResponse } from '@shahnati/shared';
import { useAuthStore } from '@/stores/auth.store';

const DEFAULT_API_URL =
  process.env.NODE_ENV === 'production'
    ? 'https://shahnati-api-8cpj.onrender.com/api/v1'
    : 'http://localhost:4000/api/v1';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, '');

let refreshPromise: Promise<string | null> | null = null;

function readCsrfCookie(): string | null {
  if (typeof document === 'undefined') return null;
  const match = document.cookie.match(/(?:^|;\s*)resala_csrf=([^;]+)/);
  return match?.[1] ? decodeURIComponent(match[1]) : null;
}

export async function refreshAccessSession(): Promise<string | null> {
  if (refreshPromise) {
    return refreshPromise;
  }

  refreshPromise = (async () => {
    try {
      const state = useAuthStore.getState();
      const csrfToken = state.csrfToken ?? readCsrfCookie();
      if (!csrfToken) {
        state.clearSession();
        return null;
      }

      const res = await fetch('/api/auth/refresh', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-CSRF-Token': csrfToken,
        },
        credentials: 'same-origin',
      });

      if (!res.ok) {
        useAuthStore.getState().clearSession();
        return null;
      }

      const data = (await res.json()) as AuthSessionResponse;
      useAuthStore.getState().setSession(data);
      return data.accessToken;
    } catch {
      useAuthStore.getState().clearSession();
      return null;
    } finally {
      refreshPromise = null;
    }
  })();

  return refreshPromise;
}

export async function logoutSession(): Promise<void> {
  const state = useAuthStore.getState();
  const csrfToken = state.csrfToken ?? readCsrfCookie();
  if (csrfToken) {
    await fetch('/api/auth/logout', {
      method: 'POST',
      headers: {
        'X-CSRF-Token': csrfToken,
      },
      credentials: 'same-origin',
    }).catch(() => undefined);
  }
  state.clearSession();
}

export async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const makeRequest = async (token: string | null): Promise<Response> => {
    const headers = new Headers(init.headers);
    if (!headers.has('Content-Type') && init.body && !(init.body instanceof FormData)) {
      headers.set('Content-Type', 'application/json');
    }
    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }
    const merchantId = useAuthStore.getState().activeMerchantId;
    if (merchantId) {
      headers.set('X-Merchant-Id', merchantId);
    }

    return fetch(`${API_BASE_URL}${path}`, {
      ...init,
      headers,
    });
  };

  let token = useAuthStore.getState().accessToken;
  let response = await makeRequest(token);

  if (response.status === 401) {
    token = await refreshAccessSession();
    if (token) {
      response = await makeRequest(token);
    }
  }

  if (!response.ok) {
    const errBody = (await response.json().catch(() => ({}))) as { message?: string | string[] };
    const msg = Array.isArray(errBody.message)
      ? errBody.message.join(', ')
      : (errBody.message ?? `Request failed (${response.status})`);
    throw new Error(msg);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

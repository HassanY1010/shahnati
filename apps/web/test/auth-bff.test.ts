import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it } from 'vitest';
import { CSRF_COOKIE_NAME, verifyCsrfAndOrigin } from '../src/lib/auth/bff';
import { useAuthStore } from '../src/stores/auth.store';

describe('BFF CSRF & Origin Verification', () => {
  it('accepts matching CSRF cookie, header, and origin', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://app.shahnati.sa';
    const token = 'a'.repeat(64);
    const req = new NextRequest('https://app.shahnati.sa/api/auth/refresh', {
      method: 'POST',
      headers: {
        origin: 'https://app.shahnati.sa',
        'x-csrf-token': token,
        cookie: `${CSRF_COOKIE_NAME}=${token}`,
      },
    });
    expect(verifyCsrfAndOrigin(req)).toBe(true);
  });

  it('rejects missing or mismatched CSRF token and mismatched origin', () => {
    process.env.NEXT_PUBLIC_APP_URL = 'https://app.shahnati.sa';
    const token = 'a'.repeat(64);

    const badCsrf = new NextRequest('https://app.shahnati.sa/api/auth/refresh', {
      method: 'POST',
      headers: {
        origin: 'https://app.shahnati.sa',
        'x-csrf-token': 'b'.repeat(64),
        cookie: `${CSRF_COOKIE_NAME}=${token}`,
      },
    });
    expect(verifyCsrfAndOrigin(badCsrf)).toBe(false);

    const badOrigin = new NextRequest('https://app.shahnati.sa/api/auth/refresh', {
      method: 'POST',
      headers: {
        origin: 'https://evil.example.com',
        'x-csrf-token': token,
        cookie: `${CSRF_COOKIE_NAME}=${token}`,
      },
    });
    expect(verifyCsrfAndOrigin(badOrigin)).toBe(false);
  });
});

describe('In-Memory Auth Store', () => {
  beforeEach(() => {
    useAuthStore.getState().clearSession();
  });

  it('stores access token & user in memory and clears cleanly on logout', () => {
    useAuthStore.getState().setSession({
      accessToken: 'jwt-in-memory',
      csrfToken: 'csrf-token',
      user: {
        id: 'u1',
        email: 'merchant@shahnati.sa',
        fullName: 'Merchant One',
        phone: null,
        platformRoles: [],
        memberships: [
          {
            merchantId: 'm1',
            merchantName: 'Store One',
            merchantSlug: 'store-one',
            roleCode: 'MERCHANT',
            isOwner: true,
            permissions: ['tenant:read'],
          },
        ],
      },
    });

    expect(useAuthStore.getState().accessToken).toBe('jwt-in-memory');
    expect(useAuthStore.getState().activeMerchantId).toBe('m1');

    useAuthStore.getState().clearSession();
    expect(useAuthStore.getState().accessToken).toBeNull();
    expect(useAuthStore.getState().user).toBeNull();
    expect(useAuthStore.getState().activeMerchantId).toBeNull();
  });
});

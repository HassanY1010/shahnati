import { randomBytes, timingSafeEqual } from 'node:crypto';
import type { NextRequest, NextResponse } from 'next/server';

export const REFRESH_COOKIE_NAME = 'resala_rt';
export const CSRF_COOKIE_NAME = 'resala_csrf';

export function getInternalApiUrl(): string {
  const fallback =
    process.env.NODE_ENV === 'production'
      ? 'https://shahnati-api-8cpj.onrender.com/api/v1'
      : 'http://localhost:4000/api/v1';
  return (
    process.env.API_INTERNAL_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    fallback
  ).replace(/\/+$/, '');
}

export function generateCsrfToken(): string {
  return randomBytes(32).toString('hex');
}

export function setAuthCookies(
  response: NextResponse,
  refreshToken: string,
  csrfToken: string,
  rememberMe = true,
): void {
  const isProd = process.env.NODE_ENV === 'production';
  const maxAgeOption = rememberMe ? { maxAge: 30 * 24 * 60 * 60 } : {};

  response.cookies.set(REFRESH_COOKIE_NAME, refreshToken, {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/auth',
    ...maxAgeOption,
  });

  response.cookies.set(CSRF_COOKIE_NAME, csrfToken, {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    ...maxAgeOption,
  });
}

export function clearAuthCookies(response: NextResponse): void {
  const isProd = process.env.NODE_ENV === 'production';

  response.cookies.set(REFRESH_COOKIE_NAME, '', {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax',
    path: '/api/auth',
    maxAge: 0,
  });

  response.cookies.set(CSRF_COOKIE_NAME, '', {
    httpOnly: false,
    secure: isProd,
    sameSite: 'lax',
    path: '/',
    maxAge: 0,
  });
}

export function verifyCsrfAndOrigin(request: NextRequest): boolean {
  const expectedOrigin = process.env.NEXT_PUBLIC_APP_URL;
  const origin = request.headers.get('origin');
  if (expectedOrigin && origin) {
    try {
      if (new URL(origin).origin !== new URL(expectedOrigin).origin) {
        return false;
      }
    } catch {
      return false;
    }
  }

  const cookieToken = request.cookies.get(CSRF_COOKIE_NAME)?.value;
  const headerToken = request.headers.get('x-csrf-token');
  if (!cookieToken || !headerToken) {
    return false;
  }

  const a = Buffer.from(cookieToken);
  const b = Buffer.from(headerToken);
  if (a.length !== b.length) {
    return false;
  }
  return timingSafeEqual(a, b);
}

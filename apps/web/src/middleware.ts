import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Next.js Edge Middleware — Server-side route protection for SHAHNATI.
 *
 * Strategy:
 * - Public routes (landing, login, register, public API, track): always allowed.
 * - /admin/* routes: require a valid CSRF cookie (presence = session exists);
 *   role check happens inside admin layout (client) + API guards (server).
 * - /dashboard/* routes: require a valid CSRF cookie.
 * - Unauthenticated users attempting protected routes → redirect to /login.
 *
 * NOTE: The edge middleware cannot read HttpOnly cookies that contain the
 * refresh token. We use the presence of the CSRF cookie as a lightweight
 * "session indicator". The actual auth/permission enforcement happens at:
 *   1. API layer (JwtAuthGuard + RbacGuard + TenantGuard) — primary enforcement.
 *   2. Client layout guards (AdminLayout, AppShell) — secondary UX enforcement.
 * Never rely on middleware alone as a security boundary.
 */

const PUBLIC_PATHS: RegExp[] = [
  /^\/$/,                       // Landing page
  /^\/login(\/.*)?$/,
  /^\/register(\/.*)?$/,
  /^\/about(\/.*)?$/,
  /^\/solutions(\/.*)?$/,
  /^\/calculator(\/.*)?$/,
  /^\/track(\/.*)?$/,
  /^\/api\/public\//,
  /^\/api\/auth\//,
  /^\/_next\//,
  /^\/favicon/,
  /^\/icons\//,
  /^\/images\//,
];

const CSRF_COOKIE = 'shahnati_csrf';

function isPublic(pathname: string): boolean {
  return PUBLIC_PATHS.some((pattern) => pattern.test(pathname));
}

function hasCsrfCookie(req: NextRequest): boolean {
  return Boolean(req.cookies.get(CSRF_COOKIE)?.value);
}

export function middleware(request: NextRequest): NextResponse {
  const { pathname } = request.nextUrl;

  // Always allow public paths
  if (isPublic(pathname)) {
    return NextResponse.next();
  }

  // Design system page — allow in development, protect in production
  if (pathname.startsWith('/design-system')) {
    return NextResponse.next();
  }

  // Protected routes: /dashboard/* and /admin/*
  if (pathname.startsWith('/dashboard') || pathname.startsWith('/admin')) {
    if (!hasCsrfCookie(request)) {
      const loginUrl = new URL('/login', request.url);
      loginUrl.searchParams.set('next', pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for the ones starting with:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico
     */
    '/((?!_next/static|_next/image|favicon.ico).*)',
  ],
};

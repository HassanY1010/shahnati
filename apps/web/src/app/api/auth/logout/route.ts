import { NextRequest, NextResponse } from 'next/server';
import {
  clearAuthCookies,
  getInternalApiUrl,
  REFRESH_COOKIE_NAME,
  verifyCsrfAndOrigin,
} from '@/lib/auth/bff';

export async function POST(request: NextRequest): Promise<NextResponse> {
  if (!verifyCsrfAndOrigin(request)) {
    return NextResponse.json({ message: 'Invalid CSRF token' }, { status: 403 });
  }

  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  if (refreshToken) {
    await fetch(`${getInternalApiUrl()}/auth/logout`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken }),
    }).catch(() => undefined);
  }

  const response = new NextResponse(null, { status: 204 });
  clearAuthCookies(response);
  return response;
}

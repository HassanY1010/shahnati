import { NextRequest, NextResponse } from 'next/server';
import {
  clearAuthCookies,
  generateCsrfToken,
  getInternalApiUrl,
  REFRESH_COOKIE_NAME,
  setAuthCookies,
  verifyCsrfAndOrigin,
} from '@/lib/auth/bff';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const refreshToken = request.cookies.get(REFRESH_COOKIE_NAME)?.value;
  if (!refreshToken) {
    return NextResponse.json({ message: 'No active session' }, { status: 401 });
  }

  if (!verifyCsrfAndOrigin(request)) {
    return NextResponse.json({ message: 'Invalid CSRF token' }, { status: 403 });
  }

  const upstream = await fetch(`${getInternalApiUrl()}/auth/refresh`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': request.headers.get('user-agent') ?? 'shahnati-bff',
    },
    body: JSON.stringify({ refreshToken }),
  });

  const data = (await upstream.json()) as Record<string, unknown>;
  if (!upstream.ok) {
    const failedResponse = NextResponse.json(data, { status: upstream.status });
    if (upstream.status === 401) {
      clearAuthCookies(failedResponse);
    }
    return failedResponse;
  }

  const nextRefreshToken = String(data['refreshToken'] ?? '');
  const nextCsrfToken = generateCsrfToken();

  const response = NextResponse.json(
    {
      accessToken: data['accessToken'],
      user: data['user'],
      csrfToken: nextCsrfToken,
    },
    { status: 200 },
  );

  setAuthCookies(response, nextRefreshToken, nextCsrfToken);
  return response;
}

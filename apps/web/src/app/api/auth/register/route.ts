import { NextRequest, NextResponse } from 'next/server';
import { generateCsrfToken, getInternalApiUrl, setAuthCookies } from '@/lib/auth/bff';

export async function POST(request: NextRequest): Promise<NextResponse> {
  const body = (await request.json()) as unknown;
  const upstream = await fetch(`${getInternalApiUrl()}/auth/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'User-Agent': request.headers.get('user-agent') ?? 'shahnati-bff',
    },
    body: JSON.stringify(body),
  });

  const data = (await upstream.json()) as Record<string, unknown>;
  if (!upstream.ok) {
    return NextResponse.json(data, { status: upstream.status });
  }

  const refreshToken = String(data['refreshToken'] ?? '');
  const csrfToken = generateCsrfToken();

  const response = NextResponse.json(
    {
      accessToken: data['accessToken'],
      user: data['user'],
      csrfToken,
    },
    { status: 201 },
  );

  setAuthCookies(response, refreshToken, csrfToken);
  return response;
}

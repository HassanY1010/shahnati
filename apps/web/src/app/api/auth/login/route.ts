import { NextRequest, NextResponse } from 'next/server';
import { generateCsrfToken, getInternalApiUrl, setAuthCookies } from '@/lib/auth/bff';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const rawBody = (await request.json()) as { email?: unknown; password?: unknown; rememberMe?: unknown };
    const rememberMe = rawBody.rememberMe !== false;
    const upstream = await fetch(`${getInternalApiUrl()}/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': request.headers.get('user-agent') ?? 'resala-bff',
      },
      body: JSON.stringify({ email: rawBody.email, password: rawBody.password }),
    });

    const raw = await upstream.text();
    let data: Record<string, unknown> = {};
    try {
      data = raw ? (JSON.parse(raw) as Record<string, unknown>) : {};
    } catch {
      data = { message: 'Unexpected upstream response' };
    }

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
      { status: 200 },
    );

    setAuthCookies(response, refreshToken, csrfToken, rememberMe);
    return response;
  } catch {
    return NextResponse.json({ message: 'Unable to reach authentication service' }, { status: 502 });
  }
}

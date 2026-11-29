import { NextRequest, NextResponse } from 'next/server';
import { generateCsrfToken, getInternalApiUrl, setAuthCookies } from '@/lib/auth/bff';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as unknown;
    const upstream = await fetch(`${getInternalApiUrl()}/auth/register`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': request.headers.get('user-agent') ?? 'shahnati-bff',
      },
      body: JSON.stringify(body),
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
      { status: 201 },
    );

    setAuthCookies(response, refreshToken, csrfToken);
    return response;
  } catch {
    return NextResponse.json({ message: 'Unable to reach authentication service' }, { status: 502 });
  }
}

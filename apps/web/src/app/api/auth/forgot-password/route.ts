import { NextRequest, NextResponse } from 'next/server';
import { getInternalApiUrl } from '@/lib/auth/bff';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as unknown;
    const upstream = await fetch(`${getInternalApiUrl()}/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'User-Agent': request.headers.get('user-agent') ?? 'resala-bff',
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

    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json({ message: 'Unable to reach authentication service' }, { status: 502 });
  }
}

import { NextRequest, NextResponse } from 'next/server';
import { getInternalApiUrl } from '@/lib/auth/bff';

export async function POST(request: NextRequest): Promise<NextResponse> {
  try {
    const body = (await request.json()) as unknown;
    const upstream = await fetch(`${getInternalApiUrl()}/public/rates/estimate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(body),
    });
    const text = await upstream.text();
    const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json({ message: 'Unable to reach rate calculator service' }, { status: 502 });
  }
}

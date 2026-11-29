import { NextResponse } from 'next/server';
import { getInternalApiUrl } from '@/lib/auth/bff';

export async function GET(): Promise<NextResponse> {
  try {
    const upstream = await fetch(`${getInternalApiUrl()}/public/catalog`, {
      method: 'GET',
      cache: 'no-store',
    });
    const text = await upstream.text();
    const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json({ message: 'Unable to reach catalog service' }, { status: 502 });
  }
}

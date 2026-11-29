import { NextRequest, NextResponse } from 'next/server';
import { getInternalApiUrl } from '@/lib/auth/bff';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ trackingNumber: string }> },
): Promise<NextResponse> {
  try {
    const { trackingNumber } = await context.params;
    const upstream = await fetch(
      `${getInternalApiUrl()}/public/tracking/${encodeURIComponent(trackingNumber)}`,
      {
        method: 'GET',
        cache: 'no-store',
      },
    );
    const text = await upstream.text();
    const data = text ? (JSON.parse(text) as Record<string, unknown>) : {};
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json({ message: 'Unable to reach tracking service' }, { status: 502 });
  }
}

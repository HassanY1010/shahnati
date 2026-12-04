import type { HealthCheckResponse } from '@shahnati/shared';

const DEFAULT_API_URL =
  process.env.NODE_ENV === 'production'
    ? 'https://shahnati-api-8cpj.onrender.com/api/v1'
    : 'http://localhost:4000/api/v1';

const API_BASE_URL = (process.env.NEXT_PUBLIC_API_URL ?? DEFAULT_API_URL).replace(/\/+$/, '');

export async function fetchApiHealth(): Promise<HealthCheckResponse> {
  const response = await fetch(`${API_BASE_URL}/health`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    cache: 'no-store',
  });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  return (await response.json()) as HealthCheckResponse;
}

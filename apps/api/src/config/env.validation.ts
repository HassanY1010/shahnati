import { z } from 'zod';

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(4000),
  APP_NAME: z.string().min(1).default('resala-api'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:3000,https://shahnati-web-sgnq.onrender.com'),
  DATABASE_URL: z.string().optional(),
  DIRECT_URL: z.string().optional(),
  SUPABASE_URL: z.string().url().optional().or(z.literal('')),
  SUPABASE_SERVICE_ROLE_KEY: z.string().optional(),
  SUPABASE_STORAGE_BUCKET: z.string().default('resala-private'),
  REDIS_URL: z.string().optional(),
  RESEND_API_KEY: z.string().optional(),
  RESEND_FROM_EMAIL: z.string().default('noreply@resala.sa'),
  OUTBOUND_METRICS_ENABLED: z
    .enum(['true', 'false'])
    .default('false')
    .transform((v) => v === 'true'),
  THROTTLE_TTL_MS: z.coerce.number().int().positive().default(60000),
  THROTTLE_LIMIT: z.coerce.number().int().positive().default(100),
  JWT_ACCESS_SECRET: z
    .string()
    .min(32)
    .default('dev-only-jwt-access-secret-change-in-production-32chars'),
  JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().positive().default(900),
  JWT_REFRESH_TTL_DAYS: z.coerce.number().int().positive().default(7),
  CREDENTIALS_ENCRYPTION_KEY: z
    .string()
    .min(32)
    .default('dev-only-aes256-credentials-key-change-in-prod-32c'),
});

export type EnvConfig = z.infer<typeof envSchema>;

export function validateEnv(config: Record<string, unknown>): EnvConfig {
  const parsed = envSchema.safeParse(config);
  if (!parsed.success) {
    const formatted = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Environment validation failed: ${formatted}`);
  }
  if (
    parsed.data.NODE_ENV === 'production' &&
    parsed.data.JWT_ACCESS_SECRET === 'dev-only-jwt-access-secret-change-in-production-32chars'
  ) {
    throw new Error('JWT_ACCESS_SECRET must be explicitly configured in production.');
  }
  if (
    parsed.data.NODE_ENV === 'production' &&
    parsed.data.CREDENTIALS_ENCRYPTION_KEY === 'dev-only-aes256-credentials-key-change-in-prod-32c'
  ) {
    throw new Error('CREDENTIALS_ENCRYPTION_KEY must be explicitly configured in production.');
  }
  return parsed.data;
}

import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { dirname, join, resolve } from 'node:path';
import {
  BadRequestException,
  Injectable,
  Logger,
  Optional,
  ServiceUnavailableException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { DependencyStatus } from '@shahnati/shared';
import { OutboundMetricsService } from '../common/metrics/outbound-metrics.service';
import type { EnvConfig } from '../config/env.validation';

@Injectable()
export class SupabaseStorageService {
  private readonly logger = new Logger(SupabaseStorageService.name);
  private readonly client: SupabaseClient | null = null;
  private readonly bucket: string;
  private readonly isProd: boolean;
  private readonly localFallbackRoot = join(process.cwd(), '.local-storage');

  constructor(
    private readonly configService: ConfigService<EnvConfig, true>,
    @Optional() private readonly outboundMetrics?: OutboundMetricsService,
  ) {
    const url = this.configService.get('SUPABASE_URL', { infer: true });
    const serviceRoleKey = this.configService.get('SUPABASE_SERVICE_ROLE_KEY', { infer: true });
    this.bucket = this.configService.get('SUPABASE_STORAGE_BUCKET', { infer: true });
    this.isProd = this.configService.get('NODE_ENV', { infer: true }) === 'production';

    if (url && serviceRoleKey) {
      this.client = createClient(url, serviceRoleKey, {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      });
      this.logger.log(`Supabase Storage client initialized for bucket "${this.bucket}".`);
    } else {
      this.logger.warn('Supabase Storage credentials not configured; storage client inactive.');
    }
  }

  getStatus(): DependencyStatus {
    return this.client ? 'up' : 'not_configured';
  }

  getBucketName(): string {
    return this.bucket;
  }

  private assertSafeStoragePath(storagePath: string): string {
    const trimmed = storagePath.trim();
    if (
      !trimmed ||
      trimmed.includes('..') ||
      trimmed.includes('\0') ||
      trimmed.includes('\\') ||
      trimmed.startsWith('/')
    ) {
      throw new BadRequestException('Invalid storage path');
    }
    const resolved = resolve(this.localFallbackRoot, trimmed);
    const rootResolved = resolve(this.localFallbackRoot);
    if (!resolved.startsWith(rootResolved)) {
      throw new BadRequestException('Storage path escapes root boundary');
    }
    return trimmed;
  }

  async uploadPrivateFile(path: string, buffer: Buffer, contentType: string): Promise<string> {
    const safePath = this.assertSafeStoragePath(path);
    const op = this.outboundMetrics?.inferStorageOperation(safePath) ?? 'other';
    if (this.client) {
      const { error } = await this.client.storage.from(this.bucket).upload(safePath, buffer, {
        contentType,
        upsert: true,
      });
      if (error) {
        this.outboundMetrics?.record('supabase_storage', `upload:${op}`, buffer.length, true);
        throw new Error(`Storage upload failed: ${error.message}`);
      }
      this.outboundMetrics?.record('supabase_storage', `upload:${op}`, buffer.length);
      return safePath;
    }

    if (this.isProd) {
      throw new ServiceUnavailableException('Supabase Storage is required in production.');
    }

    const fullPath = join(this.localFallbackRoot, safePath);
    await mkdir(dirname(fullPath), { recursive: true });
    await writeFile(fullPath, buffer);
    return safePath;
  }

  async downloadPrivateFile(path: string): Promise<Buffer> {
    const safePath = this.assertSafeStoragePath(path);
    if (this.client) {
      const { data, error } = await this.client.storage.from(this.bucket).download(safePath);
      if (error || !data) {
        throw new Error(`Storage download failed: ${error?.message ?? 'Missing data'}`);
      }
      const arrayBuffer = await data.arrayBuffer();
      return Buffer.from(arrayBuffer);
    }

    if (this.isProd) {
      throw new ServiceUnavailableException('Supabase Storage is required in production.');
    }

    const fullPath = join(this.localFallbackRoot, safePath);
    return readFile(fullPath);
  }

  async createSignedUrl(path: string, expiresInSeconds = 120): Promise<string> {
    const safePath = this.assertSafeStoragePath(path);
    if (!this.client) {
      throw new Error('Supabase Storage is not configured.');
    }
    const { data, error } = await this.client.storage
      .from(this.bucket)
      .createSignedUrl(safePath, expiresInSeconds);

    if (error || !data?.signedUrl) {
      throw new Error(error?.message ?? 'Failed to create signed storage URL.');
    }
    return data.signedUrl;
  }

  async deletePrivateFile(path: string): Promise<void> {
    const safePath = this.assertSafeStoragePath(path);
    if (this.client) {
      const { error } = await this.client.storage.from(this.bucket).remove([safePath]);
      if (error) {
        throw new Error(`Storage delete failed: ${error.message}`);
      }
      return;
    }

    if (this.isProd) {
      throw new ServiceUnavailableException('Supabase Storage is required in production.');
    }

    const { unlink } = await import('node:fs/promises');
    const fullPath = join(this.localFallbackRoot, safePath);
    await unlink(fullPath).catch(() => undefined);
  }
}

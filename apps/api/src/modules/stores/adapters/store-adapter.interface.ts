import type { StoreIntegrationStatus, StorePlatform } from '@prisma/client';

export interface StoreCredentialValidationResult {
  valid: boolean;
  missingFields: string[];
}

export interface StoreConnectionTestResult {
  status: StoreIntegrationStatus;
  message: string;
}

export interface StoreAdapter {
  readonly platform: StorePlatform;
  validateCredentials(credentials: Record<string, unknown>): StoreCredentialValidationResult;
  testConnection(credentials: Record<string, unknown>): Promise<StoreConnectionTestResult>;
}

import { Injectable } from '@nestjs/common';
import { StoreIntegrationStatus, StorePlatform } from '@prisma/client';
import type {
  StoreAdapter,
  StoreConnectionTestResult,
  StoreCredentialValidationResult,
} from './store-adapter.interface';

function hasNonEmptyFields(
  credentials: Record<string, unknown>,
  required: string[],
): StoreCredentialValidationResult {
  const missingFields = required.filter((field) => {
    const val = credentials[field];
    return typeof val !== 'string' || val.trim().length === 0;
  });
  return { valid: missingFields.length === 0, missingFields };
}

export class SallaStoreAdapter implements StoreAdapter {
  readonly platform = StorePlatform.SALLA;

  validateCredentials(credentials: Record<string, unknown>): StoreCredentialValidationResult {
    return hasNonEmptyFields(credentials, ['accessToken']);
  }

  async testConnection(credentials: Record<string, unknown>): Promise<StoreConnectionTestResult> {
    const check = this.validateCredentials(credentials);
    if (!check.valid) {
      return {
        status: StoreIntegrationStatus.NOT_CONNECTED,
        message: `Missing Salla credentials: ${check.missingFields.join(', ')}`,
      };
    }
    // Never claim external Salla connection succeeded without a live verified API call.
    return {
      status: StoreIntegrationStatus.NOT_CONNECTED,
      message: 'Salla adapter contract ready; live Salla API verification requires configured OAuth sandbox/production credentials.',
    };
  }
}

export class ZidStoreAdapter implements StoreAdapter {
  readonly platform = StorePlatform.ZID;

  validateCredentials(credentials: Record<string, unknown>): StoreCredentialValidationResult {
    return hasNonEmptyFields(credentials, ['accessToken', 'managerToken']);
  }

  async testConnection(credentials: Record<string, unknown>): Promise<StoreConnectionTestResult> {
    const check = this.validateCredentials(credentials);
    if (!check.valid) {
      return {
        status: StoreIntegrationStatus.NOT_CONNECTED,
        message: `Missing Zid credentials: ${check.missingFields.join(', ')}`,
      };
    }
    return {
      status: StoreIntegrationStatus.NOT_CONNECTED,
      message: 'Zid adapter contract ready; live Zid API verification requires configured sandbox/production credentials.',
    };
  }
}

export class ShopifyStoreAdapter implements StoreAdapter {
  readonly platform = StorePlatform.SHOPIFY;

  validateCredentials(credentials: Record<string, unknown>): StoreCredentialValidationResult {
    return hasNonEmptyFields(credentials, ['shopDomain', 'accessToken']);
  }

  async testConnection(credentials: Record<string, unknown>): Promise<StoreConnectionTestResult> {
    const check = this.validateCredentials(credentials);
    if (!check.valid) {
      return {
        status: StoreIntegrationStatus.NOT_CONNECTED,
        message: `Missing Shopify credentials: ${check.missingFields.join(', ')}`,
      };
    }
    return {
      status: StoreIntegrationStatus.NOT_CONNECTED,
      message: 'Shopify adapter contract ready; live Shopify Admin API verification requires configured store token.',
    };
  }
}

export class CustomApiStoreAdapter implements StoreAdapter {
  readonly platform = StorePlatform.CUSTOM_API;

  validateCredentials(credentials: Record<string, unknown>): StoreCredentialValidationResult {
    return hasNonEmptyFields(credentials, ['apiKey', 'webhookSecret']);
  }

  async testConnection(credentials: Record<string, unknown>): Promise<StoreConnectionTestResult> {
    const check = this.validateCredentials(credentials);
    if (!check.valid) {
      return {
        status: StoreIntegrationStatus.NOT_CONNECTED,
        message: `Missing Custom API credentials: ${check.missingFields.join(', ')}`,
      };
    }
    return {
      status: StoreIntegrationStatus.NOT_CONNECTED,
      message: 'Custom API credentials validated locally; external endpoint verification not executed.',
    };
  }
}

export class ManualStoreAdapter implements StoreAdapter {
  readonly platform = StorePlatform.MANUAL;

  validateCredentials(): StoreCredentialValidationResult {
    return { valid: true, missingFields: [] };
  }

  async testConnection(): Promise<StoreConnectionTestResult> {
    return {
      status: StoreIntegrationStatus.NOT_CONNECTED,
      message: 'Manual stores do not use external API integration.',
    };
  }
}

@Injectable()
export class StoreAdapterRegistry {
  private readonly adapters = new Map<StorePlatform, StoreAdapter>();

  constructor() {
    const list: StoreAdapter[] = [
      new SallaStoreAdapter(),
      new ZidStoreAdapter(),
      new ShopifyStoreAdapter(),
      new CustomApiStoreAdapter(),
      new ManualStoreAdapter(),
    ];
    for (const adapter of list) {
      this.adapters.set(adapter.platform, adapter);
    }
  }

  getAdapter(platform: StorePlatform): StoreAdapter {
    const adapter = this.adapters.get(platform);
    if (!adapter) {
      throw new Error(`Unsupported store platform: ${platform}`);
    }
    return adapter;
  }
}

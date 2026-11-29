import { AsyncLocalStorage } from 'node:async_hooks';

export interface TenantContextData {
  userId: string;
  merchantId: string;
  memberRoleCode: string;
  permissions: string[];
  isOwner: boolean;
}

const tenantStorage = new AsyncLocalStorage<TenantContextData>();

export function runWithTenantContext<T>(data: TenantContextData, fn: () => T): T {
  return tenantStorage.run(data, fn);
}

export function getTenantContext(): TenantContextData | undefined {
  return tenantStorage.getStore();
}

export function requireTenantContext(): TenantContextData {
  const ctx = tenantStorage.getStore();
  if (!ctx) {
    throw new Error('TenantContext is missing; ensure TenantGuard is applied to this route.');
  }
  return ctx;
}

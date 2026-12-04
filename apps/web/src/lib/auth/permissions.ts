import type { AuthenticatedUserProfile, AuthMembershipSummary } from '@shahnati/shared';

export type PlatformRoleCode = 'SUPER_ADMIN' | 'ADMIN';
export type TenantRoleCode = 'MERCHANT' | 'MERCHANT_STAFF';

/**
 * Returns the active merchant membership for the user, falling back to the first active membership.
 */
export function getActiveMembership(
  user: AuthenticatedUserProfile | null | undefined,
  activeMerchantId: string | null | undefined,
): AuthMembershipSummary | null {
  if (!user || user.memberships.length === 0) return null;
  if (activeMerchantId) {
    const match = user.memberships.find((m) => m.merchantId === activeMerchantId);
    if (match) return match;
  }
  return user.memberships[0] ?? null;
}

export function hasPlatformRole(
  user: AuthenticatedUserProfile | null | undefined,
  ...roles: PlatformRoleCode[]
): boolean {
  if (!user) return false;
  return roles.some((role) => user.platformRoles.includes(role));
}

export function isSuperAdmin(user: AuthenticatedUserProfile | null | undefined): boolean {
  return hasPlatformRole(user, 'SUPER_ADMIN');
}

export function isPlatformAdmin(user: AuthenticatedUserProfile | null | undefined): boolean {
  return hasPlatformRole(user, 'SUPER_ADMIN', 'ADMIN');
}

export function hasTenantMembership(user: AuthenticatedUserProfile | null | undefined): boolean {
  return Boolean(user && user.memberships.length > 0);
}

/**
 * Checks whether the user has ANY of the specified permissions in the active tenant context.
 * Matches backend RbacGuard semantics (SUPER_ADMIN bypasses, others require permission in active membership).
 */
export function hasTenantPermission(
  user: AuthenticatedUserProfile | null | undefined,
  activeMerchantId: string | null | undefined,
  required: string | string[],
): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;

  const membership = getActiveMembership(user, activeMerchantId);
  if (!membership) return false;

  const perms = Array.isArray(required) ? required : [required];
  return perms.some((p) => membership.permissions.includes(p));
}

/**
 * Checks whether the user has ALL of the specified permissions in the active tenant context.
 */
export function hasAllTenantPermissions(
  user: AuthenticatedUserProfile | null | undefined,
  activeMerchantId: string | null | undefined,
  required: string[],
): boolean {
  if (!user) return false;
  if (isSuperAdmin(user)) return true;

  const membership = getActiveMembership(user, activeMerchantId);
  if (!membership) return false;

  return required.every((p) => membership.permissions.includes(p));
}

/**
 * Checks platform admin route access by role + optional required platform role.
 * Note: AuthenticatedUserProfile exposes platformRoles (not platformPermissions) to the client;
 * backend seed defines exact role-to-permission mapping:
 * - SUPER_ADMIN: all platform permissions (incl. admin:finance:*, admin:subscriptions:*)
 * - ADMIN: admin:platform:*, admin:merchants:*, admin:users:*, admin:audit:read, admin:analytics:read, admin:reports:manage
 */
export function canAccessAdminRoute(
  user: AuthenticatedUserProfile | null | undefined,
  allowedRoles: PlatformRoleCode[],
): boolean {
  return hasPlatformRole(user, ...allowedRoles);
}

export function getActiveTenantRoleCode(
  user: AuthenticatedUserProfile | null | undefined,
  activeMerchantId: string | null | undefined,
): string | null {
  const membership = getActiveMembership(user, activeMerchantId);
  return membership?.roleCode ?? null;
}

export function isStaffRole(
  user: AuthenticatedUserProfile | null | undefined,
  activeMerchantId: string | null | undefined,
): boolean {
  return getActiveTenantRoleCode(user, activeMerchantId) === 'MERCHANT_STAFF';
}

/**
 * Resolves the post-login destination based on role priority.
 * Platform roles (SUPER_ADMIN, ADMIN) take precedence over any tenant membership.
 */
export function getPostLoginRedirectPath(
  user: AuthenticatedUserProfile | null | undefined,
): '/admin' | '/dashboard' {
  if (!user) return '/dashboard';
  if (user.platformRoles.includes('SUPER_ADMIN') || user.platformRoles.includes('ADMIN')) {
    return '/admin';
  }
  return '/dashboard';
}

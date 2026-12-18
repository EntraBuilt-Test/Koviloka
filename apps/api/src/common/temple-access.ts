import { ForbiddenException } from '@nestjs/common';
import { RoleName } from '@prisma/client';
import { AuthUser } from './types';

/**
 * Tenant isolation: the single place that decides whether a user may act on a temple.
 * Super admins may act on every temple. Everyone else needs one of `allowed` roles
 * granted for THIS templeId. Called by every temple-scoped service method.
 */
export function canAccessTemple(
  user: AuthUser,
  templeId: string,
  allowed: RoleName[] = ['TEMPLE_ADMIN'],
): boolean {
  if (user.roles.some((r) => r.role === 'SUPER_ADMIN')) return true;
  return user.roles.some((r) => r.templeId === templeId && allowed.includes(r.role));
}

export function assertTempleAccess(
  user: AuthUser,
  templeId: string,
  allowed: RoleName[] = ['TEMPLE_ADMIN'],
): void {
  if (!canAccessTemple(user, templeId, allowed)) {
    throw new ForbiddenException('You cannot access this temple’s records.');
  }
}

export function isSuperAdmin(user?: AuthUser): boolean {
  return !!user?.roles.some((r) => r.role === 'SUPER_ADMIN');
}

import { RoleName } from '@prisma/client';

export interface RoleClaim {
  role: RoleName;
  templeId: string | null;
}

/** What the JWT carries and what controllers receive via @CurrentUser(). */
export interface AuthUser {
  id: string;
  roles: RoleClaim[];
}

export const TEMPLE_SCOPED_ROLES: RoleName[] = ['TEMPLE_ADMIN', 'TEMPLE_STAFF', 'PRIEST'];

import { canAccessTemple } from './temple-access';
import { AuthUser } from './types';

describe('tenant isolation – canAccessTemple', () => {
  const templeA = 'temple_a';
  const templeB = 'temple_b';

  it('lets a temple admin manage their own temple', () => {
    const u: AuthUser = { id: '1', roles: [{ role: 'TEMPLE_ADMIN', templeId: templeA }] };
    expect(canAccessTemple(u, templeA)).toBe(true);
  });

  it('blocks a temple admin from another temple (mandatory test case #20)', () => {
    const u: AuthUser = { id: '1', roles: [{ role: 'TEMPLE_ADMIN', templeId: templeA }] };
    expect(canAccessTemple(u, templeB)).toBe(false);
  });

  it('blocks a priest from admin-only actions on their own temple', () => {
    const u: AuthUser = { id: '2', roles: [{ role: 'PRIEST', templeId: templeA }] };
    expect(canAccessTemple(u, templeA)).toBe(false);
    expect(canAccessTemple(u, templeA, ['TEMPLE_ADMIN', 'PRIEST'])).toBe(true);
  });

  it('blocks a devotee', () => {
    const u: AuthUser = { id: '3', roles: [{ role: 'DEVOTEE', templeId: null }] };
    expect(canAccessTemple(u, templeA)).toBe(false);
  });

  it('lets a super admin access every temple', () => {
    const u: AuthUser = { id: '4', roles: [{ role: 'SUPER_ADMIN', templeId: null }] };
    expect(canAccessTemple(u, templeB)).toBe(true);
  });
});

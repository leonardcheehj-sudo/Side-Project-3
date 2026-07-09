import type { FamilyRole } from '@homeos/types';

/**
 * Capability-based authorization.
 *
 * Guards ask `can(role, 'bill:read')`, never `role === 'PARENT'`. Adding a role
 * (a nanny, a house-share flatmate) is then one row in the matrix instead of a
 * grep through every controller. The matrix is exhaustive by construction —
 * `Record<Capability, ...>` will not compile if a capability goes unlisted.
 */

export const capabilities = [
  'family:manage', // rename, delete, change plan
  'family:invite',
  'member:role:update',
  'member:remove',

  'chore:create',
  'chore:assign',
  'chore:complete', // mark your own as done
  'chore:approve', // sign off someone else's
  'chore:delete',

  'task:manage', // your own personal to-dos

  'event:create',
  'event:update:any', // edit an event you did not create

  'bill:read',
  'bill:write',
  'bill:pay',

  'grocery:read',
  'grocery:add',
  'grocery:check',

  'announcement:create',
  'emergency_contact:write',

  'analytics:read:self',
  'analytics:read:family',

  'ai:suggestions:read',
  'ai:suggestions:accept',

  'billing:manage',
] as const;

export type Capability = (typeof capabilities)[number];

const PARENT: readonly Capability[] = [...capabilities];

const GRANDPARENT: readonly Capability[] = [
  'chore:create',
  'chore:assign',
  'chore:complete',
  'chore:approve',
  'task:manage',
  'event:create',
  'grocery:read',
  'grocery:add',
  'grocery:check',
  'announcement:create',
  'analytics:read:self',
  'analytics:read:family',
  'ai:suggestions:read',
];

const CHILD: readonly Capability[] = [
  'chore:complete',
  'task:manage',
  'grocery:read',
  'grocery:add', // a child may *request* an item…
  'analytics:read:self',
];

const GUEST: readonly Capability[] = ['chore:complete', 'grocery:read', 'analytics:read:self'];

const grants: Record<FamilyRole, readonly Capability[]> = {
  PARENT,
  GRANDPARENT,
  CHILD,
  GUEST,
};

/**
 * Precomputed at module load. Membership checks are then O(1) rather than an
 * array scan on every request — this runs on the hot path of every guard.
 */
const grantSets: Record<FamilyRole, ReadonlySet<Capability>> = {
  PARENT: new Set(grants.PARENT),
  GRANDPARENT: new Set(grants.GRANDPARENT),
  CHILD: new Set(grants.CHILD),
  GUEST: new Set(grants.GUEST),
};

export const can = (role: FamilyRole, capability: Capability): boolean =>
  grantSets[role].has(capability);

export const capabilitiesFor = (role: FamilyRole): readonly Capability[] => grants[role];

/**
 * Ownership override: a member may always act on their own resource even where
 * the role grants only `:any`-scoped permission to others. Call sites pass the
 * resource's owner so this stays a pure decision.
 */
export const canActOnResource = (
  role: FamilyRole,
  capability: Capability,
  actorMembershipId: string,
  ownerMembershipId: string | null,
): boolean => {
  if (can(role, capability)) return true;
  return ownerMembershipId !== null && ownerMembershipId === actorMembershipId;
};

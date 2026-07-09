import { describe, expect, it } from 'vitest';
import { roleAtLeast } from '@homeos/types';
import { can, canActOnResource, capabilities, capabilitiesFor } from './authorization';

describe('capability matrix', () => {
  it('grants a parent every capability', () => {
    expect(capabilitiesFor('PARENT')).toHaveLength(capabilities.length);
  });

  it('keeps bills parent-only', () => {
    expect(can('PARENT', 'bill:read')).toBe(true);
    expect(can('GRANDPARENT', 'bill:read')).toBe(false);
    expect(can('CHILD', 'bill:read')).toBe(false);
    expect(can('GUEST', 'bill:read')).toBe(false);
  });

  it('lets a child add groceries but never check them off', () => {
    expect(can('CHILD', 'grocery:add')).toBe(true);
    expect(can('CHILD', 'grocery:check')).toBe(false);
  });

  it('stops a child approving their own chore', () => {
    expect(can('CHILD', 'chore:complete')).toBe(true);
    expect(can('CHILD', 'chore:approve')).toBe(false);
  });

  it('lets a grandparent approve chores but not manage billing', () => {
    expect(can('GRANDPARENT', 'chore:approve')).toBe(true);
    expect(can('GRANDPARENT', 'billing:manage')).toBe(false);
  });

  it('confines a guest to reading and completing', () => {
    expect(capabilitiesFor('GUEST')).toEqual([
      'chore:complete',
      'grocery:read',
      'analytics:read:self',
    ]);
  });

  it('never grants a lower role something a parent lacks', () => {
    const parent = new Set(capabilitiesFor('PARENT'));
    for (const role of ['GRANDPARENT', 'CHILD', 'GUEST'] as const) {
      for (const capability of capabilitiesFor(role)) {
        expect(parent.has(capability)).toBe(true);
      }
    }
  });
});

describe('canActOnResource', () => {
  it('allows an owner to act without the role grant', () => {
    expect(can('CHILD', 'event:update:any')).toBe(false);
    expect(canActOnResource('CHILD', 'event:update:any', 'm1', 'm1')).toBe(true);
  });

  it('still refuses a non-owner without the grant', () => {
    expect(canActOnResource('CHILD', 'event:update:any', 'm1', 'm2')).toBe(false);
  });

  it('refuses when the resource has no owner', () => {
    expect(canActOnResource('CHILD', 'event:update:any', 'm1', null)).toBe(false);
  });

  it('lets the role grant win regardless of ownership', () => {
    expect(canActOnResource('PARENT', 'event:update:any', 'm1', 'm2')).toBe(true);
  });
});

describe('roleAtLeast', () => {
  it('orders roles by privilege', () => {
    expect(roleAtLeast('PARENT', 'CHILD')).toBe(true);
    expect(roleAtLeast('CHILD', 'PARENT')).toBe(false);
    expect(roleAtLeast('CHILD', 'CHILD')).toBe(true);
    expect(roleAtLeast('GRANDPARENT', 'GUEST')).toBe(true);
  });
});

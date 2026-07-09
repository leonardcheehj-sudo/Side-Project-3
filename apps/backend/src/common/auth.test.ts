import { ForbiddenException, UnauthorizedException, type ExecutionContext } from '@nestjs/common';
import type { Reflector } from '@nestjs/core';
import { describe, expect, it } from 'vitest';
import type { Capability } from '@homeos/shared';
import type { FamilyRole } from '@homeos/types';
import { CapabilityGuard, type RequestPrincipal } from './auth';

/**
 * These tests exist because the capability matrix is only as good as the guard
 * that reads it. `authorization.test.ts` proves `can('CHILD', 'bill:read')` is
 * false; this proves the HTTP layer actually refuses the request.
 */

const principal = (role: FamilyRole): RequestPrincipal => ({
  userId: 'u1',
  email: 'a@b.c',
  displayName: 'Test',
  familyId: 'f1',
  membershipId: 'm1',
  role,
});

/** A Reflector that always reports the same required capability. */
const reflectorFor = (capability: Capability | undefined): Reflector =>
  ({ getAllAndOverride: () => capability }) as unknown as Reflector;

const contextWith = (value: { principal?: RequestPrincipal }): ExecutionContext =>
  ({
    switchToHttp: () => ({ getRequest: () => value }),
    getHandler: () => undefined,
    getClass: () => undefined,
  }) as unknown as ExecutionContext;

describe('CapabilityGuard', () => {
  it('lets a parent read bills', () => {
    const guard = new CapabilityGuard(reflectorFor('bill:read'));
    expect(guard.canActivate(contextWith({ principal: principal('PARENT') }))).toBe(true);
  });

  it('refuses a child reading bills', () => {
    const guard = new CapabilityGuard(reflectorFor('bill:read'));
    expect(() => guard.canActivate(contextWith({ principal: principal('CHILD') }))).toThrow(
      ForbiddenException,
    );
  });

  it('refuses a grandparent reading bills', () => {
    const guard = new CapabilityGuard(reflectorFor('bill:read'));
    expect(() => guard.canActivate(contextWith({ principal: principal('GRANDPARENT') }))).toThrow(
      ForbiddenException,
    );
  });

  it('refuses a child approving a chore, but allows completing one', () => {
    expect(() =>
      new CapabilityGuard(reflectorFor('chore:approve')).canActivate(
        contextWith({ principal: principal('CHILD') }),
      ),
    ).toThrow(ForbiddenException);

    expect(
      new CapabilityGuard(reflectorFor('chore:complete')).canActivate(
        contextWith({ principal: principal('CHILD') }),
      ),
    ).toBe(true);
  });

  it('allows any authenticated role when no capability is declared', () => {
    const guard = new CapabilityGuard(reflectorFor(undefined));
    for (const role of ['PARENT', 'GRANDPARENT', 'CHILD', 'GUEST'] as const) {
      expect(guard.canActivate(contextWith({ principal: principal(role) }))).toBe(true);
    }
  });

  it('refuses when AuthGuard never ran — a missing principal is not an open door', () => {
    const guard = new CapabilityGuard(reflectorFor('bill:read'));
    expect(() => guard.canActivate(contextWith({}))).toThrow(UnauthorizedException);
  });

  it('does not fall open when the capability is declared but the role is the weakest', () => {
    const guard = new CapabilityGuard(reflectorFor('family:manage'));
    expect(() => guard.canActivate(contextWith({ principal: principal('GUEST') }))).toThrow(
      ForbiddenException,
    );
  });
});

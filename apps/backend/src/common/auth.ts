import {
  createParamDecorator,
  ForbiddenException,
  Inject,
  Injectable,
  SetMetadata,
  UnauthorizedException,
  type CanActivate,
  type ExecutionContext,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Request } from 'express';
import { can, type AuthProvider, type Capability } from '@homeos/shared';
import type { FamilyRole } from '@homeos/types';
import { AUTH_PROVIDER } from './providers.module';
import { PrismaService } from './prisma.service';

/**
 * Two guards, in order:
 *
 *   AuthGuard        — who are you? (resolves the credential to a User)
 *   CapabilityGuard  — in *this* family, may you do *this*? (role → capability)
 *
 * They are separate because authentication is global and authorization is
 * per-family: the same person is a PARENT in one household and a GUEST in
 * another, so the role cannot be baked into the session.
 */

export interface RequestPrincipal {
  userId: string;
  email: string;
  displayName: string;
  familyId: string;
  membershipId: string;
  role: FamilyRole;
}

interface AuthenticatedRequest extends Request {
  principal?: RequestPrincipal;
}

const CAPABILITY_KEY = 'homeos:capability';

/** Declares the capability a route requires. Absent ⇒ authenticated-only. */
export const RequireCapability = (capability: Capability) =>
  SetMetadata(CAPABILITY_KEY, capability);

/** Injects the resolved principal into a handler parameter. */
export const CurrentPrincipal = createParamDecorator(
  (_data: unknown, context: ExecutionContext): RequestPrincipal => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    if (!request.principal) {
      // A programming error, not a client error: the guard should have run first.
      throw new Error('CurrentPrincipal used on a route without AuthGuard.');
    }
    return request.principal;
  },
);

const bearerFrom = (request: Request): string | null => {
  const header = request.headers.authorization;
  if (typeof header !== 'string') return null;
  const [scheme, token] = header.split(' ');
  if (scheme?.toLowerCase() !== 'bearer' || !token) return null;
  return token;
};

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(AUTH_PROVIDER) private readonly auth: AuthProvider,
    private readonly prisma: PrismaService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    const credential = bearerFrom(request);
    if (!credential) throw new UnauthorizedException('Missing bearer token.');

    const principal = await this.auth.verify(credential);
    if (!principal) throw new UnauthorizedException('Invalid or expired credential.');

    /**
     * The family is named by the client (`X-Family-Id`), so it is untrusted input:
     * we look up a *membership* joining this user to that family. If none exists,
     * the request is indistinguishable from asking after a family that does not
     * exist — which is exactly what we want an attacker to learn.
     */
    const familyId = request.headers['x-family-id'];
    if (typeof familyId !== 'string' || familyId.length === 0) {
      throw new UnauthorizedException('Missing X-Family-Id header.');
    }

    const user = await this.prisma.user.findUnique({
      where: { externalId: principal.userId },
      select: { id: true },
    });
    if (!user) throw new UnauthorizedException('Unknown user.');

    const membership = await this.prisma.membership.findUnique({
      where: { familyId_userId: { familyId, userId: user.id } },
      select: { id: true, role: true, removedAt: true },
    });
    if (!membership || membership.removedAt !== null) {
      throw new ForbiddenException('Not a member of this family.');
    }

    request.principal = {
      userId: user.id,
      email: principal.email,
      displayName: principal.displayName,
      familyId,
      membershipId: membership.id,
      role: membership.role,
    };

    return true;
  }
}

@Injectable()
export class CapabilityGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<Capability | undefined>(CAPABILITY_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    // No @RequireCapability ⇒ authentication alone is enough.
    if (!required) return true;

    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const principal = request.principal;
    if (!principal) throw new UnauthorizedException();

    if (!can(principal.role, required)) {
      throw new ForbiddenException(`Your role (${principal.role}) cannot ${required}.`);
    }

    return true;
  }
}

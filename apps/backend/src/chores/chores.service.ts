import { Injectable, Logger } from '@nestjs/common';
import { generateOccurrences, rotateAssignee } from '@homeos/shared';
import { HomeOsError, levelForXp, type RecurrenceRule } from '@homeos/types';
import { PrismaService } from '../common/prisma.service';
import type { RequestPrincipal } from '../common/auth';

const MATERIALISE_HORIZON_DAYS = 14;

@Injectable()
export class ChoresService {
  private readonly logger = new Logger(ChoresService.name);

  constructor(private readonly prisma: PrismaService) {}

  /** Every chore instance due today, for the whole family. */
  async today(principal: RequestPrincipal) {
    const start = new Date();
    start.setUTCHours(0, 0, 0, 0);
    const end = new Date(start.getTime() + 86_400_000);

    return this.prisma.choreInstance.findMany({
      where: {
        familyId: principal.familyId,
        dueAt: { gte: start, lt: end },
      },
      orderBy: { dueAt: 'asc' },
      include: { assignedTo: { select: { id: true, nickname: true } } },
    });
  }

  /** A child marks their own chore done. Points are *not* awarded yet. */
  async submit(principal: RequestPrincipal, instanceId: string, photoUrl: string | null) {
    const instance = await this.prisma.choreInstance.findFirst({
      // familyId in the WHERE is the tenant boundary — never trust the id alone.
      where: { id: instanceId, familyId: principal.familyId },
      include: { chore: { select: { requiresApproval: true } } },
    });
    if (!instance) throw new HomeOsError('NOT_FOUND', 'No such chore.');

    if (instance.assignedToMembershipId !== principal.membershipId) {
      throw new HomeOsError('FORBIDDEN', 'That chore is not assigned to you.');
    }
    if (instance.status !== 'PENDING' && instance.status !== 'IN_PROGRESS') {
      throw new HomeOsError('CONFLICT', `This chore is already ${instance.status.toLowerCase()}.`);
    }

    // A chore that needs no sign-off skips SUBMITTED and banks its points now.
    if (!instance.chore.requiresApproval) {
      return this.awardAndApprove(principal, instanceId, instance.points, photoUrl);
    }

    return this.prisma.choreInstance.update({
      where: { id: instanceId },
      data: { status: 'SUBMITTED', submittedAt: new Date(), photoUrl },
    });
  }

  /** A parent approves or rejects. Approval is what moves XP. */
  async review(
    principal: RequestPrincipal,
    instanceId: string,
    approved: boolean,
    note: string | null,
  ) {
    const instance = await this.prisma.choreInstance.findFirst({
      where: { id: instanceId, familyId: principal.familyId },
    });
    if (!instance) throw new HomeOsError('NOT_FOUND', 'No such chore.');
    if (instance.status !== 'SUBMITTED') {
      throw new HomeOsError('CONFLICT', 'Only a submitted chore can be reviewed.');
    }
    if (instance.assignedToMembershipId === principal.membershipId) {
      throw new HomeOsError('FORBIDDEN', 'You cannot approve your own chore.');
    }

    if (!approved) {
      return this.prisma.choreInstance.update({
        where: { id: instanceId },
        data: {
          status: 'REJECTED',
          reviewedAt: new Date(),
          reviewedByMembershipId: principal.membershipId,
          reviewNote: note,
        },
      });
    }

    return this.awardAndApprove(principal, instanceId, instance.points, instance.photoUrl, note);
  }

  /**
   * Approve, write the XP ledger row, and refresh the cached counters — in one
   * transaction. A crash between the ledger write and the cache update would
   * otherwise leave a member's `xp` permanently short of their entries.
   */
  private async awardAndApprove(
    principal: RequestPrincipal,
    instanceId: string,
    points: number,
    photoUrl: string | null,
    note: string | null = null,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const instance = await tx.choreInstance.update({
        where: { id: instanceId },
        data: {
          status: 'APPROVED',
          submittedAt: new Date(),
          reviewedAt: new Date(),
          reviewedByMembershipId: principal.membershipId,
          reviewNote: note,
          photoUrl,
        },
      });

      const membershipId = instance.assignedToMembershipId;
      if (!membershipId) return instance;

      await tx.xpEntry.create({
        data: {
          familyId: principal.familyId,
          membershipId,
          delta: points,
          reason: `Completed "${instance.title}"`,
          sourceId: instance.id,
        },
      });

      const { _sum } = await tx.xpEntry.aggregate({
        where: { membershipId },
        _sum: { delta: true },
      });
      const xp = Math.max(0, _sum.delta ?? 0);

      await tx.membership.update({
        where: { id: membershipId },
        data: { xp, level: levelForXp(xp), lastActiveOn: new Date() },
      });

      await tx.activityEntry.create({
        data: {
          familyId: principal.familyId,
          actorMembershipId: principal.membershipId,
          verb: 'APPROVED',
          subjectType: 'ChoreInstance',
          subjectId: instance.id,
          summary: `${principal.displayName} approved "${instance.title}"`,
        },
      });

      return instance;
    });
  }

  /**
   * Materialise the next fortnight of instances for every active chore.
   *
   * Idempotent by construction: `generateOccurrences` is a pure function of the
   * rule and the window, and `ChoreInstance` is uniquely indexed on
   * `(choreId, dueAt)`. Running this twice — or replaying it after a crash —
   * creates nothing new. Intended to be driven by a nightly cron.
   */
  async materialise(familyId: string): Promise<number> {
    const chores = await this.prisma.chore.findMany({
      where: { familyId, archivedAt: null },
      include: {
        recurrence: true,
        assignees: { orderBy: { position: 'asc' }, select: { membershipId: true } },
      },
    });

    const windowStart = new Date();
    const windowEnd = new Date(windowStart.getTime() + MATERIALISE_HORIZON_DAYS * 86_400_000);
    let created = 0;

    for (const chore of chores) {
      const rule: RecurrenceRule = {
        frequency: chore.recurrence.frequency,
        daysOfWeek: chore.recurrence.daysOfWeek,
        dayOfMonth: chore.recurrence.dayOfMonth,
        intervalDays: chore.recurrence.intervalDays,
        timeOfDay: chore.recurrence.timeOfDay,
        until: chore.recurrence.until?.toISOString() ?? null,
      };

      const pool = chore.assignees.map((assignee) => assignee.membershipId);
      const occurrences = generateOccurrences({
        rule,
        anchor: chore.createdAt,
        windowStart,
        windowEnd,
      });

      const rows = occurrences.map((occurrence, index) => ({
        choreId: chore.id,
        familyId,
        title: chore.title,
        points: chore.points,
        assignedToMembershipId:
          chore.strategy === 'ROTATING' ? rotateAssignee(pool, index) : (pool[0] ?? null),
        dueAt: new Date(occurrence),
      }));

      // `skipDuplicates` leans on the unique index over (choreId, dueAt). An
      // instance a child already completed is left untouched — re-running the
      // scheduler must never reset progress — and the count is the true insert
      // count rather than something inferred from timestamps.
      const { count } = await this.prisma.choreInstance.createMany({
        data: rows,
        skipDuplicates: true,
      });
      created += count;
    }

    this.logger.log(`Materialised ${created} chore instance(s) for family ${familyId}.`);
    return created;
  }
}

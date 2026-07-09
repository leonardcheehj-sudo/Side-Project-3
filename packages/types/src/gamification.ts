import { z } from 'zod';
import { achievementTierSchema } from './enums';
import { familyIdSchema, isoDateTimeSchema, membershipIdSchema } from './primitives';

/**
 * XP → level curve.
 *
 * Level N begins at `25 * N * (N - 1)` XP, i.e. each level costs 50 XP more than
 * the last: L1 @ 0, L2 @ 50, L3 @ 150, L4 @ 300, L5 @ 500 …
 * Quadratic rather than exponential — a child should reach level 10 in a term,
 * not a decade.
 */
export const xpThresholdForLevel = (level: number): number => {
  const n = Math.max(1, Math.floor(level));
  return 25 * n * (n - 1);
};

export const levelForXp = (xp: number): number => {
  if (xp <= 0) return 1;
  // Invert 25n(n-1) <= xp  →  n = floor((1 + sqrt(1 + 4*xp/25)) / 2)
  return Math.max(1, Math.floor((1 + Math.sqrt(1 + (4 * xp) / 25)) / 2));
};

/** Progress through the current level, in [0, 1]. */
export const levelProgress = (xp: number): number => {
  const level = levelForXp(xp);
  const floor = xpThresholdForLevel(level);
  const ceiling = xpThresholdForLevel(level + 1);
  if (ceiling <= floor) return 1;
  return Math.min(1, Math.max(0, (xp - floor) / (ceiling - floor)));
};

/** Append-only ledger. `Membership.xp` is a cached fold over these rows. */
export const xpEntrySchema = z.object({
  id: z.string().min(1),
  familyId: familyIdSchema,
  membershipId: membershipIdSchema,
  /** May be negative — a rejected chore claws back its award. */
  delta: z.number().int(),
  reason: z.string().min(1).max(200),
  /** The chore instance / achievement that produced this entry. */
  sourceId: z.string().nullable(),
  createdAt: isoDateTimeSchema,
});
export type XpEntry = z.infer<typeof xpEntrySchema>;

export const achievementSchema = z.object({
  /** Stable slug, e.g. "streak-7". Seeded, not user-created. */
  key: z.string().min(1).max(60),
  name: z.string().min(1).max(80),
  description: z.string().min(1).max(240),
  tier: achievementTierSchema,
  /** Lucide icon name. */
  icon: z.string().min(1).max(40),
  xpReward: z.number().int().nonnegative(),
});
export type Achievement = z.infer<typeof achievementSchema>;

export const unlockedAchievementSchema = z.object({
  id: z.string().min(1),
  membershipId: membershipIdSchema,
  achievementKey: z.string().min(1),
  unlockedAt: isoDateTimeSchema,
});
export type UnlockedAchievement = z.infer<typeof unlockedAchievementSchema>;

export const leaderboardEntrySchema = z.object({
  membershipId: membershipIdSchema,
  displayName: z.string(),
  avatarUrl: z.url().nullable(),
  xp: z.number().int().nonnegative(),
  level: z.number().int().positive(),
  choresCompleted: z.number().int().nonnegative(),
  currentStreakDays: z.number().int().nonnegative(),
  rank: z.number().int().positive(),
});
export type LeaderboardEntry = z.infer<typeof leaderboardEntrySchema>;

// ── Analytics ───────────────────────────────────────────────────────────────

export const memberContributionSchema = z.object({
  membershipId: membershipIdSchema,
  displayName: z.string(),
  choresCompleted: z.number().int().nonnegative(),
  minutesContributed: z.number().int().nonnegative(),
  /** completed / assigned, in [0, 1]. */
  completionRate: z.number().min(0).max(1),
  /** Share of the household's total completed work, in [0, 1]. */
  contributionShare: z.number().min(0).max(1),
  /** Days with ≥1 completion ÷ days in the window, in [0, 1]. */
  consistency: z.number().min(0).max(1),
});
export type MemberContribution = z.infer<typeof memberContributionSchema>;

export const familyAnalyticsSchema = z.object({
  familyId: familyIdSchema,
  windowStart: isoDateTimeSchema,
  windowEnd: isoDateTimeSchema,
  choresAssigned: z.number().int().nonnegative(),
  choresCompleted: z.number().int().nonnegative(),
  completionRate: z.number().min(0).max(1),
  totalMinutesContributed: z.number().int().nonnegative(),
  familyStreakDays: z.number().int().nonnegative(),
  byMember: z.array(memberContributionSchema),
});
export type FamilyAnalytics = z.infer<typeof familyAnalyticsSchema>;

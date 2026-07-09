import { z } from 'zod';

/**
 * Stable, machine-readable error codes. Clients branch on `code`, never on the
 * human-facing `message`, which is free to change.
 */
export const apiErrorCodeSchema = z.enum([
  'BAD_REQUEST',
  'UNAUTHENTICATED',
  'FORBIDDEN',
  'NOT_FOUND',
  'CONFLICT',
  'VALIDATION_FAILED',
  'RATE_LIMITED',
  'PLAN_LIMIT_REACHED',
  'PROVIDER_UNAVAILABLE',
  'INTERNAL',
]);
export type ApiErrorCode = z.infer<typeof apiErrorCodeSchema>;

export const apiErrorSchema = z.object({
  code: apiErrorCodeSchema,
  message: z.string(),
  /** Field-level messages, keyed by dotted path. */
  fieldErrors: z.record(z.string(), z.array(z.string())).optional(),
  /** Correlates a client report with a server log line. */
  requestId: z.string().optional(),
});
export type ApiError = z.infer<typeof apiErrorSchema>;

export class HomeOsError extends Error {
  constructor(
    readonly code: ApiErrorCode,
    message: string,
    readonly fieldErrors?: Record<string, string[]>,
  ) {
    super(message);
    this.name = 'HomeOsError';
  }
}

/** Cursor pagination. Offsets drift under concurrent inserts; cursors do not. */
export const pageQuerySchema = z.object({
  cursor: z.string().nullable().default(null),
  limit: z.number().int().min(1).max(100).default(25),
});
export type PageQuery = z.infer<typeof pageQuerySchema>;

export interface Page<T> {
  items: T[];
  /** Pass back as `cursor` to fetch the next page. Null when exhausted. */
  nextCursor: string | null;
  hasMore: boolean;
}

export const pageSchema = <T extends z.ZodType>(item: T) =>
  z.object({
    items: z.array(item),
    nextCursor: z.string().nullable(),
    hasMore: z.boolean(),
  });

/** Discriminated result, for call sites that must not throw. */
export type Result<T, E = HomeOsError> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

export const ok = <T>(value: T): Result<T, never> => ({ ok: true, value });
export const err = <E>(error: E): Result<never, E> => ({ ok: false, error });

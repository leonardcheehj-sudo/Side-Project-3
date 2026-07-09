import { Check, Flame } from 'lucide-react';
import { cn, DotCluster } from '@homeos/ui';

/**
 * The hero's product shot.
 *
 * Rendered in DOM rather than shipped as a PNG: it stays sharp on every DPI,
 * costs no image bytes, respects dark mode for free, and — unlike a screenshot —
 * cannot go stale the moment the real dashboard changes.
 */

const TASKS = [
  { title: 'Take out the bins', who: 'Johnny', points: 10, done: true },
  { title: 'Wash the dishes', who: 'Johnny', points: 15, done: true },
  { title: 'Water the plants', who: 'Ava', points: 10, done: false },
  { title: 'Cook dinner', who: 'Dad', points: 35, done: false },
] as const;

const MEMBERS = [
  { name: 'Mum', tone: 'bg-lilac' },
  { name: 'Dad', tone: 'bg-accent' },
  { name: 'Johnny', tone: 'bg-border-strong' },
  { name: 'Ava', tone: 'bg-surface-inverse' },
] as const;

export const ProductMockup = ({ className }: { className?: string }) => (
  <div
    className={cn(
      'rounded-card-lg border-border bg-surface-raised shadow-lift overflow-hidden border',
      className,
    )}
    role="img"
    aria-label="The HomeOS dashboard, showing today's chores, the family's weekly streak, and upcoming bills."
  >
    {/* Window chrome */}
    <div className="border-border flex items-center gap-3 border-b px-5 py-4">
      <DotCluster className="scale-75" />
      <div className="rounded-pill bg-surface-sunken text-ink-subtle mx-auto hidden px-4 py-1 text-xs sm:block">
        the-chee-household.homeos.app
      </div>
    </div>

    <div className="grid gap-4 p-5 sm:grid-cols-5 sm:p-6">
      {/* Today's chores */}
      <div className="rounded-card bg-surface-sunken p-5 sm:col-span-3">
        <div className="mb-4 flex items-baseline justify-between">
          <p className="text-ink text-sm font-medium">Today</p>
          <p className="tabular text-ink-muted text-xs">2 of 4 done</p>
        </div>

        <ul className="space-y-2">
          {TASKS.map((task) => (
            <li
              key={task.title}
              className="bg-surface flex items-center gap-3 rounded-xl px-3.5 py-3"
            >
              <span
                className={cn(
                  'flex size-5 shrink-0 items-center justify-center rounded-md border',
                  task.done
                    ? 'border-accent bg-accent text-accent-foreground'
                    : 'border-border-strong',
                )}
                aria-hidden="true"
              >
                {task.done ? <Check className="size-3.5" strokeWidth={3} /> : null}
              </span>

              <span
                className={cn(
                  'flex-1 truncate text-sm',
                  task.done ? 'text-ink-subtle line-through' : 'text-ink',
                )}
              >
                {task.title}
              </span>

              <span className="text-ink-muted hidden text-xs sm:inline">{task.who}</span>
              <span className="tabular rounded-pill bg-surface-sunken text-ink-muted px-2 py-0.5 text-xs">
                +{task.points}
              </span>
            </li>
          ))}
        </ul>
      </div>

      {/* Right rail */}
      <div className="flex flex-col gap-4 sm:col-span-2">
        <div className="rounded-card bg-accent text-accent-foreground p-5">
          <div className="flex items-center gap-2">
            <Flame className="size-4" aria-hidden="true" />
            <p className="text-xs font-medium">Family streak</p>
          </div>
          <p className="tabular mt-3 text-4xl font-bold tracking-[-0.03em]">11</p>
          <p className="mt-1 text-xs opacity-80">days in a row</p>
        </div>

        <div className="rounded-card bg-surface-sunken p-5">
          <p className="text-ink text-xs font-medium">This week</p>
          <div className="mt-3 space-y-2.5">
            {MEMBERS.map((member) => (
              <div key={member.name} className="flex items-center gap-2.5">
                <span
                  className={cn('rounded-pill size-6 shrink-0', member.tone)}
                  aria-hidden="true"
                />
                <span className="text-ink-muted flex-1 text-xs">{member.name}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-card bg-lilac text-lilac-foreground p-5">
          <p className="text-xs font-medium">Next bill</p>
          <p className="tabular mt-2 text-2xl font-bold tracking-[-0.03em]">$142.50</p>
          <p className="mt-1 text-xs opacity-70">Electricity · in 6 days</p>
        </div>
      </div>
    </div>
  </div>
);

import { CalendarDays, MapPin, RotateCcw, Users } from 'lucide-react';
import {
  Card,
  CardBody,
  CardTitle,
  Container,
  DisplayHeading,
  Eyebrow,
  Reveal,
  Section,
  Stagger,
  StaggerItem,
} from '@homeos/ui';

const STEPS = [
  {
    icon: Users,
    title: 'Assign',
    body: 'To one person, a few, or the whole family. Rotating chores cycle automatically.',
  },
  {
    icon: RotateCcw,
    title: 'Repeat',
    body: 'Daily, weekly, monthly, or every third Tuesday. Set it once.',
  },
  {
    icon: CalendarDays,
    title: 'Complete',
    body: 'One tap. Optional photo proof. Parents approve, points land.',
  },
] as const;

const CALENDAR_FACTS = [
  { icon: Users, label: 'Who' },
  { icon: CalendarDays, label: 'When' },
  { icon: MapPin, label: 'Where' },
] as const;

export const ChoresSection = () => (
  <Section className="bg-surface-sunken">
    <Container>
      <Reveal>
        <Eyebrow>Chores</Eyebrow>
        <DisplayHeading className="mt-4" lead="Task management" trail="one click, done" />
      </Reveal>

      <Stagger className="mt-16 grid gap-6 md:grid-cols-3">
        {STEPS.map((step) => {
          const Icon = step.icon;
          return (
            <StaggerItem key={step.title}>
              <Card size="lg" interactive className="h-full">
                <span
                  className="rounded-pill bg-surface-sunken text-ink inline-flex size-12 items-center justify-center"
                  aria-hidden="true"
                >
                  <Icon className="size-5" />
                </span>
                <CardTitle className="mt-8">{step.title}</CardTitle>
                <CardBody className="mt-3">{step.body}</CardBody>
              </Card>
            </StaggerItem>
          );
        })}
      </Stagger>
    </Container>
  </Section>
);

export const CalendarSection = () => (
  <Section className="bg-surface">
    <Container>
      <div className="grid items-center gap-12 lg:grid-cols-2 lg:gap-20">
        <Reveal>
          <Eyebrow>Calendar</Eyebrow>
          <DisplayHeading className="mt-4" lead="Shared calendar" trail="everyone knows" />
          <p className="text-ink-muted mt-6 max-w-md text-pretty text-lg">
            Drag and drop. Daily, weekly, monthly. Swim meets, parent–teacher nights, car servicing
            — visible to whoever needs to see them, and nobody else.
          </p>

          <ul className="mt-10 flex flex-wrap gap-3">
            {CALENDAR_FACTS.map((fact) => {
              const Icon = fact.icon;
              return (
                <li
                  key={fact.label}
                  className="rounded-pill border-border text-ink inline-flex items-center gap-2 border px-4 py-2 text-sm"
                >
                  <Icon className="text-ink-muted size-4" aria-hidden="true" />
                  {fact.label}
                </li>
              );
            })}
          </ul>
        </Reveal>

        <Reveal delay={0.1} distance={40}>
          <CalendarPreview />
        </Reveal>
      </div>
    </Container>
  </Section>
);

const WEEK = ['M', 'T', 'W', 'T', 'F', 'S', 'S'] as const;

/** Events keyed by weekday index, so the preview stays legible at any width. */
const EVENTS: Record<number, ReadonlyArray<{ title: string; tone: string }>> = {
  1: [{ title: 'Laundry', tone: 'bg-lilac text-lilac-foreground' }],
  3: [{ title: 'Parent–teacher', tone: 'bg-ink text-ink-inverse' }],
  4: [{ title: 'Recycling', tone: 'bg-surface-sunken text-ink' }],
  5: [{ title: 'Swim meet', tone: 'bg-accent text-accent-foreground' }],
  6: [
    { title: 'Vacuum', tone: 'bg-surface-sunken text-ink' },
    { title: 'Family dinner', tone: 'bg-lilac text-lilac-foreground' },
  ],
};

const CalendarPreview = () => (
  <div className="rounded-card-lg border-border bg-surface-raised shadow-card border p-6">
    <div className="mb-6 flex items-baseline justify-between">
      <p className="text-ink text-sm font-medium">This week</p>
      <p className="text-ink-muted text-xs">March 2026</p>
    </div>

    <div className="grid grid-cols-7 gap-1.5">
      {WEEK.map((day, index) => (
        <div key={`${day}-${index}`} className="flex flex-col gap-1.5">
          <p className="text-ink-subtle pb-1 text-center text-[0.625rem] font-medium uppercase tracking-wider">
            {day}
          </p>
          <div className="tabular bg-surface-sunken text-ink-muted rounded-lg py-2 text-center text-xs">
            {index + 9}
          </div>
          {(EVENTS[index] ?? []).map((event) => (
            <div
              key={event.title}
              className={`truncate rounded-lg px-2 py-2 text-[0.625rem] leading-tight ${event.tone}`}
              title={event.title}
            >
              {event.title}
            </div>
          ))}
        </div>
      ))}
    </div>
  </div>
);

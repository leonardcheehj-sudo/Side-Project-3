import { Check, Minus } from 'lucide-react';
import Link from 'next/link';
import { planLimits, type Plan } from '@homeos/types';
import {
  Button,
  Card,
  cn,
  Container,
  DisplayHeading,
  Eyebrow,
  Reveal,
  Section,
  Stagger,
  StaggerItem,
} from '@homeos/ui';

/**
 * The feature table is generated from `planLimits` in @homeos/types — the same
 * constant the API enforces. A plan cannot advertise a limit here that the
 * backend does not actually apply.
 */
const TIERS: ReadonlyArray<{
  plan: Plan;
  name: string;
  price: string;
  cadence: string;
  pitch: string;
  featured: boolean;
}> = [
  {
    plan: 'FREE',
    name: 'Free',
    price: '$0',
    cadence: 'forever',
    pitch: 'For a small household finding its rhythm.',
    featured: false,
  },
  {
    plan: 'PRO',
    name: 'Pro',
    price: '$6',
    cadence: 'per month',
    pitch: 'Bills, AI suggestions and a year of history.',
    featured: true,
  },
  {
    plan: 'FAMILY_PLUS',
    name: 'Family+',
    price: '$12',
    cadence: 'per month',
    pitch: 'Extended families, carers and everyone in between.',
    featured: false,
  },
];

const formatLimit = (value: number): string => (value >= 1000 ? 'Unlimited' : String(value));

const rowsFor = (plan: Plan) => {
  const limits = planLimits[plan];
  return [
    { label: 'Members', value: formatLimit(limits.maxMembers) },
    { label: 'Active chores', value: formatLimit(limits.maxActiveChores) },
    { label: 'Bill tracking', value: limits.billTracking },
    { label: 'AI suggestions', value: limits.aiSuggestions },
    {
      label: 'Analytics history',
      value:
        limits.analyticsHistoryDays >= 3650 ? 'Forever' : `${limits.analyticsHistoryDays} days`,
    },
    { label: 'Priority support', value: limits.prioritySupport },
  ] as const;
};

export const PricingSection = () => (
  <Section id="pricing" className="bg-surface">
    <Container>
      <Reveal className="text-center">
        <Eyebrow>Pricing</Eyebrow>
        <DisplayHeading className="mt-4" lead="Start free." trail="Upgrade when it earns it." />
      </Reveal>

      <Stagger className="mt-16 grid gap-6 lg:grid-cols-3">
        {TIERS.map((tier) => (
          <StaggerItem key={tier.plan}>
            <Card
              tone={tier.featured ? 'inverse' : 'plain'}
              size="lg"
              interactive
              className={cn('flex h-full flex-col', tier.featured && 'lg:-my-4 lg:py-16')}
            >
              {tier.featured ? (
                <span className="rounded-pill bg-accent text-accent-foreground absolute right-6 top-6 px-3 py-1 text-xs font-medium">
                  Most popular
                </span>
              ) : null}

              <p className="text-sm font-medium">{tier.name}</p>

              <p className="mt-6 flex items-baseline gap-2">
                <span className="tabular text-display-sm">{tier.price}</span>
                <span className={cn('text-sm', tier.featured ? 'opacity-60' : 'text-ink-muted')}>
                  {tier.cadence}
                </span>
              </p>

              <p className={cn('mt-4 text-sm', tier.featured ? 'opacity-70' : 'text-ink-muted')}>
                {tier.pitch}
              </p>

              <ul className="mt-10 flex-1 space-y-4">
                {rowsFor(tier.plan).map((row) => (
                  <li key={row.label} className="flex items-center justify-between gap-4 text-sm">
                    <span className={tier.featured ? 'opacity-70' : 'text-ink-muted'}>
                      {row.label}
                    </span>

                    {typeof row.value === 'boolean' ? (
                      row.value ? (
                        <Check className="text-accent size-4" aria-label="Included" />
                      ) : (
                        <Minus
                          className={cn('size-4', tier.featured ? 'opacity-30' : 'text-ink-subtle')}
                          aria-label="Not included"
                        />
                      )
                    ) : (
                      <span className="tabular font-medium">{row.value}</span>
                    )}
                  </li>
                ))}
              </ul>

              <Button
                asChild
                size="lg"
                variant={tier.featured ? 'accent' : 'outline'}
                className="mt-10 w-full"
              >
                <Link href={`/sign-up?plan=${tier.plan.toLowerCase()}`}>
                  {tier.plan === 'FREE' ? 'Get started' : `Choose ${tier.name}`}
                </Link>
              </Button>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
    </Container>
  </Section>
);

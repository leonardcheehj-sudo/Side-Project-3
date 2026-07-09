import { Lock } from 'lucide-react';
import { Card, Container, Eyebrow, Reveal, Section } from '@homeos/ui';

/** Categories mirror `BillCategory` in @homeos/types — the marketing copy and the
 *  schema should never disagree about what HomeOS can track. */
const CATEGORIES = [
  'Electricity',
  'Gas',
  'Water',
  'Internet',
  'Phone',
  'Mortgage',
  'Rent',
  'Insurance',
  'Netflix',
  'Spotify',
  'School fees',
  'Tuition',
  'Medical',
  'Subscriptions',
] as const;

export const BillsSection = () => (
  <Section className="bg-surface-sunken">
    <Container>
      <Card tone="inverse" className="rounded-card-lg p-8 sm:p-16">
        <Reveal>
          <div className="flex items-center gap-2">
            <Lock className="size-3.5 opacity-60" aria-hidden="true" />
            <Eyebrow className="text-current opacity-60">Parents only</Eyebrow>
          </div>

          <h2 className="text-display-sm sm:text-display-md mt-6 text-balance">
            Bills
            <br />
            <span className="opacity-40">without the shoebox</span>
          </h2>

          <p className="mt-6 max-w-lg text-pretty text-lg opacity-70">
            Every recurring cost in one ledger, with reminders that land before the due date rather
            than after it. Children never see a cent of it.
          </p>
        </Reveal>

        <Reveal delay={0.15}>
          <ul className="mt-12 flex flex-wrap gap-2.5">
            {CATEGORIES.map((category) => (
              <li
                key={category}
                className="rounded-pill border-current/15 border px-4 py-2 text-sm opacity-80"
              >
                {category}
              </li>
            ))}
          </ul>
        </Reveal>

        <Reveal delay={0.25}>
          <dl className="border-current/10 mt-16 grid gap-8 border-t pt-10 sm:grid-cols-3">
            {[
              { value: '3 days', label: 'Default reminder lead time' },
              { value: 'Integer cents', label: 'No floating-point money, ever' },
              { value: 'Audit logged', label: 'Every payment, who and when' },
            ].map((stat) => (
              <div key={stat.label}>
                <dt className="sr-only">{stat.label}</dt>
                <dd>
                  <p className="tabular text-2xl font-semibold tracking-[-0.02em]">{stat.value}</p>
                  <p className="mt-2 text-sm opacity-60">{stat.label}</p>
                </dd>
              </div>
            ))}
          </dl>
        </Reveal>
      </Card>
    </Container>
  </Section>
);

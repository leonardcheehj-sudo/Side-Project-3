import {
  Card,
  CardBody,
  CardTitle,
  Container,
  DisplayHeading,
  DotCluster,
  Eyebrow,
  Reveal,
  Section,
  Stagger,
  StaggerItem,
} from '@homeos/ui';

const PANELS = [
  {
    label: 'Everything, at a glance',
    title: 'One dashboard for the whole household',
    body: "Today's chores, upcoming bills, the shopping list, the family calendar, quick notes, announcements. No hunting across five apps.",
    tone: 'sunken' as const,
  },
  {
    label: 'Built for how families actually work',
    title: 'Parents see everything. Kids see what matters.',
    body: 'Bills, subscriptions and analytics stay with the parents. Children get their chores, their points and their calendar — nothing they have to scroll past.',
    tone: 'inverse' as const,
  },
];

export const DashboardSection = () => (
  <Section id="features" className="bg-surface">
    <Container>
      <Reveal>
        <Eyebrow>Dashboard</Eyebrow>
        <DisplayHeading className="mt-4" lead="Family dashboard" trail="everything in one place" />
      </Reveal>

      <Stagger className="mt-16 grid gap-6 lg:grid-cols-2">
        {PANELS.map((panel) => (
          <StaggerItem key={panel.title}>
            <Card tone={panel.tone} size="lg" interactive className="h-full">
              <div className="flex items-start justify-between gap-6">
                <p
                  className={
                    panel.tone === 'inverse' ? 'text-sm opacity-70' : 'text-ink-muted text-sm'
                  }
                >
                  {panel.label}
                </p>
                {panel.tone === 'sunken' ? <DotCluster /> : null}
              </div>

              <CardTitle className="mt-8 max-w-md">{panel.title}</CardTitle>
              <CardBody
                className={
                  panel.tone === 'inverse'
                    ? 'mt-4 max-w-md text-current opacity-70'
                    : 'mt-4 max-w-md'
                }
              >
                {panel.body}
              </CardBody>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
    </Container>
  </Section>
);

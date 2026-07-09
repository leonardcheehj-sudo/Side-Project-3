/**
 * Seed — a believable household, not lorem ipsum.
 *
 * Idempotent: every write is an upsert keyed on a stable natural key, so
 * `pnpm db:seed` can run against a warm database without duplicating anything.
 */
import { PrismaClient, type Prisma } from '@prisma/client';

const prisma = new PrismaClient();

const ACHIEVEMENTS: Prisma.AchievementCreateInput[] = [
  {
    key: 'first-chore',
    name: 'First Steps',
    description: 'Complete your very first chore.',
    tier: 'BRONZE',
    icon: 'Sparkles',
    xpReward: 25,
  },
  {
    key: 'streak-7',
    name: 'Week Warrior',
    description: 'Complete at least one chore every day for a week.',
    tier: 'SILVER',
    icon: 'Flame',
    xpReward: 100,
  },
  {
    key: 'streak-30',
    name: 'Unstoppable',
    description: 'Hold a 30-day streak.',
    tier: 'GOLD',
    icon: 'Zap',
    xpReward: 500,
  },
  {
    key: 'chores-50',
    name: 'Half Century',
    description: 'Complete 50 chores.',
    tier: 'SILVER',
    icon: 'Trophy',
    xpReward: 200,
  },
  {
    key: 'chores-250',
    name: 'Household Hero',
    description: 'Complete 250 chores.',
    tier: 'PLATINUM',
    icon: 'Crown',
    xpReward: 1000,
  },
  {
    key: 'early-bird',
    name: 'Early Bird',
    description: 'Finish a chore before 8am.',
    tier: 'BRONZE',
    icon: 'Sunrise',
    xpReward: 50,
  },
  {
    key: 'clean-sweep',
    name: 'Clean Sweep',
    description: 'Finish every chore assigned to you in a week.',
    tier: 'GOLD',
    icon: 'CheckCheck',
    xpReward: 300,
  },
  {
    key: 'team-player',
    name: 'Team Player',
    description: 'Help with a chore assigned to someone else.',
    tier: 'BRONZE',
    icon: 'Users',
    xpReward: 40,
  },
];

/** Days from `today`, at a fixed hour, in UTC. */
const daysFromNow = (days: number, hour = 9): Date => {
  const date = new Date();
  date.setUTCHours(hour, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

const dateOnly = (days: number): Date => {
  const date = new Date();
  date.setUTCHours(0, 0, 0, 0);
  date.setUTCDate(date.getUTCDate() + days);
  return date;
};

async function main(): Promise<void> {
  console.info('Seeding HomeOS…');

  for (const achievement of ACHIEVEMENTS) {
    await prisma.achievement.upsert({
      where: { key: achievement.key },
      update: achievement,
      create: achievement,
    });
  }
  console.info(`  ✓ ${ACHIEVEMENTS.length} achievements`);

  const family = await prisma.family.upsert({
    where: { joinCode: 'SWIFT-OTTER-42' },
    update: {},
    create: {
      name: 'The Chee Household',
      joinCode: 'SWIFT-OTTER-42',
      timeZone: 'Asia/Singapore',
      currency: 'SGD',
      plan: 'PRO',
      subscription: { create: { plan: 'PRO', status: 'ACTIVE' } },
    },
  });
  console.info(`  ✓ family ${family.name} (${family.joinCode})`);

  const people = [
    {
      externalId: 'local_dad',
      email: 'dad@homeos.dev',
      displayName: 'Leonard',
      nickname: 'Dad',
      role: 'PARENT' as const,
      xp: 1240,
    },
    {
      externalId: 'local_mum',
      email: 'mum@homeos.dev',
      displayName: 'Mei',
      nickname: 'Mum',
      role: 'PARENT' as const,
      xp: 1680,
    },
    {
      externalId: 'local_kid1',
      email: 'johnny@homeos.dev',
      displayName: 'Johnny',
      nickname: 'Johnny',
      role: 'CHILD' as const,
      xp: 520,
    },
    {
      externalId: 'local_kid2',
      email: 'ava@homeos.dev',
      displayName: 'Ava',
      nickname: 'Ava',
      role: 'CHILD' as const,
      xp: 310,
    },
    {
      externalId: 'local_gran',
      email: 'gran@homeos.dev',
      displayName: 'Grace',
      nickname: 'Gran',
      role: 'GRANDPARENT' as const,
      xp: 90,
    },
  ];

  const memberships: Record<string, string> = {};
  for (const person of people) {
    const user = await prisma.user.upsert({
      where: { externalId: person.externalId },
      update: {},
      create: {
        externalId: person.externalId,
        email: person.email,
        displayName: person.displayName,
        timeZone: 'Asia/Singapore',
      },
    });

    // levelForXp(xp) — kept inline so the seed has no cross-package import.
    const level = Math.max(1, Math.floor((1 + Math.sqrt(1 + (4 * person.xp) / 25)) / 2));

    const membership = await prisma.membership.upsert({
      where: { familyId_userId: { familyId: family.id, userId: user.id } },
      update: { role: person.role, nickname: person.nickname },
      create: {
        familyId: family.id,
        userId: user.id,
        role: person.role,
        nickname: person.nickname,
        xp: person.xp,
        level,
        currentStreakDays: person.role === 'CHILD' ? 4 : 11,
        longestStreakDays: person.role === 'CHILD' ? 9 : 23,
        notificationPrefs: { create: { morningDigestAt: '07:30', eveningDigestAt: '20:00' } },
      },
    });
    memberships[person.nickname] = membership.id;
  }
  console.info(`  ✓ ${people.length} members`);

  const dad = memberships['Dad'];
  const mum = memberships['Mum'];
  const johnny = memberships['Johnny'];
  const ava = memberships['Ava'];
  if (!dad || !mum || !johnny || !ava) throw new Error('Seed invariant broken: missing membership');

  const chores = [
    {
      title: 'Take out the bins',
      area: 'Kitchen',
      points: 10,
      minutes: 5,
      assignee: johnny,
      freq: 'WEEKLY' as const,
      days: [2],
    },
    {
      title: 'Vacuum the living room',
      area: 'Living room',
      points: 20,
      minutes: 25,
      assignee: ava,
      freq: 'WEEKLY' as const,
      days: [6],
    },
    {
      title: 'Wash the dishes',
      area: 'Kitchen',
      points: 15,
      minutes: 15,
      assignee: johnny,
      freq: 'DAILY' as const,
      days: [],
    },
    {
      title: 'Feed the dog',
      area: 'Kitchen',
      points: 5,
      minutes: 5,
      assignee: ava,
      freq: 'DAILY' as const,
      days: [],
    },
    {
      title: 'Clean the bathroom',
      area: 'Bathroom',
      points: 30,
      minutes: 30,
      assignee: mum,
      freq: 'WEEKLY' as const,
      days: [0],
    },
    {
      title: 'Water the plants',
      area: 'Balcony',
      points: 10,
      minutes: 10,
      assignee: ava,
      freq: 'WEEKLY' as const,
      days: [3, 6],
    },
    {
      title: 'Laundry',
      area: 'Utility',
      points: 25,
      minutes: 40,
      assignee: mum,
      freq: 'WEEKLY' as const,
      days: [1, 5],
    },
    {
      title: 'Cook dinner',
      area: 'Kitchen',
      points: 35,
      minutes: 60,
      assignee: dad,
      freq: 'DAILY' as const,
      days: [],
    },
    {
      title: 'Take the recycling out',
      area: 'Kitchen',
      points: 10,
      minutes: 10,
      assignee: johnny,
      freq: 'WEEKLY' as const,
      days: [4],
    },
  ];

  for (const chore of chores) {
    const existing = await prisma.chore.findFirst({
      where: { familyId: family.id, title: chore.title },
    });
    if (existing) continue;

    const created = await prisma.chore.create({
      data: {
        familyId: family.id,
        title: chore.title,
        area: chore.area,
        points: chore.points,
        estimatedMinutes: chore.minutes,
        strategy: 'SINGLE',
        requiresApproval: true,
        createdByMembershipId: dad,
        recurrence: {
          create: { frequency: chore.freq, daysOfWeek: chore.days, timeOfDay: '18:00' },
        },
        assignees: { create: [{ membershipId: chore.assignee, position: 0 }] },
      },
    });

    // A few materialised instances so the dashboard has something to render.
    await prisma.choreInstance.createMany({
      data: [
        {
          choreId: created.id,
          familyId: family.id,
          title: chore.title,
          points: chore.points,
          assignedToMembershipId: chore.assignee,
          status: 'APPROVED',
          dueAt: daysFromNow(-2, 18),
          submittedAt: daysFromNow(-2, 19),
          reviewedAt: daysFromNow(-2, 20),
          reviewedByMembershipId: dad,
        },
        {
          choreId: created.id,
          familyId: family.id,
          title: chore.title,
          points: chore.points,
          assignedToMembershipId: chore.assignee,
          status: 'PENDING',
          dueAt: daysFromNow(0, 18),
        },
        {
          choreId: created.id,
          familyId: family.id,
          title: chore.title,
          points: chore.points,
          assignedToMembershipId: chore.assignee,
          status: 'PENDING',
          dueAt: daysFromNow(3, 18),
        },
      ],
      skipDuplicates: true,
    });
  }
  console.info(`  ✓ ${chores.length} chores + instances`);

  const bills: Array<{
    name: string;
    category: Prisma.BillCreateInput['category'];
    amount: number;
    due: number;
    vendor: string;
  }> = [
    { name: 'Electricity', category: 'ELECTRICITY', amount: 14250, due: 6, vendor: 'SP Group' },
    { name: 'Internet', category: 'INTERNET', amount: 4990, due: 12, vendor: 'Singtel' },
    { name: 'Water', category: 'WATER', amount: 3820, due: 9, vendor: 'PUB' },
    { name: 'Mortgage', category: 'MORTGAGE', amount: 289000, due: 1, vendor: 'DBS' },
    { name: 'Netflix', category: 'SUBSCRIPTION', amount: 1998, due: 18, vendor: 'Netflix' },
    { name: 'Spotify Family', category: 'SUBSCRIPTION', amount: 1790, due: 22, vendor: 'Spotify' },
    {
      name: 'Car insurance',
      category: 'INSURANCE',
      amount: 112000,
      due: 40,
      vendor: 'NTUC Income',
    },
    {
      name: "Johnny's school fees",
      category: 'SCHOOL_FEE',
      amount: 62000,
      due: 27,
      vendor: 'Raffles Institution',
    },
  ];

  for (const bill of bills) {
    const existing = await prisma.bill.findFirst({
      where: { familyId: family.id, name: bill.name },
    });
    if (existing) continue;
    await prisma.bill.create({
      data: {
        familyId: family.id,
        name: bill.name,
        category: bill.category,
        amountMinor: bill.amount,
        currency: 'SGD',
        dueOn: dateOnly(bill.due),
        status: bill.due <= 3 ? 'DUE' : 'UPCOMING',
        vendor: bill.vendor,
        ownerMembershipId: dad,
        remindDaysBefore: 3,
        recurrence: {
          create: {
            frequency: 'MONTHLY',
            dayOfMonth: Math.min(28, dateOnly(bill.due).getUTCDate()),
            timeOfDay: '09:00',
          },
        },
      },
    });
  }
  console.info(`  ✓ ${bills.length} bills`);

  const list = await prisma.groceryList.findFirst({
    where: { familyId: family.id, archivedAt: null },
  });
  if (!list) {
    await prisma.groceryList.create({
      data: {
        familyId: family.id,
        name: 'Weekly shop',
        items: {
          create: [
            {
              name: 'Milk',
              quantity: 2,
              unit: 'L',
              category: 'Dairy',
              requestedByMembershipId: mum,
            },
            { name: 'Eggs', quantity: 12, category: 'Dairy', requestedByMembershipId: mum },
            { name: 'Bananas', quantity: 6, category: 'Produce', requestedByMembershipId: ava },
            {
              name: 'Chicken thighs',
              quantity: 1,
              unit: 'kg',
              category: 'Meat',
              requestedByMembershipId: dad,
            },
            {
              name: 'Dog food',
              quantity: 1,
              unit: 'bag',
              category: 'Pets',
              requestedByMembershipId: johnny,
            },
            { name: 'Dish soap', quantity: 1, category: 'Household', requestedByMembershipId: mum },
          ],
        },
      },
    });
    console.info('  ✓ grocery list');
  }

  const eventCount = await prisma.calendarEvent.count({ where: { familyId: family.id } });
  if (eventCount === 0) {
    await prisma.calendarEvent.createMany({
      data: [
        {
          familyId: family.id,
          title: 'Parent–teacher conference',
          location: 'Raffles Institution',
          startsAt: daysFromNow(4, 10),
          endsAt: daysFromNow(4, 11),
          createdByMembershipId: mum,
        },
        {
          familyId: family.id,
          title: "Ava's swim meet",
          location: 'OCBC Aquatic Centre',
          startsAt: daysFromNow(6, 8),
          endsAt: daysFromNow(6, 12),
          createdByMembershipId: dad,
        },
        {
          familyId: family.id,
          title: 'Family dinner at Gran’s',
          startsAt: daysFromNow(9, 18),
          endsAt: daysFromNow(9, 21),
          createdByMembershipId: dad,
        },
        {
          familyId: family.id,
          title: 'Car servicing',
          location: 'Borneo Motors',
          startsAt: daysFromNow(14, 9),
          endsAt: daysFromNow(14, 11),
          createdByMembershipId: dad,
        },
      ],
    });
    console.info('  ✓ 4 calendar events');
  }

  const announcementCount = await prisma.announcement.count({ where: { familyId: family.id } });
  if (announcementCount === 0) {
    await prisma.announcement.create({
      data: {
        familyId: family.id,
        title: 'School term starts Monday',
        body: 'Uniforms are washed and in the hall cupboard. Bags packed the night before, please.',
        priority: 'HIGH',
        pinnedUntil: daysFromNow(7),
        authorMembershipId: mum,
      },
    });
    console.info('  ✓ announcement');
  }

  console.info('\nDone. Sign in as dad@homeos.dev with the local auth provider.');
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => {
    void prisma.$disconnect();
  });

import { Body, Controller, Get, Injectable, Module, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  createBillInputSchema,
  deriveBillStatus,
  formatMoney,
  money,
  type CreateBillInput,
} from '@homeos/types';
import {
  AuthGuard,
  CapabilityGuard,
  CurrentPrincipal,
  RequireCapability,
  type RequestPrincipal,
} from '../common/auth';
import { ZodValidationPipe } from '../common/http';
import { PrismaService } from '../common/prisma.service';

/** `YYYY-MM-DD` for a Date, in UTC. */
const isoDate = (value: Date): string => value.toISOString().slice(0, 10);

/**
 * The wire schema drops `familyId`: it is authoritative on the principal, and
 * accepting it from the body would let a parent of family A write a bill into
 * family B by editing one JSON field.
 */
const createBillBodySchema = createBillInputSchema.omit({ familyId: true });
type CreateBillBody = Omit<CreateBillInput, 'familyId'>;

@Injectable()
export class BillsService {
  constructor(private readonly prisma: PrismaService) {}

  async list(principal: RequestPrincipal) {
    const bills = await this.prisma.bill.findMany({
      where: { familyId: principal.familyId, archivedAt: null },
      orderBy: { dueOn: 'asc' },
      include: { payments: { select: { id: true }, take: 1 } },
    });

    const today = isoDate(new Date());

    return bills.map((bill) => {
      const amount = money(bill.amountMinor, bill.currency);
      return {
        id: bill.id,
        name: bill.name,
        category: bill.category,
        vendor: bill.vendor,
        dueOn: isoDate(bill.dueOn),
        amount,
        formattedAmount: formatMoney(amount),
        // Derived, not read from the column: the stored status goes stale the
        // moment a due date passes without anyone touching the row.
        status: deriveBillStatus({
          dueOn: isoDate(bill.dueOn),
          paid: bill.payments.length > 0,
          cancelled: bill.status === 'CANCELLED',
          today,
          remindDaysBefore: bill.remindDaysBefore,
        }),
      };
    });
  }

  async create(principal: RequestPrincipal, input: CreateBillBody) {
    /**
     * Relations are `connect`ed rather than set as scalar FKs. Prisma splits
     * `create` into a "checked" variant (relations) and an "unchecked" one
     * (scalar foreign keys) and forbids mixing them — writing `ownerMembershipId`
     * alongside a nested `recurrence.create` types the latter as `never`.
     */
    return this.prisma.bill.create({
      data: {
        family: { connect: { id: principal.familyId } },
        name: input.name,
        category: input.category,
        amountMinor: input.amount.amountMinor,
        currency: input.amount.currency,
        dueOn: new Date(`${input.dueOn}T00:00:00Z`),
        vendor: input.vendor,
        notes: input.notes,
        autoPay: input.autoPay,
        remindDaysBefore: input.remindDaysBefore,
        ...(input.ownerMembershipId ? { owner: { connect: { id: input.ownerMembershipId } } } : {}),
        ...(input.recurrence
          ? {
              recurrence: {
                create: {
                  frequency: input.recurrence.frequency,
                  daysOfWeek: input.recurrence.daysOfWeek,
                  dayOfMonth: input.recurrence.dayOfMonth,
                  intervalDays: input.recurrence.intervalDays,
                  timeOfDay: input.recurrence.timeOfDay,
                  until: input.recurrence.until ? new Date(input.recurrence.until) : null,
                },
              },
            }
          : {}),
      },
    });
  }
}

/**
 * Bills are PARENT-only.
 *
 * `@RequireCapability('bill:read')` on the *class* means a new endpoint added to
 * this controller is locked by default. Securing each method individually is how
 * one gets forgotten.
 */
@ApiTags('bills')
@ApiBearerAuth()
@Controller('bills')
@UseGuards(AuthGuard, CapabilityGuard)
@RequireCapability('bill:read')
export class BillsController {
  constructor(private readonly bills: BillsService) {}

  @Get()
  @ApiOperation({ summary: "The family's bills with a freshly derived status." })
  list(@CurrentPrincipal() principal: RequestPrincipal) {
    return this.bills.list(principal);
  }

  @Post()
  @RequireCapability('bill:write')
  @ApiOperation({ summary: 'Create a bill, optionally recurring.' })
  create(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Body(new ZodValidationPipe(createBillBodySchema)) input: CreateBillBody,
  ) {
    return this.bills.create(principal, input);
  }
}

@Module({
  controllers: [BillsController],
  providers: [BillsService],
})
export class BillsModule {}

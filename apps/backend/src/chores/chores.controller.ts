import { Body, Controller, Get, Param, Post, UseGuards } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiTags } from '@nestjs/swagger';
import { reviewChoreInputSchema, submitChoreInputSchema } from '@homeos/types';
import {
  AuthGuard,
  CapabilityGuard,
  CurrentPrincipal,
  RequireCapability,
  type RequestPrincipal,
} from '../common/auth';
import { ZodValidationPipe } from '../common/http';
import { ChoresService } from './chores.service';

@ApiTags('chores')
@ApiBearerAuth()
@Controller('chores')
@UseGuards(AuthGuard, CapabilityGuard)
export class ChoresController {
  constructor(private readonly chores: ChoresService) {}

  @Get('today')
  @ApiOperation({ summary: 'Every chore instance due today, across the whole family.' })
  today(@CurrentPrincipal() principal: RequestPrincipal) {
    return this.chores.today(principal);
  }

  @Post(':id/submit')
  @RequireCapability('chore:complete')
  @ApiOperation({
    summary: 'Mark your own chore as done. Awaits approval unless the chore waives it.',
  })
  submit(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(submitChoreInputSchema.pick({ photoUrl: true })))
    body: { photoUrl: string | null },
  ) {
    return this.chores.submit(principal, id, body.photoUrl);
  }

  @Post(':id/review')
  @RequireCapability('chore:approve')
  @ApiOperation({
    summary: "Approve or reject someone else's submitted chore. Approval awards XP.",
  })
  review(
    @CurrentPrincipal() principal: RequestPrincipal,
    @Param('id') id: string,
    @Body(new ZodValidationPipe(reviewChoreInputSchema.pick({ approved: true, note: true })))
    body: { approved: boolean; note: string | null },
  ) {
    return this.chores.review(principal, id, body.approved, body.note);
  }
}

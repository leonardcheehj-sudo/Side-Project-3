import { Controller, Get, Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { BillsModule } from './bills/bills.module';
import { ChoresModule } from './chores/chores.module';
import { PrismaModule } from './common/prisma.service';
import { ProvidersModule } from './common/providers.module';

@ApiTags('health')
@Controller('health')
export class HealthController {
  @Get()
  @ApiOperation({ summary: 'Liveness probe. Reports which provider adapters are active.' })
  check() {
    return {
      status: 'ok',
      providers: ProvidersModule.describe(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }
}

@Module({
  imports: [
    // 120 requests/minute per IP. The AI endpoints get a tighter bucket of
    // their own; a household simply cannot legitimately exceed this.
    ThrottlerModule.forRoot([{ name: 'default', ttl: 60_000, limit: 120 }]),
    PrismaModule,
    ProvidersModule,
    ChoresModule,
    BillsModule,
  ],
  controllers: [HealthController],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}

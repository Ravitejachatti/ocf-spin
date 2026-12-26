import { Module } from '@nestjs/common';
import { InternalCronController } from './internal-cron.controller';
import { CasesModule } from '../cases/cases.module';
import { TelemetryModule } from '../telemetry/telemetry.module';

// HariharaaModule is @Global(), so MembershipRemindersService is injected directly.
@Module({
  imports: [CasesModule, TelemetryModule],
  controllers: [InternalCronController],
})
export class InternalModule {}

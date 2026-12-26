import { Controller, Headers, NotFoundException, Param, Post, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import { MembershipRemindersService } from '../hariharaa/membership-reminders.service';
import { CasesSchedulerService } from '../cases/cases.scheduler';
import { TelemetryService } from '../telemetry/telemetry.service';

// HTTP endpoints invoked by Google Cloud Scheduler (since Cloud Run scales to zero
// and stops in-process @Cron timers). Protected by a constant-time X-Cron-Secret check.
@Controller('internal/cron')
export class InternalCronController {
  constructor(
    private readonly config: ConfigService,
    private readonly membershipReminders: MembershipRemindersService,
    private readonly casesScheduler: CasesSchedulerService,
    private readonly telemetry: TelemetryService,
  ) {}

  @Post(':job')
  async runJob(@Param('job') job: string, @Headers('x-cron-secret') secret: string | undefined) {
    this.verifySecret(secret);

    switch (job) {
      case 'membership-reminders': {
        const sent = await this.membershipReminders.runSweep();
        return { job, ok: true, sent };
      }
      case 'stale-cases': {
        await this.casesScheduler.runSweep();
        return { job, ok: true };
      }
      case 'telemetry-cleanup': {
        await this.telemetry.runSweep();
        return { job, ok: true };
      }
      default:
        throw new NotFoundException(`Unknown cron job: ${job}`);
    }
  }

  private verifySecret(provided: string | undefined) {
    const expected = this.config.get<string>('CRON_SECRET');
    if (!expected || !provided) {
      throw new UnauthorizedException('Invalid cron secret');
    }
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
      throw new UnauthorizedException('Invalid cron secret');
    }
  }
}

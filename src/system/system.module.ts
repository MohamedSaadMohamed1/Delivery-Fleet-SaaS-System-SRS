import { Module } from '@nestjs/common';
import { SystemController } from './system.controller';
import { ComplianceCronService } from './compliance-cron.service';

@Module({
  controllers: [SystemController],
  providers: [ComplianceCronService],
})
export class SystemModule {}

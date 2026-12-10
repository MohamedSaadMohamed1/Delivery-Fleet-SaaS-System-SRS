import { Module } from '@nestjs/common';
import { FinanceController } from './finance.controller';
import { FinanceService } from './finance.service';
import { PayrollExportService } from './payroll-export.service';
import { StorageModule } from '../storage/storage.module';

@Module({
  imports: [StorageModule],
  controllers: [FinanceController],
  providers: [FinanceService, PayrollExportService],
  exports: [FinanceService, PayrollExportService],
})
export class FinanceModule {}

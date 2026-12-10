import { Body, Controller, Get, HttpCode, Param, Post, Put, Query, Res } from '@nestjs/common';
import { Response } from 'express';
import { FinanceService } from './finance.service';
import { PayrollExportService } from './payroll-export.service';
import {
  AuthenticatedUser,
  CurrentTenant,
  CurrentUser,
  Roles,
} from '../common/decorators/auth.decorators';

@Controller('api')
export class FinanceController {
  constructor(
    private readonly financeService: FinanceService,
    private readonly payrollExportService: PayrollExportService,
  ) {}

  @Get('violations')
  getViolations(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, any>,
  ) {
    return this.financeService.getViolations(
      user.tenantId,
      user.role === 'DRIVER' ? user.sub : undefined,
      query,
    );
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Post('violations/reconcile')
  reconcileViolations(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.financeService.getViolations(tenantId, undefined, query);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Post('violations/pull-efaa')
  pullEfaa(@CurrentTenant() tenantId: string) {
    return { success: true, tenant_id: tenantId, pulled_count: 0 };
  }

  @Post('violations/dispute')
  disputeViolation(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.financeService.disputeViolation(user, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Put('violations/:id/resolve')
  resolveViolation(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.financeService.resolveViolation(user, id, body);
  }

  @Get('payroll')
  getPayroll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, any>,
  ) {
    return this.financeService.getPayroll(
      user.tenantId,
      user.role === 'DRIVER' ? user.sub : undefined,
      query,
    );
  }

  @Roles('SUPER_ADMIN', 'PAYROLL_CONTROLLER')
  @Post('payroll/recalculate')
  recalculatePayroll(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body?: { period?: string },
  ) {
    return this.financeService.recalculatePayroll(user, body?.period);
  }

  @Roles('SUPER_ADMIN', 'PAYROLL_CONTROLLER')
  @Post('payroll/generate-wps')
  generateWps(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body?: { period?: string },
  ) {
    return this.financeService.recalculatePayroll(user, body?.period);
  }

  @Roles('SUPER_ADMIN', 'PAYROLL_CONTROLLER')
  @HttpCode(202)
  @Post('payroll/export-jobs')
  enqueuePayrollExport(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { period?: string; format?: string; recalculate?: boolean },
  ) {
    return this.payrollExportService.enqueueExportJob(user, body);
  }

  @Roles('SUPER_ADMIN', 'PAYROLL_CONTROLLER', 'AUDITOR')
  @Get('payroll/export-jobs')
  listPayrollExportJobs(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.payrollExportService.listExportJobs(tenantId, query);
  }

  @Roles('SUPER_ADMIN', 'PAYROLL_CONTROLLER', 'AUDITOR')
  @Get('payroll/export-jobs/:jobId')
  getPayrollExportJob(
    @CurrentTenant() tenantId: string,
    @Param('jobId') jobId: string,
  ) {
    return this.payrollExportService.getExportJob(tenantId, jobId);
  }

  @Roles('SUPER_ADMIN', 'PAYROLL_CONTROLLER')
  @Get('payroll/export-sif')
  async exportWpsSif(
    @CurrentTenant() tenantId: string,
    @Query('period') period: string | undefined,
    @Res() res: Response,
  ) {
    const sif = await this.financeService.generateWpsSifFile(tenantId, period);
    res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    res.setHeader('Content-Disposition', `attachment; filename="${sif.filename}"`);
    res.send(sif.content);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER', 'AUDITOR')
  @Get('ledger')
  getLedger(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.financeService.getLedger(tenantId, query);
  }

  @Post('audit/log-action')
  logAuditAction(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.financeService.logAuditAction(user, body);
  }
}

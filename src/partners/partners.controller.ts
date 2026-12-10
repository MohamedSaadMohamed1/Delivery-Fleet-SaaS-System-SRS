import { Body, Controller, Delete, Get, Param, Patch, Post, Put, Query } from '@nestjs/common';
import { PartnersService } from './partners.service';
import {
  AuthenticatedUser,
  CurrentTenant,
  CurrentUser,
  Roles,
} from '../common/decorators/auth.decorators';

@Controller('api')
export class PartnersController {
  constructor(private readonly partnersService: PartnersService) {}

  @Get('partners')
  findAllPartners(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.partnersService.findAllPartners(tenantId, query);
  }

  @Get('partners/:id')
  findPartner(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.partnersService.findPartner(tenantId, id);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('partners')
  createPartner(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.partnersService.createPartner(user, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Put('partners/:id')
  updatePartner(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.partnersService.updatePartner(user, id, body);
  }

  @Get('contracts')
  findAllContracts(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.partnersService.findAllContracts(tenantId, query);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Post('contracts')
  createContract(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.partnersService.createContract(user, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Put('contracts/:id')
  updateContract(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.partnersService.updateContract(user, id, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Post('contracts/:id/pdf')
  uploadContractPdf(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { contract_pdf_base64: string; contract_pdf_filename?: string },
  ) {
    return this.partnersService.uploadContractPdf(user, id, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Patch('contracts/:id/status')
  setContractStatus(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.partnersService.setContractStatus(user, id, body.status, body.reason);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Delete('contracts/:id')
  deleteContract(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
  ) {
    return this.partnersService.deleteContract(user, id);
  }

  @Post('contracts/calculate')
  calculateContract(@Body() body: Record<string, any>) {
    const orders = Number(body.orders ?? body.orders_count ?? 0);
    const rate = Number(body.rate_sar ?? body.rate_per_order ?? 18);
    const surgeOrders = Number(body.surge_orders ?? 0);
    const surgeBonus = Number(body.surge_bonus_sar ?? 0);
    const tierBonus = Number(body.tier_bonus_sar ?? 0);
    const baseTotal = orders * rate;
    const surgeTotal = surgeOrders * surgeBonus;
    const totalSar = Number((baseTotal + surgeTotal + tierBonus).toFixed(2));
    return {
      success: true,
      orders,
      rate_sar: rate,
      base_total_sar: baseTotal,
      surge_total_sar: surgeTotal,
      tier_bonus_sar: tierBonus,
      total_sar: totalSar,
      total_revenue_sar: totalSar,
    };
  }

  @Get('templates')
  findAllTemplates(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.partnersService.findAllTemplates(tenantId, query);
  }

  @Post('templates/dry-run')
  dryRunTemplate(@Body() body: Record<string, any>) {
    return { success: true, matched_rows: Number(body.rows_count || 0), errors: [] };
  }

  @Get('sheets/queues')
  findAllQueues(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.partnersService.findAllQueues(tenantId, query);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Post('sheets/enqueue')
  enqueueSheet(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.partnersService.enqueueSheet(user, body);
  }
}

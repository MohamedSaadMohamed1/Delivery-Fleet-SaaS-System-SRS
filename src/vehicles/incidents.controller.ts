import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { IncidentsService } from './incidents.service';
import {
  AuthenticatedUser,
  CurrentUser,
  Roles,
} from '../common/decorators/auth.decorators';

@Controller('api/incidents')
export class IncidentsController {
  constructor(private readonly incidentsService: IncidentsService) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, any>,
  ) {
    return this.incidentsService.findAll(
      user.tenantId,
      user.role === 'DRIVER' ? user.sub : undefined,
      query,
    );
  }

  @Get('my-deductions')
  getMyDeductions(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, any>,
  ) {
    const resolvedId = user.role === 'DRIVER' ? user.sub : (query.driver_id || user.sub);
    return this.incidentsService.getDriverDeductionPlans(user.tenantId, resolvedId, query);
  }

  @Post('report')
  reportIncident(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.incidentsService.reportIncident(user, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post(':id/quick-swap')
  quickSwap(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.incidentsService.quickSwapVehicle(user, id, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Post(':id/assess-liability')
  assessLiability(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.incidentsService.assessLiability(user, id, body);
  }

  @Post(':id/dispute')
  disputeIncident(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.incidentsService.disputeIncident(user, id, body);
  }

  @Roles('SUPER_ADMIN', 'PAYROLL_CONTROLLER')
  @Patch(':id/resolve-dispute')
  resolveDispute(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.incidentsService.resolveDispute(user, id, body);
  }
}

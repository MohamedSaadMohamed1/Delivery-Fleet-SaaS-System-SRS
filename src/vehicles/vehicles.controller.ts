import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import { VehiclesService } from './vehicles.service';
import {
  AuthenticatedUser,
  CurrentTenant,
  CurrentUser,
  Roles,
} from '../common/decorators/auth.decorators';

@Controller('api')
export class VehiclesController {
  constructor(private readonly vehiclesService: VehiclesService) {}

  @Get('vehicles')
  findAll(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.vehiclesService.findAll(tenantId, query);
  }

  @Get('vehicles/available')
  findAvailable(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, any>,
  ) {
    return this.vehiclesService.findAvailable(
      user.tenantId,
      query,
      user.role === 'DRIVER' ? user.sub : undefined,
    );
  }

  @Get('vehicles/compliance/alerts')
  getVehicleAlerts(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.vehiclesService.getVehicleComplianceAlerts(tenantId, query);
  }

  @Get('vehicles/:id')
  findOne(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.vehiclesService.findOne(tenantId, id);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('vehicles')
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.vehiclesService.create(user, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('vehicles/bulk')
  bulkCreate(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: { vehicles: Array<Record<string, any>> },
  ) {
    return this.vehiclesService.bulkCreate(user, body?.vehicles || []);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('vehicles/:id/maintenance')
  addMaintenance(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.vehiclesService.update(user, id, { status: 'MAINTENANCE', last_maintenance: body });
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('vehicles/:id/service-completed')
  completePeriodicService(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.vehiclesService.completePeriodicService(user, id, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Put('vehicles/:id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.vehiclesService.update(user, id, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Delete('vehicles/:id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.vehiclesService.remove(user, id);
  }

  @Get('custody')
  getCustody(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, any>,
  ) {
    return this.vehiclesService.getCustodyLogs(
      user.tenantId,
      user.role === 'DRIVER' ? user.sub : undefined,
      query,
    );
  }

  @Post('custody/upload')
  uploadCustodyPhoto(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.vehiclesService.uploadCustodyPhoto(user, body);
  }

  @Get('custody/active/:driverId')
  getActiveCustody(
    @CurrentTenant() tenantId: string,
    @Param('driverId') driverId: string,
  ) {
    return this.vehiclesService.getActiveCustody(tenantId, driverId);
  }

  @Post('custody/submit')
  submitCustody(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.vehiclesService.submitCustody(user, 'CHECKOUT', body);
  }

  @Post('custody/checkout')
  checkout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.vehiclesService.submitCustody(user, 'CHECKOUT', body);
  }

  @Post('custody/checkin')
  checkin(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.vehiclesService.submitCustody(user, 'CHECKIN', body);
  }
}

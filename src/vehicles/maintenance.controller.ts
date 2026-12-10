import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { MaintenanceService } from './maintenance.service';
import {
  AuthenticatedUser,
  CurrentTenant,
  CurrentUser,
  Roles,
} from '../common/decorators/auth.decorators';

@Controller('api/maintenance')
export class MaintenanceController {
  constructor(private readonly maintenanceService: MaintenanceService) {}

  @Get('overview')
  getOverview(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.maintenanceService.getOverview(tenantId, query);
  }

  @Get('work-orders')
  findWorkOrders(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.maintenanceService.findWorkOrders(tenantId, query);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('work-orders')
  createWorkOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.maintenanceService.createWorkOrder(user, body);
  }

  @Get('vehicle/:vehicleId/details')
  getVehicleDetails(
    @CurrentTenant() tenantId: string,
    @Param('vehicleId') vehicleId: string,
  ) {
    return this.maintenanceService.getVehicleMaintenanceDossier(tenantId, vehicleId);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('vehicle/:vehicleId/records')
  recordVehicleMaintenance(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleId') vehicleId: string,
    @Body() body: Record<string, any>,
  ) {
    return this.maintenanceService.recordVehicleMaintenance(user, vehicleId, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('work-orders/:id/pdf')
  uploadWorkOrderPdf(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: { invoice_pdf_base64: string; invoice_pdf_filename?: string },
  ) {
    return this.maintenanceService.uploadWorkOrderPdf(user, id, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Patch('work-orders/:id/complete')
  completeWorkOrder(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.maintenanceService.completeWorkOrder(user, id, body);
  }
}

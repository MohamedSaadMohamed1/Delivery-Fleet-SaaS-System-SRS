import { Body, Controller, Get, Param, Patch, Post, Query } from '@nestjs/common';
import { FleetEquipmentService } from './fleet-equipment.service';
import {
  AuthenticatedUser,
  CurrentTenant,
  CurrentUser,
  Roles,
} from '../common/decorators/auth.decorators';

@Controller('api/fleet-equipment')
export class FleetEquipmentController {
  constructor(private readonly equipmentService: FleetEquipmentService) {}

  @Get()
  findAll(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.equipmentService.findAll(tenantId, query);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post()
  create(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.equipmentService.create(user, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Patch(':id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.equipmentService.update(user, id, body);
  }
}

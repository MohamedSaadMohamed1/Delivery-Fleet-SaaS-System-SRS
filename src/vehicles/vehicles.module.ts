import { Global, Module } from '@nestjs/common';
import { VehiclesController } from './vehicles.controller';
import { VehiclesService } from './vehicles.service';
import { FleetPolicyController } from './fleet-policy.controller';
import { FleetPolicyService } from './fleet-policy.service';
import { FleetEquipmentController } from './fleet-equipment.controller';
import { FleetEquipmentService } from './fleet-equipment.service';
import { MaintenanceController } from './maintenance.controller';
import { MaintenanceService } from './maintenance.service';
import { IncidentsController } from './incidents.controller';
import { IncidentsService } from './incidents.service';

@Global()
@Module({
  controllers: [
    VehiclesController,
    FleetPolicyController,
    FleetEquipmentController,
    MaintenanceController,
    IncidentsController,
  ],
  providers: [
    VehiclesService,
    FleetPolicyService,
    FleetEquipmentService,
    MaintenanceService,
    IncidentsService,
  ],
  exports: [
    VehiclesService,
    FleetPolicyService,
    FleetEquipmentService,
    MaintenanceService,
    IncidentsService,
  ],
})
export class VehiclesModule {}

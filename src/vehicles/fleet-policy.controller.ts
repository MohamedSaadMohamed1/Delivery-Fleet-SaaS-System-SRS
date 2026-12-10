import { Body, Controller, Get, Param, Patch, Query } from '@nestjs/common';
import { FleetPolicyService } from './fleet-policy.service';
import {
  AuthenticatedUser,
  CurrentTenant,
  CurrentUser,
  Roles,
} from '../common/decorators/auth.decorators';
import { buildPaginationMeta, parsePaginationQuery } from '../common/dto/pagination.dto';

@Controller('api/fleet-policies')
export class FleetPolicyController {
  constructor(private readonly policyService: FleetPolicyService) {}

  @Get()
  async findAll(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    const pg = parsePaginationQuery(query, 20, 100);
    const allPolicies = await this.policyService.getPoliciesForTenant(tenantId);
    const filtered = pg.search
      ? allPolicies.filter((p) =>
          String(p.vehicle_type || '').toLowerCase().includes(pg.search!.toLowerCase()),
        )
      : allPolicies;
    const total = filtered.length;
    const paged = filtered.slice(pg.skip, pg.skip + pg.limit);
    const meta = buildPaginationMeta({ page: pg.page, limit: pg.limit, total });
    return {
      success: true,
      tenant_id: tenantId,
      count: total,
      items: paged,
      policies: paged,
      meta,
    };
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Patch(':vehicleType')
  updatePolicy(
    @CurrentUser() user: AuthenticatedUser,
    @Param('vehicleType') vehicleType: string,
    @Body() body: Record<string, any>,
  ) {
    return this.policyService.upsertPolicy(user, vehicleType, body);
  }
}

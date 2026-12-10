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
import { DriversService } from './drivers.service';
import {
  BulkImportDriversDto,
  CreateDriverDto,
  UpdateDriverDocumentsDto,
} from './dto/drivers.dto';
import {
  AuthenticatedUser,
  CurrentTenant,
  CurrentUser,
  Public,
  Roles,
} from '../common/decorators/auth.decorators';

@Controller('api')
export class DriversController {
  constructor(private readonly driversService: DriversService) {}

  @Get('drivers')
  findAll(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.driversService.findAll(tenantId, query);
  }

  @Get('drivers/targets')
  getTargets(
    @CurrentUser() user: AuthenticatedUser,
    @Query('driver_id') driverId?: string,
  ) {
    const targetDriverId = user.role === 'DRIVER' ? user.sub : (driverId || user.sub);
    return this.driversService.getDriverTargets(user.tenantId, targetDriverId);
  }

  @Get('drivers/:id')
  findOne(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.driversService.findOne(tenantId, id);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('drivers')
  create(@CurrentUser() user: AuthenticatedUser, @Body() dto: CreateDriverDto) {
    return this.driversService.create(user, dto);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Post('drivers/bulk')
  bulkImport(
    @CurrentUser() user: AuthenticatedUser,
    @Body() dto: BulkImportDriversDto,
  ) {
    return this.driversService.bulkImport(user, dto);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Put('drivers/:id')
  update(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() body: Record<string, any>,
  ) {
    return this.driversService.update(user, id, body);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR')
  @Delete('drivers/:id')
  remove(@CurrentUser() user: AuthenticatedUser, @Param('id') id: string) {
    return this.driversService.remove(user, id);
  }

  @Post('drivers/:id/complete-order')
  completeOrder(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.driversService.completeOrder(tenantId, id);
  }

  @Post('drivers/:id/documents')
  updateDocuments(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body() dto: UpdateDriverDocumentsDto,
  ) {
    return this.driversService.updateDocuments(user, id, dto);
  }

  @Roles('SUPER_ADMIN', 'FLEET_SUPERVISOR', 'PAYROLL_CONTROLLER')
  @Post('drivers/:id/contract')
  updateDriverContract(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body()
    body: {
      contract_start_date?: string;
      contract_end_date?: string;
      contract_pdf_base64?: string;
      contract_pdf_filename?: string;
    },
  ) {
    return this.driversService.updateDriverContract(user, id, body);
  }

  @Get('compliance/alerts')
  getComplianceAlerts(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.driversService.getComplianceAlerts(tenantId, query);
  }

  @Post('compliance/run-check')
  runComplianceCheck(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.driversService.getComplianceAlerts(tenantId, query);
  }

  @Get('telemetry/directory')
  getTelemetryDirectory(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.driversService.getTelemetryDirectory(tenantId, query);
  }

  @Get('telemetry/live-feed')
  getTelemetryLiveFeed(
    @CurrentTenant() tenantId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.driversService.getTelemetryDirectory(tenantId, query);
  }

  @Get('telemetry/drivers/:id')
  getDriverTelemetry(@CurrentTenant() tenantId: string, @Param('id') id: string) {
    return this.driversService.findOne(tenantId, id);
  }

  @Get('telemetry/drivers/:driverId/shifts')
  getDriverShifts(
    @CurrentTenant() tenantId: string,
    @Param('driverId') driverId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.driversService.getDriverTrips(tenantId, driverId, query);
  }

  @Post('telemetry/heartbeat')
  recordHeartbeat(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    const payload = user.role === 'DRIVER' ? { ...body, driver_id: user.sub } : body;
    return this.driversService.recordHeartbeat(user.tenantId, payload);
  }

  @Post('telemetry/breadcrumbs')
  recordBreadcrumb(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    const payload = user.role === 'DRIVER' ? { ...body, driver_id: user.sub } : body;
    return this.driversService.recordBreadcrumb(user.tenantId, payload);
  }

  @Post('telemetry/batch')
  recordTelemetryBatch(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    const driverId = user.role === 'DRIVER' ? user.sub : String(body.driver_id || '').trim();
    return this.driversService.recordTelemetryBatch(user.tenantId, driverId, body);
  }

  @Get('telemetry/trips/:driverId')
  getTelemetryTrips(
    @CurrentTenant() tenantId: string,
    @Param('driverId') driverId: string,
    @Query() query: Record<string, any>,
  ) {
    return this.driversService.getDriverTrips(tenantId, driverId, query);
  }

  @Get('trips')
  getPaginatedTrips(
    @CurrentUser() user: AuthenticatedUser,
    @Query() query: Record<string, any>,
  ) {
    const driverId = user.role === 'DRIVER' ? user.sub : (query.driver_id || undefined);
    return this.driversService.getDriverTrips(user.tenantId, driverId, query);
  }

  @Get('trips/active/:driverId')
  getActiveTrip(
    @CurrentUser() user: AuthenticatedUser,
    @Param('driverId') driverId: string,
  ) {
    const resolvedId = user.role === 'DRIVER' ? user.sub : driverId;
    return this.driversService.getActiveTrip(user.tenantId, resolvedId);
  }

  @Post('trips/accept')
  acceptTrip(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    const payload = user.role === 'DRIVER' ? { ...body, driver_id: user.sub } : body;
    return this.driversService.acceptTrip(user.tenantId, payload);
  }

  @Post('trips/:tripId/start')
  startTrip(
    @CurrentUser() user: AuthenticatedUser,
    @Param('tripId') tripId: string,
    @Body() body: Record<string, any>,
  ) {
    return this.driversService.startTrip(user, tripId, body);
  }

  @Post('trips/:tripId/waypoint')
  waypointTrip(
    @CurrentUser() user: AuthenticatedUser,
    @Param('tripId') tripId: string,
    @Body() body: Record<string, any>,
  ) {
    return this.driversService.recordTripWaypoint(user, tripId, body);
  }

  @Post('trips/:tripId/end')
  endTrip(
    @CurrentUser() user: AuthenticatedUser,
    @Param('tripId') tripId: string,
    @Body() body: Record<string, any>,
  ) {
    return this.driversService.endTrip(user, tripId, body);
  }

  @Get('trips/driver/:driverId')
  getDriverTrips(
    @CurrentUser() user: AuthenticatedUser,
    @Param('driverId') driverId: string,
    @Query() query: Record<string, any>,
  ) {
    const resolvedId = user.role === 'DRIVER' ? user.sub : driverId;
    return this.driversService.getDriverTrips(user.tenantId, resolvedId, query);
  }

  @Public()
  @Post('driver/auth/login')
  driverLogin(@Body() body: Record<string, any>) {
    return this.driversService.driverAuthLogin(body);
  }

  @Public()
  @Post('driver/auth/register')
  driverRegister(@Body() body: Record<string, any>) {
    return this.driversService.driverSelfRegister(body);
  }

  @Public()
  @Post('driver/auth/send-otp')
  driverSendOtp(@Body() body: Record<string, any>) {
    return this.driversService.driverSendOtp(body);
  }

  @Public()
  @Post('driver/auth/verify-otp')
  driverVerifyOtp(@Body() body: Record<string, any>) {
    return this.driversService.driverVerifyOtp(body);
  }

  @Public()
  @Post('driver/auth/refresh')
  driverRefresh(@Body() body: Record<string, any>) {
    return this.driversService.driverRefreshToken(body);
  }

  @Post('driver/auth/logout')
  driverLogout(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.driversService.driverLogout(user, body);
  }

  @Post('driver/auth/set-password')
  setDriverPassword(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.driversService.setDriverPassword(user, body);
  }

  @Post('driver/device-token')
  registerDeviceToken(
    @CurrentUser() user: AuthenticatedUser,
    @Body() body: Record<string, any>,
  ) {
    return this.driversService.registerDeviceToken(user, body);
  }

  @Get('driver/auth/me')
  driverMe(@CurrentUser() user: AuthenticatedUser) {
    return this.driversService.findOne(user.tenantId, user.sub);
  }
}

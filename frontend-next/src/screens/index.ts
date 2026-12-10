import { LiveOpsScreenData } from './LiveOpsScreen';
import { FleetAlertsScreenData } from './FleetAlertsScreen';
import { SheetProcessingScreenData } from './SheetProcessingScreen';
import { PartnersDirectoryScreenData } from './PartnersDirectoryScreen';
import { ContractsPricingScreenData } from './ContractsPricingScreen';
import { SheetMappingScreenData } from './SheetMappingScreen';
import { DriversAffairsScreenData } from './DriversAffairsScreen';
import { DriverProfilesScreenData } from './DriverProfilesScreen';
import { FleetVehiclesScreenData } from './FleetVehiclesScreen';
import { VehicleDetailsScreenData } from './VehicleDetailsScreen';
import { CustodyInspectionsScreenData } from './CustodyInspectionsScreen';
import { TrafficViolationsScreenData } from './TrafficViolationsScreen';
import { PayrollWpsScreenData } from './PayrollWpsScreen';
import { LedgerAuditScreenData } from './LedgerAuditScreen';
import { UserDetailsScreenData } from './UserDetailsScreen';
import { DriverAppScreenData } from './DriverAppScreen';
import { DriverTelemetryScreenData } from './DriverTelemetryScreen';

export interface NextScreenDefinition {
  slug: string;
  componentName: string;
  bodyHtml: string;
  inlineScripts: string[];
}

export const NEXT_SCREENS_REGISTRY: Record<string, NextScreenDefinition> = {
  'live-ops': LiveOpsScreenData,
  'fleet-alerts': FleetAlertsScreenData,
  'sheet-processing': SheetProcessingScreenData,
  'partners-directory': PartnersDirectoryScreenData,
  'contracts-pricing': ContractsPricingScreenData,
  'sheet-mapping': SheetMappingScreenData,
  'drivers-affairs': DriversAffairsScreenData,
  'driver-profiles': DriverProfilesScreenData,
  'fleet-vehicles': FleetVehiclesScreenData,
  'vehicle-details': VehicleDetailsScreenData,
  'custody-inspections': CustodyInspectionsScreenData,
  'traffic-violations': TrafficViolationsScreenData,
  'payroll-wps': PayrollWpsScreenData,
  'ledger-audit': LedgerAuditScreenData,
  'user-details': UserDetailsScreenData,
  'driver-app': DriverAppScreenData,
  'driver-telemetry': DriverTelemetryScreenData,
};

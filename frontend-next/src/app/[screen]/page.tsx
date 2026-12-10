import React from 'react';
import { redirect } from 'next/navigation';
import LiveOpsNative from '@/components/screens/LiveOpsNative';
import DriversAffairsNative from '@/components/screens/DriversAffairsNative';
import DriverTelemetryNative from '@/components/screens/DriverTelemetryNative';
import FleetAlertsNative from '@/components/screens/FleetAlertsNative';
import FleetVehiclesNative from '@/components/screens/FleetVehiclesNative';
import FleetEquipmentNative from '@/components/screens/FleetEquipmentNative';
import FleetPoliciesNative from '@/components/screens/FleetPoliciesNative';
import FleetMaintenanceNative from '@/components/screens/FleetMaintenanceNative';
import CustodyInspectionsNative from '@/components/screens/CustodyInspectionsNative';
import PayrollWpsNative from '@/components/screens/PayrollWpsNative';
import LedgerAuditNative from '@/components/screens/LedgerAuditNative';
import TrafficViolationsNative from '@/components/screens/TrafficViolationsNative';
import PartnersDirectoryNative from '@/components/screens/PartnersDirectoryNative';
import ContractsPricingNative from '@/components/screens/ContractsPricingNative';
import SheetProcessingNative from '@/components/screens/SheetProcessingNative';
import SheetMappingNative from '@/components/screens/SheetMappingNative';
import DriverProfilesNative from '@/components/screens/DriverProfilesNative';
import UserDetailsNative from '@/components/screens/UserDetailsNative';

export default async function DynamicScreenPage({
  params,
}: {
  params: Promise<{ screen: string }>;
}) {
  const resolved = await params;
  const cleanScreen = (resolved.screen || 'live-ops').replace(/\.html$/, '').replace(/_/g, '-');

  // Unified 100% Native React 19 + AppShell Dashboard (Zero legacy HTML templates)
  switch (cleanScreen) {
    case 'dashboard':
      redirect('/live-ops');
    case 'live-ops':
      return <LiveOpsNative />;
    case 'drivers-affairs':
      return <DriversAffairsNative />;
    case 'driver-telemetry':
      return <DriverTelemetryNative />;
    case 'fleet-alerts':
      return <FleetAlertsNative />;
    case 'fleet-vehicles':
      return <FleetVehiclesNative />;
    case 'fleet-equipment':
      return <FleetEquipmentNative />;
    case 'fleet-policies':
      return <FleetPoliciesNative />;
    case 'fleet-maintenance':
      return <FleetMaintenanceNative />;
    case 'custody-inspections':
      return <CustodyInspectionsNative />;
    case 'payroll-wps':
      return <PayrollWpsNative />;
    case 'ledger-audit':
      return <LedgerAuditNative />;
    case 'traffic-violations':
      return <TrafficViolationsNative />;
    case 'partners-directory':
      return <PartnersDirectoryNative />;
    case 'contracts-pricing':
      return <ContractsPricingNative />;
    case 'sheet-processing':
      return <SheetProcessingNative />;
    case 'sheet-mapping':
      return <SheetMappingNative />;
    case 'driver-profiles':
      return <DriverProfilesNative />;
    case 'user-details':
      return <UserDetailsNative />;
    default:
      redirect('/live-ops');
  }
}

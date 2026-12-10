import { NextRequest, NextResponse } from 'next/server';

const PROTECTED_ROUTES = [
  '/dashboard',
  '/live-ops',
  '/drivers-affairs',
  '/driver-profiles',
  '/driver-telemetry',
  '/fleet-alerts',
  '/fleet-vehicles',
  '/fleet-maintenance',
  '/fleet-equipment',
  '/fleet-policies',
  '/vehicle-details',
  '/custody-inspections',
  '/partners-directory',
  '/contracts-pricing',
  '/sheet-mapping',
  '/sheet-processing',
  '/traffic-violations',
  '/payroll-wps',
  '/ledger-audit',
  '/user-details',
  '/driver-app',
];

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  const isProtected = PROTECTED_ROUTES.some(
    (route) => pathname === route || pathname.startsWith(`${route}/`),
  );

  if (!isProtected) {
    return NextResponse.next();
  }

  const accessToken = request.cookies.get('asateel_access_token')?.value;
  const refreshToken = request.cookies.get('asateel_refresh_token')?.value;

  if (!accessToken && !refreshToken) {
    const loginUrl = new URL('/login', request.url);
    loginUrl.searchParams.set('next', pathname);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/((?!api|_next/static|_next/image|favicon.ico).*)',
  ],
};

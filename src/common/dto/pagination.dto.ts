export interface PaginationParams {
  page: number;
  limit: number;
  skip: number;
  cursor?: string;
  search?: string;
  status?: string;
  period?: string;
  driverId?: string;
  vehicleId?: string;
  entryType?: string;
  from?: Date;
  to?: Date;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
  nextCursor: string | null;
}

export function parsePaginationQuery(
  query: Record<string, any> = {},
  defaultLimit = 25,
  maxLimit = 100,
): PaginationParams {
  const rawPage = Number(query.page);
  const page = Number.isFinite(rawPage) && rawPage >= 1 ? Math.floor(rawPage) : 1;

  const rawLimit = Number(query.limit ?? query.pageSize);
  const limit =
    Number.isFinite(rawLimit) && rawLimit >= 1
      ? Math.min(Math.floor(rawLimit), maxLimit)
      : defaultLimit;

  const cursor =
    typeof query.cursor === 'string' && query.cursor.trim()
      ? query.cursor.trim()
      : undefined;

  const search =
    typeof (query.search ?? query.q) === 'string' && (query.search ?? query.q).trim()
      ? String(query.search ?? query.q).trim()
      : undefined;

  const status =
    typeof query.status === 'string' && query.status.trim() && query.status.trim() !== 'ALL'
      ? query.status.trim()
      : undefined;

  const period =
    typeof query.period === 'string' && query.period.trim()
      ? query.period.trim()
      : undefined;

  const driverId =
    typeof query.driver_id === 'string' && query.driver_id.trim()
      ? query.driver_id.trim()
      : undefined;

  const vehicleId =
    typeof query.vehicle_id === 'string' && query.vehicle_id.trim()
      ? query.vehicle_id.trim()
      : undefined;

  const entryType =
    typeof query.entry_type === 'string' && query.entry_type.trim()
      ? query.entry_type.trim()
      : undefined;

  const fromDate = query.from ? new Date(String(query.from)) : undefined;
  const toDate = query.to ? new Date(String(query.to)) : undefined;

  return {
    page,
    limit,
    skip: (page - 1) * limit,
    cursor,
    search,
    status,
    period,
    driverId,
    vehicleId,
    entryType,
    from: fromDate && !Number.isNaN(fromDate.getTime()) ? fromDate : undefined,
    to: toDate && !Number.isNaN(toDate.getTime()) ? toDate : undefined,
  };
}

export function buildPaginationMeta(params: {
  page: number;
  limit: number;
  total: number;
  nextCursor?: string | null;
}): PaginationMeta {
  const totalPages = Math.max(1, Math.ceil(params.total / params.limit));
  return {
    page: params.page,
    limit: params.limit,
    total: params.total,
    totalPages,
    hasNext: params.nextCursor !== undefined ? Boolean(params.nextCursor) : params.page < totalPages,
    hasPrev: params.page > 1,
    nextCursor: params.nextCursor ?? null,
  };
}

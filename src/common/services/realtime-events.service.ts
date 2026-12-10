import { Injectable, MessageEvent } from '@nestjs/common';
import { Observable, Subject } from 'rxjs';
import { filter, map } from 'rxjs/operators';

export interface TenantRealtimeEvent {
  tenantId: string;
  event:
    | 'telemetry.updated'
    | 'custody.updated'
    | 'trip.updated'
    | 'violation.updated'
    | 'ledger.appended'
    | 'alert.created'
    | 'payroll.export.progress'
    | 'payroll.export.ready';
  payload: Record<string, any>;
  timestamp: string;
}

@Injectable()
export class RealtimeEventsService {
  private readonly subject = new Subject<TenantRealtimeEvent>();

  emit(tenantId: string, event: TenantRealtimeEvent['event'], payload: Record<string, any>) {
    this.subject.next({
      tenantId,
      event,
      payload,
      timestamp: new Date().toISOString(),
    });
  }

  streamForTenant(tenantId: string): Observable<MessageEvent> {
    return this.subject.asObservable().pipe(
      filter((msg) => msg.tenantId === tenantId),
      map(
        (msg): MessageEvent => ({
          type: msg.event,
          data: {
            event: msg.event,
            timestamp: msg.timestamp,
            ...msg.payload,
          },
        }),
      ),
    );
  }
}

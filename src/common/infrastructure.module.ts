import { Global, Module } from '@nestjs/common';
import { RedisService } from './services/redis.service';
import { SmsGatewayService } from './services/sms-gateway.service';
import { NotificationsService } from './services/notifications.service';
import { RealtimeEventsService } from './services/realtime-events.service';

@Global()
@Module({
  providers: [
    RedisService,
    SmsGatewayService,
    NotificationsService,
    RealtimeEventsService,
  ],
  exports: [
    RedisService,
    SmsGatewayService,
    NotificationsService,
    RealtimeEventsService,
  ],
})
export class InfrastructureModule {}

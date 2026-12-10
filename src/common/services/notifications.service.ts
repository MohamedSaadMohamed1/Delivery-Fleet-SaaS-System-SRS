import { Injectable, Logger } from '@nestjs/common';

export interface PushNotificationPayload {
  token?: string | null;
  driverId: string;
  tenantId: string;
  title: string;
  body: string;
  data?: Record<string, string>;
}

@Injectable()
export class NotificationsService {
  private readonly logger = new Logger(NotificationsService.name);

  async sendToDriver(payload: PushNotificationPayload): Promise<{ sent: boolean; channel: string }> {
    const fcmKey = (process.env.FCM_SERVER_KEY || '').trim();
    if (!payload.token || !payload.token.trim()) {
      this.logger.debug(`[Push] Skipped (no FCM token) driver=${payload.driverId} title="${payload.title}"`);
      return { sent: false, channel: 'none' };
    }

    if (!fcmKey) {
      this.logger.log(
        `[Push:LOG] driver=${payload.driverId} tenant=${payload.tenantId} title="${payload.title}" body="${payload.body}"`,
      );
      return { sent: true, channel: 'log' };
    }

    try {
      const res = await fetch('https://fcm.googleapis.com/fcm/send', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `key=${fcmKey}`,
        },
        body: JSON.stringify({
          to: payload.token.trim(),
          priority: 'high',
          notification: {
            title: payload.title,
            body: payload.body,
            sound: 'default',
          },
          data: {
            tenant_id: payload.tenantId,
            driver_id: payload.driverId,
            ...(payload.data || {}),
          },
        }),
      });
      if (!res.ok) {
        const text = await res.text().catch(() => '');
        this.logger.warn(`FCM send error (${res.status}): ${text}`);
        return { sent: false, channel: 'fcm' };
      }
      return { sent: true, channel: 'fcm' };
    } catch (err: any) {
      this.logger.warn(`FCM transport error: ${err?.message || err}`);
      return { sent: false, channel: 'fcm' };
    }
  }
}

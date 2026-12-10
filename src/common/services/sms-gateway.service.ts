import { Injectable, Logger } from '@nestjs/common';

export interface SmsResult {
  delivered: boolean;
  provider: string;
  messageId?: string;
}

@Injectable()
export class SmsGatewayService {
  private readonly logger = new Logger(SmsGatewayService.name);

  private normalizeSaudiPhone(phone: string): string {
    const digits = phone.replace(/[^0-9]/g, '');
    if (digits.startsWith('966')) return digits;
    if (digits.startsWith('05') && digits.length === 10) return `966${digits.slice(1)}`;
    if (digits.startsWith('5') && digits.length === 9) return `966${digits}`;
    return digits;
  }

  async sendOtpSms(phone: string, code: string): Promise<SmsResult> {
    const provider = (process.env.SMS_PROVIDER || 'log').trim().toLowerCase();
    const apiKey = (process.env.SMS_API_KEY || '').trim();
    const sender = (process.env.SMS_SENDER_ID || 'Asateel').trim();
    const recipient = this.normalizeSaudiPhone(phone);
    const body = `رمز التحقق لتطبيق أساطيل هو: ${code} (صالح لمدة 5 دقائق). لا تشاركه مع أحد.`;

    if (provider === 'unifonic' && apiKey) {
      const form = new URLSearchParams({
        AppSid: apiKey,
        SenderID: sender,
        Recipient: recipient,
        Body: body,
      });
      const res = await fetch('https://el.cloud.unifonic.com/rest/SMS/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
        body: form.toString(),
      });
      const data: any = await res.json().catch(() => ({}));
      if (!res.ok || data?.success === false) {
        this.logger.error(`Unifonic SMS failed: ${JSON.stringify(data)}`);
        throw new Error('تعذر إرسال رسالة التحقق عبر مزود SMS');
      }
      return { delivered: true, provider: 'unifonic', messageId: String(data?.data?.MessageID || '') };
    }

    if (provider === 'taqnyat' && apiKey) {
      const res = await fetch('https://api.taqnyat.sa/v1/messages', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          recipients: [recipient],
          body,
          sender,
        }),
      });
      const data: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        this.logger.error(`Taqnyat SMS failed: ${JSON.stringify(data)}`);
        throw new Error('تعذر إرسال رسالة التحقق عبر Taqnyat');
      }
      return { delivered: true, provider: 'taqnyat', messageId: String(data?.messageId || '') };
    }

    if (provider === 'twilio' && apiKey && process.env.TWILIO_ACCOUNT_SID) {
      const sid = process.env.TWILIO_ACCOUNT_SID;
      const from = process.env.TWILIO_FROM_NUMBER || sender;
      const auth = Buffer.from(`${sid}:${apiKey}`).toString('base64');
      const form = new URLSearchParams({ To: `+${recipient}`, From: from, Body: body });
      const res = await fetch(
        `https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/x-www-form-urlencoded',
            Authorization: `Basic ${auth}`,
          },
          body: form.toString(),
        },
      );
      const data: any = await res.json().catch(() => ({}));
      if (!res.ok) {
        this.logger.error(`Twilio SMS failed: ${JSON.stringify(data)}`);
        throw new Error('تعذر إرسال رسالة التحقق عبر Twilio');
      }
      return { delivered: true, provider: 'twilio', messageId: String(data?.sid || '') };
    }

    // Development / Sandbox Log Transport (never returns OTP in API response!)
    this.logger.log(`[SMS:${provider}] To=+${recipient} | Code=${code} (TTL 5m)`);
    return { delivered: true, provider: 'log' };
  }
}

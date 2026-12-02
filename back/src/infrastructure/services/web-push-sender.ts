import { ConfigService } from '@nestjs/config';
import * as webPush from 'web-push';
import {
  IPushSender,
  PushNotificationPayload,
} from '../../application/services/push-sender.interface';
import { PushSubscription } from '../../domain/entities/push-subscription.entity';

export class WebPushSender implements IPushSender {
  private readonly isConfigured: boolean;

  constructor(private readonly configService: ConfigService) {
    const publicKey = this.configService.get<string>('VAPID_PUBLIC_KEY');
    const privateKey = this.configService.get<string>('VAPID_PRIVATE_KEY');
    this.isConfigured = Boolean(publicKey && privateKey);

    if (this.isConfigured) {
      const subject =
        this.configService.get<string>('VAPID_SUBJECT') ??
        'mailto:noreply@homeez.fr';
      webPush.setVapidDetails(
        subject,
        publicKey as string,
        privateKey as string,
      );
    }
  }

  async send(
    subscription: PushSubscription,
    payload: PushNotificationPayload,
  ): Promise<void> {
    if (!this.isConfigured) {
      console.log(
        `[SIMULATED PUSH] to=${subscription.endpoint} title="${payload.title}" body="${payload.body}"`,
      );
      return;
    }

    try {
      await webPush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.p256dh,
            auth: subscription.auth,
          },
        },
        JSON.stringify(payload),
      );
    } catch (error) {
      console.warn(
        `Push delivery failed for subscription ${subscription.id}:`,
        error instanceof Error ? error.message : error,
      );
      throw error;
    }
  }
}
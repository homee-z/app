import { Logger } from '@nestjs/common';
import webpush from 'web-push';
import {
  IPushSender,
  PushNotificationPayload,
  PushSendResult,
} from '../../application/services/push-sender.interface';
import { PushSubscription } from '../../domain/entities/push-subscription.entity';

export class WebPushSender implements IPushSender {
  private readonly logger = new Logger(WebPushSender.name);
  private readonly configured: boolean;

  constructor() {
    const publicKey = process.env.VAPID_PUBLIC_KEY?.trim();
    const privateKey = process.env.VAPID_PRIVATE_KEY?.trim();
    const subject =
      process.env.VAPID_SUBJECT?.trim() || 'mailto:contact@home-ez.app';

    if (publicKey && privateKey) {
      webpush.setVapidDetails(subject, publicKey, privateKey);
      this.configured = true;
    } else {
      this.configured = false;
    }
  }

  isConfigured(): boolean {
    return this.configured;
  }

  async send(
    subscription: PushSubscription,
    payload: PushNotificationPayload,
  ): Promise<PushSendResult> {
    if (!this.configured) {
      return 'failed';
    }

    try {
      await webpush.sendNotification(
        {
          endpoint: subscription.endpoint,
          keys: {
            p256dh: subscription.p256dh,
            auth: subscription.auth,
          },
        },
        JSON.stringify(payload),
      );
      return 'sent';
    } catch (error: unknown) {
      const statusCode =
        typeof error === 'object' && error !== null && 'statusCode' in error
          ? Number((error as { statusCode?: unknown }).statusCode)
          : undefined;

      if (statusCode === 404 || statusCode === 410) {
        return 'expired';
      }

      this.logger.warn(
        `Échec d'envoi Web Push (${statusCode ?? 'unknown'}) pour l'abonnement ${subscription.id}`,
      );
      return 'failed';
    }
  }
}


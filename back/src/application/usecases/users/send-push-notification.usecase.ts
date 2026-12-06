import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';
import { NotificationPreferencesRepositoryInterface } from '../../repositories/notification-preferences.repository.interface';
import { PushSubscriptionRepositoryInterface } from '../../repositories/push-subscription.repository.interface';
import {
  IPushSender,
  PushNotificationPayload,
} from '../../services/push-sender.interface';

export interface SendPushOptions {
  ignorePreference?: boolean;
}

export interface SendPushSummary {
  configured: boolean;
  sent: number;
  removed: number;
}

export class SendPushNotificationUsecase {
  constructor(
    private readonly subscriptions: PushSubscriptionRepositoryInterface,
    private readonly preferences: NotificationPreferencesRepositoryInterface,
    private readonly pushSender: IPushSender,
  ) {}

  async execute(
    userId: string,
    payload: PushNotificationPayload,
    options: SendPushOptions = {},
  ): Promise<SendPushSummary> {
    if (!this.pushSender.isConfigured()) {
      return { configured: false, sent: 0, removed: 0 };
    }

    if (!options.ignorePreference) {
      const prefs =
        (await this.preferences.findByUser(userId)) ??
        NotificationPreferences.defaults(userId);
      if (!prefs.pushEnabled) {
        return { configured: true, sent: 0, removed: 0 };
      }
    }

    const subs = await this.subscriptions.findByUser(userId);
    let sent = 0;
    let removed = 0;

    for (const sub of subs) {
      const result = await this.pushSender.send(sub, payload);
      if (result === 'sent') {
        sent += 1;
      } else if (result === 'expired') {
        await this.subscriptions.delete(sub.id);
        removed += 1;
      }
    }

    return { configured: true, sent, removed };
  }
}


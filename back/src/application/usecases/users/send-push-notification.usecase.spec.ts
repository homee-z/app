import { PushSubscription } from '../../../domain/entities/push-subscription.entity';
import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';
import { NotificationPreferencesInMemoryRepository } from '../../../infrastructure/repositories/in-memory/notification-preferences.in-memory.repository';
import { PushSubscriptionInMemoryRepository } from '../../../infrastructure/repositories/in-memory/push-subscription.in-memory.repository';
import {
  IPushSender,
  PushNotificationPayload,
  PushSendResult,
} from '../../services/push-sender.interface';
import { SendPushNotificationUsecase } from './send-push-notification.usecase';

class FakePushSender implements IPushSender {
  configured = true;
  results = new Map<string, PushSendResult>();
  sentPayloads: Array<{ endpoint: string; payload: PushNotificationPayload }> =
    [];

  isConfigured(): boolean {
    return this.configured;
  }

  async send(
    subscription: PushSubscription,
    payload: PushNotificationPayload,
  ): Promise<PushSendResult> {
    const result = this.results.get(subscription.endpoint) ?? 'sent';
    if (result === 'sent') {
      this.sentPayloads.push({ endpoint: subscription.endpoint, payload });
    }
    return result;
  }
}

describe('SendPushNotificationUsecase', () => {
  let subs: PushSubscriptionInMemoryRepository;
  let prefs: NotificationPreferencesInMemoryRepository;
  let sender: FakePushSender;
  let usecase: SendPushNotificationUsecase;

  beforeEach(() => {
    subs = new PushSubscriptionInMemoryRepository();
    prefs = new NotificationPreferencesInMemoryRepository();
    sender = new FakePushSender();
    usecase = new SendPushNotificationUsecase(subs, prefs, sender);
  });

  it('does not send when pushEnabled preference is false', async () => {
    await subs.save(
      new PushSubscription({
        id: 's1',
        userId: 'u1',
        endpoint: 'https://push.test/1',
        p256dh: 'k1',
        auth: 'a1',
      }),
    );

    const summary = await usecase.execute('u1', {
      title: 'Test',
      body: 'Body',
    });

    expect(summary).toEqual({ configured: true, sent: 0, removed: 0 });
    expect(sender.sentPayloads).toHaveLength(0);
  });

  it('sends to active subscriptions and deletes expired ones when pushEnabled is true', async () => {
    const p = NotificationPreferences.defaults('u1');
    p.apply({ pushEnabled: true });
    await prefs.save(p);

    await subs.save(
      new PushSubscription({
        id: 's1',
        userId: 'u1',
        endpoint: 'https://push.test/ok',
        p256dh: 'k1',
        auth: 'a1',
      }),
    );
    await subs.save(
      new PushSubscription({
        id: 's2',
        userId: 'u1',
        endpoint: 'https://push.test/expired',
        p256dh: 'k2',
        auth: 'a2',
      }),
    );
    sender.results.set('https://push.test/expired', 'expired');

    const summary = await usecase.execute('u1', {
      title: "Homee'z",
      body: 'Rappel corvée',
      url: '/corvees',
    });

    expect(summary).toEqual({ configured: true, sent: 1, removed: 1 });
    expect(sender.sentPayloads).toHaveLength(1);
    expect(sender.sentPayloads[0].endpoint).toBe('https://push.test/ok');
    expect(await subs.findByUser('u1')).toHaveLength(1);
  });

  it('returns configured=false when VAPID keys are not configured', async () => {
    sender.configured = false;

    const summary = await usecase.execute(
      'u1',
      { title: 'Test', body: 'Body' },
      { ignorePreference: true },
    );

    expect(summary).toEqual({ configured: false, sent: 0, removed: 0 });
  });
});


import { randomUUID } from 'crypto';
import { PushSubscriptionRepositoryInterface } from '../../repositories/push-subscription.repository.interface';
import { PushSubscription } from '../../../domain/entities/push-subscription.entity';

export interface PushSubscriptionInput {
  endpoint: string;
  p256dh: string;
  auth: string;
}

export class RegisterPushSubscriptionUsecase {
  constructor(
    private readonly subscriptions: PushSubscriptionRepositoryInterface,
  ) {}

  async execute(userId: string, input: PushSubscriptionInput): Promise<void> {
    const subscription = new PushSubscription({
      id: randomUUID(),
      userId,
      endpoint: input.endpoint,
      p256dh: input.p256dh,
      auth: input.auth,
    });
    const existing = await this.subscriptions.findByEndpoint(input.endpoint);
    if (existing) {
      if (
        existing.userId === userId &&
        existing.p256dh === input.p256dh &&
        existing.auth === input.auth
      ) {
        return;
      }
      await this.subscriptions.delete(existing.id);
    }
    await this.subscriptions.save(subscription);
  }
}

export class RemovePushSubscriptionUsecase {
  constructor(
    private readonly subscriptions: PushSubscriptionRepositoryInterface,
  ) {}

  async execute(userId: string, endpoint: string): Promise<void> {
    const existing = await this.subscriptions.findByEndpoint(endpoint);
    if (existing && existing.userId === userId) {
      await this.subscriptions.delete(existing.id);
    }
  }
}

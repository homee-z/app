import { PushSubscription } from '../../../domain/entities/push-subscription.entity';
import { PushSubscriptionRepositoryInterface } from '../../../application/repositories/push-subscription.repository.interface';

export class PushSubscriptionInMemoryRepository implements PushSubscriptionRepositoryInterface {
  private items: PushSubscription[] = [];

  async findByEndpoint(endpoint: string) {
    return this.items.find((s) => s.endpoint === endpoint) ?? null;
  }

  async findByUser(userId: string) {
    return this.items.filter((s) => s.userId === userId);
  }

  async save(subscription: PushSubscription) {
    if (this.items.some((s) => s.endpoint === subscription.endpoint)) {
      throw new Error('Duplicate push subscription endpoint');
    }
    this.items.push(subscription);
  }

  async delete(id: string) {
    this.items = this.items.filter((s) => s.id !== id);
  }
}

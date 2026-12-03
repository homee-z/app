import { PushSubscription } from '../../domain/entities/push-subscription.entity';

export const PUSH_SUBSCRIPTION_REPOSITORY = Symbol(
  'PUSH_SUBSCRIPTION_REPOSITORY',
);

export interface PushSubscriptionRepositoryInterface {
  findByEndpoint(endpoint: string): Promise<PushSubscription | null>;
  findByUser(userId: string): Promise<PushSubscription[]>;
  save(subscription: PushSubscription): Promise<void>;
  delete(id: string): Promise<void>;
}

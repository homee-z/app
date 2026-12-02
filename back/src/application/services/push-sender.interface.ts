import { PushSubscription } from '../../domain/entities/push-subscription.entity';

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
}

export const PUSH_SENDER = Symbol('PUSH_SENDER');

export interface IPushSender {
  send(
    subscription: PushSubscription,
    payload: PushNotificationPayload,
  ): Promise<void>;
}
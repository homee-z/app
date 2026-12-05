import { PushSubscription } from '../../domain/entities/push-subscription.entity';

export interface PushNotificationPayload {
  title: string;
  body: string;
  url?: string;
}

export type PushSendResult = 'sent' | 'expired' | 'failed';

export const PUSH_SENDER = Symbol('PUSH_SENDER');

export interface IPushSender {
  isConfigured(): boolean;
  send(
    subscription: PushSubscription,
    payload: PushNotificationPayload,
  ): Promise<PushSendResult>;
}


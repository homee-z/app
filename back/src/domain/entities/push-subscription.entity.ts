import { DomainError } from '../errors/domain.error';

export interface PushSubscriptionProps {
  id: string;
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
  createdAt?: Date;
}

export class PushSubscription {
  public readonly id: string;
  public readonly userId: string;
  public readonly endpoint: string;
  public readonly p256dh: string;
  public readonly auth: string;
  public readonly createdAt: Date;

  constructor(props: PushSubscriptionProps) {
    if (!props.endpoint.startsWith('https://')) {
      throw new DomainError("L'adresse d'abonnement push doit être en https");
    }
    if (!props.p256dh || !props.auth) {
      throw new DomainError("Les clés de l'abonnement push sont requises");
    }
    this.id = props.id;
    this.userId = props.userId;
    this.endpoint = props.endpoint;
    this.p256dh = props.p256dh;
    this.auth = props.auth;
    this.createdAt = props.createdAt ?? new Date();
  }
}

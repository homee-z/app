import { NotificationPreferencesRepositoryInterface } from '../../repositories/notification-preferences.repository.interface';
import { PushSubscriptionRepositoryInterface } from '../../repositories/push-subscription.repository.interface';
import {
  IPushSender,
  PushNotificationPayload,
} from '../../services/push-sender.interface';
import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';

export interface NotifyUserCommand {
  userId: string;
  payload: PushNotificationPayload;
  requireChoreReminders?: boolean;
}

export class NotifyUserUsecase {
  constructor(
    private readonly preferencesRepository: NotificationPreferencesRepositoryInterface,
    private readonly pushSubscriptionRepository: PushSubscriptionRepositoryInterface,
    private readonly pushSender: IPushSender,
  ) {}

  async execute(command: NotifyUserCommand): Promise<void> {
    const preferences =
      (await this.preferencesRepository.findByUser(command.userId)) ??
      NotificationPreferences.defaults(command.userId);

    if (!preferences.pushEnabled) {
      return;
    }
    if (command.requireChoreReminders && !preferences.choreReminders) {
      return;
    }

    const subscriptions = await this.pushSubscriptionRepository.findByUser(
      command.userId,
    );

    await Promise.all(
      subscriptions.map((subscription) =>
        this.pushSender
          .send(subscription, command.payload)
          .catch(() => undefined),
      ),
    );
  }
}
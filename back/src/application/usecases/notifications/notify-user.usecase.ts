import { NotificationPreferencesRepositoryInterface } from '../../repositories/notification-preferences.repository.interface';
import { PushSubscriptionRepositoryInterface } from '../../repositories/push-subscription.repository.interface';
import { IUserRepository } from '../../repositories/user.repository.interface';
import {
  IPushSender,
  PushNotificationPayload,
} from '../../services/push-sender.interface';
import { IMailSender } from '../../services/mail-sender.interface';
import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';

export interface NotifyUserMailContent {
  subject: string;
  html: string;
}

export interface NotifyUserCommand {
  userId: string;
  payload: PushNotificationPayload;
  requireChoreReminders?: boolean;
  mail?: NotifyUserMailContent;
}

export class NotifyUserUsecase {
  constructor(
    private readonly preferencesRepository: NotificationPreferencesRepositoryInterface,
    private readonly pushSubscriptionRepository: PushSubscriptionRepositoryInterface,
    private readonly pushSender: IPushSender,
    private readonly userRepository: IUserRepository,
    private readonly mailSender: IMailSender,
  ) {}

  async execute(command: NotifyUserCommand): Promise<void> {
    const preferences =
      (await this.preferencesRepository.findByUser(command.userId)) ??
      NotificationPreferences.defaults(command.userId);

    await Promise.all([
      this.sendPush(command, preferences),
      this.sendMail(command),
    ]);
  }

  private async sendPush(
    command: NotifyUserCommand,
    preferences: NotificationPreferences,
  ): Promise<void> {
    if (!preferences.pushEnabled) return;
    if (command.requireChoreReminders && !preferences.choreReminders) return;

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

  private async sendMail(command: NotifyUserCommand): Promise<void> {
    if (!command.mail) return;

    const user = await this.userRepository.findById(command.userId);
    if (!user) return;

    await this.mailSender
      .sendMail({
        to: user.email.value,
        subject: command.mail.subject,
        html: command.mail.html,
      })
      .catch(() => undefined);
  }
}
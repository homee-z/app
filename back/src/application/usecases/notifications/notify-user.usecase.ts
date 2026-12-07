import { NotificationPreferencesRepositoryInterface } from '../../repositories/notification-preferences.repository.interface';
import { IUserRepository } from '../../repositories/user.repository.interface';
import { PushNotificationPayload } from '../../services/push-sender.interface';
import { IMailSender } from '../../services/mail-sender.interface';
import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';
import { SendPushNotificationUsecase } from '../users/send-push-notification.usecase';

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
    private readonly sendPushNotification: SendPushNotificationUsecase,
    private readonly userRepository: IUserRepository,
    private readonly mailSender: IMailSender,
  ) {}

  async execute(command: NotifyUserCommand): Promise<void> {
    await Promise.all([this.sendPush(command), this.sendMail(command)]);
  }

  private async sendPush(command: NotifyUserCommand): Promise<void> {
    if (command.requireChoreReminders) {
      const preferences =
        (await this.preferencesRepository.findByUser(command.userId)) ??
        NotificationPreferences.defaults(command.userId);
      if (!preferences.choreReminders) return;
    }

    await this.sendPushNotification.execute(command.userId, command.payload);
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
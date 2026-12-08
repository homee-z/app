import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth/auth.module';
import { NOTIFICATION_PREFERENCES_REPOSITORY } from '../../../../application/repositories/notification-preferences.repository.interface';
import { USER_REPOSITORY } from '../../../../application/repositories/user.repository.interface';
import { MAIL_SENDER } from '../../../../application/services/mail-sender.interface';
import { SendPushNotificationUsecase } from '../../../../application/usecases/users/send-push-notification.usecase';
import { NotifyUserUsecase } from '../../../../application/usecases/notifications/notify-user.usecase';

@Module({
  imports: [UsersModule, AuthModule],
  providers: [
    {
      provide: NotifyUserUsecase,
      useFactory: (
        preferencesRepository,
        sendPushNotification,
        userRepository,
        mailSender,
      ) =>
        new NotifyUserUsecase(
          preferencesRepository,
          sendPushNotification,
          userRepository,
          mailSender,
        ),
      inject: [
        NOTIFICATION_PREFERENCES_REPOSITORY,
        SendPushNotificationUsecase,
        USER_REPOSITORY,
        MAIL_SENDER,
      ],
    },
  ],
  exports: [NotifyUserUsecase],
})
export class NotificationsModule {}
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersModule } from '../users/users.module';
import { AuthModule } from '../auth.module';
import { NOTIFICATION_PREFERENCES_REPOSITORY } from '../../../../application/repositories/notification-preferences.repository.interface';
import { PUSH_SUBSCRIPTION_REPOSITORY } from '../../../../application/repositories/push-subscription.repository.interface';
import { USER_REPOSITORY } from '../../../../application/repositories/user.repository.interface';
import { PUSH_SENDER } from '../../../../application/services/push-sender.interface';
import { MAIL_SENDER } from '../../../../application/services/mail-sender.interface';
import { WebPushSender } from '../../../services/web-push-sender';
import { NotifyUserUsecase } from '../../../../application/usecases/notifications/notify-user.usecase';

@Module({
  imports: [UsersModule, AuthModule],
  providers: [
    {
      provide: PUSH_SENDER,
      useFactory: (configService: ConfigService) =>
        new WebPushSender(configService),
      inject: [ConfigService],
    },
    {
      provide: NotifyUserUsecase,
      useFactory: (
        preferencesRepository,
        pushSubscriptionRepository,
        pushSender,
        userRepository,
        mailSender,
      ) =>
        new NotifyUserUsecase(
          preferencesRepository,
          pushSubscriptionRepository,
          pushSender,
          userRepository,
          mailSender,
        ),
      inject: [
        NOTIFICATION_PREFERENCES_REPOSITORY,
        PUSH_SUBSCRIPTION_REPOSITORY,
        PUSH_SENDER,
        USER_REPOSITORY,
        MAIL_SENDER,
      ],
    },
  ],
  exports: [NotifyUserUsecase],
})
export class NotificationsModule {}
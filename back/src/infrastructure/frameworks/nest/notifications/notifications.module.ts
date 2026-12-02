import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { UsersModule } from '../users/users.module';
import { NOTIFICATION_PREFERENCES_REPOSITORY } from '../../../../application/repositories/notification-preferences.repository.interface';
import { PUSH_SUBSCRIPTION_REPOSITORY } from '../../../../application/repositories/push-subscription.repository.interface';
import { PUSH_SENDER } from '../../../../application/services/push-sender.interface';
import { WebPushSender } from '../../../services/web-push-sender';
import { NotifyUserUsecase } from '../../../../application/usecases/notifications/notify-user.usecase';

@Module({
  imports: [UsersModule],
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
      ) =>
        new NotifyUserUsecase(
          preferencesRepository,
          pushSubscriptionRepository,
          pushSender,
        ),
      inject: [
        NOTIFICATION_PREFERENCES_REPOSITORY,
        PUSH_SUBSCRIPTION_REPOSITORY,
        PUSH_SENDER,
      ],
    },
  ],
  exports: [NotifyUserUsecase],
})
export class NotificationsModule {}
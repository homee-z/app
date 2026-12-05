import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UserOrmEntity } from '../../../repositories/postgres/user.orm-entity';
import { UserPostgresRepository } from '../../../repositories/postgres/user.postgres.repository';
import { UserSessionOrmEntity } from '../../../repositories/postgres/user-session.orm-entity';
import { PostgresUserSessionRepository } from '../../../repositories/postgres/user-session.postgres.repository';
import { HouseholdMemberOrmEntity } from '../../../repositories/postgres/household-member.orm-entity';
import { HouseholdMemberPostgresRepository } from '../../../repositories/postgres/household-member.postgres.repository';
import { HouseholdOrmEntity } from '../../../repositories/postgres/household.orm-entity';
import { HouseholdPostgresRepository } from '../../../repositories/postgres/household.postgres.repository';
import { BcryptPasswordHasher } from '../../../services/bcrypt-password-hasher';
import { LocalAvatarStorage } from '../../../services/local-avatar-storage';
import { WebPushSender } from '../../../services/web-push-sender';
import { NotificationPreferencesOrmEntity } from '../../../repositories/postgres/notification-preferences.orm-entity';
import { NotificationPreferencesPostgresRepository } from '../../../repositories/postgres/notification-preferences.postgres.repository';
import { PushSubscriptionOrmEntity } from '../../../repositories/postgres/push-subscription.orm-entity';
import { PushSubscriptionPostgresRepository } from '../../../repositories/postgres/push-subscription.postgres.repository';
import {
  NOTIFICATION_PREFERENCES_REPOSITORY,
  NotificationPreferencesRepositoryInterface,
} from '../../../../application/repositories/notification-preferences.repository.interface';
import {
  PUSH_SUBSCRIPTION_REPOSITORY,
  PushSubscriptionRepositoryInterface,
} from '../../../../application/repositories/push-subscription.repository.interface';
import {
  AVATAR_STORAGE,
  AvatarStorageInterface,
} from '../../../../application/services/avatar-storage.interface';
import { UploadAvatarUsecase } from '../../../../application/usecases/users/upload-avatar.usecase';
import { DeleteAvatarUsecase } from '../../../../application/usecases/users/delete-avatar.usecase';
import {
  GetNotificationPreferencesUsecase,
  UpdateNotificationPreferencesUsecase,
} from '../../../../application/usecases/users/notification-preferences.usecase';
import {
  RegisterPushSubscriptionUsecase,
  RemovePushSubscriptionUsecase,
} from '../../../../application/usecases/users/push-subscription.usecase';
import { SendPushNotificationUsecase } from '../../../../application/usecases/users/send-push-notification.usecase';
import {
  IPushSender,
  PUSH_SENDER,
} from '../../../../application/services/push-sender.interface';
import {
  USER_REPOSITORY,
  UserRepositoryInterface,
} from '../../../../application/repositories/user.repository.interface';
import {
  IUserSessionRepository,
  USER_SESSION_REPOSITORY,
} from '../../../../application/repositories/user-session.repository.interface';
import {
  HOUSEHOLD_MEMBER_REPOSITORY,
  HouseholdMemberRepositoryInterface,
} from '../../../../application/repositories/household-member.repository.interface';
import {
  HOUSEHOLD_REPOSITORY,
  HouseholdRepositoryInterface,
} from '../../../../application/repositories/household.repository.interface';
import {
  IPasswordHasher,
  PASSWORD_HASHER,
} from '../../../../application/services/password-hasher.interface';
import { GetProfileUsecase } from '../../../../application/usecases/users/get-profile.usecase';
import { UpdateProfileUsecase } from '../../../../application/usecases/users/update-profile.usecase';
import {
  DeleteAccountUsecase,
  DeletableUserRepository,
} from '../../../../application/usecases/users/delete-account.usecase';

@Module({
  imports: [
    TypeOrmModule.forFeature([
      UserOrmEntity,
      UserSessionOrmEntity,
      HouseholdMemberOrmEntity,
      HouseholdOrmEntity,
      NotificationPreferencesOrmEntity,
      PushSubscriptionOrmEntity,
    ]),
  ],
  providers: [
    { provide: USER_REPOSITORY, useClass: UserPostgresRepository },
    {
      provide: USER_SESSION_REPOSITORY,
      useClass: PostgresUserSessionRepository,
    },
    { provide: PASSWORD_HASHER, useClass: BcryptPasswordHasher },
    {
      provide: HOUSEHOLD_MEMBER_REPOSITORY,
      useClass: HouseholdMemberPostgresRepository,
    },
    { provide: HOUSEHOLD_REPOSITORY, useClass: HouseholdPostgresRepository },
    { provide: AVATAR_STORAGE, useClass: LocalAvatarStorage },
    { provide: PUSH_SENDER, useClass: WebPushSender },
    {
      provide: NOTIFICATION_PREFERENCES_REPOSITORY,
      useClass: NotificationPreferencesPostgresRepository,
    },
    {
      provide: PUSH_SUBSCRIPTION_REPOSITORY,
      useClass: PushSubscriptionPostgresRepository,
    },
    {
      provide: UploadAvatarUsecase,
      useFactory: (
        repo: UserRepositoryInterface,
        avatars: AvatarStorageInterface,
      ) => new UploadAvatarUsecase(repo, avatars),
      inject: [USER_REPOSITORY, AVATAR_STORAGE],
    },
    {
      provide: DeleteAvatarUsecase,
      useFactory: (
        repo: UserRepositoryInterface,
        avatars: AvatarStorageInterface,
      ) => new DeleteAvatarUsecase(repo, avatars),
      inject: [USER_REPOSITORY, AVATAR_STORAGE],
    },
    {
      provide: GetNotificationPreferencesUsecase,
      useFactory: (prefs: NotificationPreferencesRepositoryInterface) =>
        new GetNotificationPreferencesUsecase(prefs),
      inject: [NOTIFICATION_PREFERENCES_REPOSITORY],
    },
    {
      provide: UpdateNotificationPreferencesUsecase,
      useFactory: (prefs: NotificationPreferencesRepositoryInterface) =>
        new UpdateNotificationPreferencesUsecase(prefs),
      inject: [NOTIFICATION_PREFERENCES_REPOSITORY],
    },
    {
      provide: RegisterPushSubscriptionUsecase,
      useFactory: (subs: PushSubscriptionRepositoryInterface) =>
        new RegisterPushSubscriptionUsecase(subs),
      inject: [PUSH_SUBSCRIPTION_REPOSITORY],
    },
    {
      provide: RemovePushSubscriptionUsecase,
      useFactory: (subs: PushSubscriptionRepositoryInterface) =>
        new RemovePushSubscriptionUsecase(subs),
      inject: [PUSH_SUBSCRIPTION_REPOSITORY],
    },
    {
      provide: SendPushNotificationUsecase,
      useFactory: (
        subs: PushSubscriptionRepositoryInterface,
        prefs: NotificationPreferencesRepositoryInterface,
        sender: IPushSender,
      ) => new SendPushNotificationUsecase(subs, prefs, sender),
      inject: [
        PUSH_SUBSCRIPTION_REPOSITORY,
        NOTIFICATION_PREFERENCES_REPOSITORY,
        PUSH_SENDER,
      ],
    },
    {
      provide: GetProfileUsecase,
      useFactory: (repo: UserRepositoryInterface) =>
        new GetProfileUsecase(repo),
      inject: [USER_REPOSITORY],
    },
    {
      provide: UpdateProfileUsecase,
      useFactory: (repo: UserRepositoryInterface, hasher: IPasswordHasher) =>
        new UpdateProfileUsecase(repo, hasher),
      inject: [USER_REPOSITORY, PASSWORD_HASHER],
    },
    {
      provide: DeleteAccountUsecase,
      useFactory: (
        repo: DeletableUserRepository,
        sessions: IUserSessionRepository,
        hasher: IPasswordHasher,
        members: HouseholdMemberRepositoryInterface,
        households: HouseholdRepositoryInterface,
        avatars: AvatarStorageInterface,
      ) =>
        new DeleteAccountUsecase(
          repo,
          sessions,
          hasher,
          members,
          households,
          avatars,
        ),
      inject: [
        USER_REPOSITORY,
        USER_SESSION_REPOSITORY,
        PASSWORD_HASHER,
        HOUSEHOLD_MEMBER_REPOSITORY,
        HOUSEHOLD_REPOSITORY,
        AVATAR_STORAGE,
      ],
    },
  ],
  exports: [
    USER_REPOSITORY,
    GetProfileUsecase,
    UpdateProfileUsecase,
    DeleteAccountUsecase,
    UploadAvatarUsecase,
    DeleteAvatarUsecase,
    GetNotificationPreferencesUsecase,
    UpdateNotificationPreferencesUsecase,
    RegisterPushSubscriptionUsecase,
    RemovePushSubscriptionUsecase,
    SendPushNotificationUsecase,
    AVATAR_STORAGE,
    PUSH_SENDER,
    PUSH_SUBSCRIPTION_REPOSITORY,
    NOTIFICATION_PREFERENCES_REPOSITORY,
  ],
})
export class UsersModule {}

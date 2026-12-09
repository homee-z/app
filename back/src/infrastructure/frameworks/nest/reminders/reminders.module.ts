import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { HouseholdsModule } from '../households/households.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ReminderOrmEntity } from '../../../repositories/postgres/reminder.orm-entity';
import { ReminderPostgresRepository } from '../../../repositories/postgres/reminder.postgres.repository';
import { PushReminderNotifier } from '../../../services/push-reminder-notifier';
import { NotifyUserUsecase } from '../../../../application/usecases/notifications/notify-user.usecase';
import {
  REMINDER_REPOSITORY,
  ReminderRepositoryInterface,
} from '../../../../application/repositories/reminder.repository.interface';
import {
  HOUSEHOLD_MEMBER_REPOSITORY,
  HouseholdMemberRepositoryInterface,
} from '../../../../application/repositories/household-member.repository.interface';
import {
  REMINDER_NOTIFIER,
  ReminderNotifierInterface,
} from '../../../../application/services/reminder-notifier.interface';
import { CreateReminderUseCase } from '../../../../application/usecases/reminders/create-reminder.usecase';
import { UpdateReminderUseCase } from '../../../../application/usecases/reminders/update-reminder.usecase';
import { DeleteReminderUseCase } from '../../../../application/usecases/reminders/delete-reminder.usecase';
import { ListRemindersUseCase } from '../../../../application/usecases/reminders/list-reminders.usecase';
import { DispatchDueRemindersUseCase } from '../../../../application/usecases/reminders/dispatch-due-reminders.usecase';
import { RemindersController } from './reminders.controller';
import { ReminderScheduler } from './reminder-scheduler';

type Reminders = ReminderRepositoryInterface;
type Members = HouseholdMemberRepositoryInterface;

@Module({
  imports: [
    TypeOrmModule.forFeature([ReminderOrmEntity]),
    AuthModule,
    HouseholdsModule,
    NotificationsModule,
  ],
  controllers: [RemindersController],
  providers: [
    { provide: REMINDER_REPOSITORY, useClass: ReminderPostgresRepository },
    {
      provide: REMINDER_NOTIFIER,
      useFactory: (notifyUser: NotifyUserUsecase) =>
        new PushReminderNotifier(notifyUser),
      inject: [NotifyUserUsecase],
    },
    {
      provide: CreateReminderUseCase,
      useFactory: (repo: Reminders, members: Members) =>
        new CreateReminderUseCase(repo, members),
      inject: [REMINDER_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY],
    },
    {
      provide: UpdateReminderUseCase,
      useFactory: (repo: Reminders, members: Members) =>
        new UpdateReminderUseCase(repo, members),
      inject: [REMINDER_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY],
    },
    {
      provide: DeleteReminderUseCase,
      useFactory: (repo: Reminders, members: Members) =>
        new DeleteReminderUseCase(repo, members),
      inject: [REMINDER_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY],
    },
    {
      provide: ListRemindersUseCase,
      useFactory: (repo: Reminders, members: Members) =>
        new ListRemindersUseCase(repo, members),
      inject: [REMINDER_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY],
    },
    {
      provide: DispatchDueRemindersUseCase,
      useFactory: (
        repo: Reminders,
        members: Members,
        notifier: ReminderNotifierInterface,
      ) => new DispatchDueRemindersUseCase(repo, members, notifier),
      inject: [
        REMINDER_REPOSITORY,
        HOUSEHOLD_MEMBER_REPOSITORY,
        REMINDER_NOTIFIER,
      ],
    },
    ReminderScheduler,
  ],
})
export class RemindersModule {}

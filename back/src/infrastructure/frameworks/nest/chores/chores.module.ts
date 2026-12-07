import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { HouseholdsModule } from '../households/households.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { ChoreOrmEntity } from '../../../repositories/postgres/chore.orm-entity';
import { ChorePostgresRepository } from '../../../repositories/postgres/chore.postgres.repository';
import { ReminderOrmEntity } from '../../../repositories/postgres/reminder.orm-entity';
import { ReminderPostgresRepository } from '../../../repositories/postgres/reminder.postgres.repository';
import { ChoreStreamService } from '../../../services/chore-stream.service';
import {
  CHORE_REPOSITORY,
  ChoreRepositoryInterface,
} from '../../../../application/repositories/chore.repository.interface';
import {
  HOUSEHOLD_MEMBER_REPOSITORY,
  HouseholdMemberRepositoryInterface,
} from '../../../../application/repositories/household-member.repository.interface';
import {
  CHORE_EVENTS,
  ChoreEventsInterface,
} from '../../../../application/services/chore-events.interface';
import {
  REMINDER_REPOSITORY,
  ReminderRepositoryInterface,
} from '../../../../application/repositories/reminder.repository.interface';
import { ChoreReminders } from '../../../../application/usecases/chores/chore-reminders';
import { CreateChoreUseCase } from '../../../../application/usecases/chores/create-chore.usecase';
import { UpdateChoreUseCase } from '../../../../application/usecases/chores/update-chore.usecase';
import { DeleteChoreUseCase } from '../../../../application/usecases/chores/delete-chore.usecase';
import { UpdateChoreStatusUseCase } from '../../../../application/usecases/chores/update-chore-status.usecase';
import { ListChoresUseCase } from '../../../../application/usecases/chores/list-chores.usecase';
import { WatchChoresUseCase } from '../../../../application/usecases/chores/watch-chores.usecase';
import { NotifyUserUsecase } from '../../../../application/usecases/notifications/notify-user.usecase';
import { ChoresController } from './chores.controller';

type Chores = ChoreRepositoryInterface;
type Members = HouseholdMemberRepositoryInterface;
type Events = ChoreEventsInterface;

const CHORE_DEPS = [
  CHORE_REPOSITORY,
  HOUSEHOLD_MEMBER_REPOSITORY,
  CHORE_EVENTS,
  ChoreReminders,
];

const CHORE_DEPS_WITH_NOTIFY = [...CHORE_DEPS, NotifyUserUsecase];

@Module({
  imports: [
    TypeOrmModule.forFeature([ChoreOrmEntity, ReminderOrmEntity]),
    AuthModule,
    HouseholdsModule,
    NotificationsModule,
  ],
  controllers: [ChoresController],
  providers: [
    { provide: CHORE_REPOSITORY, useClass: ChorePostgresRepository },
    ChoreStreamService,
    { provide: REMINDER_REPOSITORY, useClass: ReminderPostgresRepository },
    {
      provide: ChoreReminders,
      useFactory: (reminders: ReminderRepositoryInterface) =>
        new ChoreReminders(reminders),
      inject: [REMINDER_REPOSITORY],
    },
    { provide: CHORE_EVENTS, useExisting: ChoreStreamService },
    {
      provide: CreateChoreUseCase,
      useFactory: (
        repo: Chores,
        members: Members,
        events: Events,
        reminders: ChoreReminders,
        notifyUser: NotifyUserUsecase,
      ) => new CreateChoreUseCase(repo, members, events, reminders, notifyUser),
      inject: CHORE_DEPS_WITH_NOTIFY,
    },
    {
      provide: UpdateChoreUseCase,
      useFactory: (
        repo: Chores,
        members: Members,
        events: Events,
        reminders: ChoreReminders,
        notifyUser: NotifyUserUsecase,
      ) => new UpdateChoreUseCase(repo, members, events, reminders, notifyUser),
      inject: CHORE_DEPS_WITH_NOTIFY,
    },
    {
      provide: DeleteChoreUseCase,
      useFactory: (
        repo: Chores,
        members: Members,
        events: Events,
        reminders: ChoreReminders,
      ) => new DeleteChoreUseCase(repo, members, events, reminders),
      inject: CHORE_DEPS,
    },
    {
      provide: UpdateChoreStatusUseCase,
      useFactory: (
        repo: Chores,
        members: Members,
        events: Events,
        reminders: ChoreReminders,
      ) => new UpdateChoreStatusUseCase(repo, members, events, reminders),
      inject: CHORE_DEPS,
    },
    {
      provide: ListChoresUseCase,
      useFactory: (repo: Chores, members: Members, reminders: ChoreReminders) =>
        new ListChoresUseCase(repo, members, reminders),
      inject: [CHORE_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY, ChoreReminders],
    },
    {
      provide: WatchChoresUseCase,
      useFactory: (members: Members, events: Events) =>
        new WatchChoresUseCase(members, events),
      inject: [HOUSEHOLD_MEMBER_REPOSITORY, CHORE_EVENTS],
    },
  ],
  exports: [CHORE_REPOSITORY],
})
export class ChoresModule {}

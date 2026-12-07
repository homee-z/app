import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { HouseholdsModule } from '../households/households.module';
import { EventOrmEntity } from '../../../repositories/postgres/event.orm-entity';
import { EventPostgresRepository } from '../../../repositories/postgres/event.postgres.repository';
import { EventStreamService } from '../../../services/event-stream.service';
import {
  EVENT_REPOSITORY,
  EventRepositoryInterface,
} from '../../../../application/repositories/event.repository.interface';
import {
  HOUSEHOLD_MEMBER_REPOSITORY,
  HouseholdMemberRepositoryInterface,
} from '../../../../application/repositories/household-member.repository.interface';
import {
  EVENT_CHANGES,
  EventChangesInterface,
} from '../../../../application/services/event-changes.interface';
import { CreateEventUseCase } from '../../../../application/usecases/events/create-event.usecase';
import { UpdateEventUseCase } from '../../../../application/usecases/events/update-event.usecase';
import { DeleteEventUseCase } from '../../../../application/usecases/events/delete-event.usecase';
import { ListEventsUseCase } from '../../../../application/usecases/events/list-events.usecase';
import { WatchEventsUseCase } from '../../../../application/usecases/events/watch-events.usecase';
import { EventsController } from './events.controller';

type Events = EventRepositoryInterface;
type Members = HouseholdMemberRepositoryInterface;
type Changes = EventChangesInterface;

@Module({
  imports: [
    TypeOrmModule.forFeature([EventOrmEntity]),
    AuthModule,
    HouseholdsModule,
  ],
  controllers: [EventsController],
  providers: [
    { provide: EVENT_REPOSITORY, useClass: EventPostgresRepository },
    EventStreamService,
    { provide: EVENT_CHANGES, useExisting: EventStreamService },
    {
      provide: CreateEventUseCase,
      useFactory: (repo: Events, members: Members, changes: Changes) =>
        new CreateEventUseCase(repo, members, changes),
      inject: [EVENT_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY, EVENT_CHANGES],
    },
    {
      provide: UpdateEventUseCase,
      useFactory: (repo: Events, members: Members, changes: Changes) =>
        new UpdateEventUseCase(repo, members, changes),
      inject: [EVENT_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY, EVENT_CHANGES],
    },
    {
      provide: DeleteEventUseCase,
      useFactory: (repo: Events, members: Members, changes: Changes) =>
        new DeleteEventUseCase(repo, members, changes),
      inject: [EVENT_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY, EVENT_CHANGES],
    },
    {
      provide: ListEventsUseCase,
      useFactory: (repo: Events, members: Members) =>
        new ListEventsUseCase(repo, members),
      inject: [EVENT_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY],
    },
    {
      provide: WatchEventsUseCase,
      useFactory: (members: Members, changes: Changes) =>
        new WatchEventsUseCase(members, changes),
      inject: [HOUSEHOLD_MEMBER_REPOSITORY, EVENT_CHANGES],
    },
  ],
})
export class EventsModule {}

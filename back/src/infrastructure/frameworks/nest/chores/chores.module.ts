import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth.module';
import { HouseholdsModule } from '../households/households.module';
import { ChoreOrmEntity } from '../../../repositories/postgres/chore.orm-entity';
import { ChorePostgresRepository } from '../../../repositories/postgres/chore.postgres.repository';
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
import { CreateChoreUseCase } from '../../../../application/usecases/chores/create-chore.usecase';
import { UpdateChoreUseCase } from '../../../../application/usecases/chores/update-chore.usecase';
import { DeleteChoreUseCase } from '../../../../application/usecases/chores/delete-chore.usecase';
import { UpdateChoreStatusUseCase } from '../../../../application/usecases/chores/update-chore-status.usecase';
import { ListChoresUseCase } from '../../../../application/usecases/chores/list-chores.usecase';
import { WatchChoresUseCase } from '../../../../application/usecases/chores/watch-chores.usecase';
import { ChoresController } from './chores.controller';

type Chores = ChoreRepositoryInterface;
type Members = HouseholdMemberRepositoryInterface;
type Events = ChoreEventsInterface;

@Module({
  imports: [
    TypeOrmModule.forFeature([ChoreOrmEntity]),
    AuthModule,
    HouseholdsModule,
  ],
  controllers: [ChoresController],
  providers: [
    { provide: CHORE_REPOSITORY, useClass: ChorePostgresRepository },
    ChoreStreamService,
    { provide: CHORE_EVENTS, useExisting: ChoreStreamService },
    {
      provide: CreateChoreUseCase,
      useFactory: (repo: Chores, members: Members, events: Events) =>
        new CreateChoreUseCase(repo, members, events),
      inject: [CHORE_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY, CHORE_EVENTS],
    },
    {
      provide: UpdateChoreUseCase,
      useFactory: (repo: Chores, members: Members, events: Events) =>
        new UpdateChoreUseCase(repo, members, events),
      inject: [CHORE_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY, CHORE_EVENTS],
    },
    {
      provide: DeleteChoreUseCase,
      useFactory: (repo: Chores, members: Members, events: Events) =>
        new DeleteChoreUseCase(repo, members, events),
      inject: [CHORE_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY, CHORE_EVENTS],
    },
    {
      provide: UpdateChoreStatusUseCase,
      useFactory: (repo: Chores, members: Members, events: Events) =>
        new UpdateChoreStatusUseCase(repo, members, events),
      inject: [CHORE_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY, CHORE_EVENTS],
    },
    {
      provide: ListChoresUseCase,
      useFactory: (repo: Chores, members: Members) =>
        new ListChoresUseCase(repo, members),
      inject: [CHORE_REPOSITORY, HOUSEHOLD_MEMBER_REPOSITORY],
    },
    {
      provide: WatchChoresUseCase,
      useFactory: (members: Members, events: Events) =>
        new WatchChoresUseCase(members, events),
      inject: [HOUSEHOLD_MEMBER_REPOSITORY, CHORE_EVENTS],
    },
  ],
})
export class ChoresModule {}

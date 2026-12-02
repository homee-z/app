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
      ) =>
        new DeleteAccountUsecase(repo, sessions, hasher, members, households),
      inject: [
        USER_REPOSITORY,
        USER_SESSION_REPOSITORY,
        PASSWORD_HASHER,
        HOUSEHOLD_MEMBER_REPOSITORY,
        HOUSEHOLD_REPOSITORY,
      ],
    },
  ],
  exports: [
    USER_REPOSITORY,
    GetProfileUsecase,
    UpdateProfileUsecase,
    DeleteAccountUsecase,
  ],
})
export class UsersModule {}

import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { UsersModule } from '../users/users.module';
import { InMemoryUserRepository } from '../../../repositories/in-memory/user.in-memory.repository';
import { BcryptPasswordHasher } from '../../../services/bcrypt-password-hasher';
import { NodemailerMailSender } from '../../../services/nodemailer-mail-sender';
import { BrevoMailSender } from '../../../services/brevo-mail-sender';
import { HomeezAuthMailer } from '../../../services/homeez-auth-mailer';
import { OtplibTwoFactorService } from '../../../services/otplib-two-factor.service';
import { UserSessionOrmEntity } from '../../../repositories/postgres/user-session.orm-entity';
import { PostgresUserSessionRepository } from '../../../repositories/postgres/user-session.postgres.repository';
import { SecurityAuditLogOrmEntity } from '../../../repositories/postgres/security-audit-log.orm-entity';
import { PostgresSecurityAuditRepository } from '../../../repositories/postgres/security-audit.postgres.repository';
import {
  IUserRepository,
  USER_REPOSITORY,
} from '../../../../application/repositories/user.repository.interface';
import {
  IUserSessionRepository,
  USER_SESSION_REPOSITORY,
} from '../../../../application/repositories/user-session.repository.interface';
import {
  ISecurityAuditRepository,
  SECURITY_AUDIT_REPOSITORY,
} from '../../../../application/repositories/security-audit.repository.interface';
import {
  IPasswordHasher,
  PASSWORD_HASHER,
} from '../../../../application/services/password-hasher.interface';
import {
  IMailSender,
  MAIL_SENDER,
} from '../../../../application/services/mail-sender.interface';
import {
  AUTH_MAILER,
  IAuthMailer,
} from '../../../../application/services/auth-mailer.interface';
import {
  ITwoFactorService,
  TWO_FACTOR_SERVICE,
} from '../../../../application/services/two-factor-service.interface';
import { RegisterUserUseCase } from '../../../../application/usecases/register-user.usecase';
import { PurgeUnverifiedUsersUseCase } from '../../../../application/usecases/purge-unverified-users.usecase';
import { UnverifiedUsersCleanupScheduler } from './unverified-users-cleanup.scheduler';
import { VerifyEmailUseCase } from '../../../../application/usecases/verify-email.usecase';
import { RequestEmailVerificationUseCase } from '../../../../application/usecases/request-email-verification.usecase';
import { LoginUserUseCase } from '../../../../application/usecases/login-user.usecase';
import { RefreshTokenUseCase } from '../../../../application/usecases/refresh-token.usecase';
import { RequestMagicLinkUseCase } from '../../../../application/usecases/request-magic-link.usecase';
import { VerifyMagicLinkUseCase } from '../../../../application/usecases/verify-magic-link.usecase';
import { RequestPasswordResetUseCase } from '../../../../application/usecases/request-password-reset.usecase';
import { ResetPasswordUseCase } from '../../../../application/usecases/reset-password.usecase';
import { ChangePasswordUseCase } from '../../../../application/usecases/change-password.usecase';
import { LoginWithGoogleUseCase } from '../../../../application/usecases/login-with-google.usecase';
import { LinkGoogleAccountUseCase } from '../../../../application/usecases/link-google-account.usecase';
import { UnlinkGoogleAccountUseCase } from '../../../../application/usecases/unlink-google-account.usecase';
import { GenerateTwoFactorUseCase } from '../../../../application/usecases/generate-two-factor.usecase';
import { EnableTwoFactorUseCase } from '../../../../application/usecases/enable-two-factor.usecase';
import { DisableTwoFactorUseCase } from '../../../../application/usecases/disable-two-factor.usecase';
import { AuthenticateTwoFactorUseCase } from '../../../../application/usecases/authenticate-two-factor.usecase';
import { ListUserSessionsUseCase } from '../../../../application/usecases/sessions/list-user-sessions.usecase';
import { RevokeUserSessionUseCase } from '../../../../application/usecases/sessions/revoke-user-session.usecase';
import { RevokeAllOtherSessionsUseCase } from '../../../../application/usecases/sessions/revoke-all-other-sessions.usecase';
import { ListSecurityAuditLogsUseCase } from '../../../../application/usecases/audit/list-security-audit-logs.usecase';
import { RecordSecurityAuditLogUseCase } from '../../../../application/usecases/audit/record-security-audit-log.usecase';
import { AuthController } from './auth.controller';
import { TwoFactorController } from './two-factor.controller';
import { SessionsController } from './sessions.controller';
import { AuthSessionService } from '../services/auth-session.service';
import { AuthGuard } from '../guards/auth.guard';
import { RolesGuard } from '../guards/roles.guard';
import { GoogleAuthGuard } from '../guards/google-auth.guard';
import { GoogleStrategy } from '../strategies/google.strategy';

@Module({
  imports: [
    UsersModule,
    TypeOrmModule.forFeature([
      UserSessionOrmEntity,
      SecurityAuditLogOrmEntity,
    ]),
    PassportModule.register({ defaultStrategy: 'jwt' }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const secret = config.get<string>('JWT_SECRET');
        if (!secret) {
          throw new Error('Variable d environnement JWT_SECRET manquante.');
        }
        const refreshSecret = config.get<string>('JWT_REFRESH_SECRET');
        if (!refreshSecret) {
          throw new Error(
            'Variable d environnement JWT_REFRESH_SECRET manquante.',
          );
        }
        const twoFactorKey = config.get<string>('TWO_FACTOR_ENCRYPTION_KEY');
        if (
          config.get<string>('NODE_ENV') === 'production' &&
          !twoFactorKey
        ) {
          throw new Error(
            'Variable d environnement TWO_FACTOR_ENCRYPTION_KEY manquante.',
          );
        }
        const expiresIn = config.get<string>('JWT_EXPIRES_IN')?.trim() || '2h';
        return {
          secret,
          signOptions: { expiresIn: expiresIn as never },
        };
      },
    }),
  ],
  controllers: [AuthController, TwoFactorController, SessionsController],
  providers: [
    AuthGuard,
    RolesGuard,
    AuthSessionService,
    InMemoryUserRepository,
    {
      provide: PASSWORD_HASHER,
      useClass: BcryptPasswordHasher,
    },
    {
      provide: MAIL_SENDER,
      inject: [ConfigService],
      useFactory: (config: ConfigService): IMailSender => {
        if (config.get<string>('BREVO_API_KEY')?.trim()) {
          return new BrevoMailSender(config);
        }
        return new NodemailerMailSender(config);
      },
    },
    {
      provide: AUTH_MAILER,
      useClass: HomeezAuthMailer,
    },
    {
      provide: TWO_FACTOR_SERVICE,
      useClass: OtplibTwoFactorService,
    },
    {
      provide: USER_SESSION_REPOSITORY,
      useClass: PostgresUserSessionRepository,
    },
    {
      provide: SECURITY_AUDIT_REPOSITORY,
      useClass: PostgresSecurityAuditRepository,
    },
    {
      provide: RegisterUserUseCase,
      useFactory: (
        userRepo: IUserRepository,
        hasher: IPasswordHasher,
        authMailer: IAuthMailer,
      ) => new RegisterUserUseCase(userRepo, hasher, authMailer),
      inject: [USER_REPOSITORY, PASSWORD_HASHER, AUTH_MAILER],
    },
    {
      provide: VerifyEmailUseCase,
      useFactory: (userRepo: IUserRepository) =>
        new VerifyEmailUseCase(userRepo),
      inject: [USER_REPOSITORY],
    },
    {
      provide: RequestEmailVerificationUseCase,
      useFactory: (userRepo: IUserRepository, authMailer: IAuthMailer) =>
        new RequestEmailVerificationUseCase(userRepo, authMailer),
      inject: [USER_REPOSITORY, AUTH_MAILER],
    },
    {
      provide: LoginUserUseCase,
      useFactory: (userRepo: IUserRepository, hasher: IPasswordHasher) =>
        new LoginUserUseCase(userRepo, hasher),
      inject: [USER_REPOSITORY, PASSWORD_HASHER],
    },
    {
      provide: RefreshTokenUseCase,
      useFactory: (userRepo: IUserRepository) =>
        new RefreshTokenUseCase(userRepo),
      inject: [USER_REPOSITORY],
    },
    {
      provide: RequestMagicLinkUseCase,
      useFactory: (userRepo: IUserRepository, authMailer: IAuthMailer) =>
        new RequestMagicLinkUseCase(userRepo, authMailer),
      inject: [USER_REPOSITORY, AUTH_MAILER],
    },
    {
      provide: VerifyMagicLinkUseCase,
      useFactory: (userRepo: IUserRepository) =>
        new VerifyMagicLinkUseCase(userRepo),
      inject: [USER_REPOSITORY],
    },
    {
      provide: RequestPasswordResetUseCase,
      useFactory: (userRepo: IUserRepository, authMailer: IAuthMailer) =>
        new RequestPasswordResetUseCase(userRepo, authMailer),
      inject: [USER_REPOSITORY, AUTH_MAILER],
    },
    {
      provide: ResetPasswordUseCase,
      useFactory: (
        userRepo: IUserRepository,
        hasher: IPasswordHasher,
        authMailer: IAuthMailer,
      ) => new ResetPasswordUseCase(userRepo, hasher, authMailer),
      inject: [USER_REPOSITORY, PASSWORD_HASHER, AUTH_MAILER],
    },
    {
      provide: ChangePasswordUseCase,
      useFactory: (
        userRepo: IUserRepository,
        hasher: IPasswordHasher,
        twoFactorService: ITwoFactorService,
        authMailer: IAuthMailer,
      ) =>
        new ChangePasswordUseCase(
          userRepo,
          hasher,
          twoFactorService,
          authMailer,
        ),
      inject: [
        USER_REPOSITORY,
        PASSWORD_HASHER,
        TWO_FACTOR_SERVICE,
        AUTH_MAILER,
      ],
    },
    {
      provide: LoginWithGoogleUseCase,
      useFactory: (userRepo: IUserRepository, hasher: IPasswordHasher) =>
        new LoginWithGoogleUseCase(userRepo, hasher),
      inject: [USER_REPOSITORY, PASSWORD_HASHER],
    },
    {
      provide: LinkGoogleAccountUseCase,
      useFactory: (userRepo: IUserRepository) =>
        new LinkGoogleAccountUseCase(userRepo),
      inject: [USER_REPOSITORY],
    },
    {
      provide: UnlinkGoogleAccountUseCase,
      useFactory: (userRepo: IUserRepository, hasher: IPasswordHasher) =>
        new UnlinkGoogleAccountUseCase(userRepo, hasher),
      inject: [USER_REPOSITORY, PASSWORD_HASHER],
    },
    {
      provide: GenerateTwoFactorUseCase,
      useFactory: (
        userRepo: IUserRepository,
        twoFactorService: ITwoFactorService,
      ) => new GenerateTwoFactorUseCase(userRepo, twoFactorService),
      inject: [USER_REPOSITORY, TWO_FACTOR_SERVICE],
    },
    {
      provide: EnableTwoFactorUseCase,
      useFactory: (
        userRepo: IUserRepository,
        twoFactorService: ITwoFactorService,
        authMailer: IAuthMailer,
      ) => new EnableTwoFactorUseCase(userRepo, twoFactorService, authMailer),
      inject: [USER_REPOSITORY, TWO_FACTOR_SERVICE, AUTH_MAILER],
    },
    {
      provide: DisableTwoFactorUseCase,
      useFactory: (
        userRepo: IUserRepository,
        twoFactorService: ITwoFactorService,
      ) => new DisableTwoFactorUseCase(userRepo, twoFactorService),
      inject: [USER_REPOSITORY, TWO_FACTOR_SERVICE],
    },
    {
      provide: AuthenticateTwoFactorUseCase,
      useFactory: (
        userRepo: IUserRepository,
        twoFactorService: ITwoFactorService,
      ) => new AuthenticateTwoFactorUseCase(userRepo, twoFactorService),
      inject: [USER_REPOSITORY, TWO_FACTOR_SERVICE],
    },
    {
      provide: ListUserSessionsUseCase,
      useFactory: (sessionRepo: IUserSessionRepository) =>
        new ListUserSessionsUseCase(sessionRepo),
      inject: [USER_SESSION_REPOSITORY],
    },
    {
      provide: RevokeUserSessionUseCase,
      useFactory: (sessionRepo: IUserSessionRepository) =>
        new RevokeUserSessionUseCase(sessionRepo),
      inject: [USER_SESSION_REPOSITORY],
    },
    {
      provide: RevokeAllOtherSessionsUseCase,
      useFactory: (sessionRepo: IUserSessionRepository) =>
        new RevokeAllOtherSessionsUseCase(sessionRepo),
      inject: [USER_SESSION_REPOSITORY],
    },
    {
      provide: ListSecurityAuditLogsUseCase,
      useFactory: (auditRepo: ISecurityAuditRepository) =>
        new ListSecurityAuditLogsUseCase(auditRepo),
      inject: [SECURITY_AUDIT_REPOSITORY],
    },
    {
      provide: RecordSecurityAuditLogUseCase,
      useFactory: (auditRepo: ISecurityAuditRepository) =>
        new RecordSecurityAuditLogUseCase(auditRepo),
      inject: [SECURITY_AUDIT_REPOSITORY],
    },
    {
      provide: PurgeUnverifiedUsersUseCase,
      useFactory: (userRepo: IUserRepository) =>
        new PurgeUnverifiedUsersUseCase(userRepo),
      inject: [USER_REPOSITORY],
    },
    UnverifiedUsersCleanupScheduler,
    GoogleStrategy,
    GoogleAuthGuard,
  ],
  exports: [
    PASSWORD_HASHER,
    MAIL_SENDER,
    USER_SESSION_REPOSITORY,
    RequestEmailVerificationUseCase,
    AuthGuard,
    RolesGuard,
    JwtModule,
  ],
})
export class AuthModule {}

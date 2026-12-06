import { ForbiddenError } from '../../domain/errors/forbidden.error';
import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { InMemoryUserRepository } from '../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { ITwoFactorService } from '../services/two-factor-service.interface';
import { IAuthMailer } from '../services/auth-mailer.interface';
import {
  AccountLockedException,
  InvalidTwoFactorCodeException,
  PasswordReuseException,
  UserNotFoundException,
  WeakPasswordException,
} from '../exceptions/auth.exceptions';
import { ChangePasswordUseCase } from './change-password.usecase';

class MockPasswordHasher implements IPasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed:${plain}`;
  }
  async compare(plain: string, hashed: string): Promise<boolean> {
    return hashed === `hashed:${plain}`;
  }
}

class MockTwoFactorService implements ITwoFactorService {
  generateSecret(): string {
    return 'SECRET';
  }
  async generateQrCodeDataUrl(): Promise<string> {
    return 'data:image/png;base64,mock';
  }
  verifyToken(token: string, secret: string): boolean {
    return secret === 'SECRET_TOTP' && token === '123456';
  }
}

class MockAuthMailer implements IAuthMailer {
  public sentAlerts: Array<{
    to: string;
    firstName: string;
    source: 'reset' | 'settings';
  }> = [];

  async sendEmailVerification(): Promise<void> {}
  async sendMagicLink(): Promise<void> {}
  async sendPasswordReset(): Promise<void> {}

  async sendPasswordChangedAlert(params: {
    to: string;
    firstName: string;
    source: 'reset' | 'settings';
  }): Promise<void> {
    this.sentAlerts.push(params);
  }

  async sendTwoFactorEnabledAlert(): Promise<void> {}
}

describe('ChangePasswordUseCase', () => {
  let userRepo: InMemoryUserRepository;
  let hasher: MockPasswordHasher;
  let twoFactorService: MockTwoFactorService;
  let authMailer: MockAuthMailer;
  let useCase: ChangePasswordUseCase;

  beforeEach(() => {
    userRepo = new InMemoryUserRepository();
    hasher = new MockPasswordHasher();
    twoFactorService = new MockTwoFactorService();
    authMailer = new MockAuthMailer();
    useCase = new ChangePasswordUseCase(
      userRepo,
      hasher,
      twoFactorService,
      authMailer,
    );
  });

  it('modifie le mot de passe, réinitialise les échecs et envoie un email d alerte', async () => {
    const oldDate = new Date(Date.now() - 10 * 24 * 60 * 60 * 1000);
    const user = new User({
      id: 'user-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed:OldP@ssw0rd123!',
      firstName: 'Karen',
      lastName: 'ESGI',
      isVerified: true,
      passwordChangedAt: oldDate,
      failedLoginAttempts: 2,
    });
    await userRepo.save(user);

    await useCase.execute({
      userId: 'user-1',
      currentPassword: 'OldP@ssw0rd123!',
      newPassword: 'NewP@ssw0rd456!',
    });

    const updated = await userRepo.findById('user-1');
    expect(updated?.passwordHash).toBe('hashed:NewP@ssw0rd456!');
    expect(updated?.failedLoginAttempts).toBe(0);
    expect(updated?.passwordChangedAt.getTime()).toBeGreaterThan(
      oldDate.getTime(),
    );
    expect(authMailer.sentAlerts).toHaveLength(1);
    expect(authMailer.sentAlerts[0].to).toBe('karen@homeez.fr');
    expect(authMailer.sentAlerts[0].source).toBe('settings');
  });

  it('refuse un mot de passe actuel incorrect et verrouille après 5 tentatives', async () => {
    const user = new User({
      id: 'user-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed:OldP@ssw0rd123!',
      firstName: 'Karen',
      lastName: 'ESGI',
      isVerified: true,
    });
    await userRepo.save(user);

    for (let i = 0; i < 5; i++) {
      await expect(
        useCase.execute({
          userId: 'user-1',
          currentPassword: 'WrongPassword1!',
          newPassword: 'NewP@ssw0rd456!',
        }),
      ).rejects.toThrow(ForbiddenError);
    }

    await expect(
      useCase.execute({
        userId: 'user-1',
        currentPassword: 'OldP@ssw0rd123!',
        newPassword: 'NewP@ssw0rd456!',
      }),
    ).rejects.toThrow(AccountLockedException);
  });

  it('exige un code 2FA valide quand la 2FA est activée', async () => {
    const user = new User({
      id: 'user-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed:OldP@ssw0rd123!',
      firstName: 'Karen',
      lastName: 'ESGI',
      isVerified: true,
    });
    user.enableTwoFactor('SECRET_TOTP');
    await userRepo.save(user);

    await expect(
      useCase.execute({
        userId: 'user-1',
        currentPassword: 'OldP@ssw0rd123!',
        newPassword: 'NewP@ssw0rd456!',
      }),
    ).rejects.toThrow(InvalidTwoFactorCodeException);

    await expect(
      useCase.execute({
        userId: 'user-1',
        currentPassword: 'OldP@ssw0rd123!',
        newPassword: 'NewP@ssw0rd456!',
        twoFactorCode: '000000',
      }),
    ).rejects.toThrow(InvalidTwoFactorCodeException);

    await useCase.execute({
      userId: 'user-1',
      currentPassword: 'OldP@ssw0rd123!',
      newPassword: 'NewP@ssw0rd456!',
      twoFactorCode: '123456',
    });

    const updated = await userRepo.findById('user-1');
    expect(updated?.passwordHash).toBe('hashed:NewP@ssw0rd456!');
  });

  it('refuse un nouveau mot de passe faible ou identique à l actuel', async () => {
    const user = new User({
      id: 'user-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed:OldP@ssw0rd123!',
      firstName: 'Karen',
      lastName: 'ESGI',
      isVerified: true,
    });
    await userRepo.save(user);

    await expect(
      useCase.execute({
        userId: 'user-1',
        currentPassword: 'OldP@ssw0rd123!',
        newPassword: 'short',
      }),
    ).rejects.toThrow(WeakPasswordException);

    await expect(
      useCase.execute({
        userId: 'user-1',
        currentPassword: 'OldP@ssw0rd123!',
        newPassword: 'OldP@ssw0rd123!',
      }),
    ).rejects.toThrow(PasswordReuseException);
  });

  it('rejette si l utilisateur est introuvable', async () => {
    await expect(
      useCase.execute({
        userId: 'unknown',
        currentPassword: 'OldP@ssw0rd123!',
        newPassword: 'NewP@ssw0rd456!',
      }),
    ).rejects.toThrow(UserNotFoundException);
  });

  it('permet de définir un mot de passe initial sur un compte Google sans mot de passe', async () => {
    const googleUser = new User({
      id: 'user-google',
      email: new Email('google@gmail.com'),
      passwordHash: 'hashed:RandomGoogleSecret123!',
      firstName: 'Google',
      lastName: 'User',
      isVerified: true,
      googleId: 'google-sub-1',
      hasPassword: false,
    });
    await userRepo.save(googleUser);

    await useCase.execute({
      userId: 'user-google',
      newPassword: 'ChosenP@ssw0rd789!',
      isInitialSetup: true,
    });

    const updated = await userRepo.findById('user-google');
    expect(updated?.hasPassword).toBe(true);
    expect(updated?.passwordHash).toBe('hashed:ChosenP@ssw0rd789!');

    await expect(
      useCase.execute({
        userId: 'user-google',
        newPassword: 'AnotherP@ssw0rd789!',
        isInitialSetup: true,
      }),
    ).rejects.toThrow(ForbiddenError);
  });
});


import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { ForbiddenError } from '../../domain/errors/forbidden.error';
import { UserInMemoryRepository } from '../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { IMailSender, SendMailOptions } from '../services/mail-sender.interface';
import {
  AccountLockedException,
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

class MockMailSender implements IMailSender {
  public sent: SendMailOptions[] = [];
  async sendMail(options: SendMailOptions): Promise<void> {
    this.sent.push(options);
  }
}

describe('ChangePasswordUseCase', () => {
  let userRepo: UserInMemoryRepository;
  let mailSender: MockMailSender;
  let useCase: ChangePasswordUseCase;

  beforeEach(() => {
    userRepo = new UserInMemoryRepository();
    mailSender = new MockMailSender();
    useCase = new ChangePasswordUseCase(
      userRepo,
      new MockPasswordHasher(),
      mailSender,
    );
  });

  it('modifie le mot de passe quand le mot de passe actuel et la politique sont valides', async () => {
    const user = new User({
      id: 'user-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed:OldP@ssw0rd123!',
      firstName: 'Karen',
      lastName: 'ESGI',
      isVerified: true,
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
    expect(mailSender.sent).toHaveLength(1);
    expect(mailSender.sent[0].to).toBe('karen@homeez.fr');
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
});


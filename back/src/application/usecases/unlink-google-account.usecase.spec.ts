import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { DomainError } from '../../domain/errors/domain.error';
import { ForbiddenError } from '../../domain/errors/forbidden.error';
import { UserInMemoryRepository } from '../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { UnlinkGoogleAccountUseCase } from './unlink-google-account.usecase';
import {
  AccountLockedException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

class MockPasswordHasher implements IPasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed_${plain}`;
  }
  async compare(plain: string, hashed: string): Promise<boolean> {
    return hashed === `hashed_${plain}`;
  }
}

describe('UnlinkGoogleAccountUseCase', () => {
  let useCase: UnlinkGoogleAccountUseCase;
  let userRepo: UserInMemoryRepository;

  beforeEach(() => {
    userRepo = new UserInMemoryRepository();
    useCase = new UnlinkGoogleAccountUseCase(userRepo, new MockPasswordHasher());
  });

  it('devrait dissocier Google quand le mot de passe actuel est valide', async () => {
    const user = new User({
      id: 'usr-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed_MyP@ssw0rd123!',
      role: 'member',
      isVerified: true,
      googleId: 'google-sub-123',
      failedLoginAttempts: 2,
    });
    await userRepo.save(user);

    await useCase.execute({
      userId: 'usr-1',
      currentPassword: 'MyP@ssw0rd123!',
    });

    const updated = await userRepo.findById('usr-1');
    expect(updated?.googleId).toBeNull();
    expect(updated?.failedLoginAttempts).toBe(0);
  });

  it('devrait refuser si le mot de passe actuel est faux et compter un échec', async () => {
    const user = new User({
      id: 'usr-2',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed_RealP@ssw0rd123!',
      role: 'member',
      isVerified: true,
      googleId: 'google-sub-123',
    });
    await userRepo.save(user);

    await expect(
      useCase.execute({ userId: 'usr-2', currentPassword: 'WrongPassword' }),
    ).rejects.toThrow(ForbiddenError);

    const updated = await userRepo.findById('usr-2');
    expect(updated?.googleId).toBe('google-sub-123');
    expect(updated?.failedLoginAttempts).toBe(1);
  });

  it('devrait refuser si aucun compte Google n est associé, utilisateur manquant ou verrouillé', async () => {
    await expect(
      useCase.execute({ userId: 'missing', currentPassword: 'pwd' }),
    ).rejects.toThrow(UserNotFoundException);

    const noGoogle = new User({
      id: 'usr-no-google',
      email: new Email('nogoogle@homeez.fr'),
      passwordHash: 'hashed_RealP@ssw0rd123!',
      role: 'member',
      isVerified: true,
    });
    await userRepo.save(noGoogle);

    await expect(
      useCase.execute({
        userId: 'usr-no-google',
        currentPassword: 'RealP@ssw0rd123!',
      }),
    ).rejects.toThrow(DomainError);

    const locked = new User({
      id: 'usr-locked',
      email: new Email('locked@homeez.fr'),
      passwordHash: 'hashed_RealP@ssw0rd123!',
      role: 'member',
      isVerified: true,
      googleId: 'g-lock',
      lockedUntil: new Date(Date.now() + 10 * 60 * 1000),
    });
    await userRepo.save(locked);

    await expect(
      useCase.execute({
        userId: 'usr-locked',
        currentPassword: 'RealP@ssw0rd123!',
      }),
    ).rejects.toThrow(AccountLockedException);
  });
});


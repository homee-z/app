import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { UserInMemoryRepository } from '../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { LoginWithGoogleUseCase } from './login-with-google.usecase';
import { IPasswordHasher } from '../services/password-hasher.interface';
import { AccountLockedException } from '../exceptions/auth.exceptions';

class MockPasswordHasher implements IPasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed_${plain}`;
  }
  async compare(plain: string, hashed: string): Promise<boolean> {
    return hashed === `hashed_${plain}`;
  }
}

describe('LoginWithGoogleUseCase', () => {
  let useCase: LoginWithGoogleUseCase;
  let userRepo: UserInMemoryRepository;
  let hasher: MockPasswordHasher;

  beforeEach(() => {
    userRepo = new UserInMemoryRepository();
    hasher = new MockPasswordHasher();
    useCase = new LoginWithGoogleUseCase(userRepo, hasher);
  });

  it('devrait créer automatiquement un nouvel utilisateur Google s il n existe pas', async () => {
    const result = await useCase.execute({
      googleId: 'google-new-123',
      email: 'nouveau@gmail.com',
      firstName: 'Alice',
      lastName: 'Smith',
      avatarUrl: 'https://example.com/avatar.png',
    });

    expect(result.email).toBe('nouveau@gmail.com');
    expect(result.firstName).toBe('Alice');

    const created = await userRepo.findByEmail('nouveau@gmail.com');
    expect(created).not.toBeNull();
    expect(created?.isVerified).toBe(true);
    expect(created?.googleId).toBe('google-new-123');
    expect(created?.hasPassword).toBe(false);
    expect(created?.avatarUrl).toBe('https://example.com/avatar.png');
  });

  it('devrait connecter un utilisateur existant et réinitialiser les échecs', async () => {
    const existing = new User({
      id: 'usr-existing',
      email: new Email('existant@gmail.com'),
      passwordHash: 'hashed_pwd',
      firstName: 'Bob',
      lastName: 'Marley',
      role: 'member',
      isVerified: true,
      failedLoginAttempts: 2,
    });
    await userRepo.save(existing);

    const result = await useCase.execute({
      email: 'existant@gmail.com',
      firstName: 'Bob',
      lastName: 'Marley',
    });

    expect(result.userId).toBe('usr-existing');
    const updated = await userRepo.findById('usr-existing');
    expect(updated?.failedLoginAttempts).toBe(0);
  });

  it('devrait bloquer la connexion Google si le compte est verrouillé', async () => {
    const locked = new User({
      id: 'usr-locked',
      email: new Email('locked@gmail.com'),
      passwordHash: 'hashed_pwd',
      firstName: 'Locked',
      lastName: 'User',
      role: 'member',
      isVerified: true,
      lockedUntil: new Date(Date.now() + 15 * 60 * 1000),
    });
    await userRepo.save(locked);

    await expect(
      useCase.execute({
        email: 'locked@gmail.com',
        firstName: 'Locked',
        lastName: 'User',
      }),
    ).rejects.toThrow(AccountLockedException);
  });

  it('devrait indiquer requiresTwoFactor si le compte existant a activé la 2FA', async () => {
    const twoFaUser = new User({
      id: 'usr-2fa',
      email: new Email('twofa@gmail.com'),
      passwordHash: 'hashed_pwd',
      firstName: 'Two',
      lastName: 'Factor',
      role: 'member',
      isVerified: true,
    });
    twoFaUser.enableTwoFactor('SECRET123');
    await userRepo.save(twoFaUser);

    const result = await useCase.execute({
      email: 'twofa@gmail.com',
      firstName: 'Two',
      lastName: 'Factor',
    });

    expect(result.requiresTwoFactor).toBe(true);
  });

  it('devrait réinitialiser mot de passe et 2FA si un compte non vérifié existait déjà (anti pré-prise de compte)', async () => {
    const preCreated = new User({
      id: 'usr-precreated',
      email: new Email('victim@gmail.com'),
      passwordHash: 'attacker_known_hash',
      firstName: 'Attacker',
      lastName: 'Setup',
      role: 'member',
      isVerified: false,
    });
    preCreated.enableTwoFactor('ATTACKER_2FA');
    await userRepo.save(preCreated);

    const result = await useCase.execute({
      email: 'victim@gmail.com',
      firstName: 'Victim',
      lastName: 'Real',
    });

    expect(result.requiresTwoFactor).toBe(false);
    const updated = await userRepo.findById('usr-precreated');
    expect(updated?.isVerified).toBe(true);
    expect(updated?.passwordHash).not.toBe('attacker_known_hash');
    expect(updated?.twoFactorEnabled).toBe(false);
    expect(updated?.twoFactorSecret).toBeNull();
  });

  it('devrait retrouver un utilisateur déjà associé par googleId même si son email Homee-z est différent', async () => {
    const linked = new User({
      id: 'usr-linked',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
      googleId: 'google-sub-777',
    });
    await userRepo.save(linked);

    const result = await useCase.execute({
      googleId: 'google-sub-777',
      email: 'karen.other@gmail.com',
      firstName: 'Karen',
      lastName: 'ESGI',
    });

    expect(result.userId).toBe('usr-linked');
    expect(result.email).toBe('karen@homeez.fr');
  });
});


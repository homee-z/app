import { VerifyMagicLinkUseCase } from './verify-magic-link.usecase';
import { IUserRepository } from '../repositories/user.repository.interface';
import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import {
  AccountLockedException,
  InvalidOrExpiredTokenException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

class InMemoryUserRepository implements IUserRepository {
  public users: User[] = [];

  async findByEmail(email: Email): Promise<User | null> {
    return this.users.find((u) => u.email.equals(email)) ?? null;
  }

  async findById(id: string): Promise<User | null> {
    return this.users.find((u) => u.id === id) ?? null;
  }

  async save(user: User): Promise<void> {
    this.users.push(user);
  }

  async update(user: User): Promise<void> {
    const index = this.users.findIndex((u) => u.id === user.id);
    if (index !== -1) {
      this.users[index] = user;
    }
  }
}

describe('VerifyMagicLinkUseCase', () => {
  let useCase: VerifyMagicLinkUseCase;
  let userRepository: InMemoryUserRepository;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    useCase = new VerifyMagicLinkUseCase(userRepository);
  });

  it('devrait valider le lien magique et réinitialiser les échecs de connexion', async () => {
    const user = new User({
      id: 'usr-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
      twoFactorEnabled: false,
      passwordChangedAt: new Date(),
      failedLoginAttempts: 3,
    });
    user.setMagicLinkToken('magic-token-1');
    await userRepository.save(user);

    const result = await useCase.execute({
      email: 'karen@homeez.fr',
      tokenId: 'magic-token-1',
    });

    expect(result.userId).toBe('usr-1');
    expect(result.email).toBe('karen@homeez.fr');
    expect(result.firstName).toBe('Karen');
    expect(user.failedLoginAttempts).toBe(0);
    expect(user.magicLinkTokenHash).toBeNull();
  });

  it('devrait refuser une deuxième utilisation du même magic link', async () => {
    const user = new User({
      id: 'usr-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
      twoFactorEnabled: false,
    });
    user.setMagicLinkToken('magic-token-1');
    await userRepository.save(user);

    await useCase.execute({ email: 'karen@homeez.fr', tokenId: 'magic-token-1' });

    await expect(
      useCase.execute({ email: 'karen@homeez.fr', tokenId: 'magic-token-1' }),
    ).rejects.toThrow(InvalidOrExpiredTokenException);
  });

  it('devrait lever UserNotFoundException si l utilisateur n existe pas', async () => {
    await expect(
      useCase.execute({ email: 'inconnu@homeez.fr', tokenId: 'magic-token-1' }),
    ).rejects.toThrow(UserNotFoundException);
  });

  it('devrait bloquer la connexion si le compte est verrouillé', async () => {
    const lockedUser = new User({
      id: 'usr-locked',
      email: new Email('locked@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
      twoFactorEnabled: false,
      passwordChangedAt: new Date(),
      failedLoginAttempts: 5,
      lockUntil: new Date(Date.now() + 15 * 60 * 1000),
    });
    lockedUser.setMagicLinkToken('magic-token-locked');
    await userRepository.save(lockedUser);

    await expect(
      useCase.execute({
        email: 'locked@homeez.fr',
        tokenId: 'magic-token-locked',
      }),
    ).rejects.toThrow(AccountLockedException);
  });

  it('devrait valider la connexion avec un code à 6 chiffres et invalider le lien magique', async () => {
    const user = new User({
      id: 'usr-code',
      email: new Email('code@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
      twoFactorEnabled: false,
      failedLoginAttempts: 2,
    });
    user.setMagicLinkToken('magic-token-code', '482910');
    await userRepository.save(user);

    const result = await useCase.execute({
      email: 'code@homeez.fr',
      code: '482910',
    });

    expect(result.userId).toBe('usr-code');
    expect(user.failedLoginAttempts).toBe(0);
    expect(user.magicLinkTokenHash).toBeNull();

    await expect(
      useCase.execute({ email: 'code@homeez.fr', tokenId: 'magic-token-code' }),
    ).rejects.toThrow(InvalidOrExpiredTokenException);
  });

  it('devrait brûler le code après 5 tentatives erronées', async () => {
    const user = new User({
      id: 'usr-brute',
      email: new Email('brute@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
      twoFactorEnabled: false,
    });
    user.setMagicLinkToken('magic-token-brute', '654321');
    await userRepository.save(user);

    for (let i = 0; i < 4; i++) {
      await expect(
        useCase.execute({ email: 'brute@homeez.fr', code: '000000' }),
      ).rejects.toThrow(InvalidOrExpiredTokenException);
      expect(user.magicLinkTokenHash).not.toBeNull();
    }

    await expect(
      useCase.execute({ email: 'brute@homeez.fr', code: '000000' }),
    ).rejects.toThrow(InvalidOrExpiredTokenException);
    expect(user.magicLinkTokenHash).toBeNull();
  });
});


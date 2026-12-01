import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { UserInMemoryRepository } from '../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { ResetPasswordUseCase } from './reset-password.usecase';
import { IPasswordHasher } from '../services/password-hasher.interface';
import {
  InvalidOrExpiredTokenException,
  PasswordReuseException,
  UserNotFoundException,
  WeakPasswordException,
} from '../exceptions/auth.exceptions';

class MockPasswordHasher implements IPasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed_${plain}`;
  }
  async compare(plain: string, hashed: string): Promise<boolean> {
    return hashed === `hashed_${plain}`;
  }
}

describe('ResetPasswordUseCase', () => {
  let useCase: ResetPasswordUseCase;
  let userRepo: UserInMemoryRepository;
  let hasher: MockPasswordHasher;

  beforeEach(async () => {
    userRepo = new UserInMemoryRepository();
    hasher = new MockPasswordHasher();
    useCase = new ResetPasswordUseCase(userRepo, hasher);

    const user = new User({
      id: 'usr-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed_OldPassw0rd!',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
      twoFactorEnabled: false,
    });
    user.setPasswordResetToken('reset-token-1');
    await userRepo.save(user);
  });

  it('devrait modifier le mot de passe avec succès', async () => {
    await useCase.execute({
      email: 'karen@homeez.fr',
      newPassword: 'BrandNewStrongPassw0rd!',
      tokenId: 'reset-token-1',
    });

    const updated = await userRepo.findById('usr-1');
    expect(updated?.passwordHash).toBe('hashed_BrandNewStrongPassw0rd!');
    expect(updated?.passwordResetTokenHash).toBeNull();
  });

  it('devrait refuser une deuxième utilisation du même lien de réinitialisation', async () => {
    await useCase.execute({
      email: 'karen@homeez.fr',
      newPassword: 'BrandNewStrongPassw0rd!',
      tokenId: 'reset-token-1',
    });

    await expect(
      useCase.execute({
        email: 'karen@homeez.fr',
        newPassword: 'AnotherStrongPassw0rd!',
        tokenId: 'reset-token-1',
      }),
    ).rejects.toThrow(InvalidOrExpiredTokenException);
  });

  it('devrait rejeter un mot de passe identique à l actuel', async () => {
    await expect(
      useCase.execute({
        email: 'karen@homeez.fr',
        newPassword: 'OldPassw0rd!',
        tokenId: 'reset-token-1',
      }),
    ).rejects.toThrow(PasswordReuseException);
  });

  it('devrait rejeter un mot de passe trop court', async () => {
    await expect(
      useCase.execute({
        email: 'karen@homeez.fr',
        newPassword: 'Short1!',
        tokenId: 'reset-token-1',
      }),
    ).rejects.toThrow(WeakPasswordException);
  });

  it('devrait lever UserNotFoundException si email inconnu', async () => {
    await expect(
      useCase.execute({
        email: 'inconnu@homeez.fr',
        newPassword: 'BrandNewStrongPassw0rd!',
        tokenId: 'reset-token-1',
      }),
    ).rejects.toThrow(UserNotFoundException);
  });
});


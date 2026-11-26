import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { UserInMemoryRepository } from '../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { ITwoFactorService } from '../services/two-factor-service.interface';
import { AuthenticateTwoFactorUseCase } from './authenticate-two-factor.usecase';
import {
  AccountLockedException,
  InvalidTwoFactorCodeException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

const fakeTwoFactorService: ITwoFactorService = {
  generateSecret: () => 'SECRET123',
  generateQrCodeDataUrl: async () => 'data:image/png;base64,mock',
  verifyToken: (token) => token.trim() === '123456',
};

describe('AuthenticateTwoFactorUseCase', () => {
  let useCase: AuthenticateTwoFactorUseCase;
  let userRepo: UserInMemoryRepository;
  let user: User;

  beforeEach(async () => {
    userRepo = new UserInMemoryRepository();
    useCase = new AuthenticateTwoFactorUseCase(userRepo, fakeTwoFactorService);

    user = new User({
      id: 'usr-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
    });
    user.enableTwoFactor('SECRET123');
    await userRepo.save(user);
  });

  it('devrait authentifier avec succès un code valide', async () => {
    const result = await useCase.execute({
      userId: 'usr-1',
      code: '123456',
    });

    expect(result.userId).toBe('usr-1');
    expect(result.email).toBe('karen@homeez.fr');
    expect(result.firstName).toBe('Karen');
  });

  it('devrait rejeter un code invalide et incrémenter les échecs', async () => {
    await expect(
      useCase.execute({
        userId: 'usr-1',
        code: '000000',
      }),
    ).rejects.toThrow(InvalidTwoFactorCodeException);

    const updated = await userRepo.findById('usr-1');
    expect(updated?.failedLoginAttempts).toBe(1);
  });

  it('devrait bloquer si le compte est verrouillé', async () => {
    user.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
    await userRepo.save(user);

    await expect(
      useCase.execute({
        userId: 'usr-1',
        code: '123456',
      }),
    ).rejects.toThrow(AccountLockedException);
  });

  it('devrait lever UserNotFoundException si inconnu', async () => {
    await expect(
      useCase.execute({
        userId: 'unknown-id',
        code: '123456',
      }),
    ).rejects.toThrow(UserNotFoundException);
  });
});


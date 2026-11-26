import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { UserInMemoryRepository } from '../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { ITwoFactorService } from '../services/two-factor-service.interface';
import { EnableTwoFactorUseCase } from './enable-two-factor.usecase';
import {
  InvalidTwoFactorCodeException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

const fakeTwoFactorService: ITwoFactorService = {
  generateSecret: () => 'SECRET123',
  generateQrCodeDataUrl: async () => 'data:image/png;base64,mock',
  verifyToken: (token) => token.trim() === '123456',
};

describe('EnableTwoFactorUseCase', () => {
  let useCase: EnableTwoFactorUseCase;
  let userRepo: UserInMemoryRepository;
  let user: User;

  beforeEach(async () => {
    userRepo = new UserInMemoryRepository();
    useCase = new EnableTwoFactorUseCase(userRepo, fakeTwoFactorService);

    user = new User({
      id: 'usr-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
      twoFactorEnabled: false,
    });
    user.setPendingTwoFactorSecret('SECRET123');
    await userRepo.save(user);
  });

  it('devrait activer la 2FA avec un code valide et chiffrer le secret', async () => {
    await useCase.execute({
      userId: 'usr-1',
      code: '123456',
    });

    const updated = await userRepo.findById('usr-1');
    expect(updated?.twoFactorEnabled).toBe(true);
    expect(updated?.twoFactorPendingSecret).toBeNull();
    expect(updated?.twoFactorSecret).toMatch(/^enc:v1:/);
    expect(updated?.getTwoFactorSecret()).toBe('SECRET123');
  });

  it('devrait rejeter si aucun secret en attente n existe côté serveur', async () => {
    const cleanUser = new User({
      id: 'usr-no-pending',
      email: new Email('nopending@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Test',
      lastName: 'User',
      role: 'member',
    });
    await userRepo.save(cleanUser);

    await expect(
      useCase.execute({
        userId: 'usr-no-pending',
        code: '123456',
      }),
    ).rejects.toThrow(InvalidTwoFactorCodeException);
  });

  it('devrait rejeter un code invalide', async () => {
    await expect(
      useCase.execute({
        userId: 'usr-1',
        code: '999999',
      }),
    ).rejects.toThrow(InvalidTwoFactorCodeException);
  });

  it('devrait lever UserNotFoundException si utilisateur inconnu', async () => {
    await expect(
      useCase.execute({
        userId: 'unknown-id',
        code: '123456',
      }),
    ).rejects.toThrow(UserNotFoundException);
  });
});


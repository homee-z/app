import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { UserInMemoryRepository } from '../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { LinkGoogleAccountUseCase } from './link-google-account.usecase';
import {
  AccountLockedException,
  GoogleAccountAlreadyLinkedException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

describe('LinkGoogleAccountUseCase', () => {
  let useCase: LinkGoogleAccountUseCase;
  let userRepo: UserInMemoryRepository;

  beforeEach(() => {
    userRepo = new UserInMemoryRepository();
    useCase = new LinkGoogleAccountUseCase(userRepo);
  });

  it('devrait associer un compte Google et renseigner googleId', async () => {
    const user = new User({
      id: 'usr-1',
      email: new Email('karen@homeez.fr'),
      passwordHash: 'hashed_pwd',
      firstName: 'Karen',
      lastName: 'ESGI',
      role: 'member',
      isVerified: true,
    });
    await userRepo.save(user);

    await useCase.execute({
      userId: 'usr-1',
      googleId: 'google-sub-123',
      avatarUrl: 'https://example.com/photo.jpg',
    });

    const updated = await userRepo.findById('usr-1');
    expect(updated?.googleId).toBe('google-sub-123');
    expect(updated?.avatarUrl).toBe('https://example.com/photo.jpg');
  });

  it('devrait refuser si ce compte Google est déjà associé à un autre utilisateur', async () => {
    const other = new User({
      id: 'usr-other',
      email: new Email('other@gmail.com'),
      passwordHash: 'hashed_pwd',
      role: 'member',
      isVerified: true,
      googleId: 'google-sub-shared',
    });
    const current = new User({
      id: 'usr-current',
      email: new Email('current@homeez.fr'),
      passwordHash: 'hashed_pwd',
      role: 'member',
      isVerified: true,
    });
    await userRepo.save(other);
    await userRepo.save(current);

    await expect(
      useCase.execute({
        userId: 'usr-current',
        googleId: 'google-sub-shared',
      }),
    ).rejects.toThrow(GoogleAccountAlreadyLinkedException);
  });

  it('devrait refuser si l utilisateur est introuvable ou verrouillé', async () => {
    await expect(
      useCase.execute({ userId: 'missing', googleId: 'g-1' }),
    ).rejects.toThrow(UserNotFoundException);

    const locked = new User({
      id: 'usr-locked',
      email: new Email('locked@homeez.fr'),
      passwordHash: 'hashed_pwd',
      role: 'member',
      isVerified: true,
      lockedUntil: new Date(Date.now() + 10 * 60 * 1000),
    });
    await userRepo.save(locked);

    await expect(
      useCase.execute({ userId: 'usr-locked', googleId: 'g-2' }),
    ).rejects.toThrow(AccountLockedException);
  });
});


import { User } from '../../../../domain/entities/user.entity';
import { Email } from '../../../../domain/value-objects/email.value-object';
import { ForbiddenError } from '../../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../../domain/errors/not-found.error';
import { IPasswordHasher } from '../../../../application/services/password-hasher.interface';
import { UserInMemoryRepository } from '../../../repositories/in-memory/user.in-memory.repository';
import { InMemoryUserSessionRepository } from '../../../repositories/in-memory/user-session.in-memory.repository';
import { UserSession } from '../../../../domain/entities/user-session.entity';
import { GetProfileUsecase } from '../../../../application/usecases/users/get-profile.usecase';
import { UpdateProfileUsecase } from '../../../../application/usecases/users/update-profile.usecase';
import { DeleteAccountUsecase } from '../../../../application/usecases/users/delete-account.usecase';
import { UsersController } from './users.controller';

class FakePasswordHasher implements IPasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed_${plain}`;
  }
  async compare(plain: string, hashed: string): Promise<boolean> {
    return hashed === `hashed_${plain}`;
  }
}

describe('UsersController', () => {
  let repo: UserInMemoryRepository;
  let sessionRepo: InMemoryUserSessionRepository;
  let controller: UsersController;
  const me = { sub: '1', sessionId: 'sess-current' };

  beforeEach(async () => {
    const hasher = new FakePasswordHasher();
    repo = new UserInMemoryRepository();
    sessionRepo = new InMemoryUserSessionRepository();
    controller = new UsersController(
      new GetProfileUsecase(repo),
      new UpdateProfileUsecase(repo, hasher),
      new DeleteAccountUsecase(repo, sessionRepo, hasher),
      undefined,
      undefined,
      sessionRepo,
    );
    await repo.save(
      new User({
        id: '1',
        email: new Email('lyly@homeez.fr'),
        passwordHash: 'hashed_ValidPass123!',
        firstName: 'Lyly',
        lastName: 'Martin',
        isVerified: true,
      }),
    );
  });

  it('returns the profile of the connected user', async () => {
    const profile = await controller.get(me);
    expect(profile.email).toBe('lyly@homeez.fr');
    expect(profile).not.toHaveProperty('passwordHash');
  });

  it('updates the profile of the connected user', async () => {
    const profile = await controller.update(me, { lastName: 'Durand' });
    expect(profile.name).toBe('Lyly Durand');
  });

  it('revokes other sessions when email is changed with valid password', async () => {
    await sessionRepo.create(
      new UserSession({
        id: 'sess-current',
        userId: '1',
        userAgent: 'Jest',
        ipAddress: '127.0.0.1',
      }),
    );
    await sessionRepo.create(
      new UserSession({
        id: 'sess-other',
        userId: '1',
        userAgent: 'Other',
        ipAddress: '10.0.0.2',
      }),
    );

    const profile = await controller.update(me, {
      email: 'new-lyly@homeez.fr',
      currentPassword: 'ValidPass123!',
    });

    expect(profile.isVerified).toBe(false);
    expect((await sessionRepo.findById('sess-current'))?.isRevoked).toBe(false);
    expect((await sessionRepo.findById('sess-other'))?.isRevoked).toBe(true);
  });

  it('rejects account deletion when password is wrong', async () => {
    const res = { clearCookie: jest.fn() };
    await expect(
      controller.remove(me, { currentPassword: 'WrongPassword!' }, res as never),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(await repo.findById('1')).not.toBeNull();
    expect(res.clearCookie).not.toHaveBeenCalled();
  });

  it('deletes the account, removes active sessions and clears the auth cookies', async () => {
    await sessionRepo.create(
      new UserSession({
        id: 'sess-user-1',
        userId: '1',
        userAgent: 'Jest',
        ipAddress: '127.0.0.1',
      }),
    );

    const res = { clearCookie: jest.fn() };
    await controller.remove(
      me,
      { currentPassword: 'ValidPass123!' },
      res as never,
    );
    expect(await repo.findById('1')).toBeNull();
    expect(await sessionRepo.findById('sess-user-1')).toBeNull();
    expect(res.clearCookie).toHaveBeenCalledWith(
      'access_token',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      'refresh_token',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
    expect(res.clearCookie).toHaveBeenCalledWith(
      '2fa_pending',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );
  });

  it('does not clear cookies when the account does not exist', async () => {
    const res = { clearCookie: jest.fn() };
    await expect(
      controller.remove(
        { sub: '999' },
        { currentPassword: 'ValidPass123!' },
        res as never,
      ),
    ).rejects.toBeInstanceOf(NotFoundError);
    expect(res.clearCookie).not.toHaveBeenCalled();
  });
});

import { User } from '../../../domain/entities/user.entity';
import { Email } from '../../../domain/value-objects/email.value-object';
import { ConflictError } from '../../../domain/errors/conflict.error';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { IPasswordHasher } from '../../services/password-hasher.interface';
import { UserInMemoryRepository } from '../../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { UpdateProfileUsecase } from './update-profile.usecase';

class FakePasswordHasher implements IPasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed_${plain}`;
  }
  async compare(plain: string, hashed: string): Promise<boolean> {
    return hashed === `hashed_${plain}`;
  }
}

const makeUser = (id: string, email: string) =>
  new User({
    id,
    email: new Email(email),
    passwordHash: 'hashed_CurrentPass123!',
    firstName: 'Lyly',
    lastName: 'Martin',
  });

describe('UpdateProfileUsecase', () => {
  let repo: UserInMemoryRepository;
  let usecase: UpdateProfileUsecase;

  beforeEach(async () => {
    repo = new UserInMemoryRepository();
    usecase = new UpdateProfileUsecase(repo, new FakePasswordHasher());
    await repo.save(makeUser('1', 'lyly@homeez.fr'));
    await repo.save(makeUser('2', 'karen@homeez.fr'));
  });

  it('updates the first name and keeps the last name', async () => {
    const profile = await usecase.execute('1', { firstName: 'Lytween' });
    expect(profile.firstName).toBe('Lytween');
    expect(profile.lastName).toBe('Martin');
    expect(profile.name).toBe('Lytween Martin');
  });

  it('allows keeping its own email', async () => {
    const profile = await usecase.execute('1', { email: 'LYLY@homeez.fr' });
    expect(profile.email).toBe('lyly@homeez.fr');
  });

  it('requires current password to change email and resets verification', async () => {
    const existing = await repo.findById('1');
    existing!.verifyEmail();
    await repo.save(existing!);

    await expect(
      usecase.execute('1', { email: 'new-lyly@homeez.fr' }),
    ).rejects.toBeInstanceOf(ForbiddenError);

    const profile = await usecase.execute('1', {
      email: 'new-lyly@homeez.fr',
      currentPassword: 'CurrentPass123!',
    });
    expect(profile.email).toBe('new-lyly@homeez.fr');
    expect(profile.isVerified).toBe(false);
  });

  it('rejects an email used by another user', async () => {
    await expect(
      usecase.execute('1', {
        email: 'karen@homeez.fr',
        currentPassword: 'CurrentPass123!',
      }),
    ).rejects.toBeInstanceOf(ConflictError);
  });

  it('throws NotFoundError for an unknown user', async () => {
    await expect(
      usecase.execute('999', { firstName: 'X' }),
    ).rejects.toBeInstanceOf(NotFoundError);
  });

  it('never exposes the password hash', async () => {
    const profile = await usecase.execute('1', {});
    expect(profile).not.toHaveProperty('passwordHash');
    expect(profile).not.toHaveProperty('verificationToken');
    expect(profile).not.toHaveProperty('twoFactorSecret');
  });

  it('does not persist anything when the email conflicts', async () => {
    await expect(
      usecase.execute('1', {
        firstName: 'Changed',
        email: 'karen@homeez.fr',
        currentPassword: 'CurrentPass123!',
      }),
    ).rejects.toBeInstanceOf(ConflictError);

    const user = await repo.findById('1');
    expect(user?.firstName).toBe('Lyly');
  });
});

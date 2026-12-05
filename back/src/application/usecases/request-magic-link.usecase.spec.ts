import { RequestMagicLinkUseCase } from './request-magic-link.usecase';
import { IUserRepository } from '../repositories/user.repository.interface';
import { IAuthMailer } from '../services/auth-mailer.interface';
import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import {
  AccountLockedException,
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

class FakeAuthMailer implements IAuthMailer {
  public sentMagicLinks: Array<{
    to: string;
    firstName: string;
    magicLinkUrl: string;
    code: string;
  }> = [];

  async sendEmailVerification(): Promise<void> {}

  async sendMagicLink(params: {
    to: string;
    firstName: string;
    magicLinkUrl: string;
    code: string;
  }): Promise<void> {
    this.sentMagicLinks.push(params);
  }

  async sendPasswordReset(): Promise<void> {}
  async sendPasswordChangedAlert(): Promise<void> {}
  async sendTwoFactorEnabledAlert(): Promise<void> {}
}

describe('RequestMagicLinkUseCase', () => {
  let useCase: RequestMagicLinkUseCase;
  let userRepository: InMemoryUserRepository;
  let authMailer: FakeAuthMailer;

  beforeEach(() => {
    userRepository = new InMemoryUserRepository();
    authMailer = new FakeAuthMailer();
    useCase = new RequestMagicLinkUseCase(userRepository, authMailer);
  });

  it('devrait envoyer un email contenant le lien magique à un utilisateur existant', async () => {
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
      failedLoginAttempts: 0,
    });
    await userRepository.save(user);

    const result = await useCase.execute({
      email: 'karen@homeez.fr',
      magicLinkUrl: 'http://localhost:3000/auth/verify?token=fake_token',
      tokenId: 'token-1',
    });

    expect(result.userId).toBe('usr-1');
    expect(result.email).toBe('karen@homeez.fr');
    expect(user.magicLinkTokenHash).toBeTruthy();
    expect(authMailer.sentMagicLinks).toHaveLength(1);
    expect(authMailer.sentMagicLinks[0].to).toBe('karen@homeez.fr');
    expect(authMailer.sentMagicLinks[0].magicLinkUrl).toBe('http://localhost:3000/auth/verify?token=fake_token');
    expect(authMailer.sentMagicLinks[0].code).toMatch(/^\d{6}$/);
  });

  it('devrait lever UserNotFoundException si l email n existe pas', async () => {
    await expect(
      useCase.execute({
        email: 'inconnu@homeez.fr',
        magicLinkUrl: 'http://localhost:3000/auth/verify?token=fake_token',
        tokenId: 'token-1',
      }),
    ).rejects.toThrow(UserNotFoundException);

    expect(authMailer.sentMagicLinks).toHaveLength(0);
  });

  it('devrait bloquer la demande si le compte est verrouillé', async () => {
    const user = new User({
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
    await userRepository.save(user);

    await expect(
      useCase.execute({
        email: 'locked@homeez.fr',
        magicLinkUrl: 'http://localhost:3000/auth/verify?token=fake_token',
        tokenId: 'token-1',
      }),
    ).rejects.toThrow(AccountLockedException);

    expect(authMailer.sentMagicLinks).toHaveLength(0);
  });
});


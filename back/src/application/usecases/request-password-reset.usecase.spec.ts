import { User } from '../../domain/entities/user.entity';
import { Email } from '../../domain/value-objects/email.value-object';
import { UserInMemoryRepository } from '../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { RequestPasswordResetUseCase } from './request-password-reset.usecase';
import { IAuthMailer } from '../services/auth-mailer.interface';
import {
  AccountLockedException,
  UserNotFoundException,
} from '../exceptions/auth.exceptions';

class MockAuthMailer implements IAuthMailer {
  public sentResets: Array<{
    to: string;
    firstName: string;
    resetPasswordUrl: string;
  }> = [];

  async sendEmailVerification(): Promise<void> {}
  async sendMagicLink(): Promise<void> {}

  async sendPasswordReset(params: {
    to: string;
    firstName: string;
    resetPasswordUrl: string;
  }): Promise<void> {
    this.sentResets.push(params);
  }

  async sendPasswordChangedAlert(): Promise<void> {}
  async sendTwoFactorEnabledAlert(): Promise<void> {}
}

describe('RequestPasswordResetUseCase', () => {
  let useCase: RequestPasswordResetUseCase;
  let userRepo: UserInMemoryRepository;
  let authMailer: MockAuthMailer;

  beforeEach(async () => {
    userRepo = new UserInMemoryRepository();
    authMailer = new MockAuthMailer();
    useCase = new RequestPasswordResetUseCase(userRepo, authMailer);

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
    await userRepo.save(user);
  });

  it('devrait envoyer un email de réinitialisation si l utilisateur existe', async () => {
    const result = await useCase.execute({
      email: 'karen@homeez.fr',
      resetPasswordUrl: 'http://localhost:3000/reset-password?token=xyz123',
      tokenId: 'reset-token-1',
    });

    const savedUser = await userRepo.findById('usr-1');
    expect(savedUser?.passwordResetTokenHash).toBeTruthy();
    expect(result.userId).toBe('usr-1');
    expect(authMailer.sentResets).toHaveLength(1);
    expect(authMailer.sentResets[0].to).toBe('karen@homeez.fr');
    expect(authMailer.sentResets[0].resetPasswordUrl).toBe('http://localhost:3000/reset-password?token=xyz123');
  });

  it('devrait lever UserNotFoundException si email inconnu', async () => {
    await expect(
      useCase.execute({
        email: 'inconnu@homeez.fr',
        resetPasswordUrl: 'http://localhost:3000/reset-password?token=xyz123',
        tokenId: 'reset-token-1',
      }),
    ).rejects.toThrow(UserNotFoundException);
  });

  it('devrait bloquer la demande si le compte est verrouillé', async () => {
    const user = await userRepo.findById('usr-1');
    user!.lockUntil = new Date(Date.now() + 15 * 60 * 1000);
    await userRepo.save(user!);

    await expect(
      useCase.execute({
        email: 'karen@homeez.fr',
        resetPasswordUrl: 'http://localhost:3000/reset-password?token=xyz123',
        tokenId: 'reset-token-1',
      }),
    ).rejects.toThrow(AccountLockedException);
  });
});


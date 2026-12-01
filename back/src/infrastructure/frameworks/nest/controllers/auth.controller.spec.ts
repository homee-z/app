import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthSessionService } from '../services/auth-session.service';
import { RegisterUserUseCase } from '../../../../application/usecases/register-user.usecase';
import { LoginUserUseCase } from '../../../../application/usecases/login-user.usecase';
import { RefreshTokenUseCase } from '../../../../application/usecases/refresh-token.usecase';
import { RequestMagicLinkUseCase } from '../../../../application/usecases/request-magic-link.usecase';
import { VerifyMagicLinkUseCase } from '../../../../application/usecases/verify-magic-link.usecase';
import { InMemoryUserRepository } from '../../../repositories/in-memory/user.in-memory.repository';
import { InMemoryUserSessionRepository } from '../../../repositories/in-memory/user-session.in-memory.repository';
import { BcryptPasswordHasher } from '../../../services/bcrypt-password-hasher';
import { IMailSender, SendMailOptions } from '../../../../application/services/mail-sender.interface';

class MockMailSender implements IMailSender {
  public sentMails: SendMailOptions[] = [];
  async sendMail(options: SendMailOptions): Promise<void> {
    this.sentMails.push(options);
  }
}

describe('AuthController - Flux Magic Link', () => {
  let controller: AuthController;
  let userRepo: InMemoryUserRepository;
  let sessionRepo: InMemoryUserSessionRepository;
  let hasher: BcryptPasswordHasher;
  let mailSender: MockMailSender;
  let jwtService: JwtService;

  beforeEach(() => {
    process.env.JWT_REFRESH_SECRET = 'test_refresh_secret_key_123456789';
    userRepo = new InMemoryUserRepository();
    sessionRepo = new InMemoryUserSessionRepository();
    hasher = new BcryptPasswordHasher();
    mailSender = new MockMailSender();
    jwtService = new JwtService({ secret: 'test_jwt_secret_key_123456789' });

    const registerUseCase = new RegisterUserUseCase(userRepo, hasher);
    const loginUseCase = new LoginUserUseCase(userRepo, hasher);
    const refreshUseCase = new RefreshTokenUseCase(userRepo);
    const requestMagicLinkUseCase = new RequestMagicLinkUseCase(userRepo, mailSender);
    const verifyMagicLinkUseCase = new VerifyMagicLinkUseCase(userRepo);
    const authSessionService = new AuthSessionService(jwtService, sessionRepo);

    controller = new AuthController(
      registerUseCase,
      loginUseCase,
      refreshUseCase,
      requestMagicLinkUseCase,
      verifyMagicLinkUseCase,
      userRepo,
      jwtService,
      authSessionService,
    );
  });

  it('devrait envoyer un magic link par email puis valider la connexion', async () => {
    await controller.register({
      firstName: 'Karen',
      lastName: 'ESGI',
      email: 'karen@homeez.fr',
      password: 'StrongP@ssw0rd123!',
    });

    const requestResult = await controller.requestMagicLink({
      email: 'karen@homeez.fr',
    });

    expect(requestResult.message).toContain('lien de connexion');
    expect(mailSender.sentMails).toHaveLength(1);
    expect(mailSender.sentMails[0].to).toBe('karen@homeez.fr');

    const match = mailSender.sentMails[0].html.match(/token=([a-zA-Z0-9._-]+)/);
    expect(match).not.toBeNull();
    const token = match![1];

    const cookiesSet: Record<string, { val: string; options: any }> = {};
    const mockResponse = {
      cookie: (name: string, val: string, options: any) => {
        cookiesSet[name] = { val, options };
      },
    } as unknown as Response;

    const verifyResult = await controller.verifyMagicLink(
      { token },
      mockResponse,
    );

    expect(verifyResult.message).toBe('Connexion réussie');
    expect(verifyResult.user.firstName).toBe('Karen');
    expect(verifyResult.user.email).toBe('karen@homeez.fr');

    expect(cookiesSet['access_token']).toBeDefined();
    expect(cookiesSet['access_token'].options.httpOnly).toBe(true);
    expect(cookiesSet['access_token'].options.path).toBe('/');
    expect(cookiesSet['access_token'].options.sameSite).toBe('lax');

    expect(cookiesSet['refresh_token']).toBeDefined();
    expect(cookiesSet['refresh_token'].options.httpOnly).toBe(true);
    expect(cookiesSet['refresh_token'].options.path).toBe('/');
  });
});

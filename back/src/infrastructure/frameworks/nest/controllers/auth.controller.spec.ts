import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';
import { AuthController } from './auth.controller';
import { AuthSessionService } from '../services/auth-session.service';
import { RegisterUserUseCase } from '../../../../application/usecases/register-user.usecase';
import { VerifyEmailUseCase } from '../../../../application/usecases/verify-email.usecase';
import { RequestEmailVerificationUseCase } from '../../../../application/usecases/request-email-verification.usecase';
import { LoginUserUseCase } from '../../../../application/usecases/login-user.usecase';
import { RefreshTokenUseCase } from '../../../../application/usecases/refresh-token.usecase';
import { RequestMagicLinkUseCase } from '../../../../application/usecases/request-magic-link.usecase';
import { VerifyMagicLinkUseCase } from '../../../../application/usecases/verify-magic-link.usecase';
import { RequestPasswordResetUseCase } from '../../../../application/usecases/request-password-reset.usecase';
import { ResetPasswordUseCase } from '../../../../application/usecases/reset-password.usecase';
import { ChangePasswordUseCase } from '../../../../application/usecases/change-password.usecase';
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

    const registerUseCase = new RegisterUserUseCase(userRepo, hasher, mailSender);
    const verifyEmailUseCase = new VerifyEmailUseCase(userRepo);
    const requestEmailVerificationUseCase = new RequestEmailVerificationUseCase(
      userRepo,
      mailSender,
    );
    const loginUseCase = new LoginUserUseCase(userRepo, hasher);
    const refreshUseCase = new RefreshTokenUseCase(userRepo);
    const requestMagicLinkUseCase = new RequestMagicLinkUseCase(userRepo, mailSender);
    const verifyMagicLinkUseCase = new VerifyMagicLinkUseCase(userRepo);
    const requestPasswordResetUseCase = new RequestPasswordResetUseCase(userRepo, mailSender);
    const resetPasswordUseCase = new ResetPasswordUseCase(userRepo, hasher);
    const changePasswordUseCase = new ChangePasswordUseCase(userRepo, hasher, mailSender);
    const authSessionService = new AuthSessionService(jwtService, sessionRepo);

    controller = new AuthController(
      registerUseCase,
      loginUseCase,
      refreshUseCase,
      requestMagicLinkUseCase,
      verifyMagicLinkUseCase,
      requestPasswordResetUseCase,
      resetPasswordUseCase,
      userRepo,
      jwtService,
      authSessionService,
      verifyEmailUseCase,
      requestEmailVerificationUseCase,
      changePasswordUseCase,
    );
  });

  it('devrait vérifier l email, envoyer un magic link puis valider la connexion', async () => {
    const cookiesSet: Record<string, { val: string; options: any }> = {};
    const mockResponse = {
      cookie: (name: string, val: string, options: any) => {
        cookiesSet[name] = { val, options };
      },
      clearCookie: jest.fn(),
    } as unknown as Response;

    const regResult = await controller.register({
      firstName: 'Karen',
      lastName: 'ESGI',
      email: 'karen@homeez.fr',
      password: 'StrongP@ssw0rd123!',
    });

    expect(regResult.requiresEmailVerification).toBe(true);
    expect(cookiesSet['access_token']).toBeUndefined();
    expect(mailSender.sentMails).toHaveLength(1);

    await expect(
      controller.login(
        { email: 'karen@homeez.fr', password: 'StrongP@ssw0rd123!' },
        mockResponse,
      ),
    ).rejects.toThrow(ForbiddenException);

    const verifyEmailMatch = mailSender.sentMails[0].html.match(
      /token=([a-zA-Z0-9._-]+)/,
    );
    expect(verifyEmailMatch).not.toBeNull();
    await controller.verifyEmail(
      { token: verifyEmailMatch![1] },
      mockResponse,
    );

    const requestResult = await controller.requestMagicLink({
      email: 'karen@homeez.fr',
    });

    expect(requestResult.message).toContain('lien de connexion');
    expect(mailSender.sentMails).toHaveLength(2);

    const match = mailSender.sentMails[1].html.match(/token=([a-zA-Z0-9._-]+)/);
    expect(match).not.toBeNull();
    const token = match![1];

    const verifyResult = await controller.verifyMagicLink(
      { token },
      mockResponse,
    );

    expect(verifyResult.message).toBe('Connexion réussie');
    expect(verifyResult.user.firstName).toBe('Karen');
    expect(verifyResult.user.email).toBe('karen@homeez.fr');
    expect(cookiesSet['access_token']).toBeDefined();
    expect(cookiesSet['refresh_token']).toBeDefined();
  });

  it('devrait réinitialiser le mot de passe, bloquer la réutilisation du lien et révoquer les sessions', async () => {
    const mockResponse = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
    } as unknown as Response;

    await controller.register({
      firstName: 'Karen',
      lastName: 'ESGI',
      email: 'reset@homeez.fr',
      password: 'StrongP@ssw0rd123!',
    });

    const registeredUser = await userRepo.findByEmail('reset@homeez.fr');
    const verifyEmailMatch = mailSender.sentMails[0].html.match(
      /token=([a-zA-Z0-9._-]+)/,
    );
    await controller.verifyEmail(
      { token: verifyEmailMatch![1] },
      mockResponse,
    );
    expect(await sessionRepo.findByUserId(registeredUser!.id)).toHaveLength(1);

    await controller.forgotPassword({ email: 'reset@homeez.fr' });
    expect(mailSender.sentMails).toHaveLength(2);
    const token = mailSender.sentMails[1].html.match(/token=([a-zA-Z0-9._-]+)/)![1];

    const res = await controller.resetPassword({
      token,
      password: 'NewStrongP@ssw0rd123!',
    });
    expect(res.message).toContain('Mot de passe modifié');
    expect(await sessionRepo.findByUserId(registeredUser!.id)).toHaveLength(0);

    await expect(
      controller.resetPassword({
        token,
        password: 'AnotherStrongP@ssw0rd123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('devrait modifier le mot de passe en révoquant uniquement les autres sessions', async () => {
    const cookiesSet: Record<string, string> = {};
    const mockResponse = {
      cookie: (name: string, val: string) => {
        cookiesSet[name] = val;
      },
      clearCookie: jest.fn(),
    } as unknown as Response;

    await controller.register({
      firstName: 'Karen',
      lastName: 'ESGI',
      email: 'change@homeez.fr',
      password: 'StrongP@ssw0rd123!',
    });

    const registeredUser = await userRepo.findByEmail('change@homeez.fr');
    const verifyEmailMatch = mailSender.sentMails[0].html.match(
      /token=([a-zA-Z0-9._-]+)/,
    );
    await controller.verifyEmail(
      { token: verifyEmailMatch![1] },
      mockResponse,
    );
    await controller.login(
      { email: 'change@homeez.fr', password: 'StrongP@ssw0rd123!' },
      mockResponse,
    );

    const sessionsBefore = await sessionRepo.findByUserId(registeredUser!.id);
    expect(sessionsBefore).toHaveLength(2);
    const currentSessionId = sessionsBefore[1].id;

    const res = await controller.changePassword(
      { sub: registeredUser!.id, sessionId: currentSessionId },
      {
        currentPassword: 'StrongP@ssw0rd123!',
        newPassword: 'NewStrongP@ssw0rd456!',
      },
    );

    expect(res.message).toContain('Mot de passe modifié');
    const sessionsAfter = await sessionRepo.findByUserId(registeredUser!.id);
    expect(sessionsAfter).toHaveLength(1);
    expect(sessionsAfter[0].id).toBe(currentSessionId);
  });
});

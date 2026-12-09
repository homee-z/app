import { ForbiddenException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Response } from 'express';

jest.mock('otplib', () => ({
  generateSecret: jest.fn(),
  generateURI: jest.fn(),
  verifySync: jest.fn(() => ({ valid: true })),
}));

jest.mock('qrcode', () => ({
  toDataURL: jest.fn().mockResolvedValue('data:image/png;base64,mock'),
}));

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
import { LoginWithGoogleUseCase } from '../../../../application/usecases/login-with-google.usecase';
import { LinkGoogleAccountUseCase } from '../../../../application/usecases/link-google-account.usecase';
import { UnlinkGoogleAccountUseCase } from '../../../../application/usecases/unlink-google-account.usecase';
import { InMemoryUserRepository } from '../../../repositories/in-memory/user.in-memory.repository';
import { InMemoryUserSessionRepository } from '../../../repositories/in-memory/user-session.in-memory.repository';
import { BcryptPasswordHasher } from '../../../services/bcrypt-password-hasher';
import { IMailSender, SendMailOptions } from '../../../../application/services/mail-sender.interface';
import { HomeezAuthMailer } from '../../../services/homeez-auth-mailer';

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
    const authMailer = new HomeezAuthMailer(mailSender);
    jwtService = new JwtService({ secret: 'test_jwt_secret_key_123456789' });

    const registerUseCase = new RegisterUserUseCase(userRepo, hasher, authMailer);
    const verifyEmailUseCase = new VerifyEmailUseCase(userRepo);
    const requestEmailVerificationUseCase = new RequestEmailVerificationUseCase(
      userRepo,
      authMailer,
    );
    const loginUseCase = new LoginUserUseCase(userRepo, hasher);
    const refreshUseCase = new RefreshTokenUseCase(userRepo);
    const requestMagicLinkUseCase = new RequestMagicLinkUseCase(userRepo, authMailer);
    const verifyMagicLinkUseCase = new VerifyMagicLinkUseCase(userRepo);
    const requestPasswordResetUseCase = new RequestPasswordResetUseCase(userRepo, authMailer);
    const resetPasswordUseCase = new ResetPasswordUseCase(userRepo, hasher);
    const changePasswordUseCase = new ChangePasswordUseCase(userRepo, hasher, undefined, authMailer);
    const loginWithGoogleUseCase = new LoginWithGoogleUseCase(userRepo, hasher);
    const linkGoogleAccountUseCase = new LinkGoogleAccountUseCase(userRepo);
    const unlinkGoogleAccountUseCase = new UnlinkGoogleAccountUseCase(
      userRepo,
      hasher,
    );
    const authSessionService = new AuthSessionService(jwtService, sessionRepo);

    controller = new AuthController(
      registerUseCase,
      loginUseCase,
      refreshUseCase,
      requestMagicLinkUseCase,
      verifyMagicLinkUseCase,
      requestPasswordResetUseCase,
      resetPasswordUseCase,
      loginWithGoogleUseCase,
      userRepo,
      jwtService,
      authSessionService,
      verifyEmailUseCase,
      requestEmailVerificationUseCase,
      changePasswordUseCase,
      linkGoogleAccountUseCase,
      unlinkGoogleAccountUseCase,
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

    // La connexion avant vérification email doit être refusée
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
    expect(mailSender.sentMails[1].to).toBe('karen@homeez.fr');

    const match = mailSender.sentMails[1].html.match(/token=([a-zA-Z0-9._-]+)/);
    expect(match).not.toBeNull();
    const token = match![1];

    const verifyResult = await controller.verifyMagicLink(
      { token },
      mockResponse,
    );

    expect(verifyResult.message).toBe('Connexion réussie');
    expect(verifyResult.user?.firstName).toBe('Karen');
    expect(verifyResult.user?.email).toBe('karen@homeez.fr');

    expect(cookiesSet['access_token']).toBeDefined();
    expect(cookiesSet['access_token'].options.httpOnly).toBe(true);
    expect(cookiesSet['access_token'].options.path).toBe('/');
    expect(cookiesSet['access_token'].options.sameSite).toBe('lax');

    expect(cookiesSet['refresh_token']).toBeDefined();
    expect(cookiesSet['refresh_token'].options.httpOnly).toBe(true);
    expect(cookiesSet['refresh_token'].options.path).toBe('/');
    expect(cookiesSet['access_token'].val).not.toEqual(cookiesSet['refresh_token'].val);

    const refreshMockRequest = {
      cookies: {
        refresh_token: cookiesSet['refresh_token'].val,
      },
    } as any;

    const refreshMockResponse = {
      cookie: (name: string, val: string, options: any) => {
        cookiesSet[name] = { val, options };
      },
    } as unknown as Response;

    const refreshResult = await controller.refresh(refreshMockRequest, refreshMockResponse);
    expect(refreshResult.message).toBe('Session renouvelée avec succès');

    // Le refresh token déjà utilisé doit être rejeté (rotation stricte) et révoquer la nouvelle session en cas de replay.
    const rotatedRefreshToken = cookiesSet['refresh_token'].val;
    await expect(
      controller.refresh(refreshMockRequest, refreshMockResponse),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      controller.refresh(
        { cookies: { refresh_token: rotatedRefreshToken } } as any,
        refreshMockResponse,
      ),
    ).rejects.toThrow(UnauthorizedException);

    await expect(
      controller.verifyMagicLink({ token }, mockResponse),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('devrait rendre le lien de réinitialisation à usage unique et révoquer toutes les sessions', async () => {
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
      email: 'reset@homeez.fr',
      password: 'StrongP@ssw0rd123!',
    });

    const registeredUser = await userRepo.findByEmail('reset@homeez.fr');
    expect(registeredUser).not.toBeNull();

    // Anti-énumération : une seconde inscription sur le même email retourne une réponse indiscernable
    const duplicateReg = await controller.register({
      firstName: 'Other',
      lastName: 'User',
      email: 'reset@homeez.fr',
      password: 'StrongP@ssw0rd123!',
    });
    expect(duplicateReg.requiresEmailVerification).toBe(true);
    expect(mailSender.sentMails).toHaveLength(1);

    const verifyEmailMatch = mailSender.sentMails[0].html.match(
      /token=([a-zA-Z0-9._-]+)/,
    );
    await controller.verifyEmail(
      { token: verifyEmailMatch![1] },
      mockResponse,
    );

    const activeSessionsBefore = await sessionRepo.findByUserId(
      registeredUser!.id,
    );
    expect(activeSessionsBefore).toHaveLength(1);

    await controller.forgotPassword({ email: 'reset@homeez.fr' });
    expect(mailSender.sentMails).toHaveLength(2);

    const match = mailSender.sentMails[1].html.match(/token=([a-zA-Z0-9._-]+)/);
    expect(match).not.toBeNull();
    const token = match![1];

    const resetResult = await controller.resetPassword({
      token,
      password: 'NewStrongP@ssw0rd123!',
    });
    expect(resetResult.message).toBe('Mot de passe modifié avec succès');

    const activeSessionsAfter = await sessionRepo.findByUserId(
      registeredUser!.id,
    );
    expect(activeSessionsAfter).toHaveLength(0);

    await expect(
      controller.resetPassword({
        token,
        password: 'AnotherStrongP@ssw0rd123!',
      }),
    ).rejects.toThrow(UnauthorizedException);
  });

  it('devrait refuser la connexion si le mot de passe a expiré (60 jours) et permettre le logout via access_token', async () => {
    const cookiesSet: Record<string, string> = {};
    const clearCookie = jest.fn();
    const mockResponse = {
      cookie: (name: string, val: string) => {
        cookiesSet[name] = val;
      },
      clearCookie,
    } as unknown as Response;

    await controller.register({
      firstName: 'Karen',
      lastName: 'ESGI',
      email: 'expired@homeez.fr',
      password: 'StrongP@ssw0rd123!',
    });

    const registeredUser = await userRepo.findByEmail('expired@homeez.fr');
    expect(registeredUser).not.toBeNull();

    const verifyEmailMatch = mailSender.sentMails[0].html.match(
      /token=([a-zA-Z0-9._-]+)/,
    );
    await controller.verifyEmail(
      { token: verifyEmailMatch![1] },
      mockResponse,
    );

    // Logout avec access_token seul (sans refresh_token)
    await controller.logout(
      { cookies: { access_token: cookiesSet['access_token'] } } as any,
      mockResponse,
    );
    expect(await sessionRepo.findByUserId(registeredUser!.id)).toHaveLength(0);
    expect(clearCookie).toHaveBeenCalledWith(
      '2fa_pending',
      expect.objectContaining({ httpOnly: true, path: '/' }),
    );

    const user = await userRepo.findById(registeredUser!.id);
    user!.passwordChangedAt = new Date(Date.now() - 61 * 24 * 60 * 60 * 1000);
    await userRepo.update(user!);

    await expect(
      controller.login(
        { email: 'expired@homeez.fr', password: 'StrongP@ssw0rd123!' },
        mockResponse,
      ),
    ).rejects.toThrow(ForbiddenException);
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
    // Deuxième session (autre appareil)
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

  it('devrait associer un compte Google depuis les paramètres et l indiquer dans /auth/me', async () => {
    const cookiesSet: Record<string, string> = {};
    const mockResponse = {
      cookie: (name: string, val: string) => {
        cookiesSet[name] = val;
      },
      clearCookie: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response;

    await controller.register({
      firstName: 'Karen',
      lastName: 'ESGI',
      email: 'link@homeez.fr',
      password: 'StrongP@ssw0rd123!',
    });

    const registeredUser = await userRepo.findByEmail('link@homeez.fr');
    const meBefore = await controller.me({ sub: registeredUser!.id });
    expect(meBefore.googleLinked).toBe(false);

    await controller.startGoogleLink({ sub: registeredUser!.id }, mockResponse);
    expect(cookiesSet['google_link']).toBeDefined();

    await controller.googleAuthRedirect(
      {
        cookies: {
          google_link: cookiesSet['google_link'],
          oauth_state: 'test-oauth-state',
        },
        query: { state: 'test-oauth-state' },
        user: {
          googleId: 'google-sub-999',
          email: 'karen.gmail@gmail.com',
          firstName: 'Karen',
          lastName: 'ESGI',
          avatarUrl: null,
        },
      } as any,
      mockResponse,
    );

    expect((mockResponse as any).redirect).toHaveBeenCalledWith(
      'http://localhost:3000/parametres/securite?google=linked',
    );
    const meAfter = await controller.me({ sub: registeredUser!.id });
    expect(meAfter.googleLinked).toBe(true);

    // Dissociation avec mot de passe valide
    await controller.unlinkGoogle(
      { sub: registeredUser!.id },
      { currentPassword: 'StrongP@ssw0rd123!' },
    );
    const meUnlinked = await controller.me({ sub: registeredUser!.id });
    expect(meUnlinked.googleLinked).toBe(false);

    // Annulation / refus sur l'écran Google en mode login -> /login?error=oauth_failed
    await controller.googleAuthRedirect(
      { cookies: {}, user: null } as any,
      mockResponse,
    );
    expect((mockResponse as any).redirect).toHaveBeenCalledWith(
      'http://localhost:3000/login?error=oauth_failed',
    );
  });

  it('permet à un compte inscrit via Google de définir un mot de passe via setPassword puis de dissocier Google', async () => {
    const mockResponse = {
      cookie: jest.fn(),
      clearCookie: jest.fn(),
      redirect: jest.fn(),
    } as unknown as Response;

    await controller.googleAuthRedirect(
      {
        cookies: { oauth_state: 'test-oauth-state-2' },
        query: { state: 'test-oauth-state-2' },
        user: {
          googleId: 'google-only-123',
          email: 'googleonly@gmail.com',
          firstName: 'Goo',
          lastName: 'Gle',
          avatarUrl: null,
        },
      } as any,
      mockResponse,
    );

    const created = await userRepo.findByEmail('googleonly@gmail.com');
    expect(created).not.toBeNull();
    const meBefore = await controller.me({ sub: created!.id });
    expect(meBefore.hasPassword).toBe(false);
    expect(meBefore.googleLinked).toBe(true);

    await controller.setPassword(
      { sub: created!.id },
      { newPassword: 'DefinedP@ssw0rd123!' },
    );

    const meAfter = await controller.me({ sub: created!.id });
    expect(meAfter.hasPassword).toBe(true);

    await controller.unlinkGoogle(
      { sub: created!.id },
      { currentPassword: 'DefinedP@ssw0rd123!' },
    );
    const meUnlinked = await controller.me({ sub: created!.id });
    expect(meUnlinked.googleLinked).toBe(false);
  });

  it('devrait permettre la connexion via le code à 6 chiffres du magic link et rendre le lien inutilisable ensuite', async () => {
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
      email: 'magiccode@homeez.fr',
      password: 'StrongP@ssw0rd123!',
    });

    const verifyEmailMatch = mailSender.sentMails[0].html.match(
      /token=([a-zA-Z0-9._-]+)/,
    );
    await controller.verifyEmail(
      { token: verifyEmailMatch![1] },
      mockResponse,
    );

    await controller.requestMagicLink({ email: 'magiccode@homeez.fr' });
    expect(mailSender.sentMails).toHaveLength(2);

    const magicHtml = mailSender.sentMails[1].html;
    const tokenMatch = magicHtml.match(/token=([a-zA-Z0-9._-]+)/);
    const codeMatch = magicHtml.match(/>[\s\n]*(\d{6})[\s\n]*</);
    expect(tokenMatch).not.toBeNull();
    expect(codeMatch).not.toBeNull();

    const loginRes = await controller.verifyMagicLinkCode(
      { email: 'magiccode@homeez.fr', code: codeMatch![1] },
      mockResponse,
    );
    expect(loginRes.user?.email).toBe('magiccode@homeez.fr');
    expect(cookiesSet['access_token']).toBeDefined();

    await expect(
      controller.verifyMagicLink({ token: tokenMatch![1] }, mockResponse),
    ).rejects.toThrow(UnauthorizedException);
  });
});

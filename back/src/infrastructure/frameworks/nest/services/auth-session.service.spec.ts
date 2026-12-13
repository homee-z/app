import { JwtService } from '@nestjs/jwt';
import { AuthSessionService } from './auth-session.service';

describe('AuthSessionService cookie domain', () => {
  const originalEnv = process.env;

  beforeEach(() => {
    process.env = { ...originalEnv };
  });

  afterAll(() => {
    process.env = originalEnv;
  });

  function createService() {
    return new AuthSessionService(
      {} as JwtService,
      undefined,
      undefined,
    );
  }

  it('infers .home-ez.app from FRONTEND_URL in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.FRONTEND_URL = 'https://home-ez.app';
    delete process.env.COOKIE_DOMAIN;

    const service = createService();
    const cookie = jest.fn();
    service.setTokenCookies({ cookie } as never, 'acc', 'ref');

    expect(cookie).toHaveBeenCalledWith(
      'access_token',
      'acc',
      expect.objectContaining({
        domain: '.home-ez.app',
        secure: true,
        httpOnly: true,
        sameSite: 'lax',
        path: '/',
      }),
    );
  });

  it('omits domain in non-production environments', () => {
    process.env.NODE_ENV = 'development';
    process.env.FRONTEND_URL = 'http://localhost:3000';
    delete process.env.COOKIE_DOMAIN;

    const service = createService();
    const cookie = jest.fn();
    service.setTokenCookies({ cookie } as never, 'acc', 'ref');

    const options = cookie.mock.calls[0][2];
    expect(options.domain).toBeUndefined();
    expect(options.secure).toBe(false);
  });

  it('uses JWT_EXPIRES_IN and JWT_REFRESH_EXPIRES_IN for token signing and cookie maxAge', async () => {
    process.env.JWT_REFRESH_SECRET = 'test-refresh-secret';
    process.env.JWT_EXPIRES_IN = '2h';
    process.env.JWT_REFRESH_EXPIRES_IN = '14d';
    const signAsync = jest.fn().mockResolvedValue('signed-token');
    const service = new AuthSessionService(
      { signAsync } as unknown as JwtService,
      undefined,
      undefined,
    );

    await service.generateTokens({
      id: 'user-1',
      email: 'test@example.com',
      firstName: 'Test',
      role: 'admin',
      householdId: null,
    });

    expect(signAsync).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ sub: 'user-1', type: 'access' }),
      { expiresIn: '2h' },
    );
    expect(signAsync).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ sub: 'user-1', type: 'refresh' }),
      expect.objectContaining({ expiresIn: '14d' }),
    );

    const cookie = jest.fn();
    service.setTokenCookies({ cookie } as never, 'acc', 'ref');
    expect(cookie).toHaveBeenNthCalledWith(
      1,
      'access_token',
      'acc',
      expect.objectContaining({ maxAge: 2 * 60 * 60 * 1000 }),
    );
    expect(cookie).toHaveBeenNthCalledWith(
      2,
      'refresh_token',
      'ref',
      expect.objectContaining({ maxAge: 14 * 24 * 60 * 60 * 1000 }),
    );
  });

  it('clears both domain-scoped and host-only cookies in production', () => {
    process.env.NODE_ENV = 'production';
    process.env.FRONTEND_URL = 'https://home-ez.app';
    delete process.env.COOKIE_DOMAIN;

    const service = createService();
    const clearCookie = jest.fn();
    service.clearAuthCookies({ clearCookie } as never);

    expect(clearCookie).toHaveBeenCalledWith(
      'refresh_token',
      expect.objectContaining({ domain: '.home-ez.app', path: '/' }),
    );
    expect(clearCookie).toHaveBeenCalledWith(
      'refresh_token',
      expect.not.objectContaining({ domain: expect.anything() }),
    );
  });
});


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
});


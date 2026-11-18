import { ExecutionContext, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { AuthGuard } from './auth.guard';
import { InMemoryUserSessionRepository } from '../../../repositories/in-memory/user-session.in-memory.repository';
import { UserSession } from '../../../../domain/entities/user-session.entity';

describe('AuthGuard', () => {
  let guard: AuthGuard;
  let jwtService: JwtService;
  let sessionRepo: InMemoryUserSessionRepository;

  beforeEach(() => {
    jwtService = new JwtService({ secret: 'test_access_secret' });
    sessionRepo = new InMemoryUserSessionRepository();
    guard = new AuthGuard(jwtService, sessionRepo);
  });

  const createMockContext = (cookies: Record<string, string> = {}, authHeader?: string): ExecutionContext => {
    const request = {
      cookies,
      headers: {
        authorization: authHeader,
      },
    };
    return {
      switchToHttp: () => ({
        getRequest: () => request,
      }),
    } as unknown as ExecutionContext;
  };

  it('devrait refuser une requête sans token', async () => {
    const context = createMockContext();
    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('devrait accepter un access token valide avec une session active', async () => {
    await sessionRepo.create(
      new UserSession({
        id: 'sess-1',
        userId: 'user-1',
        userAgent: 'Jest',
        ipAddress: '127.0.0.1',
      }),
    );
    const token = await jwtService.signAsync({
      sub: 'user-1',
      sessionId: 'sess-1',
      type: 'access',
    });
    const context = createMockContext({ access_token: token });

    const result = await guard.canActivate(context);
    expect(result).toBe(true);
  });

  it('devrait refuser un access token si la session a été révoquée', async () => {
    await sessionRepo.create(
      new UserSession({
        id: 'sess-revoked',
        userId: 'user-1',
        userAgent: 'Jest',
        ipAddress: '127.0.0.1',
        isRevoked: true,
      }),
    );
    const token = await jwtService.signAsync({
      sub: 'user-1',
      sessionId: 'sess-revoked',
      type: 'access',
    });
    const context = createMockContext({ access_token: token });

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('devrait refuser un access token sans sessionId quand le repository de session est actif', async () => {
    const token = await jwtService.signAsync({ sub: 'user-1', type: 'access' });
    const context = createMockContext({ access_token: token });

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('devrait refuser un access token si la session appartient à un autre utilisateur', async () => {
    await sessionRepo.create(
      new UserSession({
        id: 'sess-other',
        userId: 'user-2',
        userAgent: 'Jest',
        ipAddress: '127.0.0.1',
      }),
    );
    const token = await jwtService.signAsync({
      sub: 'user-1',
      sessionId: 'sess-other',
      type: 'access',
    });
    const context = createMockContext({ access_token: token });

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('devrait refuser un token de type refresh', async () => {
    const token = await jwtService.signAsync({ sub: 'user-1', type: 'refresh' });
    const context = createMockContext({ access_token: token });

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });

  it('devrait refuser un token signé avec un autre secret', async () => {
    const otherJwt = new JwtService({ secret: 'other_secret' });
    const token = await otherJwt.signAsync({ sub: 'user-1', type: 'access' });
    const context = createMockContext({ access_token: token });

    await expect(guard.canActivate(context)).rejects.toThrow(UnauthorizedException);
  });
});


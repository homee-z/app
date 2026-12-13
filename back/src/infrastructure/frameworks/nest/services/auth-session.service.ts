import { Inject, Injectable, Optional } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import { Request, Response } from 'express';
import {
  IUserSessionRepository,
  USER_SESSION_REPOSITORY,
} from '../../../../application/repositories/user-session.repository.interface';
import { RecordSecurityAuditLogUseCase } from '../../../../application/usecases/audit/record-security-audit-log.usecase';
import { SecurityAction } from '../../../../domain/entities/security-audit-log.entity';
import { UserSession } from '../../../../domain/entities/user-session.entity';

export interface TokenUserPayload {
  id: string;
  email: string;
  firstName: string;
  role: string;
  householdId: string | null;
}

export function resolveCookieDomain(): string | undefined {
  const explicit = process.env.COOKIE_DOMAIN?.trim();
  if (explicit) return explicit;
  if (process.env.NODE_ENV !== 'production') return undefined;

  const frontendUrl = process.env.FRONTEND_URL?.trim();
  if (!frontendUrl) return undefined;

  try {
    const hostname = new URL(frontendUrl).hostname.toLowerCase();
    if (hostname === 'localhost' || hostname === '127.0.0.1') {
      return undefined;
    }
    const rootHost = hostname.startsWith('www.') ? hostname.slice(4) : hostname;
    return `.${rootHost}`;
  } catch {
    return undefined;
  }
}

export function getAuthCookieBaseOptions() {
  const isProd = process.env.NODE_ENV === 'production';
  const domain = resolveCookieDomain();
  return {
    httpOnly: true,
    secure: isProd,
    sameSite: 'lax' as const,
    path: '/',
    ...(domain ? { domain } : {}),
  };
}

export function clearCookieAcrossScopes(response: Response, name: string): void {
  const cookieOptions = getAuthCookieBaseOptions();
  response.clearCookie(name, cookieOptions);

  if ('domain' in cookieOptions && cookieOptions.domain) {
    const { domain: omittedDomain, ...hostOnlyOptions } = cookieOptions;
    void omittedDomain;
    response.clearCookie(name, hostOnlyOptions);
  }
}

export function clearAllAuthCookies(response: Response): void {
  clearCookieAcrossScopes(response, 'access_token');
  clearCookieAcrossScopes(response, 'refresh_token');
  clearCookieAcrossScopes(response, '2fa_pending');
  clearCookieAcrossScopes(response, 'google_link');
}

const DEFAULT_ACCESS_EXPIRES_IN = '2h';
const DEFAULT_REFRESH_EXPIRES_IN = '7d';
const DEFAULT_ACCESS_MAX_AGE_MS = 2 * 60 * 60 * 1000;
const DEFAULT_REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function parseDurationToMs(value: string | undefined, fallbackMs: number): number {
  const trimmed = value?.trim();
  if (!trimmed) return fallbackMs;
  const match = /^(\d+)(ms|s|m|h|d)?$/i.exec(trimmed);
  if (!match) return fallbackMs;
  const amount = Number(match[1]);
  const unit = (match[2] ?? 's').toLowerCase();
  const multipliers: Record<string, number> = {
    ms: 1,
    s: 1000,
    m: 60 * 1000,
    h: 60 * 60 * 1000,
    d: 24 * 60 * 60 * 1000,
  };
  return amount * (multipliers[unit] ?? 1000);
}

@Injectable()
export class AuthSessionService {
  constructor(
    private readonly jwtService: JwtService,
    @Optional()
    @Inject(USER_SESSION_REPOSITORY)
    public readonly sessionRepository?: IUserSessionRepository,
    @Optional()
    private readonly recordSecurityAuditLogUseCase?: RecordSecurityAuditLogUseCase,
  ) {}

  public getRefreshSecret(): string {
    const secret = process.env.JWT_REFRESH_SECRET;
    if (!secret) {
      throw new Error('Variable d environnement JWT_REFRESH_SECRET manquante.');
    }
    return secret;
  }

  public async generateTokens(user: TokenUserPayload, request?: Request) {
    let sessionId: string | undefined;

    if (this.sessionRepository) {
      sessionId = randomUUID();
      const userAgent =
        (request?.headers?.['user-agent'] as string) || 'Navigateur Web';
      const ipAddress =
        (request?.ip as string) ||
        (request?.socket?.remoteAddress as string) ||
        '127.0.0.1';

      const session = new UserSession({
        id: sessionId,
        userId: user.id,
        userAgent,
        ipAddress,
      });
      await this.sessionRepository.create(session);
    }

    const accessPayload: Record<string, any> = {
      sub: user.id,
      email: user.email,
      firstName: user.firstName,
      role: user.role,
      householdId: user.householdId,
      type: 'access',
    };
    if (sessionId) {
      accessPayload.sessionId = sessionId;
    }

    const accessExpiresIn =
      process.env.JWT_EXPIRES_IN?.trim() || DEFAULT_ACCESS_EXPIRES_IN;
    const accessToken = await this.jwtService.signAsync(accessPayload, {
      expiresIn: accessExpiresIn as never,
    });

    const refreshPayload: Record<string, any> = {
      sub: user.id,
      type: 'refresh',
    };
    if (sessionId) {
      refreshPayload.sessionId = sessionId;
    }

    const refreshExpiresIn =
      process.env.JWT_REFRESH_EXPIRES_IN?.trim() || DEFAULT_REFRESH_EXPIRES_IN;
    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: this.getRefreshSecret(),
      expiresIn: refreshExpiresIn as never,
    });

    return { accessToken, refreshToken, sessionId };
  }

  private getBaseCookieOptions() {
    return getAuthCookieBaseOptions();
  }

  public setTokenCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const baseOptions = this.getBaseCookieOptions();
    const accessMaxAge = parseDurationToMs(
      process.env.JWT_EXPIRES_IN,
      DEFAULT_ACCESS_MAX_AGE_MS,
    );
    const refreshMaxAge = parseDurationToMs(
      process.env.JWT_REFRESH_EXPIRES_IN,
      DEFAULT_REFRESH_MAX_AGE_MS,
    );

    response.cookie('access_token', accessToken, {
      ...baseOptions,
      maxAge: accessMaxAge,
    });

    response.cookie('refresh_token', refreshToken, {
      ...baseOptions,
      maxAge: refreshMaxAge,
    });
  }

  public clearAuthCookies(response: Response): void {
    clearAllAuthCookies(response);
  }

  public clearTwoFactorPendingCookie(response: Response): void {
    clearCookieAcrossScopes(response, '2fa_pending');
  }

  public setTwoFactorPendingCookie(response: Response, tempToken: string): void {
    response.cookie('2fa_pending', tempToken, {
      ...this.getBaseCookieOptions(),
      maxAge: 5 * 60 * 1000,
    });
  }

  public setGoogleLinkCookie(response: Response, linkToken: string): void {
    response.cookie('google_link', linkToken, {
      ...this.getBaseCookieOptions(),
      maxAge: 5 * 60 * 1000,
    });
  }

  public clearGoogleLinkCookie(response: Response): void {
    clearCookieAcrossScopes(response, 'google_link');
  }

  public async recordAuditLog(
    userId: string,
    action: SecurityAction,
    request?: Request,
  ): Promise<void> {
    if (!this.recordSecurityAuditLogUseCase || !request) {
      return;
    }
    await this.recordSecurityAuditLogUseCase.execute({
      userId,
      action,
      ipAddress:
        (request.ip as string) ||
        (request.socket?.remoteAddress as string) ||
        '127.0.0.1',
      userAgent:
        (request.headers?.['user-agent'] as string) || 'Navigateur Web',
    });
  }
}


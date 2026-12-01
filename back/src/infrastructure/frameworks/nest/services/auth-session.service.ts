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

    const accessToken = await this.jwtService.signAsync(accessPayload, {
      expiresIn: '15m',
    });

    const refreshPayload: Record<string, any> = {
      sub: user.id,
      type: 'refresh',
    };
    if (sessionId) {
      refreshPayload.sessionId = sessionId;
    }

    const refreshToken = await this.jwtService.signAsync(refreshPayload, {
      secret: this.getRefreshSecret(),
      expiresIn: '7d',
    });

    return { accessToken, refreshToken, sessionId };
  }

  public setTokenCookies(
    response: Response,
    accessToken: string,
    refreshToken: string,
  ): void {
    const isProd = process.env.NODE_ENV === 'production';

    response.cookie('access_token', accessToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: 15 * 60 * 1000,
      path: '/',
    });

    response.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: isProd,
      sameSite: 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
      path: '/',
    });
  }

  public clearAuthCookies(response: Response): void {
    const cookieOptions = {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax' as const,
      path: '/',
    };

    response.clearCookie('access_token', cookieOptions);
    response.clearCookie('refresh_token', cookieOptions);
    response.clearCookie('2fa_pending', cookieOptions);
    response.clearCookie('google_link', cookieOptions);
  }

  public clearTwoFactorPendingCookie(response: Response): void {
    response.clearCookie('2fa_pending', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
  }

  public setTwoFactorPendingCookie(response: Response, tempToken: string): void {
    response.cookie('2fa_pending', tempToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 5 * 60 * 1000,
      path: '/',
    });
  }

  public setGoogleLinkCookie(response: Response, linkToken: string): void {
    response.cookie('google_link', linkToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      maxAge: 5 * 60 * 1000,
      path: '/',
    });
  }

  public clearGoogleLinkCookie(response: Response): void {
    response.clearCookie('google_link', {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'lax',
      path: '/',
    });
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


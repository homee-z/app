import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { randomUUID } from 'crypto';
import type { Request, Response } from 'express';

export const OAUTH_STATE_COOKIE = 'oauth_state';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  public canActivate(context: ExecutionContext) {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    if (request && response && request.url?.includes('/callback')) {
      const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:3000';
      const expectedState = request.cookies?.[OAUTH_STATE_COOKIE];
      const receivedState =
        typeof request.query?.state === 'string' ? request.query.state : undefined;
      const hasCode =
        typeof request.query?.code === 'string' && request.query.code.length > 0;

      if (!hasCode || !expectedState || !receivedState || expectedState !== receivedState) {
        response.clearCookie(OAUTH_STATE_COOKIE, {
          httpOnly: true,
          secure: process.env.NODE_ENV === 'production',
          sameSite: 'lax',
          path: '/',
        });
        response.redirect(`${frontendUrl}/login?error=oauth_failed`);
        return false;
      }
    }

    return super.canActivate(context);
  }

  public getAuthenticateOptions(context: ExecutionContext) {
    const http = context.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    // Génère un paramètre state anti-CSRF uniquement lors de l'initiation OAuth.
    if (request && response && !request.url?.includes('/callback')) {
      const state = randomUUID();
      response.cookie(OAUTH_STATE_COOKIE, state, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        sameSite: 'lax',
        path: '/',
        maxAge: 10 * 60 * 1000,
      });
      return { state };
    }

    return undefined;
  }

  /**
   * Laisse `googleAuthRedirect` gérer la redirection utilisateur en cas d'annulation
   * ou d'échec OAuth (évite un 401 JSON brut sur le callback navigateur).
   */
  public handleRequest<TUser = any>(err: any, user: TUser): TUser {
    if (err || !user) {
      return null as TUser;
    }
    return user;
  }
}


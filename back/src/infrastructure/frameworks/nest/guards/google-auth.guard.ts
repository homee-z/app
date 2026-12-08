import { ExecutionContext, Injectable } from '@nestjs/common';
import { AuthGuard, type IAuthModuleOptions } from '@nestjs/passport';
import { randomUUID } from 'crypto';
import type { Request, Response } from 'express';

export const OAUTH_STATE_COOKIE = 'oauth_state';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
  public getAuthenticateOptions(
    context: ExecutionContext,
  ): IAuthModuleOptions | undefined {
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


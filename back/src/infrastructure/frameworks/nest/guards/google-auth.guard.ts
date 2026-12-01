import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class GoogleAuthGuard extends AuthGuard('google') {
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


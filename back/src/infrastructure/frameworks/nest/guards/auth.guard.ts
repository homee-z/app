import {
  CanActivate,
  ExecutionContext,
  Inject,
  Injectable,
  Optional,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request } from 'express';
import {
  IUserSessionRepository,
  USER_SESSION_REPOSITORY,
} from '../../../../application/repositories/user-session.repository.interface';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    @Optional()
    @Inject(USER_SESSION_REPOSITORY)
    private readonly sessionRepository?: IUserSessionRepository,
  ) {}

  public async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.extractToken(request);

    if (!token) {
      throw new UnauthorizedException('Token d authentification manquant');
    }

    try {
      const payload = await this.jwtService.verifyAsync(token);
      if (payload.type && payload.type !== 'access') {
        throw new UnauthorizedException('Type de token invalide');
      }

      if (this.sessionRepository) {
        if (!payload.sessionId) {
          throw new UnauthorizedException('Session invalide');
        }
        const session = await this.sessionRepository.findById(
          payload.sessionId,
        );
        if (!session || session.isRevoked || session.userId !== payload.sub) {
          throw new UnauthorizedException('Session révoquée ou expirée');
        }
      }

      (request as any).user = payload;
    } catch (error) {
      if (error instanceof UnauthorizedException) {
        throw error;
      }
      throw new UnauthorizedException('Token invalide ou expiré');
    }

    return true;
  }

  private extractToken(request: Request): string | undefined {
    if (request.cookies?.['access_token']) {
      return request.cookies['access_token'];
    }

    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    return type === 'Bearer' ? token : undefined;
  }
}

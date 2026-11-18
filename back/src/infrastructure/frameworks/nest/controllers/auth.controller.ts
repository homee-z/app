import {
  Controller,
  Post,
  Get,
  Body,
  Req,
  Res,
  HttpCode,
  HttpStatus,
  UseGuards,
  Inject,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  ConflictException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Request, Response } from 'express';
import {
  IUserRepository,
  USER_REPOSITORY,
} from '../../../../application/repositories/user.repository.interface';
import { RegisterUserUseCase } from '../../../../application/usecases/register-user.usecase';
import { LoginUserUseCase } from '../../../../application/usecases/login-user.usecase';
import { RefreshTokenUseCase } from '../../../../application/usecases/refresh-token.usecase';
import { RequestMagicLinkUseCase } from '../../../../application/usecases/request-magic-link.usecase';
import { VerifyMagicLinkUseCase } from '../../../../application/usecases/verify-magic-link.usecase';
import { RegisterDto } from '../dto/register.dto';
import { LoginDto } from '../dto/login.dto';
import { MagicLinkRequestDto } from '../dto/magic-link-request.dto';
import { MagicLinkVerifyDto } from '../dto/magic-link-verify.dto';
import { AuthGuard } from '../guards/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { AuthSessionService } from '../services/auth-session.service';
import {
  AccountLockedException,
  InvalidCredentialsException,
  UserAlreadyExistsException,
  UserNotFoundException,
  WeakPasswordException,
} from '../../../../application/exceptions/auth.exceptions';
import { InvalidEmailException } from '../../../../domain/value-objects/email.value-object';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly requestMagicLinkUseCase: RequestMagicLinkUseCase,
    private readonly verifyMagicLinkUseCase: VerifyMagicLinkUseCase,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
    private readonly authSessionService: AuthSessionService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  public async register(@Body() dto: RegisterDto) {
    try {
      const result = await this.registerUserUseCase.execute(dto);
      return {
        message: 'Compte créé avec succès',
        user: result,
      };
    } catch (error) {
      if (error instanceof UserAlreadyExistsException) {
        throw new ConflictException(error.message);
      }
      if (
        error instanceof WeakPasswordException ||
        error instanceof InvalidEmailException
      ) {
        throw new BadRequestException(error.message);
      }
      throw error;
    }
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  public async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
    @Req() request?: Request,
  ) {
    try {
      const user = await this.loginUserUseCase.execute(dto);

      const { accessToken, refreshToken } =
        await this.authSessionService.generateTokens(
          {
            id: user.userId,
            email: user.email,
            firstName: user.firstName,
            role: user.role,
            householdId: (user as any).householdId ?? null,
          },
          request,
        );

      this.authSessionService.setTokenCookies(
        response,
        accessToken,
        refreshToken,
      );
      await this.authSessionService.recordAuditLog(
        user.userId,
        'LOGIN_SUCCESS',
        request,
      );

      return {
        message: 'Connexion réussie',
        user: {
          id: user.userId,
          firstName: user.firstName,
          email: user.email,
          role: user.role,
          householdId: (user as any).householdId ?? null,
        },
      };
    } catch (error) {
      if (error instanceof InvalidCredentialsException) {
        throw new UnauthorizedException('Identifiants incorrects');
      }
      if (error instanceof AccountLockedException) {
        throw new ForbiddenException(
          'Compte temporairement bloqué suite à un nombre trop élevé de tentatives.',
        );
      }
      throw error;
    }
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  public async refresh(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    const rawRefreshToken = request.cookies?.['refresh_token'];
    if (!rawRefreshToken) {
      throw new UnauthorizedException('Refresh token manquant');
    }

    try {
      const payload = await this.jwtService.verifyAsync(rawRefreshToken, {
        secret: this.authSessionService.getRefreshSecret(),
      });
      if (payload.type !== 'refresh' || !payload.sub) {
        throw new UnauthorizedException(
          'Session expirée, veuillez vous reconnecter',
        );
      }

      const sessionRepo = this.authSessionService.sessionRepository;
      if (sessionRepo) {
        if (!payload.sessionId) {
          throw new UnauthorizedException('Session invalide');
        }
        const session = await sessionRepo.findById(payload.sessionId);
        if (!session || session.userId !== payload.sub) {
          throw new UnauthorizedException('Session révoquée ou expirée');
        }
        if (session.isRevoked) {
          await sessionRepo.revokeAllForUserExcept(payload.sub);
          throw new UnauthorizedException('Session révoquée ou expirée');
        }
        await sessionRepo.revoke(session.id);
      }

      const user = await this.refreshTokenUseCase.execute({ userId: payload.sub });

      const { accessToken, refreshToken } =
        await this.authSessionService.generateTokens(
          {
            id: user.userId,
            email: user.email,
            firstName: user.firstName,
            role: user.role,
            householdId: (user as any).householdId ?? null,
          },
          request,
        );

      this.authSessionService.setTokenCookies(
        response,
        accessToken,
        refreshToken,
      );

      return { message: 'Session renouvelée avec succès' };
    } catch {
      throw new UnauthorizedException(
        'Session expirée, veuillez vous reconnecter',
      );
    }
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  public async logout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ) {
    let sessionId: string | undefined;
    let userId: string | undefined;

    const rawRefreshToken = request?.cookies?.['refresh_token'];
    if (rawRefreshToken) {
      try {
        const payload = await this.jwtService.verifyAsync(rawRefreshToken, {
          secret: this.authSessionService.getRefreshSecret(),
        });
        sessionId = payload.sessionId;
        userId = payload.sub;
      } catch {
        // Ignore les tokens expirés/invalides au logout
      }
    }

    if (!sessionId) {
      const authHeader = request?.headers?.authorization;
      const bearerToken = authHeader?.startsWith('Bearer ')
        ? authHeader.slice(7)
        : undefined;
      const rawAccessToken = request?.cookies?.['access_token'] ?? bearerToken;
      if (rawAccessToken) {
        try {
          const payload = await this.jwtService.verifyAsync(rawAccessToken);
          sessionId = payload.sessionId;
          userId = payload.sub;
        } catch {
          // Ignore les tokens expirés/invalides au logout
        }
      }
    }

    if (sessionId && this.authSessionService.sessionRepository) {
      await this.authSessionService.sessionRepository.revoke(sessionId);
    }
    if (userId) {
      await this.authSessionService.recordAuditLog(userId, 'LOGOUT', request);
    }

    this.authSessionService.clearAuthCookies(response);

    return { message: 'Déconnexion réussie' };
  }

  @Get('me')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  public async me(@CurrentUser() user: any) {
    const dbUser = await this.userRepository.findById(user.sub);
    if (!dbUser) {
      throw new UnauthorizedException('Utilisateur introuvable');
    }
    return {
      id: user.sub,
      email: dbUser.email.getValue(),
      firstName: dbUser.firstName,
      lastName: dbUser.lastName,
      role: dbUser.role,
      householdId: dbUser.householdId,
    };
  }

  @Post('magic-link/request')
  @HttpCode(HttpStatus.OK)
  public async requestMagicLink(@Body() dto: MagicLinkRequestDto) {
    try {
      const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';

      const magicToken = await this.jwtService.signAsync(
        { email: dto.email, type: 'magic_link' },
        { expiresIn: '15m' },
      );

      const magicLinkUrl = `${frontendUrl}/auth/verify?token=${magicToken}`;

      await this.requestMagicLinkUseCase.execute({
        email: dto.email,
        magicLinkUrl,
      });

      return {
        message:
          'Si cette adresse est associée à un compte, un lien de connexion a été envoyé.',
      };
    } catch (error) {
      if (
        error instanceof UserNotFoundException ||
        error instanceof AccountLockedException
      ) {
        return {
          message:
            'Si cette adresse est associée à un compte, un lien de connexion a été envoyé.',
        };
      }
      if (error instanceof InvalidEmailException) {
        throw new BadRequestException('Format d adresse email invalide');
      }
      throw error;
    }
  }

  @Post('magic-link/verify')
  @HttpCode(HttpStatus.OK)
  public async verifyMagicLink(
    @Body() dto: MagicLinkVerifyDto,
    @Res({ passthrough: true }) response: Response,
    @Req() request?: Request,
  ) {
    try {
      const payload = await this.jwtService.verifyAsync(dto.token);

      if (payload.type !== 'magic_link' || !payload.email) {
        throw new UnauthorizedException('Lien de connexion invalide ou expiré');
      }

      const user = await this.verifyMagicLinkUseCase.execute({
        email: payload.email,
      });

      const { accessToken, refreshToken } =
        await this.authSessionService.generateTokens(
          {
            id: user.userId,
            email: user.email,
            firstName: user.firstName,
            role: user.role,
            householdId: (user as any).householdId ?? null,
          },
          request,
        );

      this.authSessionService.setTokenCookies(
        response,
        accessToken,
        refreshToken,
      );
      await this.authSessionService.recordAuditLog(
        user.userId,
        'LOGIN_SUCCESS',
        request,
      );

      return {
        message: 'Connexion réussie',
        user: {
          id: user.userId,
          firstName: user.firstName,
          email: user.email,
          role: user.role,
          householdId: (user as any).householdId ?? null,
        },
      };
    } catch {
      throw new UnauthorizedException('Lien de connexion invalide ou expiré');
    }
  }
}

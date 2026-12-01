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
  Optional,
  BadRequestException,
  UnauthorizedException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import {
  IUserRepository,
  USER_REPOSITORY,
} from '../../../../application/repositories/user.repository.interface';
import { RegisterUserUseCase } from '../../../../application/usecases/register-user.usecase';
import { VerifyEmailUseCase } from '../../../../application/usecases/verify-email.usecase';
import { RequestEmailVerificationUseCase } from '../../../../application/usecases/request-email-verification.usecase';
import { LoginUserUseCase } from '../../../../application/usecases/login-user.usecase';
import { RefreshTokenUseCase } from '../../../../application/usecases/refresh-token.usecase';
import { RequestMagicLinkUseCase } from '../../../../application/usecases/request-magic-link.usecase';
import { VerifyMagicLinkUseCase } from '../../../../application/usecases/verify-magic-link.usecase';
import { RequestPasswordResetUseCase } from '../../../../application/usecases/request-password-reset.usecase';
import { ResetPasswordUseCase } from '../../../../application/usecases/reset-password.usecase';
import { ChangePasswordUseCase } from '../../../../application/usecases/change-password.usecase';
import { RegisterDto } from '../dto/register.dto';
import { VerifyEmailDto } from '../dto/verify-email.dto';
import { ResendVerificationDto } from '../dto/resend-verification.dto';
import { LoginDto } from '../dto/login.dto';
import { MagicLinkRequestDto } from '../dto/magic-link-request.dto';
import { MagicLinkVerifyDto } from '../dto/magic-link-verify.dto';
import { ForgotPasswordDto } from '../dto/forgot-password.dto';
import { ResetPasswordDto } from '../dto/reset-password.dto';
import { ChangePasswordDto } from '../dto/change-password.dto';
import { AuthGuard } from '../guards/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { AuthSessionService } from '../services/auth-session.service';
import {
  AccountLockedException,
  EmailNotVerifiedException,
  InvalidCredentialsException,
  InvalidOrExpiredTokenException,
  UserAlreadyExistsException,
  UserNotFoundException,
  WeakPasswordException,
  PasswordReuseException,
} from '../../../../application/exceptions/auth.exceptions';
import { ForbiddenError } from '../../../../domain/errors/forbidden.error';
import { InvalidEmailException } from '../../../../domain/value-objects/email.value-object';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly requestMagicLinkUseCase: RequestMagicLinkUseCase,
    private readonly verifyMagicLinkUseCase: VerifyMagicLinkUseCase,
    private readonly requestPasswordResetUseCase: RequestPasswordResetUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    private readonly jwtService: JwtService,
    private readonly authSessionService: AuthSessionService,
    @Optional()
    private readonly verifyEmailUseCase?: VerifyEmailUseCase,
    @Optional()
    private readonly requestEmailVerificationUseCase?: RequestEmailVerificationUseCase,
    @Optional()
    private readonly changePasswordUseCase?: ChangePasswordUseCase,
  ) {}

  @Post('register')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.CREATED)
  public async register(@Body() dto: RegisterDto) {
    try {
      const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
      const verificationTokenId = randomUUID();
      const verificationToken = await this.jwtService.signAsync(
        {
          email: dto.email,
          type: 'email_verification',
          jti: verificationTokenId,
        },
        { expiresIn: '24h' },
      );
      const verificationUrl = `${frontendUrl}/auth/verify-email?token=${verificationToken}`;

      await this.registerUserUseCase.execute({
        ...dto,
        verificationTokenId,
        verificationUrl,
      });

      return {
        message:
          'Si cette adresse peut être utilisée, un email de confirmation a été envoyé.',
        requiresEmailVerification: true,
      };
    } catch (error) {
      if (error instanceof UserAlreadyExistsException) {
        return {
          message:
            'Si cette adresse peut être utilisée, un email de confirmation a été envoyé.',
          requiresEmailVerification: true,
        };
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

  @Post('verify-email')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async verifyEmail(
    @Body() dto: VerifyEmailDto,
    @Res({ passthrough: true }) response: Response,
    @Req() request?: Request,
  ) {
    if (!this.verifyEmailUseCase) {
      throw new BadRequestException('Vérification email indisponible');
    }

    let payload: any;
    try {
      payload = await this.jwtService.verifyAsync(dto.token);
    } catch {
      throw new UnauthorizedException('Lien de confirmation invalide ou expiré');
    }

    if (
      payload.type !== 'email_verification' ||
      !payload.email ||
      !payload.jti
    ) {
      throw new UnauthorizedException('Lien de confirmation invalide ou expiré');
    }

    try {
      const user = await this.verifyEmailUseCase.execute({
        email: payload.email,
        tokenId: payload.jti,
      });

      const { accessToken, refreshToken } =
        await this.authSessionService.generateTokens(
          {
            id: user.userId,
            email: user.email,
            firstName: user.firstName,
            role: user.role,
            householdId: null,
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
        message: 'Adresse email vérifiée, connexion réussie',
        user: {
          id: user.userId,
          firstName: user.firstName,
          email: user.email,
          role: user.role,
          householdId: null,
        },
      };
    } catch (error) {
      if (error instanceof AccountLockedException) {
        throw new ForbiddenException(error.message);
      }
      throw new UnauthorizedException('Lien de confirmation invalide ou expiré');
    }
  }

  @Post('resend-verification')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async resendVerification(@Body() dto: ResendVerificationDto) {
    if (!this.requestEmailVerificationUseCase) {
      throw new BadRequestException('Renvoi indisponible');
    }

    try {
      const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
      const tokenId = randomUUID();
      const verificationToken = await this.jwtService.signAsync(
        {
          email: dto.email,
          type: 'email_verification',
          jti: tokenId,
        },
        { expiresIn: '24h' },
      );
      const verificationUrl = `${frontendUrl}/auth/verify-email?token=${verificationToken}`;

      await this.requestEmailVerificationUseCase.execute({
        email: dto.email,
        verificationUrl,
        tokenId,
      });
    } catch (error) {
      if (error instanceof InvalidEmailException) {
        throw new BadRequestException('Format d adresse email invalide');
      }
      if (
        !(error instanceof UserNotFoundException) &&
        !(error instanceof AccountLockedException)
      ) {
        throw error;
      }
    }

    return {
      message:
        'Si cette adresse est associée à un compte non vérifié, un email de confirmation a été envoyé.',
    };
  }

  @Post('login')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) response: Response,
    @Req() request?: Request,
  ) {
    try {
      const user = await this.loginUserUseCase.execute(dto);

      if (user.isPasswordExpired) {
        throw new ForbiddenException(
          'Votre mot de passe a expiré (plus de 60 jours). Veuillez le réinitialiser via "Mot de passe oublié".',
        );
      }

      const { accessToken, refreshToken } =
        await this.authSessionService.generateTokens(
          {
            id: user.userId,
            email: user.email,
            firstName: user.firstName,
            role: user.role,
            householdId: null,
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
          householdId: null,
        },
      };
    } catch (error) {
      if (error instanceof InvalidCredentialsException) {
        throw new UnauthorizedException('Identifiants incorrects');
      }
      if (
        error instanceof AccountLockedException ||
        error instanceof EmailNotVerifiedException ||
        error instanceof ForbiddenException
      ) {
        throw new ForbiddenException(error.message);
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
            householdId: null,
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
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async requestMagicLink(@Body() dto: MagicLinkRequestDto) {
    try {
      const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
      const tokenId = randomUUID();

      const magicToken = await this.jwtService.signAsync(
        { email: dto.email, type: 'magic_link', jti: tokenId },
        { expiresIn: '15m' },
      );

      const magicLinkUrl = `${frontendUrl}/auth/verify?token=${magicToken}`;

      await this.requestMagicLinkUseCase.execute({
        email: dto.email,
        magicLinkUrl,
        tokenId,
      });

      return {
        message:
          'Si cette adresse est associée à un compte, un lien de connexion a été envoyé.',
      };
    } catch (error) {
      if (
        error instanceof UserNotFoundException ||
        error instanceof AccountLockedException ||
        error instanceof EmailNotVerifiedException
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
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async verifyMagicLink(
    @Body() dto: MagicLinkVerifyDto,
    @Res({ passthrough: true }) response: Response,
    @Req() request?: Request,
  ) {
    try {
      const payload = await this.jwtService.verifyAsync(dto.token);

      if (payload.type !== 'magic_link' || !payload.email || !payload.jti) {
        throw new UnauthorizedException('Lien de connexion invalide ou expiré');
      }

      const user = await this.verifyMagicLinkUseCase.execute({
        email: payload.email,
        tokenId: payload.jti,
      });

      const { accessToken, refreshToken } =
        await this.authSessionService.generateTokens(
          {
            id: user.userId,
            email: user.email,
            firstName: user.firstName,
            role: user.role,
            householdId: null,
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
          householdId: null,
        },
      };
    } catch {
      throw new UnauthorizedException('Lien de connexion invalide ou expiré');
    }
  }

  @Post('forgot-password')
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async forgotPassword(
    @Body() dto: ForgotPasswordDto,
    @Req() request?: Request,
  ) {
    try {
      const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
      const tokenId = randomUUID();

      const resetToken = await this.jwtService.signAsync(
        { email: dto.email, type: 'password_reset', jti: tokenId },
        { expiresIn: '15m' },
      );

      const resetPasswordUrl = `${frontendUrl}/reset-password?token=${resetToken}`;

      const result = await this.requestPasswordResetUseCase.execute({
        email: dto.email,
        resetPasswordUrl,
        tokenId,
      });

      await this.authSessionService.recordAuditLog(
        result.userId,
        'PASSWORD_RESET_REQUESTED',
        request,
      );

      return {
        message:
          'Si cette adresse est associée à un compte, un lien de réinitialisation a été envoyé.',
      };
    } catch (error) {
      if (
        error instanceof UserNotFoundException ||
        error instanceof AccountLockedException
      ) {
        return {
          message:
            'Si cette adresse est associée à un compte, un lien de réinitialisation a été envoyé.',
        };
      }
      if (error instanceof InvalidEmailException) {
        throw new BadRequestException('Format d adresse email invalide');
      }
      throw error;
    }
  }

  @Post('reset-password')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async resetPassword(
    @Body() dto: ResetPasswordDto,
    @Req() request?: Request,
  ) {
    try {
      const payload = await this.jwtService.verifyAsync(dto.token);

      if (payload.type !== 'password_reset' || !payload.email || !payload.jti) {
        throw new UnauthorizedException(
          'Lien de réinitialisation invalide ou expiré',
        );
      }

      const { userId } = await this.resetPasswordUseCase.execute({
        email: payload.email,
        newPassword: dto.password,
        tokenId: payload.jti,
      });

      if (this.authSessionService.sessionRepository) {
        await this.authSessionService.sessionRepository.revokeAllForUserExcept(
          userId,
        );
      }
      await this.authSessionService.recordAuditLog(
        userId,
        'PASSWORD_RESET_COMPLETED',
        request,
      );

      return {
        message: 'Mot de passe modifié avec succès',
      };
    } catch (error) {
      if (error instanceof InvalidOrExpiredTokenException) {
        throw new UnauthorizedException(
          'Lien de réinitialisation invalide ou expiré',
        );
      }
      if (
        error instanceof WeakPasswordException ||
        error instanceof PasswordReuseException
      ) {
        throw new BadRequestException(error.message);
      }
      if (
        error instanceof NotFoundException ||
        error instanceof UserNotFoundException
      ) {
        throw new NotFoundException('Utilisateur introuvable');
      }
      if (error instanceof BadRequestException) {
        throw error;
      }
      throw new UnauthorizedException(
        'Lien de réinitialisation invalide ou expiré',
      );
    }
  }

  @Post('change-password')
  @UseGuards(AuthGuard)
  @Throttle({ default: { limit: 5, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async changePassword(
    @CurrentUser() user: { sub: string; sessionId?: string },
    @Body() dto: ChangePasswordDto,
    @Req() request?: Request,
  ) {
    if (!this.changePasswordUseCase) {
      throw new BadRequestException('Modification de mot de passe indisponible');
    }

    try {
      await this.changePasswordUseCase.execute({
        userId: user.sub,
        currentPassword: dto.currentPassword,
        newPassword: dto.newPassword,
      });

      if (this.authSessionService.sessionRepository) {
        await this.authSessionService.sessionRepository.revokeAllForUserExcept(
          user.sub,
          user.sessionId,
        );
      }
      await this.authSessionService.recordAuditLog(
        user.sub,
        'PASSWORD_CHANGED',
        request,
      );

      return {
        message:
          'Mot de passe modifié avec succès. Vos autres appareils ont été déconnectés.',
      };
    } catch (error) {
      if (
        error instanceof ForbiddenError ||
        error instanceof AccountLockedException
      ) {
        throw new ForbiddenException(error.message);
      }
      if (
        error instanceof WeakPasswordException ||
        error instanceof PasswordReuseException
      ) {
        throw new BadRequestException(error.message);
      }
      if (error instanceof UserNotFoundException) {
        throw new NotFoundException('Utilisateur introuvable');
      }
      throw error;
    }
  }
}

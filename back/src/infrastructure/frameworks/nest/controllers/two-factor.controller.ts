import {
  BadRequestException,
  Body,
  Controller,
  ForbiddenException,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Post,
  Req,
  Res,
  UnauthorizedException,
  UseGuards,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Throttle } from '@nestjs/throttler';
import { Request, Response } from 'express';
import { GenerateTwoFactorUseCase } from '../../../../application/usecases/generate-two-factor.usecase';
import { EnableTwoFactorUseCase } from '../../../../application/usecases/enable-two-factor.usecase';
import { DisableTwoFactorUseCase } from '../../../../application/usecases/disable-two-factor.usecase';
import { AuthenticateTwoFactorUseCase } from '../../../../application/usecases/authenticate-two-factor.usecase';
import {
  AccountLockedException,
  InvalidTwoFactorCodeException,
  UserNotFoundException,
} from '../../../../application/exceptions/auth.exceptions';
import { AuthenticateTwoFactorDto } from '../dto/authenticate-2fa.dto';
import { EnableTwoFactorDto } from '../dto/enable-2fa.dto';
import { DisableTwoFactorDto } from '../dto/disable-2fa.dto';
import { AuthGuard } from '../guards/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { AuthSessionService } from '../services/auth-session.service';

@Controller('auth/2fa')
export class TwoFactorController {
  constructor(
    private readonly generateTwoFactorUseCase: GenerateTwoFactorUseCase,
    private readonly enableTwoFactorUseCase: EnableTwoFactorUseCase,
    private readonly disableTwoFactorUseCase: DisableTwoFactorUseCase,
    private readonly authenticateTwoFactorUseCase: AuthenticateTwoFactorUseCase,
    private readonly jwtService: JwtService,
    private readonly authSessionService: AuthSessionService,
  ) {}

  @Post('authenticate')
  @Throttle({ default: { limit: 10, ttl: 60000 } })
  @HttpCode(HttpStatus.OK)
  public async authenticate(
    @Body() dto: AuthenticateTwoFactorDto,
    @Res({ passthrough: true }) response: Response,
    @Req() request?: Request,
  ) {
    try {
      const tempToken = dto.tempToken || request?.cookies?.['2fa_pending'];
      if (!tempToken) {
        throw new UnauthorizedException('Session 2FA expirée ou invalide');
      }
      const payload = await this.jwtService.verifyAsync(tempToken);
      if (payload.type !== '2fa_pending' || !payload.sub) {
        throw new UnauthorizedException('Session 2FA expirée ou invalide');
      }

      const user = await this.authenticateTwoFactorUseCase.execute({
        userId: payload.sub,
        code: dto.code,
      });

      if (user.isPasswordExpired) {
        this.authSessionService.clearTwoFactorPendingCookie(response);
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

      this.authSessionService.clearTwoFactorPendingCookie(response);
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
      if (error instanceof InvalidTwoFactorCodeException) {
        throw new UnauthorizedException(error.message);
      }
      if (error instanceof AccountLockedException) {
        throw new ForbiddenException(error.message);
      }
      if (
        error instanceof UnauthorizedException ||
        error instanceof ForbiddenException
      ) {
        throw error;
      }
      throw new UnauthorizedException('Session 2FA invalide ou expirée');
    }
  }

  @Post('generate')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  public async generate(@CurrentUser() user: any) {
    try {
      return await this.generateTwoFactorUseCase.execute(user.sub);
    } catch (error) {
      if (error instanceof UserNotFoundException) {
        throw new NotFoundException('Utilisateur introuvable');
      }
      throw error;
    }
  }

  @Post('enable')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  public async enable(
    @CurrentUser() user: any,
    @Body() dto: EnableTwoFactorDto,
    @Req() request?: Request,
  ) {
    try {
      await this.enableTwoFactorUseCase.execute({
        userId: user.sub,
        code: dto.code,
      });

      await this.authSessionService.recordAuditLog(
        user.sub,
        '2FA_ENABLED',
        request,
      );

      return { message: 'Authentification à deux facteurs activée avec succès' };
    } catch (error) {
      if (error instanceof InvalidTwoFactorCodeException) {
        throw new BadRequestException(error.message);
      }
      if (error instanceof UserNotFoundException) {
        throw new NotFoundException('Utilisateur introuvable');
      }
      throw error;
    }
  }

  @Post('disable')
  @UseGuards(AuthGuard)
  @HttpCode(HttpStatus.OK)
  public async disable(
    @CurrentUser() user: any,
    @Body() dto: DisableTwoFactorDto,
    @Req() request?: Request,
  ) {
    try {
      await this.disableTwoFactorUseCase.execute({
        userId: user.sub,
        code: dto.code,
      });

      await this.authSessionService.recordAuditLog(
        user.sub,
        '2FA_DISABLED',
        request,
      );

      return { message: 'Authentification à deux facteurs désactivée' };
    } catch (error) {
      if (error instanceof InvalidTwoFactorCodeException) {
        throw new BadRequestException(error.message);
      }
      if (error instanceof UserNotFoundException) {
        throw new NotFoundException('Utilisateur introuvable');
      }
      throw error;
    }
  }
}


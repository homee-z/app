import {
  Body,
  Controller,
  Delete,
  Get,
  Inject,
  Optional,
  Patch,
  Res,
  UseGuards,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { JwtService } from '@nestjs/jwt';
import type { Response } from 'express';
import { AuthGuard } from '../guards/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { GetProfileUsecase } from '../../../../application/usecases/users/get-profile.usecase';
import { UpdateProfileUsecase } from '../../../../application/usecases/users/update-profile.usecase';
import { DeleteAccountUsecase } from '../../../../application/usecases/users/delete-account.usecase';
import { RequestEmailVerificationUseCase } from '../../../../application/usecases/request-email-verification.usecase';
import {
  IUserSessionRepository,
  USER_SESSION_REPOSITORY,
} from '../../../../application/repositories/user-session.repository.interface';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';

const authCookieOptions = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  path: '/',
};

@Controller('users/me')
@UseGuards(AuthGuard)
export class UsersController {
  constructor(
    private readonly getProfile: GetProfileUsecase,
    private readonly updateProfile: UpdateProfileUsecase,
    private readonly deleteAccount: DeleteAccountUsecase,
    @Optional()
    private readonly requestEmailVerification?: RequestEmailVerificationUseCase,
    @Optional()
    private readonly jwtService?: JwtService,
    @Optional()
    @Inject(USER_SESSION_REPOSITORY)
    private readonly sessionRepository?: IUserSessionRepository,
  ) {}

  @Get()
  get(@CurrentUser() user: { sub: string }) {
    return this.getProfile.execute(user.sub);
  }

  @Patch()
  async update(
    @CurrentUser() user: { sub: string; sessionId?: string },
    @Body() dto: UpdateProfileDto,
  ) {
    const profile = await this.updateProfile.execute(user.sub, dto);
    if (dto.email !== undefined && !profile.isVerified) {
      if (this.sessionRepository) {
        await this.sessionRepository.revokeAllForUserExcept(
          user.sub,
          user.sessionId,
        );
      }
      if (this.requestEmailVerification && this.jwtService) {
        const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:3000';
        const tokenId = randomUUID();
        const verificationToken = await this.jwtService.signAsync(
          { email: profile.email, type: 'email_verification', jti: tokenId },
          { expiresIn: '24h' },
        );
        await this.requestEmailVerification.execute({
          email: profile.email,
          verificationUrl: `${frontendUrl}/auth/verify-email?token=${verificationToken}`,
          tokenId,
        });
      }
    }
    return profile;
  }

  @Delete()
  async remove(
    @CurrentUser() user: { sub: string },
    @Body() dto: DeleteAccountDto,
    @Res({ passthrough: true }) res: Response,
  ) {
    await this.deleteAccount.execute(user.sub, dto.currentPassword);
    res.clearCookie('access_token', authCookieOptions);
    res.clearCookie('refresh_token', authCookieOptions);
    res.clearCookie('2fa_pending', authCookieOptions);
  }
}

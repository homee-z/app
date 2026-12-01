import {
  Controller,
  Delete,
  ForbiddenException,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Optional,
  Param,
  Req,
  UseGuards,
} from '@nestjs/common';
import { Request } from 'express';
import { ListUserSessionsUseCase } from '../../../../application/usecases/sessions/list-user-sessions.usecase';
import {
  RevokeUserSessionUseCase,
  SessionForbiddenException,
  SessionNotFoundException,
} from '../../../../application/usecases/sessions/revoke-user-session.usecase';
import { RevokeAllOtherSessionsUseCase } from '../../../../application/usecases/sessions/revoke-all-other-sessions.usecase';
import { ListSecurityAuditLogsUseCase } from '../../../../application/usecases/audit/list-security-audit-logs.usecase';
import { AuthGuard } from '../guards/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { AuthSessionService } from '../services/auth-session.service';

@Controller('auth')
@UseGuards(AuthGuard)
export class SessionsController {
  constructor(
    private readonly authSessionService: AuthSessionService,
    @Optional()
    private readonly listUserSessionsUseCase?: ListUserSessionsUseCase,
    @Optional()
    private readonly revokeUserSessionUseCase?: RevokeUserSessionUseCase,
    @Optional()
    private readonly revokeAllOtherSessionsUseCase?: RevokeAllOtherSessionsUseCase,
    @Optional()
    private readonly listSecurityAuditLogsUseCase?: ListSecurityAuditLogsUseCase,
  ) {}

  @Get('sessions')
  @HttpCode(HttpStatus.OK)
  public async getSessions(@CurrentUser() user: any) {
    if (!this.listUserSessionsUseCase) {
      return [];
    }
    return this.listUserSessionsUseCase.execute(user.sub, user.sessionId);
  }

  @Delete('sessions/other')
  @HttpCode(HttpStatus.OK)
  public async revokeOtherSessions(
    @CurrentUser() user: any,
    @Req() request: Request,
  ) {
    if (this.revokeAllOtherSessionsUseCase) {
      await this.revokeAllOtherSessionsUseCase.execute(user.sub, user.sessionId);
    }
    await this.authSessionService.recordAuditLog(
      user.sub,
      'ALL_OTHER_SESSIONS_REVOKED',
      request,
    );
    return { message: 'Toutes les autres sessions ont été révoquées' };
  }

  @Delete('sessions/:id')
  @HttpCode(HttpStatus.OK)
  public async revokeSession(
    @CurrentUser() user: any,
    @Param('id') sessionId: string,
    @Req() request: Request,
  ) {
    if (!this.revokeUserSessionUseCase) {
      return { message: 'Session révoquée avec succès' };
    }
    try {
      await this.revokeUserSessionUseCase.execute(user.sub, sessionId);
      await this.authSessionService.recordAuditLog(
        user.sub,
        'SESSION_REVOKED',
        request,
      );
      return { message: 'Session révoquée avec succès' };
    } catch (error) {
      if (error instanceof SessionNotFoundException) {
        throw new NotFoundException(error.message);
      }
      if (error instanceof SessionForbiddenException) {
        throw new ForbiddenException(error.message);
      }
      throw error;
    }
  }

  @Get('security-logs')
  @HttpCode(HttpStatus.OK)
  public async getSecurityLogs(@CurrentUser() user: any) {
    if (!this.listSecurityAuditLogsUseCase) {
      return [];
    }
    return this.listSecurityAuditLogsUseCase.execute(user.sub);
  }
}


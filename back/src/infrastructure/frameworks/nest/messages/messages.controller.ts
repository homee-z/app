import {
  BadRequestException,
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Logger,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { SendMessageUseCase } from '../../../../application/usecases/messages/send-message.usecase';
import { GetMessageHistoryUseCase } from '../../../../application/usecases/messages/get-message-history.usecase';
import { SendMessageDto } from './dto/send-message.dto';
import { MessagesGateway } from './messages.gateway';
import { MESSAGE_RATE_ERROR, MessageRateLimiter } from './message-rate-limiter';

type AuthUser = { sub: string };

const uuid = new ParseUUIDPipe();

export const MESSAGE_HISTORY_MAX = 100;

const parseLimit = (value?: string): number | undefined => {
  if (value === undefined) return undefined;
  const limit = Number(value);
  if (!Number.isInteger(limit) || limit < 1 || limit > MESSAGE_HISTORY_MAX) {
    throw new BadRequestException(
      `limit doit être un entier entre 1 et ${MESSAGE_HISTORY_MAX}.`,
    );
  }
  return limit;
};

const parseBefore = (value?: string): Date | undefined => {
  if (value === undefined) return undefined;
  const before = new Date(value);
  if (Number.isNaN(before.getTime())) {
    throw new BadRequestException('before doit être une date valide.');
  }
  return before;
};

@Controller('households/:householdId/messages')
@UseGuards(AuthGuard)
export class MessagesController {
  private readonly logger = new Logger(MessagesController.name);

  constructor(
    private readonly sendMessage: SendMessageUseCase,
    private readonly getMessageHistory: GetMessageHistoryUseCase,
    private readonly gateway: MessagesGateway,
    private readonly rateLimiter: MessageRateLimiter,
  ) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Query('limit') limit?: string,
    @Query('before') before?: string,
  ) {
    return this.getMessageHistory.execute({
      userId: user.sub,
      householdId,
      limit: parseLimit(limit),
      before: parseBefore(before),
    });
  }

  @Post()
  async create(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Body() dto: SendMessageDto,
  ) {
    if (!this.rateLimiter.tryConsume(user.sub)) {
      throw new HttpException(MESSAGE_RATE_ERROR, HttpStatus.TOO_MANY_REQUESTS);
    }

    const message = await this.sendMessage.execute({
      userId: user.sub,
      householdId,
      content: dto.content,
    });

    // Le message est enregistré : un échec de diffusion ne doit pas faire échouer l'envoi.
    try {
      await this.gateway.broadcastMessage(householdId, message);
    } catch (error) {
      this.logger.warn(
        `Diffusion du message ${message.id} impossible : ${error instanceof Error ? error.message : error}`,
      );
    }

    return message;
  }
}

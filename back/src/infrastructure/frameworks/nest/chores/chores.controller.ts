import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthGuard } from '../guards/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { CreateChoreUseCase } from '../../../../application/usecases/chores/create-chore.usecase';
import { UpdateChoreUseCase } from '../../../../application/usecases/chores/update-chore.usecase';
import { DeleteChoreUseCase } from '../../../../application/usecases/chores/delete-chore.usecase';
import { UpdateChoreStatusUseCase } from '../../../../application/usecases/chores/update-chore-status.usecase';
import { ListChoresUseCase } from '../../../../application/usecases/chores/list-chores.usecase';
import { WatchChoresUseCase } from '../../../../application/usecases/chores/watch-chores.usecase';
import { CreateChoreDto } from './dto/create-chore.dto';
import { UpdateChoreDto } from './dto/update-chore.dto';
import { UpdateChoreStatusDto } from './dto/update-chore-status.dto';
import { ChoreReminderDto } from './dto/chore-reminder.dto';

type AuthUser = { sub: string };

const uuid = new ParseUUIDPipe();

export const STREAM_HEARTBEAT_MS = 25_000;

const toReminder = (dto: ChoreReminderDto | null | undefined) =>
  dto
    ? {
        remindAt: new Date(dto.remindAt),
        notifyBeforeMinutes: dto.notifyBeforeMinutes,
      }
    : dto;

@Controller('households/:householdId/chores')
@UseGuards(AuthGuard)
export class ChoresController {
  constructor(
    private readonly createChore: CreateChoreUseCase,
    private readonly updateChore: UpdateChoreUseCase,
    private readonly deleteChore: DeleteChoreUseCase,
    private readonly updateChoreStatus: UpdateChoreStatusUseCase,
    private readonly listChores: ListChoresUseCase,
    private readonly watchChores: WatchChoresUseCase,
  ) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
  ) {
    return this.listChores.execute({ userId: user.sub, householdId });
  }

  @Get('stream')
  async stream(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Req() req: Request,
    @Res() res: Response,
  ) {
    let closed = false;
    let opened = false;
    let heartbeat: NodeJS.Timeout | undefined;
    let unsubscribe: (() => void) | undefined;
    req.on('close', () => {
      closed = true;
      clearInterval(heartbeat);
      unsubscribe?.();
      res.end();
    });

    unsubscribe = await this.watchChores.execute({
      userId: user.sub,
      householdId,
      onEvent: (event) => {
        if (!opened) return;
        res.write(`event: ${event.type}\ndata: ${JSON.stringify(event)}\n\n`);
      },
    });
    if (closed) {
      unsubscribe();
      return;
    }

    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    opened = true;
    res.write(': connected\n\n');

    heartbeat = setInterval(() => res.write(': ping\n\n'), STREAM_HEARTBEAT_MS);
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Body() dto: CreateChoreDto,
  ) {
    return this.createChore.execute({
      userId: user.sub,
      householdId,
      assignedToId: dto.assignedToId,
      name: dto.name,
      description: dto.description,
      dueDate: new Date(dto.dueDate),
      tags: dto.tags,
      reminder: toReminder(dto.reminder),
    });
  }

  @Patch(':choreId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Param('choreId', uuid) choreId: string,
    @Body() dto: UpdateChoreDto,
  ) {
    return this.updateChore.execute({
      userId: user.sub,
      householdId,
      choreId,
      name: dto.name,
      description: dto.description,
      dueDate: dto.dueDate ? new Date(dto.dueDate) : undefined,
      tags: dto.tags,
      assignedToId: dto.assignedToId,
      reminder: toReminder(dto.reminder),
    });
  }

  @Patch(':choreId/status')
  updateStatus(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Param('choreId', uuid) choreId: string,
    @Body() dto: UpdateChoreStatusDto,
  ) {
    return this.updateChoreStatus.execute({
      userId: user.sub,
      householdId,
      choreId,
      status: dto.status,
    });
  }

  @Delete(':choreId')
  delete(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Param('choreId', uuid) choreId: string,
  ) {
    return this.deleteChore.execute({
      userId: user.sub,
      householdId,
      choreId,
    });
  }
}

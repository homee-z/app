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
import { CreateEventUseCase } from '../../../../application/usecases/events/create-event.usecase';
import { UpdateEventUseCase } from '../../../../application/usecases/events/update-event.usecase';
import { DeleteEventUseCase } from '../../../../application/usecases/events/delete-event.usecase';
import { ListEventsUseCase } from '../../../../application/usecases/events/list-events.usecase';
import { WatchEventsUseCase } from '../../../../application/usecases/events/watch-events.usecase';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';

type AuthUser = { sub: string };

const uuid = new ParseUUIDPipe();

export const STREAM_HEARTBEAT_MS = 25_000;

@Controller('households/:householdId/events')
@UseGuards(AuthGuard)
export class EventsController {
  constructor(
    private readonly createEvent: CreateEventUseCase,
    private readonly updateEvent: UpdateEventUseCase,
    private readonly deleteEvent: DeleteEventUseCase,
    private readonly listEvents: ListEventsUseCase,
    private readonly watchEvents: WatchEventsUseCase,
  ) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
  ) {
    return this.listEvents.execute({ userId: user.sub, householdId });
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

    unsubscribe = await this.watchEvents.execute({
      userId: user.sub,
      householdId,
      onChange: (change) => {
        if (!opened) return;
        res.write(`event: ${change.type}\ndata: ${JSON.stringify(change)}\n\n`);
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
    @Body() dto: CreateEventDto,
  ) {
    return this.createEvent.execute({
      userId: user.sub,
      householdId,
      assignedToId: dto.assignedToId,
      name: dto.name,
      description: dto.description,
      startDate: new Date(dto.startDate),
      endDate: new Date(dto.endDate),
    });
  }

  @Patch(':eventId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Param('eventId', uuid) eventId: string,
    @Body() dto: UpdateEventDto,
  ) {
    return this.updateEvent.execute({
      userId: user.sub,
      householdId,
      eventId,
      name: dto.name,
      description: dto.description,
      startDate: dto.startDate ? new Date(dto.startDate) : undefined,
      endDate: dto.endDate ? new Date(dto.endDate) : undefined,
      assignedToId: dto.assignedToId,
    });
  }

  @Delete(':eventId')
  delete(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Param('eventId', uuid) eventId: string,
  ) {
    return this.deleteEvent.execute({
      userId: user.sub,
      householdId,
      eventId,
    });
  }
}

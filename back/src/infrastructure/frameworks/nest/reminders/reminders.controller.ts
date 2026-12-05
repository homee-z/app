import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '../guards/auth.guard';
import { CurrentUser } from '../decorators/current-user.decorator';
import { CreateReminderUseCase } from '../../../../application/usecases/reminders/create-reminder.usecase';
import { UpdateReminderUseCase } from '../../../../application/usecases/reminders/update-reminder.usecase';
import { DeleteReminderUseCase } from '../../../../application/usecases/reminders/delete-reminder.usecase';
import { ListRemindersUseCase } from '../../../../application/usecases/reminders/list-reminders.usecase';
import { CreateReminderDto } from './dto/create-reminder.dto';
import { UpdateReminderDto } from './dto/update-reminder.dto';

type AuthUser = { sub: string };

const uuid = new ParseUUIDPipe();

@Controller('households/:householdId/reminders')
@UseGuards(AuthGuard)
export class RemindersController {
  constructor(
    private readonly createReminder: CreateReminderUseCase,
    private readonly updateReminder: UpdateReminderUseCase,
    private readonly deleteReminder: DeleteReminderUseCase,
    private readonly listReminders: ListRemindersUseCase,
  ) {}

  @Get()
  findAll(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
  ) {
    return this.listReminders.execute({ userId: user.sub, householdId });
  }

  @Post()
  create(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Body() dto: CreateReminderDto,
  ) {
    return this.createReminder.execute({
      userId: user.sub,
      householdId,
      title: dto.title,
      remindAt: new Date(dto.remindAt),
      recurrence: dto.recurrence,
      notifyBeforeMinutes: dto.notifyBeforeMinutes,
      recipientIds: dto.recipientIds,
    });
  }

  @Patch(':reminderId')
  update(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Param('reminderId', uuid) reminderId: string,
    @Body() dto: UpdateReminderDto,
  ) {
    return this.updateReminder.execute({
      userId: user.sub,
      householdId,
      reminderId,
      title: dto.title,
      remindAt: dto.remindAt ? new Date(dto.remindAt) : undefined,
      recurrence: dto.recurrence,
      recipientIds: dto.recipientIds,
      notifyBeforeMinutes: dto.notifyBeforeMinutes,
      isPaused: dto.isPaused,
      isCompleted: dto.isCompleted,
    });
  }

  @Delete(':reminderId')
  delete(
    @CurrentUser() user: AuthUser,
    @Param('householdId', uuid) householdId: string,
    @Param('reminderId', uuid) reminderId: string,
  ) {
    return this.deleteReminder.execute({
      userId: user.sub,
      householdId,
      reminderId,
    });
  }
}

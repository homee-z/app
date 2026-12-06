import { IsDateString, IsIn } from 'class-validator';
import { CHORE_REMINDER_OFFSETS } from '../../../../../domain/entities/chore.entity';

export class ChoreReminderDto {
  @IsDateString({ strict: true })
  remindAt: string;

  @IsIn(CHORE_REMINDER_OFFSETS)
  notifyBeforeMinutes: number;
}

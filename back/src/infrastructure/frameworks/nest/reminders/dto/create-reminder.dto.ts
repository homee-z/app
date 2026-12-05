import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  REMINDER_RECIPIENTS_MAX,
  REMINDER_RECURRENCES,
  REMINDER_TITLE_MAX,
  type ReminderRecurrence,
} from '../../../../../domain/entities/reminder.entity';

export class CreateReminderDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(REMINDER_TITLE_MAX)
  title: string;

  // Date ISO 8601 avec fuseau, ex. 2026-12-24T08:00:00+01:00
  @IsDateString({ strict: true })
  remindAt: string;

  @IsOptional()
  @IsIn(REMINDER_RECURRENCES)
  recurrence?: ReminderRecurrence;

  // Absent : le rappel est pour son créateur.
  @IsOptional()
  @IsArray()
  @ArrayMaxSize(REMINDER_RECIPIENTS_MAX)
  @IsUUID('all', { each: true })
  recipientIds?: string[];
}

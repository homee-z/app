import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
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

export class UpdateReminderDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(REMINDER_TITLE_MAX)
  title?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  remindAt?: string;

  @IsOptional()
  @IsIn(REMINDER_RECURRENCES)
  recurrence?: ReminderRecurrence;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(REMINDER_RECIPIENTS_MAX)
  @IsUUID('all', { each: true })
  recipientIds?: string[];

  @IsOptional()
  @IsBoolean()
  isCompleted?: boolean;
}

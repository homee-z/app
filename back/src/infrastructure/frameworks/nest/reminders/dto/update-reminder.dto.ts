import {
  ArrayMaxSize,
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import {
  REMINDER_NOTIFY_BEFORE_MAX,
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

  // « Prévenir … avant » : 0 = à l'heure, 60 = 1 h avant, 1440 = la veille.
  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(REMINDER_NOTIFY_BEFORE_MAX)
  notifyBeforeMinutes?: number;

  @IsOptional()
  @IsArray()
  @ArrayMinSize(1)
  @ArrayMaxSize(REMINDER_RECIPIENTS_MAX)
  @IsUUID('all', { each: true })
  recipientIds?: string[];

  @IsOptional()
  @IsBoolean()
  isPaused?: boolean;

  @IsOptional()
  @IsBoolean()
  isCompleted?: boolean;
}

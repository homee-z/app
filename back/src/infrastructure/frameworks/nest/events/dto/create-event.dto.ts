import {
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  EVENT_DESCRIPTION_MAX,
  EVENT_NAME_MAX,
} from '../../../../../domain/entities/event.entity';

export class CreateEventDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(EVENT_NAME_MAX)
  name: string;

  @IsOptional()
  @IsString()
  @MaxLength(EVENT_DESCRIPTION_MAX)
  description?: string;

  @IsDateString({ strict: true })
  startDate: string;

  @IsDateString({ strict: true })
  endDate: string;

  @IsUUID()
  assignedToId: string;
}

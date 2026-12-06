import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import {
  CHORE_DESCRIPTION_MAX,
  CHORE_NAME_MAX,
  CHORE_TAGS_MAX,
  CHORE_TAG_MAX,
} from '../../../../../domain/entities/chore.entity';

export class UpdateChoreDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(CHORE_NAME_MAX)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(CHORE_DESCRIPTION_MAX)
  description?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  dueDate?: string;

  @IsOptional()
  @IsUUID()
  assignedToId?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(CHORE_TAGS_MAX)
  @IsString({ each: true })
  @MaxLength(CHORE_TAG_MAX, { each: true })
  tags?: string[];
}

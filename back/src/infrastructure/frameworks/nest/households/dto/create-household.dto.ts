import { IsNotEmpty, IsString, MaxLength } from 'class-validator';
import { HOUSEHOLD_NAME_MAX } from '../../../../../domain/entities/household.entity';

export class CreateHouseholdDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(HOUSEHOLD_NAME_MAX)
  name: string;
}

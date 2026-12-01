import { IsIn, IsNotEmpty, IsString, MaxLength } from 'class-validator';
import {
  HOUSEHOLD_ROLES,
  type HouseholdRole,
} from '../../../../domain/entities/household-member.entity';
import { HOUSEHOLD_NAME_MAX } from '../../../../domain/entities/household.entity';

export class CreateHouseholdDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(HOUSEHOLD_NAME_MAX)
  name: string;
}

export class RenameHouseholdDto extends CreateHouseholdDto {}

export class JoinHouseholdDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(20)
  code: string;
}

export class UpdateMemberRoleDto {
  @IsIn(HOUSEHOLD_ROLES)
  role: HouseholdRole;
}

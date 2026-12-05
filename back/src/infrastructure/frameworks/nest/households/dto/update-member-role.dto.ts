import { IsIn } from 'class-validator';
import {
  HOUSEHOLD_ROLES,
  type HouseholdRole,
} from '../../../../../domain/entities/household-member.entity';

export class UpdateMemberRoleDto {
  @IsIn(HOUSEHOLD_ROLES)
  role: HouseholdRole;
}

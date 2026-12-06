import { IsIn } from 'class-validator';
import {
  CHORE_STATUSES,
  type ChoreStatusValue,
} from '../../../../../domain/value-objects/chore-status.value-object';

export class UpdateChoreStatusDto {
  @IsIn(CHORE_STATUSES)
  status: ChoreStatusValue;
}

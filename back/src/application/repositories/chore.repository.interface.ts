import { ChoreEntity } from '../../domain/entities/chore.entity';

export const CHORE_REPOSITORY = Symbol('CHORE_REPOSITORY');

export interface ChoreRepositoryInterface {
  save(chore: ChoreEntity): Promise<void>;
  findById(id: string): Promise<ChoreEntity | null>;
  findByHousehold(householdId: string): Promise<ChoreEntity[]>;
  update(chore: ChoreEntity): Promise<void>;
  delete(id: string): Promise<void>;
}

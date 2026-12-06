import { ChoreStatusValue } from '../../../domain/value-objects/chore-status.value-object';
import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { requireActiveMember } from '../households/household-access';

export interface ListChoresCommand {
  userId: string;
  householdId: string;
}

export interface ChoreSummary {
  id: string;
  householdId: string;
  createdById: string;
  assignedToId: string;
  name: string;
  description: string;
  status: ChoreStatusValue;
  dueDate: Date;
  tags: string[];
  createdAt: Date;
}

export class ListChoresUseCase {
  constructor(
    private readonly choreRepository: ChoreRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
  ) {}

  public async execute(command: ListChoresCommand): Promise<ChoreSummary[]> {
    await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );

    const chores = await this.choreRepository.findByHousehold(
      command.householdId,
    );

    return chores.map((chore) => ({
      id: chore.id,
      householdId: chore.householdId,
      createdById: chore.createdById,
      assignedToId: chore.assignedToId,
      name: chore.name,
      description: chore.description,
      status: chore.status.value,
      dueDate: chore.dueDate,
      tags: [...chore.tags],
      createdAt: chore.createdAt,
    }));
  }
}

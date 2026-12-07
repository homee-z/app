import { ShoppingListRepositoryInterface } from '../../repositories/shopping-list.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ConflictError } from '../../../domain/errors/conflict.error';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { requireActiveMember } from '../households/household-access';

export interface LinkShoppingListToChoreCommand {
  userId: string;
  householdId: string;
  id: string;
  choreId: string;
}

export interface LinkShoppingListToChoreResult {
  id: string;
  householdId: string;
  name: string;
  choreId: string | null;
}

export class LinkShoppingListToChoreUseCase {
  constructor(
    private readonly shoppingListRepository: ShoppingListRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly choreRepository: ChoreRepositoryInterface,
  ) {}

  public async execute(
    command: LinkShoppingListToChoreCommand,
  ): Promise<LinkShoppingListToChoreResult> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );
    if (membership.role === 'guest') {
      throw new ForbiddenError('A guest cannot manage shopping lists');
    }

    const chore = await this.choreRepository.findById(command.choreId);
    if (!chore || chore.householdId !== command.householdId) {
      throw new NotFoundError(`Chore ${command.choreId} not found`);
    }

    const shoppingList = await this.shoppingListRepository.findById(
      command.id,
    );

    if (!shoppingList || shoppingList.householdId !== command.householdId) {
      throw new NotFoundError(`Shopping list ${command.id} not found`);
    }

    if (
      shoppingList.choreId !== null &&
      shoppingList.choreId !== command.choreId
    ) {
      throw new ConflictError(
        `Shopping list ${command.id} is already linked to another chore`,
      );
    }

    const previousList = await this.shoppingListRepository.findByChoreId(
      command.choreId,
    );
    if (previousList && previousList.id !== shoppingList.id) {
      previousList.unlinkFromChore();
      await this.shoppingListRepository.update(previousList);
    }

    shoppingList.linkToChore(command.choreId);
    await this.shoppingListRepository.update(shoppingList);

    return {
      id: shoppingList.id,
      householdId: shoppingList.householdId,
      name: shoppingList.name,
      choreId: shoppingList.choreId,
    };
  }
}

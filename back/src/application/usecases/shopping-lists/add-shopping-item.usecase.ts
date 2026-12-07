import { randomUUID } from 'crypto';
import { ShoppingItemRepositoryInterface } from '../../repositories/shopping-item.repository.interface';
import { ShoppingListRepositoryInterface } from '../../repositories/shopping-list.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ShoppingItemEntity } from '../../../domain/entities/shopping-item.entity';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { requireActiveMember } from '../households/household-access';
import { NotifyUserUsecase } from '../notifications/notify-user.usecase';

export interface AddShoppingItemCommand {
  userId: string;
  householdId: string;
  shoppingListId: string;
  name: string;
  quantity?: string | null;
}

export interface AddShoppingItemResult {
  id: string;
  shoppingListId: string;
  name: string;
  quantity: string | null;
  isChecked: boolean;
  recipeIngredientId: string | null;
}

export class AddShoppingItemUseCase {
  constructor(
    private readonly shoppingItemRepository: ShoppingItemRepositoryInterface,
    private readonly shoppingListRepository: ShoppingListRepositoryInterface,
    private readonly householdMemberRepository: HouseholdMemberRepositoryInterface,
    private readonly notifyUser: NotifyUserUsecase,
  ) {}

  public async execute(
    command: AddShoppingItemCommand,
  ): Promise<AddShoppingItemResult> {
    const membership = await requireActiveMember(
      this.householdMemberRepository,
      command.householdId,
      command.userId,
    );
    if (membership.role === 'guest') {
      throw new ForbiddenError('A guest cannot manage shopping lists');
    }

    const shoppingList = await this.shoppingListRepository.findById(
      command.shoppingListId,
    );

    if (!shoppingList || shoppingList.householdId !== command.householdId) {
      throw new NotFoundError(
        `Shopping list ${command.shoppingListId} not found`,
      );
    }

    const shoppingItem = new ShoppingItemEntity({
      id: randomUUID(),
      shoppingListId: command.shoppingListId,
      name: command.name,
      quantity: command.quantity ?? null,
    });

    await this.shoppingItemRepository.save(shoppingItem);

    try {
      await this.notifyOtherMembers(command, shoppingList.name);
    } catch (error) {
      console.warn(
        `Failed to notify household members for shopping list ${shoppingList.id}:`,
        error instanceof Error ? error.message : error,
      );
    }

    return {
      id: shoppingItem.id,
      shoppingListId: shoppingItem.shoppingListId,
      name: shoppingItem.name,
      quantity: shoppingItem.quantity,
      isChecked: shoppingItem.isChecked,
      recipeIngredientId: shoppingItem.recipeIngredientId,
    };
  }

  private async notifyOtherMembers(
    command: AddShoppingItemCommand,
    shoppingListName: string,
  ): Promise<void> {
    const members = await this.householdMemberRepository.findByHousehold(
      command.householdId,
    );

    const recipients = members.filter(
      (member) => member.isActive() && member.userId !== command.userId,
    );

    await Promise.all(
      recipients.map((member) =>
        this.notifyUser.execute({
          userId: member.userId,
          payload: {
            title: 'Liste de courses',
            body: `"${command.name}" ajouté à la liste "${shoppingListName}"`,
          },
        }),
      ),
    );
  }
}

import { LinkShoppingListToChoreUseCase } from './link-shopping-list-to-chore.usecase';
import { ShoppingListRepositoryInterface } from '../../repositories/shopping-list.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ChoreRepositoryInterface } from '../../repositories/chore.repository.interface';
import { ShoppingListEntity } from '../../../domain/entities/shopping-list.entity';
import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { ChoreEntity } from '../../../domain/entities/chore.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ConflictError } from '../../../domain/errors/conflict.error';

describe('LinkShoppingListToChoreUseCase', () => {
  let shoppingListRepository: ShoppingListRepositoryInterface;
  let householdMemberRepository: HouseholdMemberRepositoryInterface;
  let choreRepository: ChoreRepositoryInterface;
  let useCase: LinkShoppingListToChoreUseCase;

  const chore = new ChoreEntity({
    id: 'chore-1',
    householdId: 'household-1',
    createdById: 'user-1',
    assignedToId: 'user-1',
    name: 'Vaisselle',
    dueDate: new Date('2026-12-10'),
  });

  beforeEach(() => {
    shoppingListRepository = {
      findById: jest.fn(),
      findByChoreId: jest.fn().mockResolvedValue(null),
      findAllByHousehold: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    householdMemberRepository = {
      findOne: jest.fn(),
      findByUser: jest.fn(),
      findByHousehold: jest.fn(),
      countActiveAdmins: jest.fn(),
      save: jest.fn(),
      delete: jest.fn(),
    };

    choreRepository = {
      findById: jest.fn().mockResolvedValue(chore),
      findByHousehold: jest.fn(),
      save: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    };

    useCase = new LinkShoppingListToChoreUseCase(
      shoppingListRepository,
      householdMemberRepository,
      choreRepository,
    );
  });

  it('links an existing shopping list to a chore when the user is an active member', async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(
      HouseholdMember.createAdmin('member-1', 'user-1', 'household-1'),
    );
    const existingList = new ShoppingListEntity({
      id: 'list-1',
      householdId: 'household-1',
      name: 'Courses',
    });
    (shoppingListRepository.findById as jest.Mock).mockResolvedValue(
      existingList,
    );

    const result = await useCase.execute({
      userId: 'user-1',
      householdId: 'household-1',
      id: 'list-1',
      choreId: 'chore-1',
    });

    expect(result.choreId).toBe('chore-1');
    expect(shoppingListRepository.update).toHaveBeenCalledWith(existingList);
  });

  it('throws NotFoundError when the user is not an active member of the household', async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(null);

    await expect(
      useCase.execute({
        userId: 'user-1',
        householdId: 'household-1',
        id: 'list-1',
        choreId: 'chore-1',
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it('throws NotFoundError when the chore does not belong to the household', async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(
      HouseholdMember.createAdmin('member-1', 'user-1', 'household-1'),
    );
    (choreRepository.findById as jest.Mock).mockResolvedValue(
      new ChoreEntity({
        id: 'chore-1',
        householdId: 'household-2',
        createdById: 'user-1',
        assignedToId: 'user-1',
        name: 'Vaisselle',
        dueDate: new Date('2026-12-10'),
      }),
    );

    await expect(
      useCase.execute({
        userId: 'user-1',
        householdId: 'household-1',
        id: 'list-1',
        choreId: 'chore-1',
      }),
    ).rejects.toThrow(NotFoundError);
    expect(shoppingListRepository.findById).not.toHaveBeenCalled();
  });

  it('throws NotFoundError when the shopping list belongs to another household', async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(
      HouseholdMember.createAdmin('member-1', 'user-1', 'household-1'),
    );
    const otherHouseholdList = new ShoppingListEntity({
      id: 'list-1',
      householdId: 'household-2',
      name: 'Courses',
    });
    (shoppingListRepository.findById as jest.Mock).mockResolvedValue(
      otherHouseholdList,
    );

    await expect(
      useCase.execute({
        userId: 'user-1',
        householdId: 'household-1',
        id: 'list-1',
        choreId: 'chore-1',
      }),
    ).rejects.toThrow(NotFoundError);
  });

  it('throws ConflictError when the shopping list is already linked to a different chore', async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(
      HouseholdMember.createAdmin('member-1', 'user-1', 'household-1'),
    );
    const alreadyLinkedList = new ShoppingListEntity({
      id: 'list-1',
      householdId: 'household-1',
      name: 'Courses',
      choreId: 'chore-2',
    });
    (shoppingListRepository.findById as jest.Mock).mockResolvedValue(
      alreadyLinkedList,
    );

    await expect(
      useCase.execute({
        userId: 'user-1',
        householdId: 'household-1',
        id: 'list-1',
        choreId: 'chore-1',
      }),
    ).rejects.toThrow(ConflictError);
    expect(shoppingListRepository.update).not.toHaveBeenCalled();
  });

  it('is idempotent when the list is already linked to the same chore', async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(
      HouseholdMember.createAdmin('member-1', 'user-1', 'household-1'),
    );
    const sameChoreList = new ShoppingListEntity({
      id: 'list-1',
      householdId: 'household-1',
      name: 'Courses',
      choreId: 'chore-1',
    });
    (shoppingListRepository.findById as jest.Mock).mockResolvedValue(
      sameChoreList,
    );

    const result = await useCase.execute({
      userId: 'user-1',
      householdId: 'household-1',
      id: 'list-1',
      choreId: 'chore-1',
    });

    expect(result.choreId).toBe('chore-1');
  });

  it("unlinks the chore's previous shopping list when linking a new one", async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(
      HouseholdMember.createAdmin('member-1', 'user-1', 'household-1'),
    );
    const newList = new ShoppingListEntity({
      id: 'list-2',
      householdId: 'household-1',
      name: 'Courses B',
    });
    (shoppingListRepository.findById as jest.Mock).mockResolvedValue(newList);

    const previousList = new ShoppingListEntity({
      id: 'list-1',
      householdId: 'household-1',
      name: 'Courses A',
      choreId: 'chore-1',
    });
    (shoppingListRepository.findByChoreId as jest.Mock).mockResolvedValue(
      previousList,
    );

    const result = await useCase.execute({
      userId: 'user-1',
      householdId: 'household-1',
      id: 'list-2',
      choreId: 'chore-1',
    });

    expect(result.choreId).toBe('chore-1');
    expect(previousList.choreId).toBeNull();
    expect(shoppingListRepository.update).toHaveBeenCalledWith(previousList);
    expect(shoppingListRepository.update).toHaveBeenCalledWith(newList);
  });

  it('throws ForbiddenError when the user is a guest', async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(
      new HouseholdMember({
        id: 'member-1',
        userId: 'user-1',
        householdId: 'household-1',
        role: 'guest',
        status: 'active',
      }),
    );

    await expect(
      useCase.execute({
        userId: 'user-1',
        householdId: 'household-1',
        id: 'list-1',
        choreId: 'chore-1',
      }),
    ).rejects.toThrow(ForbiddenError);
    expect(choreRepository.findById).not.toHaveBeenCalled();
  });
});

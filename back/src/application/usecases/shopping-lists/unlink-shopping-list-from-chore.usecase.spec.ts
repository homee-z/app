import { UnlinkShoppingListFromChoreUseCase } from './unlink-shopping-list-from-chore.usecase';
import { ShoppingListRepositoryInterface } from '../../repositories/shopping-list.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { ShoppingListEntity } from '../../../domain/entities/shopping-list.entity';
import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';

describe('UnlinkShoppingListFromChoreUseCase', () => {
  let shoppingListRepository: ShoppingListRepositoryInterface;
  let householdMemberRepository: HouseholdMemberRepositoryInterface;
  let useCase: UnlinkShoppingListFromChoreUseCase;

  beforeEach(() => {
    shoppingListRepository = {
      findById: jest.fn(),
      findByChoreId: jest.fn(),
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

    useCase = new UnlinkShoppingListFromChoreUseCase(
      shoppingListRepository,
      householdMemberRepository,
    );
  });

  it('unlinks a shopping list from its chore when the user is an active member', async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(
      HouseholdMember.createAdmin('member-1', 'user-1', 'household-1'),
    );
    const linkedList = new ShoppingListEntity({
      id: 'list-1',
      householdId: 'household-1',
      name: 'Courses',
      choreId: 'chore-1',
    });
    (shoppingListRepository.findById as jest.Mock).mockResolvedValue(
      linkedList,
    );

    const result = await useCase.execute({
      userId: 'user-1',
      householdId: 'household-1',
      id: 'list-1',
    });

    expect(result.choreId).toBeNull();
    expect(shoppingListRepository.update).toHaveBeenCalledWith(linkedList);
  });

  it('throws NotFoundError when the user is not an active member of the household', async () => {
    (householdMemberRepository.findOne as jest.Mock).mockResolvedValue(null);

    await expect(
      useCase.execute({
        userId: 'user-1',
        householdId: 'household-1',
        id: 'list-1',
      }),
    ).rejects.toThrow(NotFoundError);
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
      }),
    ).rejects.toThrow(NotFoundError);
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
      }),
    ).rejects.toThrow(ForbiddenError);
    expect(shoppingListRepository.findById).not.toHaveBeenCalled();
  });
});

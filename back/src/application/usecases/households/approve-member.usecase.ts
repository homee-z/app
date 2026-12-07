import { HouseholdRepositoryInterface } from '../../repositories/household.repository.interface';
import { DefaultHouseholdRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { NotifyUserUsecase } from '../notifications/notify-user.usecase';
import {
  ensureDefaultHousehold,
  requireActiveAdmin,
  requireHousehold,
  requireTargetMember,
} from './household-access';

export class ApproveMemberUsecase {
  constructor(
    private readonly members: DefaultHouseholdRepositoryInterface,
    private readonly households: HouseholdRepositoryInterface,
    private readonly notifyUser: NotifyUserUsecase,
  ) {}

  async execute(
    adminId: string,
    householdId: string,
    targetUserId: string,
  ): Promise<void> {
    await requireActiveAdmin(this.members, householdId, adminId);
    const target = await requireTargetMember(
      this.members,
      householdId,
      targetUserId,
    );

    target.approve();
    await this.members.save(target);
    await ensureDefaultHousehold(this.members, target.userId);

    try {
      const household = await requireHousehold(this.households, householdId);
      await this.notifyUser.execute({
        userId: target.userId,
        payload: {
          title: 'Demande acceptée',
          body: `Tu as été accepté(e) dans le foyer "${household.name}".`,
        },
      });
    } catch (error) {
      console.warn(
        `Failed to notify user ${target.userId} about approval in household ${householdId}:`,
        error instanceof Error ? error.message : error,
      );
    }
  }
}

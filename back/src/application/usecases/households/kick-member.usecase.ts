import { DefaultHouseholdRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import {
  assertNotLastAdmin,
  ensureDefaultHousehold,
  requireActiveAdmin,
  requireTargetMember,
} from './household-access';

export class KickMemberUsecase {
  constructor(private readonly members: DefaultHouseholdRepositoryInterface) {}

  async execute(
    requesterId: string,
    householdId: string,
    targetUserId: string,
  ): Promise<void> {
    if (requesterId === targetUserId) {
      const own = await this.members.findOne(householdId, requesterId);
      if (!own) throw new NotFoundError('Household not found');
      await assertNotLastAdmin(this.members, own);
      await this.members.delete(own.id);
      await ensureDefaultHousehold(this.members, requesterId);
      return;
    }

    await requireActiveAdmin(this.members, householdId, requesterId);
    const target = await requireTargetMember(
      this.members,
      householdId,
      targetUserId,
    );
    await assertNotLastAdmin(this.members, target);
    await this.members.delete(target.id);
    await ensureDefaultHousehold(this.members, targetUserId);
  }
}

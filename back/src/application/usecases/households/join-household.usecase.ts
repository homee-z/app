import { randomUUID } from 'crypto';
import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { Household } from '../../../domain/entities/household.entity';
import { HouseholdCode } from '../../../domain/value-objects/household-code.value-object';
import { ConflictError } from '../../../domain/errors/conflict.error';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { HouseholdRepositoryInterface } from '../../repositories/household.repository.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { HouseholdView, toHouseholdView } from './household-views';
import { NotifyUserUsecase } from '../notifications/notify-user.usecase';

export interface JoinHouseholdInput {
  code: string;
}

export class JoinHouseholdUsecase {
  constructor(
    private readonly households: HouseholdRepositoryInterface,
    private readonly members: HouseholdMemberRepositoryInterface,
    private readonly notifyUser: NotifyUserUsecase,
  ) {}

  async execute(
    userId: string,
    input: JoinHouseholdInput,
  ): Promise<HouseholdView> {
    const code = new HouseholdCode(input.code);
    const household = await this.households.findByCode(code);
    if (!household) throw new NotFoundError('Household not found');

    const existing = await this.members.findOne(household.id, userId);
    if (existing) {
      throw new ConflictError(
        existing.isPending()
          ? 'Join request already pending'
          : 'Already a member of this household',
      );
    }

    const request = HouseholdMember.requestToJoin(
      randomUUID(),
      userId,
      household.id,
    );
    await this.members.save(request);

    const active = (await this.members.findByHousehold(household.id)).filter(
      (m) => m.isActive(),
    );

    try {
      await this.notifyAdmins(household, active);
    } catch (error) {
      console.warn(
        `Failed to notify admins of household ${household.id} about a join request:`,
        error instanceof Error ? error.message : error,
      );
    }

    return toHouseholdView(household, request, active.length);
  }

  private async notifyAdmins(
    household: Household,
    activeMembers: HouseholdMember[],
  ): Promise<void> {
    const admins = activeMembers.filter((member) => member.role === 'admin');

    await Promise.all(
      admins.map((admin) =>
        this.notifyUser.execute({
          userId: admin.userId,
          payload: {
            title: 'Nouvelle demande',
            body: `Une nouvelle demande pour rejoindre le foyer "${household.name}" est en attente.`,
          },
        }),
      ),
    );
  }
}

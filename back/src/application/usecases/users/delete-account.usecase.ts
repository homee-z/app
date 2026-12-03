import { UserRepositoryInterface } from '../../repositories/user.repository.interface';
import { IUserSessionRepository } from '../../repositories/user-session.repository.interface';
import { IPasswordHasher } from '../../services/password-hasher.interface';
import { HouseholdMemberRepositoryInterface } from '../../repositories/household-member.repository.interface';
import { HouseholdRepositoryInterface } from '../../repositories/household.repository.interface';
import { AvatarStorageInterface } from '../../services/avatar-storage.interface';
import { storedAvatarFileName } from './avatar-file';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { ConflictError } from '../../../domain/errors/conflict.error';

export type DeletableUserRepository = UserRepositoryInterface &
  Required<Pick<UserRepositoryInterface, 'delete'>>;

export class DeleteAccountUsecase {
  constructor(
    private readonly users: DeletableUserRepository,
    private readonly sessions?: IUserSessionRepository,
    private readonly passwordHasher?: IPasswordHasher,
    private readonly members?: HouseholdMemberRepositoryInterface,
    private readonly households?: HouseholdRepositoryInterface,
    private readonly avatars?: AvatarStorageInterface,
  ) {}

  async execute(userId: string, currentPassword?: string): Promise<void> {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundError('User not found');

    if (this.passwordHasher) {
      const isValid =
        Boolean(currentPassword) &&
        (await this.passwordHasher.compare(
          currentPassword!,
          user.passwordHash,
        ));
      if (!isValid) {
        throw new ForbiddenError(
          'Mot de passe actuel requis ou incorrect pour supprimer le compte',
        );
      }
    }

    const emptyHouseholds = await this.householdsLeftEmpty(userId);
    for (const householdId of emptyHouseholds) {
      await this.households?.delete(householdId);
    }

    await this.sessions?.deleteAllForUser(userId);
    await this.users.delete(userId);

    const avatar = storedAvatarFileName(user.avatarUrl);
    if (avatar) await this.avatars?.remove(avatar);
  }

  private async householdsLeftEmpty(userId: string): Promise<string[]> {
    if (!this.members) return [];
    const empty: string[] = [];
    for (const membership of await this.members.findByUser(userId)) {
      if (!membership.isActive()) continue;
      const others = (
        await this.members.findByHousehold(membership.householdId)
      ).filter((m) => m.userId !== userId && m.isActive());
      if (others.length === 0) {
        empty.push(membership.householdId);
        continue;
      }
      if (
        membership.isAdmin() &&
        (await this.members.countActiveAdmins(membership.householdId)) <= 1
      ) {
        throw new ConflictError(
          "Vous êtes le seul administrateur d'un foyer qui a d'autres membres : nommez un autre administrateur avant de supprimer votre compte",
        );
      }
    }
    return empty;
  }
}

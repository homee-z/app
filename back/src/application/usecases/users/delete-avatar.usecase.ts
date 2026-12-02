import { UserRepositoryInterface } from '../../repositories/user.repository.interface';
import { AvatarStorageInterface } from '../../services/avatar-storage.interface';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { toUserProfile, UserProfile } from './user-profile';
import { storedAvatarFileName } from './avatar-file';

export class DeleteAvatarUsecase {
  constructor(
    private readonly users: UserRepositoryInterface,
    private readonly storage: AvatarStorageInterface,
  ) {}

  async execute(userId: string): Promise<UserProfile> {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundError('User not found');

    const previous = storedAvatarFileName(user.avatarUrl);
    user.avatarUrl = null;
    user.updatedAt = new Date();
    await this.users.update(user);
    if (previous) await this.storage.remove(previous);

    return toUserProfile(user);
  }
}

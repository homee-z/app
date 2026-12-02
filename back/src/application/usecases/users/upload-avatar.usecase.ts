import { UserRepositoryInterface } from '../../repositories/user.repository.interface';
import { AvatarStorageInterface } from '../../services/avatar-storage.interface';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { DomainError } from '../../../domain/errors/domain.error';
import { toUserProfile, UserProfile } from './user-profile';
import {
  detectAvatarExtension,
  MAX_AVATAR_BYTES,
  storedAvatarFileName,
} from './avatar-file';

export class UploadAvatarUsecase {
  constructor(
    private readonly users: UserRepositoryInterface,
    private readonly storage: AvatarStorageInterface,
  ) {}

  async execute(
    userId: string,
    content: Buffer,
    publicBaseUrl: string,
  ): Promise<UserProfile> {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundError('User not found');

    if (content.length === 0) {
      throw new DomainError('Aucune photo reçue');
    }
    if (content.length > MAX_AVATAR_BYTES) {
      throw new DomainError('La photo ne doit pas dépasser 2 Mo');
    }
    const extension = detectAvatarExtension(content);
    if (!extension) {
      throw new DomainError('La photo doit être au format JPG ou PNG');
    }

    const previous = storedAvatarFileName(user.avatarUrl);
    const fileName = await this.storage.save(extension, content);
    user.avatarUrl = `${publicBaseUrl}/avatars/${fileName}`;
    user.updatedAt = new Date();
    await this.users.update(user);
    if (previous) await this.storage.remove(previous);

    return toUserProfile(user);
  }
}

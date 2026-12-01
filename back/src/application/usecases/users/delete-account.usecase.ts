import { UserRepositoryInterface } from '../../repositories/user.repository.interface';
import { IUserSessionRepository } from '../../repositories/user-session.repository.interface';
import { IPasswordHasher } from '../../services/password-hasher.interface';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';

export type DeletableUserRepository = UserRepositoryInterface &
  Required<Pick<UserRepositoryInterface, 'delete'>>;

export class DeleteAccountUsecase {
  constructor(
    private readonly users: DeletableUserRepository,
    private readonly sessions?: IUserSessionRepository,
    private readonly passwordHasher?: IPasswordHasher,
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

    await this.sessions?.deleteAllForUser(userId);
    await this.users.delete(userId);
  }
}

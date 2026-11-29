import { UserRepositoryInterface } from '../../repositories/user.repository.interface';
import { IPasswordHasher } from '../../services/password-hasher.interface';
import { Email } from '../../../domain/value-objects/email.value-object';
import { NotFoundError } from '../../../domain/errors/not-found.error';
import { ConflictError } from '../../../domain/errors/conflict.error';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { toUserProfile, UserProfile } from './user-profile';

export interface UpdateProfileInput {
  firstName?: string;
  lastName?: string;
  email?: string;
  currentPassword?: string;
}

export class UpdateProfileUsecase {
  constructor(
    private readonly users: UserRepositoryInterface,
    private readonly passwordHasher?: IPasswordHasher,
  ) {}

  async execute(
    userId: string,
    input: UpdateProfileInput,
  ): Promise<UserProfile> {
    const user = await this.users.findById(userId);
    if (!user) throw new NotFoundError('User not found');

    if (input.firstName !== undefined) user.firstName = input.firstName;
    if (input.lastName !== undefined) user.lastName = input.lastName;

    if (input.email !== undefined) {
      const email = new Email(input.email);
      if (!user.email.equals(email)) {
        if (this.passwordHasher) {
          const isValid =
            Boolean(input.currentPassword) &&
            (await this.passwordHasher.compare(
              input.currentPassword!,
              user.passwordHash,
            ));
          if (!isValid) {
            throw new ForbiddenError(
              'Mot de passe actuel requis ou incorrect pour modifier l adresse email',
            );
          }
        }
        const existing = await this.users.findByEmail(email);
        if (existing && existing.id !== user.id) {
          throw new ConflictError('Email already used');
        }
        user.email = email;
        user.isVerified = false;
        user.verificationToken = null;
      }
    }

    user.updatedAt = new Date();
    await this.users.update(user);
    return toUserProfile(user);
  }
}

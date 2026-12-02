import { User } from '../../../domain/entities/user.entity';
import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { Email } from '../../../domain/value-objects/email.value-object';
import { ConflictError } from '../../../domain/errors/conflict.error';
import { ForbiddenError } from '../../../domain/errors/forbidden.error';
import { IPasswordHasher } from '../../services/password-hasher.interface';
import { UserInMemoryRepository } from '../../../infrastructure/repositories/in-memory/user.in-memory.repository';
import { HouseholdMemberInMemoryRepository } from '../../../infrastructure/repositories/in-memory/household-member.in-memory.repository';
import { HouseholdInMemoryRepository } from '../../../infrastructure/repositories/in-memory/household.in-memory.repository';
import { Household } from '../../../domain/entities/household.entity';
import { DeleteAccountUsecase } from './delete-account.usecase';

class FakePasswordHasher implements IPasswordHasher {
  async hash(plain: string): Promise<string> {
    return `hashed_${plain}`;
  }
  async compare(plain: string, hashed: string): Promise<boolean> {
    return hashed === `hashed_${plain}`;
  }
}

const PASSWORD = 'CurrentPass123!';

const makeUser = (id: string, email: string) =>
  new User({
    id,
    email: new Email(email),
    passwordHash: `hashed_${PASSWORD}`,
    firstName: 'Lyly',
    lastName: 'Martin',
  });

const member = (
  userId: string,
  householdId: string,
  role: 'admin' | 'member',
  status: 'active' | 'pending' = 'active',
) =>
  new HouseholdMember({
    id: `${householdId}-${userId}`,
    userId,
    householdId,
    role,
    status,
  });

describe('DeleteAccountUsecase', () => {
  let users: UserInMemoryRepository;
  let members: HouseholdMemberInMemoryRepository;
  let households: HouseholdInMemoryRepository;
  let usecase: DeleteAccountUsecase;

  beforeEach(async () => {
    users = new UserInMemoryRepository();
    members = new HouseholdMemberInMemoryRepository();
    households = new HouseholdInMemoryRepository(members);
    usecase = new DeleteAccountUsecase(
      users,
      undefined,
      new FakePasswordHasher(),
      members,
      households,
    );
    await households.save(new Household({ id: 'h1', name: 'Famille Martin' }));
    await users.save(makeUser('alice', 'alice@homeez.fr'));
    await users.save(makeUser('bob', 'bob@homeez.fr'));
  });

  it('refuses to delete the only admin of a household with other active members', async () => {
    await members.save(member('alice', 'h1', 'admin'));
    await members.save(member('bob', 'h1', 'member'));

    await expect(usecase.execute('alice', PASSWORD)).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect(await users.findById('alice')).not.toBeNull();
  });

  it('deletes an admin who is alone and the household left empty', async () => {
    await members.save(member('alice', 'h1', 'admin'));

    await usecase.execute('alice', PASSWORD);

    expect(await users.findById('alice')).toBeNull();
    expect(await households.findById('h1')).toBeNull();
  });

  it('deletes an admin when another active admin remains', async () => {
    await members.save(member('alice', 'h1', 'admin'));
    await members.save(member('bob', 'h1', 'admin'));

    await usecase.execute('alice', PASSWORD);

    expect(await users.findById('alice')).toBeNull();
    expect(await households.findById('h1')).not.toBeNull();
  });

  it('ignores pending requests when looking for other members', async () => {
    await members.save(member('alice', 'h1', 'admin'));
    await members.save(member('bob', 'h1', 'member', 'pending'));

    await usecase.execute('alice', PASSWORD);

    expect(await users.findById('alice')).toBeNull();
    expect(await households.findById('h1')).toBeNull();
  });

  it('deletes a regular member', async () => {
    await members.save(member('alice', 'h1', 'admin'));
    await members.save(member('bob', 'h1', 'member'));

    await usecase.execute('bob', PASSWORD);

    expect(await users.findById('bob')).toBeNull();
    expect(await households.findById('h1')).not.toBeNull();
  });

  it('deletes the household when its last active member is a regular member', async () => {
    await members.save(member('bob', 'h1', 'member'));

    await usecase.execute('bob', PASSWORD);

    expect(await households.findById('h1')).toBeNull();
  });

  it('checks the password before the households', async () => {
    await members.save(member('alice', 'h1', 'admin'));
    await members.save(member('bob', 'h1', 'member'));

    await expect(
      usecase.execute('alice', 'WrongPass123!'),
    ).rejects.toBeInstanceOf(ForbiddenError);
    expect(await households.findById('h1')).not.toBeNull();
  });

  it('keeps every household when the deletion is refused', async () => {
    await households.save(new Household({ id: 'h2', name: 'Coloc Paris' }));
    await members.save(member('alice', 'h2', 'admin'));
    await members.save(member('alice', 'h1', 'admin'));
    await members.save(member('bob', 'h1', 'member'));

    await expect(usecase.execute('alice', PASSWORD)).rejects.toBeInstanceOf(
      ConflictError,
    );
    expect(await households.findById('h2')).not.toBeNull();
  });
});

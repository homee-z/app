import { HouseholdMember } from '../../../domain/entities/household-member.entity';
import { DefaultHouseholdRepositoryInterface } from '../../../application/repositories/household-member.repository.interface';

const clone = (m: HouseholdMember): HouseholdMember =>
  new HouseholdMember({
    id: m.id,
    userId: m.userId,
    householdId: m.householdId,
    role: m.role,
    status: m.status,
    isDefault: m.isDefault,
    createdAt: new Date(m.createdAt),
  });

export class HouseholdMemberInMemoryRepository implements DefaultHouseholdRepositoryInterface {
  private members: HouseholdMember[] = [];

  async findOne(householdId: string, userId: string) {
    const found = this.members.find(
      (m) => m.householdId === householdId && m.userId === userId,
    );
    return found ? clone(found) : null;
  }

  async findByUser(userId: string) {
    return this.members.filter((m) => m.userId === userId).map(clone);
  }

  async findByHousehold(householdId: string) {
    return this.members.filter((m) => m.householdId === householdId).map(clone);
  }

  async countActiveAdmins(householdId: string) {
    return this.members.filter(
      (m) => m.householdId === householdId && m.isAdmin(),
    ).length;
  }

  async save(member: HouseholdMember) {
    const copy = clone(member);
    if (
      copy.isDefault &&
      this.members.some(
        (m) => m.id !== copy.id && m.userId === copy.userId && m.isDefault,
      )
    ) {
      throw new Error('Duplicate default household for user');
    }
    const index = this.members.findIndex((m) => m.id === copy.id);
    if (index >= 0) {
      this.members[index] = copy;
      return;
    }
    if (
      this.members.some(
        (m) => m.userId === copy.userId && m.householdId === copy.householdId,
      )
    ) {
      throw new Error('Duplicate household member (userId, householdId)');
    }
    this.members.push(copy);
  }

  async setDefault(userId: string, householdId: string) {
    this.members = this.members.map((m) => {
      if (m.userId !== userId) return m;
      const copy = clone(m);
      copy.isDefault = m.householdId === householdId;
      return copy;
    });
  }

  async deleteByHousehold(householdId: string) {
    this.members = this.members.filter((m) => m.householdId !== householdId);
  }

  async delete(id: string) {
    this.members = this.members.filter((m) => m.id !== id);
  }
}

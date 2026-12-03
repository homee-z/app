import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { IUserSessionRepository } from '../../../application/repositories/user-session.repository.interface';
import { UserSession } from '../../../domain/entities/user-session.entity';
import { UserSessionOrmEntity } from './user-session.orm-entity';

@Injectable()
export class PostgresUserSessionRepository implements IUserSessionRepository {
  constructor(
    @InjectRepository(UserSessionOrmEntity)
    private readonly repo: Repository<UserSessionOrmEntity>,
  ) {}

  private toDomain(orm: UserSessionOrmEntity): UserSession {
    return new UserSession({
      id: orm.id,
      userId: orm.userId,
      userAgent: orm.userAgent,
      ipAddress: orm.ipAddress,
      isRevoked: orm.isRevoked,
      createdAt: orm.createdAt,
      lastActiveAt: orm.lastActiveAt,
    });
  }

  async create(session: UserSession): Promise<void> {
    const orm = this.repo.create({
      id: session.id,
      userId: session.userId,
      userAgent: session.userAgent,
      ipAddress: session.ipAddress,
      isRevoked: session.isRevoked,
      createdAt: session.createdAt,
      lastActiveAt: session.lastActiveAt,
    });
    await this.repo.save(orm);
  }

  async findById(id: string): Promise<UserSession | null> {
    const orm = await this.repo.findOne({ where: { id } });
    return orm ? this.toDomain(orm) : null;
  }

  async findByUserId(userId: string): Promise<UserSession[]> {
    const orms = await this.repo.find({
      where: { userId, isRevoked: false },
      order: { lastActiveAt: 'DESC' },
    });
    return orms.map((orm) => this.toDomain(orm));
  }

  async update(session: UserSession): Promise<void> {
    await this.repo.update(session.id, {
      isRevoked: session.isRevoked,
      lastActiveAt: session.lastActiveAt,
    });
  }

  async revoke(id: string): Promise<void> {
    await this.repo.update(id, { isRevoked: true });
  }

  async revokeAllForUserExcept(
    userId: string,
    currentSessionId?: string,
  ): Promise<void> {
    const qb = this.repo
      .createQueryBuilder()
      .update(UserSessionOrmEntity)
      .set({ isRevoked: true })
      .where('user_id = :userId', { userId });

    if (currentSessionId) {
      qb.andWhere('id != :currentSessionId', { currentSessionId });
    }

    await qb.execute();
  }

  async deleteAllForUser(userId: string): Promise<void> {
    await this.repo.delete({ userId });
  }
}


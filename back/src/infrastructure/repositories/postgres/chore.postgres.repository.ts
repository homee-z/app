import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ChoreEntity } from '../../../domain/entities/chore.entity';
import { ChoreStatus } from '../../../domain/value-objects/chore-status.value-object';
import { ChoreRepositoryInterface } from '../../../application/repositories/chore.repository.interface';
import { ChoreOrmEntity } from './chore.orm-entity';

@Injectable()
export class ChorePostgresRepository implements ChoreRepositoryInterface {
  constructor(
    @InjectRepository(ChoreOrmEntity)
    private readonly repo: Repository<ChoreOrmEntity>,
  ) {}

  public async save(chore: ChoreEntity): Promise<void> {
    await this.repo.save(this.toOrm(chore));
  }

  public async findById(id: string): Promise<ChoreEntity | null> {
    const orm = await this.repo.findOne({ where: { id } });
    return orm ? this.toDomain(orm) : null;
  }

  public async findByHousehold(householdId: string): Promise<ChoreEntity[]> {
    const orms = await this.repo.find({
      where: { householdId },
      order: { dueDate: 'ASC' },
    });
    return orms.map((orm) => this.toDomain(orm));
  }

  public async update(chore: ChoreEntity): Promise<void> {
    await this.repo.save(this.toOrm(chore));
  }

  public async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  private toDomain(orm: ChoreOrmEntity): ChoreEntity {
    return new ChoreEntity({
      id: orm.id,
      householdId: orm.householdId,
      createdById: orm.createdById,
      assignedToId: orm.assignedToId,
      name: orm.name,
      description: orm.description,
      status: new ChoreStatus(orm.status),
      dueDate: orm.dueDate,
      tags: orm.tags,
      reminderId: orm.reminderId,
      createdAt: orm.createdAt,
    });
  }

  private toOrm(chore: ChoreEntity): ChoreOrmEntity {
    const orm = new ChoreOrmEntity();
    orm.id = chore.id;
    orm.householdId = chore.householdId;
    orm.createdById = chore.createdById;
    orm.assignedToId = chore.assignedToId;
    orm.name = chore.name;
    orm.description = chore.description;
    orm.status = chore.status.value;
    orm.dueDate = chore.dueDate;
    orm.tags = chore.tags;
    orm.reminderId = chore.reminderId;
    orm.createdAt = chore.createdAt;
    return orm;
  }
}

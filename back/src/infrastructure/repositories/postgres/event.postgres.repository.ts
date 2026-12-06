import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { EventEntity } from '../../../domain/entities/event.entity';
import { EventRepositoryInterface } from '../../../application/repositories/event.repository.interface';
import { EventOrmEntity } from './event.orm-entity';

@Injectable()
export class EventPostgresRepository implements EventRepositoryInterface {
  constructor(
    @InjectRepository(EventOrmEntity)
    private readonly repo: Repository<EventOrmEntity>,
  ) {}

  public async save(event: EventEntity): Promise<void> {
    await this.repo.save(this.toOrm(event));
  }

  public async findById(id: string): Promise<EventEntity | null> {
    const orm = await this.repo.findOne({ where: { id } });
    return orm ? this.toDomain(orm) : null;
  }

  public async findByHousehold(householdId: string): Promise<EventEntity[]> {
    const orms = await this.repo.find({
      where: { householdId },
      order: { startDate: 'ASC' },
    });
    return orms.map((orm) => this.toDomain(orm));
  }

  public async update(event: EventEntity): Promise<void> {
    await this.repo.save(this.toOrm(event));
  }

  public async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  private toDomain(orm: EventOrmEntity): EventEntity {
    return new EventEntity({
      id: orm.id,
      householdId: orm.householdId,
      createdById: orm.createdById,
      assignedToId: orm.assignedToId,
      name: orm.name,
      description: orm.description,
      startDate: orm.startDate,
      endDate: orm.endDate,
      createdAt: orm.createdAt,
    });
  }

  private toOrm(event: EventEntity): EventOrmEntity {
    const orm = new EventOrmEntity();
    orm.id = event.id;
    orm.householdId = event.householdId;
    orm.createdById = event.createdById;
    orm.assignedToId = event.assignedToId;
    orm.name = event.name;
    orm.description = event.description;
    orm.startDate = event.startDate;
    orm.endDate = event.endDate;
    orm.createdAt = event.createdAt;
    return orm;
  }
}

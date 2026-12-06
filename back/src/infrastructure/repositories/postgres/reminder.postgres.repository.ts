import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import {
  REMINDER_NOTIFY_BEFORE_MAX,
  ReminderEntity,
} from '../../../domain/entities/reminder.entity';
import { ReminderRepositoryInterface } from '../../../application/repositories/reminder.repository.interface';
import { ReminderOrmEntity } from './reminder.orm-entity';

@Injectable()
export class ReminderPostgresRepository implements ReminderRepositoryInterface {
  constructor(
    @InjectRepository(ReminderOrmEntity)
    private readonly repo: Repository<ReminderOrmEntity>,
  ) {}

  public async save(reminder: ReminderEntity): Promise<void> {
    await this.repo.save(this.toOrm(reminder));
  }

  public async findById(id: string): Promise<ReminderEntity | null> {
    const orm = await this.repo.findOne({ where: { id } });
    return orm ? this.toDomain(orm) : null;
  }

  // Rappels à venir d'abord (par échéance), puis les terminés.
  public async findByHousehold(householdId: string): Promise<ReminderEntity[]> {
    const orms = await this.repo.find({
      where: { householdId },
      order: { isCompleted: 'ASC', remindAt: 'ASC' },
    });
    return orms.map((orm) => this.toDomain(orm));
  }

  public async findDue(now: Date, limit: number): Promise<ReminderEntity[]> {
    // Prévenu à remind_at - délai. La première condition borne la recherche pour profiter de l'index.
    const horizon = new Date(
      now.getTime() + REMINDER_NOTIFY_BEFORE_MAX * 60_000,
    );
    const orms = await this.repo
      .createQueryBuilder('reminder')
      .where('reminder.is_completed = false')
      .andWhere('reminder.is_paused = false')
      .andWhere('reminder.remind_at <= :horizon', { horizon })
      .andWhere(
        "reminder.remind_at - reminder.notify_before_minutes * interval '1 minute' <= :now",
        { now },
      )
      .orderBy('reminder.remind_at', 'ASC')
      .take(limit)
      .getMany();
    return orms.map((orm) => this.toDomain(orm));
  }

  public async update(reminder: ReminderEntity): Promise<void> {
    await this.repo.save(this.toOrm(reminder));
  }

  public async delete(id: string): Promise<void> {
    await this.repo.delete(id);
  }

  private toDomain(orm: ReminderOrmEntity): ReminderEntity {
    return new ReminderEntity({
      id: orm.id,
      householdId: orm.householdId,
      createdById: orm.createdById,
      title: orm.title,
      remindAt: orm.remindAt,
      recurrence: orm.recurrence,
      recipientIds: orm.recipientIds,
      notifyBeforeMinutes: orm.notifyBeforeMinutes,
      isPaused: orm.isPaused,
      isCompleted: orm.isCompleted,
      lastSentAt: orm.lastSentAt,
      createdAt: orm.createdAt,
    });
  }

  private toOrm(reminder: ReminderEntity): ReminderOrmEntity {
    const orm = new ReminderOrmEntity();
    orm.id = reminder.id;
    orm.householdId = reminder.householdId;
    orm.createdById = reminder.createdById;
    orm.title = reminder.title;
    orm.remindAt = reminder.remindAt;
    orm.recurrence = reminder.recurrence;
    orm.recipientIds = reminder.recipientIds;
    orm.notifyBeforeMinutes = reminder.notifyBeforeMinutes;
    orm.isPaused = reminder.isPaused;
    orm.isCompleted = reminder.isCompleted;
    orm.lastSentAt = reminder.lastSentAt;
    return orm;
  }
}

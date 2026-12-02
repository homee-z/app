import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { NotificationPreferences } from '../../../domain/entities/notification-preferences.entity';
import { NotificationPreferencesRepositoryInterface } from '../../../application/repositories/notification-preferences.repository.interface';
import { NotificationPreferencesOrmEntity } from './notification-preferences.orm-entity';

@Injectable()
export class NotificationPreferencesPostgresRepository implements NotificationPreferencesRepositoryInterface {
  constructor(
    @InjectRepository(NotificationPreferencesOrmEntity)
    private readonly repo: Repository<NotificationPreferencesOrmEntity>,
  ) {}

  async findByUser(userId: string): Promise<NotificationPreferences | null> {
    const orm = await this.repo.findOneBy({ userId });
    return orm
      ? new NotificationPreferences({
          userId: orm.userId,
          weeklySummary: orm.weeklySummary,
          pushEnabled: orm.pushEnabled,
          choreReminders: orm.choreReminders,
        })
      : null;
  }

  async save(preferences: NotificationPreferences): Promise<void> {
    await this.repo.save({
      userId: preferences.userId,
      weeklySummary: preferences.weeklySummary,
      pushEnabled: preferences.pushEnabled,
      choreReminders: preferences.choreReminders,
    });
  }
}

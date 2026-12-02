import { Column, Entity, JoinColumn, OneToOne, PrimaryColumn } from 'typeorm';
import { UserOrmEntity } from './user.orm-entity';

@Entity('notification_preferences')
export class NotificationPreferencesOrmEntity {
  @PrimaryColumn({ name: 'user_id', type: 'uuid' })
  userId: string;

  @Column({ name: 'weekly_summary', type: 'boolean' })
  weeklySummary: boolean;

  @Column({ name: 'push_enabled', type: 'boolean' })
  pushEnabled: boolean;

  @Column({ name: 'chore_reminders', type: 'boolean' })
  choreReminders: boolean;

  @OneToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'user_id' })
  user?: UserOrmEntity;
}

import {
  Column,
  CreateDateColumn,
  Entity,
  Index,
  JoinColumn,
  ManyToOne,
  PrimaryColumn,
} from 'typeorm';
import {
  REMINDER_RECURRENCES,
  type ReminderRecurrence,
} from '../../../domain/entities/reminder.entity';
import { HouseholdOrmEntity } from './household.orm-entity';
import { UserOrmEntity } from './user.orm-entity';

@Entity('reminders')
// Pour le planificateur : rappels non terminés dont l'échéance est passée.
@Index('IDX_reminders_due', ['isCompleted', 'remindAt'])
export class ReminderOrmEntity {
  @PrimaryColumn('uuid')
  id: string;

  @Index()
  @Column({ name: 'household_id', type: 'uuid' })
  householdId: string;

  @Column({ name: 'created_by_id', type: 'uuid' })
  createdById: string;

  @Column({ type: 'varchar', length: 200 })
  title: string;

  @Column({ name: 'remind_at', type: 'timestamptz' })
  remindAt: Date;

  @Column({
    type: 'enum',
    enum: REMINDER_RECURRENCES,
    enumName: 'reminder_recurrence',
    default: 'none',
  })
  recurrence: ReminderRecurrence;

  @Column({ name: 'recipient_ids', type: 'uuid', array: true })
  recipientIds: string[];

  @Column({ name: 'notify_before_minutes', type: 'integer', default: 0 })
  notifyBeforeMinutes: number;

  @Column({ name: 'is_paused', type: 'boolean', default: false })
  isPaused: boolean;

  @Column({ name: 'is_completed', type: 'boolean', default: false })
  isCompleted: boolean;

  @Column({ name: 'last_sent_at', type: 'timestamptz', nullable: true })
  lastSentAt: Date | null;

  @CreateDateColumn({ name: 'created_at', type: 'timestamptz' })
  createdAt: Date;

  // Les rappels disparaissent avec leur foyer ou avec le compte de leur auteur.
  @ManyToOne(() => HouseholdOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'household_id' })
  household?: HouseholdOrmEntity;

  @ManyToOne(() => UserOrmEntity, { onDelete: 'CASCADE' })
  @JoinColumn({ name: 'created_by_id' })
  createdBy?: UserOrmEntity;
}

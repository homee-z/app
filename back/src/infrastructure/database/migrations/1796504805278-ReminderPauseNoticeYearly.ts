import { MigrationInterface, QueryRunner } from 'typeorm';

export class ReminderPauseNoticeYearly1796504805278 implements MigrationInterface {
  name = 'ReminderPauseNoticeYearly1796504805278';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "reminders"
            ADD "notify_before_minutes" integer NOT NULL DEFAULT '0'
        `);
    await queryRunner.query(`
            ALTER TABLE "reminders"
            ADD "is_paused" boolean NOT NULL DEFAULT false
        `);
    await queryRunner.query(`
            ALTER TYPE "public"."reminder_recurrence"
            ADD VALUE 'yearly'
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // L'ancien type n'a pas « yearly » : ces rappels deviennent ponctuels.
    await queryRunner.query(`
            UPDATE "reminders" SET "recurrence" = 'none' WHERE "recurrence" = 'yearly'
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."reminder_recurrence_old" AS ENUM('none', 'daily', 'weekly', 'monthly')
        `);
    await queryRunner.query(`
            ALTER TABLE "reminders" ALTER COLUMN "recurrence" DROP DEFAULT
        `);
    await queryRunner.query(`
            ALTER TABLE "reminders"
            ALTER COLUMN "recurrence" TYPE "public"."reminder_recurrence_old" USING "recurrence"::"text"::"public"."reminder_recurrence_old"
        `);
    await queryRunner.query(`
            ALTER TABLE "reminders" ALTER COLUMN "recurrence" SET DEFAULT 'none'
        `);
    await queryRunner.query(`
            DROP TYPE "public"."reminder_recurrence"
        `);
    await queryRunner.query(`
            ALTER TYPE "public"."reminder_recurrence_old"
            RENAME TO "reminder_recurrence"
        `);
    await queryRunner.query(`
            ALTER TABLE "reminders" DROP COLUMN "is_paused"
        `);
    await queryRunner.query(`
            ALTER TABLE "reminders" DROP COLUMN "notify_before_minutes"
        `);
  }
}

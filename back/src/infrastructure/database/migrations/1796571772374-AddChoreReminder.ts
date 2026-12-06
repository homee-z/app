import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChoreReminder1796571772374 implements MigrationInterface {
  name = 'AddChoreReminder1796571772374';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "chores"
            ADD "reminder_id" uuid
        `);
    await queryRunner.query(`
            ALTER TABLE "chores"
            ADD CONSTRAINT "FK_chores_reminder_id" FOREIGN KEY ("reminder_id") REFERENCES "reminders"("id") ON DELETE SET NULL ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "chores" DROP CONSTRAINT "FK_chores_reminder_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "chores" DROP COLUMN "reminder_id"
        `);
  }
}

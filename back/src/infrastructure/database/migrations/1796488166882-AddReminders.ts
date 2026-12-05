import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddReminders1796488166882 implements MigrationInterface {
  name = 'AddReminders1796488166882';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TYPE "public"."reminder_recurrence" AS ENUM('none', 'daily', 'weekly', 'monthly')
        `);
    await queryRunner.query(`
            CREATE TABLE "reminders" (
                "id" uuid NOT NULL,
                "household_id" uuid NOT NULL,
                "created_by_id" uuid NOT NULL,
                "title" character varying(200) NOT NULL,
                "remind_at" TIMESTAMP WITH TIME ZONE NOT NULL,
                "recurrence" "public"."reminder_recurrence" NOT NULL DEFAULT 'none',
                "recipient_ids" uuid array NOT NULL,
                "is_completed" boolean NOT NULL DEFAULT false,
                "last_sent_at" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_38715fec7f634b72c6cf7ea4893" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_cca1c29b228e4b0b5fcd42f9a7" ON "reminders" ("household_id")
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_reminders_due" ON "reminders" ("is_completed", "remind_at")
        `);
    await queryRunner.query(`
            ALTER TABLE "reminders"
            ADD CONSTRAINT "FK_cca1c29b228e4b0b5fcd42f9a76" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "reminders"
            ADD CONSTRAINT "FK_fd13be89152f84b0fa95540fa91" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "reminders" DROP CONSTRAINT "FK_fd13be89152f84b0fa95540fa91"
        `);
    await queryRunner.query(`
            ALTER TABLE "reminders" DROP CONSTRAINT "FK_cca1c29b228e4b0b5fcd42f9a76"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_reminders_due"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_cca1c29b228e4b0b5fcd42f9a7"
        `);
    await queryRunner.query(`
            DROP TABLE "reminders"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."reminder_recurrence"
        `);
  }
}

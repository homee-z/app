import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddChores1796557199358 implements MigrationInterface {
  name = 'AddChores1796557199358';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TYPE "public"."chore_status" AS ENUM('todo', 'in_progress', 'done')
        `);
    await queryRunner.query(`
            CREATE TABLE "chores" (
                "id" uuid NOT NULL,
                "household_id" uuid NOT NULL,
                "created_by_id" uuid NOT NULL,
                "assigned_to_id" uuid NOT NULL,
                "name" character varying(100) NOT NULL,
                "description" text NOT NULL DEFAULT '',
                "status" "public"."chore_status" NOT NULL DEFAULT 'todo',
                "due_date" TIMESTAMP WITH TIME ZONE NOT NULL,
                "tags" text array NOT NULL DEFAULT '{}',
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_chores_id" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_chores_household_id" ON "chores" ("household_id")
        `);
    await queryRunner.query(`
            ALTER TABLE "chores"
            ADD CONSTRAINT "FK_chores_household_id" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "chores"
            ADD CONSTRAINT "FK_chores_created_by_id" FOREIGN KEY ("created_by_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "chores"
            ADD CONSTRAINT "FK_chores_assigned_to_id" FOREIGN KEY ("assigned_to_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "chores" DROP CONSTRAINT "FK_chores_assigned_to_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "chores" DROP CONSTRAINT "FK_chores_created_by_id"
        `);
    await queryRunner.query(`
            ALTER TABLE "chores" DROP CONSTRAINT "FK_chores_household_id"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_chores_household_id"
        `);
    await queryRunner.query(`
            DROP TABLE "chores"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."chore_status"
        `);
  }
}

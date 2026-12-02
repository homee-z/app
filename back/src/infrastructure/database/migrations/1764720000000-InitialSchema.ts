import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitialSchema1764720000000 implements MigrationInterface {
  name = 'InitialSchema1764720000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            CREATE TABLE "budget_entries" (
                "id" uuid NOT NULL,
                "household_id" uuid NOT NULL,
                "created_by_id" uuid NOT NULL,
                "label" character varying(200) NOT NULL,
                "amount" numeric(10, 2) NOT NULL,
                "category" character varying(100),
                "date" TIMESTAMP WITH TIME ZONE NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_6715fe0037608fa2d23f7b02280" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_8081d1f55bacf7a3dcb31dc8c3" ON "budget_entries" ("household_id", "date")
        `);
    await queryRunner.query(`
            CREATE TABLE "households" (
                "id" uuid NOT NULL,
                "name" character varying(50) NOT NULL,
                "code" character varying(6) NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_156df7c31a65dd84fdc83396e34" UNIQUE ("code"),
                CONSTRAINT "PK_2b1aef2640717132e9231aac756" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."users_role_enum" AS ENUM('admin', 'member', 'guest')
        `);
    await queryRunner.query(`
            CREATE TABLE "users" (
                "id" uuid NOT NULL,
                "first_name" character varying NOT NULL DEFAULT '',
                "last_name" character varying NOT NULL DEFAULT '',
                "name" character varying,
                "email" character varying NOT NULL,
                "password_hash" character varying NOT NULL,
                "role" "public"."users_role_enum" NOT NULL DEFAULT 'member',
                "household_id" uuid,
                "avatar_url" character varying,
                "is_verified" boolean NOT NULL DEFAULT false,
                "verification_token" character varying,
                "two_factor_enabled" boolean NOT NULL DEFAULT false,
                "two_factor_secret" character varying,
                "two_factor_pending_secret" character varying,
                "magic_link_token_hash" character varying,
                "password_reset_token_hash" character varying,
                "google_id" character varying,
                "has_password" boolean NOT NULL DEFAULT true,
                "password_changed_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "failed_login_attempts" integer NOT NULL DEFAULT '0',
                "locked_until" TIMESTAMP WITH TIME ZONE,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_97672ac88f789774dd47f7c8be3" UNIQUE ("email"),
                CONSTRAINT "UQ_0bd5012aeb82628e07f6a1be53b" UNIQUE ("google_id"),
                CONSTRAINT "PK_a3ffb1c0c8416b9fc6f907b7433" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."household_role" AS ENUM('admin', 'member', 'guest')
        `);
    await queryRunner.query(`
            CREATE TYPE "public"."household_member_status" AS ENUM('pending', 'active')
        `);
    await queryRunner.query(`
            CREATE TABLE "household_members" (
                "id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "household_id" uuid NOT NULL,
                "role" "public"."household_role" NOT NULL,
                "status" "public"."household_member_status" NOT NULL,
                "is_default" boolean NOT NULL DEFAULT false,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_household_members_user_household" UNIQUE ("user_id", "household_id"),
                CONSTRAINT "PK_198055660706bdbea68909fdb01" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_6b8b13e8e04d123ec8cb8b5c31" ON "household_members" ("household_id")
        `);
    await queryRunner.query(`
            CREATE UNIQUE INDEX "UQ_household_members_user_default" ON "household_members" ("user_id")
            WHERE "is_default" = true
        `);
    await queryRunner.query(`
            CREATE TABLE "messages" (
                "id" uuid NOT NULL,
                "household_id" uuid NOT NULL,
                "author_id" uuid NOT NULL,
                "content" text NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_18325f38ae6de43878487eff986" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_afabad45e02a2552c5e4e8231a" ON "messages" ("household_id", "created_at")
        `);
    await queryRunner.query(`
            CREATE TABLE "notification_preferences" (
                "user_id" uuid NOT NULL,
                "weekly_summary" boolean NOT NULL,
                "push_enabled" boolean NOT NULL,
                "chore_reminders" boolean NOT NULL,
                CONSTRAINT "PK_64c90edc7310c6be7c10c96f675" PRIMARY KEY ("user_id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "push_subscriptions" (
                "id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "endpoint" text NOT NULL,
                "p256dh" character varying NOT NULL,
                "auth" character varying NOT NULL,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "UQ_0008bdfd174e533a3f98bf9af16" UNIQUE ("endpoint"),
                CONSTRAINT "PK_757fc8f00c34f66832668dc2e53" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_6771f119f1c06d2ccf38f23866" ON "push_subscriptions" ("user_id")
        `);
    await queryRunner.query(`
            CREATE TABLE "security_audit_logs" (
                "id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "action" character varying NOT NULL,
                "ip_address" character varying NOT NULL DEFAULT '',
                "user_agent" text NOT NULL DEFAULT '',
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_c102bef9bbc2775cec64a76c675" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_d7f3413ad98f1a72ef76e84bfe" ON "security_audit_logs" ("user_id")
        `);
    await queryRunner.query(`
            CREATE TABLE "shopping_items" (
                "id" uuid NOT NULL,
                "shopping_list_id" uuid NOT NULL,
                "name" character varying NOT NULL,
                "quantity" character varying,
                "is_checked" boolean NOT NULL DEFAULT false,
                "recipe_ingredient_id" uuid,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_36f295ec7314c9001968ca2c6f9" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "shopping_lists" (
                "id" uuid NOT NULL,
                "household_id" uuid NOT NULL,
                "name" character varying NOT NULL,
                "chore_id" uuid,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "updated_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_9289ace7dd5e768d65290f3f9de" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE TABLE "user_sessions" (
                "id" uuid NOT NULL,
                "user_id" uuid NOT NULL,
                "user_agent" text NOT NULL DEFAULT '',
                "ip_address" character varying NOT NULL DEFAULT '',
                "is_revoked" boolean NOT NULL DEFAULT false,
                "created_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                "last_active_at" TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
                CONSTRAINT "PK_e93e031a5fed190d4789b6bfd83" PRIMARY KEY ("id")
            )
        `);
    await queryRunner.query(`
            CREATE INDEX "IDX_e9658e959c490b0a634dfc5478" ON "user_sessions" ("user_id")
        `);
    await queryRunner.query(`
            ALTER TABLE "household_members"
            ADD CONSTRAINT "FK_7e5f19ba92bb79aa4a6400e3827" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "household_members"
            ADD CONSTRAINT "FK_6b8b13e8e04d123ec8cb8b5c318" FOREIGN KEY ("household_id") REFERENCES "households"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "notification_preferences"
            ADD CONSTRAINT "FK_64c90edc7310c6be7c10c96f675" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "push_subscriptions"
            ADD CONSTRAINT "FK_6771f119f1c06d2ccf38f238664" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
    await queryRunner.query(`
            ALTER TABLE "user_sessions"
            ADD CONSTRAINT "FK_e9658e959c490b0a634dfc54783" FOREIGN KEY ("user_id") REFERENCES "users"("id") ON DELETE CASCADE ON UPDATE NO ACTION
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "user_sessions" DROP CONSTRAINT "FK_e9658e959c490b0a634dfc54783"
        `);
    await queryRunner.query(`
            ALTER TABLE "push_subscriptions" DROP CONSTRAINT "FK_6771f119f1c06d2ccf38f238664"
        `);
    await queryRunner.query(`
            ALTER TABLE "notification_preferences" DROP CONSTRAINT "FK_64c90edc7310c6be7c10c96f675"
        `);
    await queryRunner.query(`
            ALTER TABLE "household_members" DROP CONSTRAINT "FK_6b8b13e8e04d123ec8cb8b5c318"
        `);
    await queryRunner.query(`
            ALTER TABLE "household_members" DROP CONSTRAINT "FK_7e5f19ba92bb79aa4a6400e3827"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_e9658e959c490b0a634dfc5478"
        `);
    await queryRunner.query(`
            DROP TABLE "user_sessions"
        `);
    await queryRunner.query(`
            DROP TABLE "shopping_lists"
        `);
    await queryRunner.query(`
            DROP TABLE "shopping_items"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_d7f3413ad98f1a72ef76e84bfe"
        `);
    await queryRunner.query(`
            DROP TABLE "security_audit_logs"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_6771f119f1c06d2ccf38f23866"
        `);
    await queryRunner.query(`
            DROP TABLE "push_subscriptions"
        `);
    await queryRunner.query(`
            DROP TABLE "notification_preferences"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_afabad45e02a2552c5e4e8231a"
        `);
    await queryRunner.query(`
            DROP TABLE "messages"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."UQ_household_members_user_default"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_6b8b13e8e04d123ec8cb8b5c31"
        `);
    await queryRunner.query(`
            DROP TABLE "household_members"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."household_member_status"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."household_role"
        `);
    await queryRunner.query(`
            DROP TABLE "users"
        `);
    await queryRunner.query(`
            DROP TYPE "public"."users_role_enum"
        `);
    await queryRunner.query(`
            DROP TABLE "households"
        `);
    await queryRunner.query(`
            DROP INDEX "public"."IDX_8081d1f55bacf7a3dcb31dc8c3"
        `);
    await queryRunner.query(`
            DROP TABLE "budget_entries"
        `);
  }
}

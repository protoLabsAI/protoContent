import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the Tutorials collection (the /learn surface, ADR 0008) + its version
// table. Hand-written from the pushed schema's authoritative DDL because the
// migration-snapshot baseline is drifted (only initial.json is tracked, so
// migrate:create re-emits already-applied changes — bead studio-3g9). Additive:
// new tables + a tutorials_id link on payload_locked_documents_rels; touches
// nothing existing.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_tutorials_pub_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum_tutorials_access" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum_tutorials_difficulty" AS ENUM('beginner', 'intermediate', 'advanced');
  CREATE TYPE "public"."enum__tutorials_v_version_pub_status" AS ENUM('draft', 'published');
  CREATE TYPE "public"."enum__tutorials_v_version_access" AS ENUM('free', 'paid');
  CREATE TYPE "public"."enum__tutorials_v_version_difficulty" AS ENUM('beginner', 'intermediate', 'advanced');
  CREATE TABLE "tutorials" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"pub_status" "enum_tutorials_pub_status" DEFAULT 'draft' NOT NULL,
  	"slug" varchar,
  	"excerpt" varchar,
  	"access" "enum_tutorials_access" DEFAULT 'free' NOT NULL,
  	"difficulty" "enum_tutorials_difficulty" DEFAULT 'intermediate',
  	"est_time" varchar,
  	"series" varchar,
  	"order" numeric DEFAULT 0,
  	"prerequisites" varchar,
  	"hero_image_id" integer,
  	"body" jsonb,
  	"published_date" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE TABLE "_tutorials_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_pub_status" "enum__tutorials_v_version_pub_status" DEFAULT 'draft' NOT NULL,
  	"version_slug" varchar,
  	"version_excerpt" varchar,
  	"version_access" "enum__tutorials_v_version_access" DEFAULT 'free' NOT NULL,
  	"version_difficulty" "enum__tutorials_v_version_difficulty" DEFAULT 'intermediate',
  	"version_est_time" varchar,
  	"version_series" varchar,
  	"version_order" numeric DEFAULT 0,
  	"version_prerequisites" varchar,
  	"version_hero_image_id" integer,
  	"version_body" jsonb,
  	"version_published_date" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "tutorials_id" integer;
  ALTER TABLE "tutorials" ADD CONSTRAINT "tutorials_hero_image_id_media_id_fk" FOREIGN KEY ("hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tutorials_v" ADD CONSTRAINT "_tutorials_v_parent_id_tutorials_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."tutorials"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_tutorials_v" ADD CONSTRAINT "_tutorials_v_version_hero_image_id_media_id_fk" FOREIGN KEY ("version_hero_image_id") REFERENCES "public"."media"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_tutorials_fk" FOREIGN KEY ("tutorials_id") REFERENCES "public"."tutorials"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "tutorials_hero_image_idx" ON "tutorials" USING btree ("hero_image_id");
  CREATE UNIQUE INDEX "tutorials_slug_idx" ON "tutorials" USING btree ("slug");
  CREATE INDEX "tutorials_updated_at_idx" ON "tutorials" USING btree ("updated_at");
  CREATE INDEX "tutorials_created_at_idx" ON "tutorials" USING btree ("created_at");
  CREATE INDEX "_tutorials_v_parent_idx" ON "_tutorials_v" USING btree ("parent_id");
  CREATE INDEX "_tutorials_v_version_version_slug_idx" ON "_tutorials_v" USING btree ("version_slug");
  CREATE INDEX "_tutorials_v_version_version_hero_image_idx" ON "_tutorials_v" USING btree ("version_hero_image_id");
  CREATE INDEX "_tutorials_v_version_version_updated_at_idx" ON "_tutorials_v" USING btree ("version_updated_at");
  CREATE INDEX "_tutorials_v_version_version_created_at_idx" ON "_tutorials_v" USING btree ("version_created_at");
  CREATE INDEX "_tutorials_v_created_at_idx" ON "_tutorials_v" USING btree ("created_at");
  CREATE INDEX "_tutorials_v_updated_at_idx" ON "_tutorials_v" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_rels_tutorials_id_idx" ON "payload_locked_documents_rels" USING btree ("tutorials_id");
`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_tutorials_fk";
  DROP INDEX "payload_locked_documents_rels_tutorials_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "tutorials_id";
  DROP TABLE "_tutorials_v" CASCADE;
  DROP TABLE "tutorials" CASCADE;
  DROP TYPE "public"."enum__tutorials_v_version_difficulty";
  DROP TYPE "public"."enum__tutorials_v_version_access";
  DROP TYPE "public"."enum__tutorials_v_version_pub_status";
  DROP TYPE "public"."enum_tutorials_difficulty";
  DROP TYPE "public"."enum_tutorials_access";
  DROP TYPE "public"."enum_tutorials_pub_status";
`)
}

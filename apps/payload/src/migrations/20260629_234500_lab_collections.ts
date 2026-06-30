import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the lab data surface (issue #368): model-cards, suites, benchmark-results,
// experiments + the model_cards_flags array table. Hand-written from the pushed
// schema's authoritative DDL (verified by pushing into a throwaway Postgres and
// dumping), consistent with the tutorials migration — the snapshot baseline is
// drifted, so migrate:create re-emits already-applied changes. Additive: new
// tables + four *_id link columns on payload_locked_documents_rels; touches
// nothing existing. benchmark-results → model-cards/suites and experiments →
// publications/benchmark-results are SET NULL on delete (Payload relationship
// default), so deleting a referenced row nulls the link rather than cascading.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_model_cards_tier" AS ENUM('daily-driver', 'candidate', 'parked');
  CREATE TYPE "public"."enum_suites_direction" AS ENUM('higher-better', 'lower-better');
  CREATE TYPE "public"."enum_suites_task_type" AS ENUM('agentic', 'function-calling', 'code', 'safety', 'knowledge', 'other');
  CREATE TYPE "public"."enum_benchmark_results_unit" AS ENUM('ratio', 'percent', 'count', 'seconds', 'tokens-per-second', 'other');
  CREATE TYPE "public"."enum_experiments_status" AS ENUM('running', 'done', 'parked', 'inconclusive');

  CREATE TABLE "model_cards" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"tier" "enum_model_cards_tier" NOT NULL,
  	"base" varchar NOT NULL,
  	"quant" varchar,
  	"vram_gb" numeric,
  	"tok_s" numeric,
  	"served_via" varchar,
  	"provenance_url" varchar,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE TABLE "model_cards_flags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"flag" varchar
  );
  CREATE TABLE "suites" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"metric" varchar NOT NULL,
  	"direction" "enum_suites_direction" DEFAULT 'higher-better',
  	"task_type" "enum_suites_task_type",
  	"description" varchar,
  	"harness_url" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE TABLE "benchmark_results" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"result_id" varchar NOT NULL,
  	"model_id" integer NOT NULL,
  	"suite_id" integer NOT NULL,
  	"metric" varchar NOT NULL,
  	"value" numeric NOT NULL,
  	"unit" "enum_benchmark_results_unit" DEFAULT 'ratio',
  	"n_trials" numeric,
  	"conditions_thinking" boolean,
  	"conditions_judge" varchar,
  	"conditions_single_trial" boolean,
  	"conditions_temperature" numeric,
  	"conditions_notes" varchar,
  	"run_url" varchar,
  	"command" varchar,
  	"measured_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE TABLE "experiments" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"slug" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"status" "enum_experiments_status" NOT NULL,
  	"question" varchar NOT NULL,
  	"method" varchar NOT NULL,
  	"result_summary" varchar NOT NULL,
  	"what_didnt_work" varchar,
  	"reproduce_cmd" varchar,
  	"repo_url" varchar,
  	"related_publication_id" integer,
  	"hero_metric_label" varchar,
  	"hero_metric_value" varchar,
  	"hero_metric_benchmark_result_id" integer,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );

  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "model_cards_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "suites_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "benchmark_results_id" integer;
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "experiments_id" integer;

  ALTER TABLE "model_cards_flags" ADD CONSTRAINT "model_cards_flags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."model_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "benchmark_results" ADD CONSTRAINT "benchmark_results_model_id_model_cards_id_fk" FOREIGN KEY ("model_id") REFERENCES "public"."model_cards"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "benchmark_results" ADD CONSTRAINT "benchmark_results_suite_id_suites_id_fk" FOREIGN KEY ("suite_id") REFERENCES "public"."suites"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "experiments" ADD CONSTRAINT "experiments_related_publication_id_publications_id_fk" FOREIGN KEY ("related_publication_id") REFERENCES "public"."publications"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "experiments" ADD CONSTRAINT "experiments_hero_metric_benchmark_result_id_benchmark_results_i" FOREIGN KEY ("hero_metric_benchmark_result_id") REFERENCES "public"."benchmark_results"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_model_cards_fk" FOREIGN KEY ("model_cards_id") REFERENCES "public"."model_cards"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_suites_fk" FOREIGN KEY ("suites_id") REFERENCES "public"."suites"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_benchmark_results_fk" FOREIGN KEY ("benchmark_results_id") REFERENCES "public"."benchmark_results"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_experiments_fk" FOREIGN KEY ("experiments_id") REFERENCES "public"."experiments"("id") ON DELETE cascade ON UPDATE no action;

  CREATE UNIQUE INDEX "model_cards_slug_idx" ON "model_cards" USING btree ("slug");
  CREATE INDEX "model_cards_updated_at_idx" ON "model_cards" USING btree ("updated_at");
  CREATE INDEX "model_cards_created_at_idx" ON "model_cards" USING btree ("created_at");
  CREATE INDEX "model_cards_flags_order_idx" ON "model_cards_flags" USING btree ("_order");
  CREATE INDEX "model_cards_flags_parent_id_idx" ON "model_cards_flags" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "suites_slug_idx" ON "suites" USING btree ("slug");
  CREATE INDEX "suites_updated_at_idx" ON "suites" USING btree ("updated_at");
  CREATE INDEX "suites_created_at_idx" ON "suites" USING btree ("created_at");
  CREATE UNIQUE INDEX "benchmark_results_result_id_idx" ON "benchmark_results" USING btree ("result_id");
  CREATE INDEX "benchmark_results_model_idx" ON "benchmark_results" USING btree ("model_id");
  CREATE INDEX "benchmark_results_suite_idx" ON "benchmark_results" USING btree ("suite_id");
  CREATE INDEX "benchmark_results_updated_at_idx" ON "benchmark_results" USING btree ("updated_at");
  CREATE INDEX "benchmark_results_created_at_idx" ON "benchmark_results" USING btree ("created_at");
  CREATE UNIQUE INDEX "experiments_slug_idx" ON "experiments" USING btree ("slug");
  CREATE INDEX "experiments_related_publication_idx" ON "experiments" USING btree ("related_publication_id");
  CREATE INDEX "experiments_hero_metric_hero_metric_benchmark_result_idx" ON "experiments" USING btree ("hero_metric_benchmark_result_id");
  CREATE INDEX "experiments_updated_at_idx" ON "experiments" USING btree ("updated_at");
  CREATE INDEX "experiments_created_at_idx" ON "experiments" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_model_cards_id_idx" ON "payload_locked_documents_rels" USING btree ("model_cards_id");
  CREATE INDEX "payload_locked_documents_rels_suites_id_idx" ON "payload_locked_documents_rels" USING btree ("suites_id");
  CREATE INDEX "payload_locked_documents_rels_benchmark_results_id_idx" ON "payload_locked_documents_rels" USING btree ("benchmark_results_id");
  CREATE INDEX "payload_locked_documents_rels_experiments_id_idx" ON "payload_locked_documents_rels" USING btree ("experiments_id");
`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_model_cards_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_suites_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_benchmark_results_fk";
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT "payload_locked_documents_rels_experiments_fk";
  DROP INDEX "payload_locked_documents_rels_model_cards_id_idx";
  DROP INDEX "payload_locked_documents_rels_suites_id_idx";
  DROP INDEX "payload_locked_documents_rels_benchmark_results_id_idx";
  DROP INDEX "payload_locked_documents_rels_experiments_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "model_cards_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "suites_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "benchmark_results_id";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "experiments_id";
  DROP TABLE "model_cards_flags" CASCADE;
  DROP TABLE "benchmark_results" CASCADE;
  DROP TABLE "experiments" CASCADE;
  DROP TABLE "suites" CASCADE;
  DROP TABLE "model_cards" CASCADE;
  DROP TYPE "public"."enum_experiments_status";
  DROP TYPE "public"."enum_benchmark_results_unit";
  DROP TYPE "public"."enum_suites_task_type";
  DROP TYPE "public"."enum_suites_direction";
  DROP TYPE "public"."enum_model_cards_tier";
`)
}

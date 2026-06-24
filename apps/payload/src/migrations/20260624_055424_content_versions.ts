import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum__corpus_entries_v_version_origin" AS ENUM('human-written', 'ai-draft', 'ai-draft-human-edited', 'published');
  CREATE TYPE "public"."enum__ideas_v_version_idea_status" AS ENUM('raw', 'refined', 'accepted', 'promoted', 'killed');
  CREATE TYPE "public"."enum__outlines_v_version_outline_status" AS ENUM('draft', 'locked', 'killed');
  CREATE TYPE "public"."enum__drafts_v_version_draft_status" AS ENUM('draft', 'reviewed', 'locked');
  CREATE TYPE "public"."enum__drafts_v_version_ai_origin" AS ENUM('human-written', 'ai-draft', 'ai-draft-human-edited');
  CREATE TYPE "public"."enum__cuts_v_version_media_kind" AS ENUM('image', 'video', 'link');
  CREATE TYPE "public"."enum__cuts_v_version_cut_status" AS ENUM('drafted', 'approved', 'scheduled', 'published');
  CREATE TYPE "public"."enum__publications_v_version_pub_status" AS ENUM('scheduled', 'published', 'missed', 'cancelled');
  CREATE TABLE "_corpus_entries_v_version_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tag" varchar,
  	"_uuid" varchar
  );
  CREATE TABLE "_corpus_entries_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_id_code" varchar NOT NULL,
  	"version_origin" "enum__corpus_entries_v_version_origin" NOT NULL,
  	"version_surface" varchar,
  	"version_prompt" varchar,
  	"version_output" varchar NOT NULL,
  	"version_previous_output" varchar,
  	"version_outline" varchar,
  	"version_style" varchar DEFAULT 'protoLabs.studio',
  	"version_target_length_tokens" numeric,
  	"version_em_dash_allowed" boolean,
  	"version_model" varchar,
  	"version_voice_spec_revision" varchar,
  	"version_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE TABLE "_ideas_v_version_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"tag" varchar,
  	"_uuid" varchar
  );
  CREATE TABLE "_ideas_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_idea_status" "enum__ideas_v_version_idea_status" DEFAULT 'raw' NOT NULL,
  	"version_source" varchar,
  	"version_summary" varchar,
  	"version_raw_notes" jsonb,
  	"version_series_slug" varchar,
  	"version_series_part" numeric,
  	"version_intake_key" varchar,
  	"version_refine_recommendation" varchar,
  	"version_refine_summary" varchar,
  	"version_refine_findings" jsonb,
  	"version_refined_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE TABLE "_ideas_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"surface_templates_id" integer
  );
  CREATE TABLE "_outlines_v_version_beats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"notes" varchar,
  	"_uuid" varchar
  );
  CREATE TABLE "_outlines_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_outline_status" "enum__outlines_v_version_outline_status" DEFAULT 'draft' NOT NULL,
  	"version_idea_id" integer,
  	"version_thesis" varchar NOT NULL,
  	"version_opening_move" varchar NOT NULL,
  	"version_closing_turn" varchar NOT NULL,
  	"version_primary_surface_id" integer NOT NULL,
  	"version_target_length" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE TABLE "_outlines_v_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"surface_templates_id" integer
  );
  CREATE TABLE "_drafts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_draft_status" "enum__drafts_v_version_draft_status" DEFAULT 'draft' NOT NULL,
  	"version_outline_id" integer,
  	"version_body" jsonb NOT NULL,
  	"version_voice_spec_revision" varchar,
  	"version_model_used" varchar,
  	"version_ai_origin" "enum__drafts_v_version_ai_origin" DEFAULT 'human-written',
  	"version_ai_previous_output" varchar,
  	"version_review_verdict" varchar,
  	"version_review_summary" varchar,
  	"version_review_findings" jsonb,
  	"version_reviewed_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE TABLE "_cuts_v_version_media" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" serial PRIMARY KEY NOT NULL,
  	"kind" "enum__cuts_v_version_media_kind" NOT NULL,
  	"url" varchar NOT NULL,
  	"alt" varchar,
  	"_uuid" varchar
  );
  CREATE TABLE "_cuts_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_cut_status" "enum__cuts_v_version_cut_status" DEFAULT 'drafted' NOT NULL,
  	"version_draft_id" integer NOT NULL,
  	"version_surface_id" integer NOT NULL,
  	"version_content" varchar NOT NULL,
  	"version_review_verdict" varchar,
  	"version_review_summary" varchar,
  	"version_review_findings" jsonb,
  	"version_reviewed_at" timestamp(3) with time zone,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  CREATE TABLE "_publications_v" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"parent_id" integer,
  	"version_title" varchar NOT NULL,
  	"version_pub_status" "enum__publications_v_version_pub_status" DEFAULT 'scheduled' NOT NULL,
  	"version_cut_id" integer NOT NULL,
  	"version_channel" varchar NOT NULL,
  	"version_slug" varchar,
  	"version_excerpt" varchar,
  	"version_body" jsonb,
  	"version_scheduled_date" timestamp(3) with time zone NOT NULL,
  	"version_published_date" timestamp(3) with time zone,
  	"version_is_backdated" boolean DEFAULT false,
  	"version_original_written_date" timestamp(3) with time zone,
  	"version_external_id" varchar,
  	"version_external_url" varchar,
  	"version_engagement" jsonb,
  	"version_notes" varchar,
  	"version_updated_at" timestamp(3) with time zone,
  	"version_created_at" timestamp(3) with time zone,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  ALTER TABLE "_corpus_entries_v_version_tags" ADD CONSTRAINT "_corpus_entries_v_version_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_corpus_entries_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_corpus_entries_v" ADD CONSTRAINT "_corpus_entries_v_parent_id_corpus_entries_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."corpus_entries"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ideas_v_version_tags" ADD CONSTRAINT "_ideas_v_version_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_ideas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ideas_v" ADD CONSTRAINT "_ideas_v_parent_id_ideas_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_ideas_v_rels" ADD CONSTRAINT "_ideas_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_ideas_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_ideas_v_rels" ADD CONSTRAINT "_ideas_v_rels_surface_templates_fk" FOREIGN KEY ("surface_templates_id") REFERENCES "public"."surface_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_outlines_v_version_beats" ADD CONSTRAINT "_outlines_v_version_beats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_outlines_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_outlines_v" ADD CONSTRAINT "_outlines_v_parent_id_outlines_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."outlines"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_outlines_v" ADD CONSTRAINT "_outlines_v_version_idea_id_ideas_id_fk" FOREIGN KEY ("version_idea_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_outlines_v" ADD CONSTRAINT "_outlines_v_version_primary_surface_id_surface_templates_id_fk" FOREIGN KEY ("version_primary_surface_id") REFERENCES "public"."surface_templates"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_outlines_v_rels" ADD CONSTRAINT "_outlines_v_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."_outlines_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_outlines_v_rels" ADD CONSTRAINT "_outlines_v_rels_surface_templates_fk" FOREIGN KEY ("surface_templates_id") REFERENCES "public"."surface_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_drafts_v" ADD CONSTRAINT "_drafts_v_parent_id_drafts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."drafts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_drafts_v" ADD CONSTRAINT "_drafts_v_version_outline_id_outlines_id_fk" FOREIGN KEY ("version_outline_id") REFERENCES "public"."outlines"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cuts_v_version_media" ADD CONSTRAINT "_cuts_v_version_media_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."_cuts_v"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "_cuts_v" ADD CONSTRAINT "_cuts_v_parent_id_cuts_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."cuts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cuts_v" ADD CONSTRAINT "_cuts_v_version_draft_id_drafts_id_fk" FOREIGN KEY ("version_draft_id") REFERENCES "public"."drafts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_cuts_v" ADD CONSTRAINT "_cuts_v_version_surface_id_surface_templates_id_fk" FOREIGN KEY ("version_surface_id") REFERENCES "public"."surface_templates"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_publications_v" ADD CONSTRAINT "_publications_v_parent_id_publications_id_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."publications"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "_publications_v" ADD CONSTRAINT "_publications_v_version_cut_id_cuts_id_fk" FOREIGN KEY ("version_cut_id") REFERENCES "public"."cuts"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "_corpus_entries_v_version_tags_order_idx" ON "_corpus_entries_v_version_tags" USING btree ("_order");
  CREATE INDEX "_corpus_entries_v_version_tags_parent_id_idx" ON "_corpus_entries_v_version_tags" USING btree ("_parent_id");
  CREATE INDEX "_corpus_entries_v_parent_idx" ON "_corpus_entries_v" USING btree ("parent_id");
  CREATE INDEX "_corpus_entries_v_version_version_id_code_idx" ON "_corpus_entries_v" USING btree ("version_id_code");
  CREATE INDEX "_corpus_entries_v_version_version_updated_at_idx" ON "_corpus_entries_v" USING btree ("version_updated_at");
  CREATE INDEX "_corpus_entries_v_version_version_created_at_idx" ON "_corpus_entries_v" USING btree ("version_created_at");
  CREATE INDEX "_corpus_entries_v_created_at_idx" ON "_corpus_entries_v" USING btree ("created_at");
  CREATE INDEX "_corpus_entries_v_updated_at_idx" ON "_corpus_entries_v" USING btree ("updated_at");
  CREATE INDEX "_ideas_v_version_tags_order_idx" ON "_ideas_v_version_tags" USING btree ("_order");
  CREATE INDEX "_ideas_v_version_tags_parent_id_idx" ON "_ideas_v_version_tags" USING btree ("_parent_id");
  CREATE INDEX "_ideas_v_parent_idx" ON "_ideas_v" USING btree ("parent_id");
  CREATE INDEX "_ideas_v_version_version_series_slug_idx" ON "_ideas_v" USING btree ("version_series_slug");
  CREATE INDEX "_ideas_v_version_version_intake_key_idx" ON "_ideas_v" USING btree ("version_intake_key");
  CREATE INDEX "_ideas_v_version_version_updated_at_idx" ON "_ideas_v" USING btree ("version_updated_at");
  CREATE INDEX "_ideas_v_version_version_created_at_idx" ON "_ideas_v" USING btree ("version_created_at");
  CREATE INDEX "_ideas_v_created_at_idx" ON "_ideas_v" USING btree ("created_at");
  CREATE INDEX "_ideas_v_updated_at_idx" ON "_ideas_v" USING btree ("updated_at");
  CREATE INDEX "_ideas_v_rels_order_idx" ON "_ideas_v_rels" USING btree ("order");
  CREATE INDEX "_ideas_v_rels_parent_idx" ON "_ideas_v_rels" USING btree ("parent_id");
  CREATE INDEX "_ideas_v_rels_path_idx" ON "_ideas_v_rels" USING btree ("path");
  CREATE INDEX "_ideas_v_rels_surface_templates_id_idx" ON "_ideas_v_rels" USING btree ("surface_templates_id");
  CREATE INDEX "_outlines_v_version_beats_order_idx" ON "_outlines_v_version_beats" USING btree ("_order");
  CREATE INDEX "_outlines_v_version_beats_parent_id_idx" ON "_outlines_v_version_beats" USING btree ("_parent_id");
  CREATE INDEX "_outlines_v_parent_idx" ON "_outlines_v" USING btree ("parent_id");
  CREATE INDEX "_outlines_v_version_version_idea_idx" ON "_outlines_v" USING btree ("version_idea_id");
  CREATE INDEX "_outlines_v_version_version_primary_surface_idx" ON "_outlines_v" USING btree ("version_primary_surface_id");
  CREATE INDEX "_outlines_v_version_version_updated_at_idx" ON "_outlines_v" USING btree ("version_updated_at");
  CREATE INDEX "_outlines_v_version_version_created_at_idx" ON "_outlines_v" USING btree ("version_created_at");
  CREATE INDEX "_outlines_v_created_at_idx" ON "_outlines_v" USING btree ("created_at");
  CREATE INDEX "_outlines_v_updated_at_idx" ON "_outlines_v" USING btree ("updated_at");
  CREATE INDEX "_outlines_v_rels_order_idx" ON "_outlines_v_rels" USING btree ("order");
  CREATE INDEX "_outlines_v_rels_parent_idx" ON "_outlines_v_rels" USING btree ("parent_id");
  CREATE INDEX "_outlines_v_rels_path_idx" ON "_outlines_v_rels" USING btree ("path");
  CREATE INDEX "_outlines_v_rels_surface_templates_id_idx" ON "_outlines_v_rels" USING btree ("surface_templates_id");
  CREATE INDEX "_drafts_v_parent_idx" ON "_drafts_v" USING btree ("parent_id");
  CREATE INDEX "_drafts_v_version_version_outline_idx" ON "_drafts_v" USING btree ("version_outline_id");
  CREATE INDEX "_drafts_v_version_version_updated_at_idx" ON "_drafts_v" USING btree ("version_updated_at");
  CREATE INDEX "_drafts_v_version_version_created_at_idx" ON "_drafts_v" USING btree ("version_created_at");
  CREATE INDEX "_drafts_v_created_at_idx" ON "_drafts_v" USING btree ("created_at");
  CREATE INDEX "_drafts_v_updated_at_idx" ON "_drafts_v" USING btree ("updated_at");
  CREATE INDEX "_cuts_v_version_media_order_idx" ON "_cuts_v_version_media" USING btree ("_order");
  CREATE INDEX "_cuts_v_version_media_parent_id_idx" ON "_cuts_v_version_media" USING btree ("_parent_id");
  CREATE INDEX "_cuts_v_parent_idx" ON "_cuts_v" USING btree ("parent_id");
  CREATE INDEX "_cuts_v_version_version_draft_idx" ON "_cuts_v" USING btree ("version_draft_id");
  CREATE INDEX "_cuts_v_version_version_surface_idx" ON "_cuts_v" USING btree ("version_surface_id");
  CREATE INDEX "_cuts_v_version_version_updated_at_idx" ON "_cuts_v" USING btree ("version_updated_at");
  CREATE INDEX "_cuts_v_version_version_created_at_idx" ON "_cuts_v" USING btree ("version_created_at");
  CREATE INDEX "_cuts_v_created_at_idx" ON "_cuts_v" USING btree ("created_at");
  CREATE INDEX "_cuts_v_updated_at_idx" ON "_cuts_v" USING btree ("updated_at");
  CREATE INDEX "_publications_v_parent_idx" ON "_publications_v" USING btree ("parent_id");
  CREATE INDEX "_publications_v_version_version_cut_idx" ON "_publications_v" USING btree ("version_cut_id");
  CREATE INDEX "_publications_v_version_version_slug_idx" ON "_publications_v" USING btree ("version_slug");
  CREATE INDEX "_publications_v_version_version_updated_at_idx" ON "_publications_v" USING btree ("version_updated_at");
  CREATE INDEX "_publications_v_version_version_created_at_idx" ON "_publications_v" USING btree ("version_created_at");
  CREATE INDEX "_publications_v_created_at_idx" ON "_publications_v" USING btree ("created_at");
  CREATE INDEX "_publications_v_updated_at_idx" ON "_publications_v" USING btree ("updated_at");
`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "_corpus_entries_v_version_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_corpus_entries_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_ideas_v_version_tags" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_ideas_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_ideas_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_outlines_v_version_beats" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_outlines_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_outlines_v_rels" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_drafts_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_cuts_v_version_media" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_cuts_v" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "_publications_v" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "_corpus_entries_v_version_tags" CASCADE;
  DROP TABLE "_corpus_entries_v" CASCADE;
  DROP TABLE "_ideas_v_version_tags" CASCADE;
  DROP TABLE "_ideas_v" CASCADE;
  DROP TABLE "_ideas_v_rels" CASCADE;
  DROP TABLE "_outlines_v_version_beats" CASCADE;
  DROP TABLE "_outlines_v" CASCADE;
  DROP TABLE "_outlines_v_rels" CASCADE;
  DROP TABLE "_drafts_v" CASCADE;
  DROP TABLE "_cuts_v_version_media" CASCADE;
  DROP TABLE "_cuts_v" CASCADE;
  DROP TABLE "_publications_v" CASCADE;
  DROP TYPE "public"."enum__corpus_entries_v_version_origin";
  DROP TYPE "public"."enum__ideas_v_version_idea_status";
  DROP TYPE "public"."enum__outlines_v_version_outline_status";
  DROP TYPE "public"."enum__drafts_v_version_draft_status";
  DROP TYPE "public"."enum__drafts_v_version_ai_origin";
  DROP TYPE "public"."enum__cuts_v_version_media_kind";
  DROP TYPE "public"."enum__cuts_v_version_cut_status";
  DROP TYPE "public"."enum__publications_v_version_pub_status";
`)
}

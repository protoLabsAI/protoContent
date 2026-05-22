import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_users_role" AS ENUM('operator', 'jon', 'cindi', 'ava', 'observer');
  CREATE TYPE "public"."enum_voice_principles_kind" AS ENUM('voice', 'north-star');
  CREATE TYPE "public"."enum_voice_principles_status" AS ENUM('draft', 'stable', 'locked');
  CREATE TYPE "public"."enum_lexicon_entries_rule" AS ENUM('use', 'avoid');
  CREATE TYPE "public"."enum_lexicon_entries_status" AS ENUM('draft', 'stable', 'locked');
  CREATE TYPE "public"."enum_style_rules_kind" AS ENUM('mechanics', 'pattern-ban');
  CREATE TYPE "public"."enum_style_rules_status" AS ENUM('draft', 'stable', 'locked');
  CREATE TYPE "public"."enum_surface_templates_status" AS ENUM('draft', 'stable', 'locked');
  CREATE TYPE "public"."enum_surface_templates_postiz_platform_type" AS ENUM('', 'x', 'linkedin', 'discord', 'reddit', 'youtube', 'threads', 'bluesky', 'instagram', 'mastodon');
  CREATE TYPE "public"."enum_corpus_entries_origin" AS ENUM('human-written', 'ai-draft', 'ai-draft-human-edited', 'published');
  CREATE TYPE "public"."enum_ideas_idea_status" AS ENUM('raw', 'refined', 'promoted', 'killed');
  CREATE TYPE "public"."enum_outlines_outline_status" AS ENUM('draft', 'locked', 'killed');
  CREATE TYPE "public"."enum_drafts_draft_status" AS ENUM('draft', 'reviewed', 'locked');
  CREATE TYPE "public"."enum_drafts_ai_origin" AS ENUM('human-written', 'ai-draft', 'ai-draft-human-edited');
  CREATE TYPE "public"."enum_cuts_media_kind" AS ENUM('image', 'video', 'link');
  CREATE TYPE "public"."enum_cuts_cut_status" AS ENUM('drafted', 'approved', 'scheduled', 'published');
  CREATE TYPE "public"."enum_publications_pub_status" AS ENUM('scheduled', 'published', 'missed', 'cancelled');
  CREATE TABLE "users_sessions" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"created_at" timestamp(3) with time zone,
  	"expires_at" timestamp(3) with time zone NOT NULL
  );
  
  CREATE TABLE "users" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"role" "enum_users_role" DEFAULT 'operator' NOT NULL,
  	"description" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"enable_a_p_i_key" boolean,
  	"api_key" varchar,
  	"api_key_index" varchar,
  	"email" varchar NOT NULL,
  	"reset_password_token" varchar,
  	"reset_password_expiration" timestamp(3) with time zone,
  	"salt" varchar,
  	"hash" varchar,
  	"login_attempts" numeric DEFAULT 0,
  	"lock_until" timestamp(3) with time zone
  );
  
  CREATE TABLE "voice_principles_applies_to" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"surface_id" varchar
  );
  
  CREATE TABLE "voice_principles" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"id_code" varchar NOT NULL,
  	"slug" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"kind" "enum_voice_principles_kind" DEFAULT 'voice' NOT NULL,
  	"body" varchar NOT NULL,
  	"status" "enum_voice_principles_status" DEFAULT 'locked',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "lexicon_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"rule" "enum_lexicon_entries_rule" NOT NULL,
  	"term" varchar NOT NULL,
  	"replacement" varchar,
  	"rationale" varchar,
  	"category" varchar,
  	"status" "enum_lexicon_entries_status" DEFAULT 'locked',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "style_rules" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"id_code" varchar NOT NULL,
  	"title" varchar NOT NULL,
  	"kind" "enum_style_rules_kind" NOT NULL,
  	"rule" varchar NOT NULL,
  	"example" varchar,
  	"status" "enum_style_rules_status" DEFAULT 'locked',
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "surface_templates_rules" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"rule" varchar NOT NULL
  );
  
  CREATE TABLE "surface_templates_examples_on_voice" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL
  );
  
  CREATE TABLE "surface_templates_examples_off_voice" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"text" varchar NOT NULL,
  	"diagnosis" varchar NOT NULL
  );
  
  CREATE TABLE "surface_templates" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"surface_id" varchar NOT NULL,
  	"name" varchar NOT NULL,
  	"channel" varchar NOT NULL,
  	"role" varchar NOT NULL,
  	"tone_register" varchar,
  	"length" varchar,
  	"skeleton" varchar,
  	"status" "enum_surface_templates_status" DEFAULT 'locked',
  	"postiz_integration_id" varchar,
  	"postiz_platform_type" "enum_surface_templates_postiz_platform_type",
  	"postiz_settings_extra" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "corpus_entries_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tag" varchar
  );
  
  CREATE TABLE "corpus_entries" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"id_code" varchar NOT NULL,
  	"origin" "enum_corpus_entries_origin" NOT NULL,
  	"surface" varchar,
  	"prompt" varchar,
  	"output" varchar NOT NULL,
  	"previous_output" varchar,
  	"outline" varchar,
  	"style" varchar DEFAULT 'protoLabs.studio',
  	"target_length_tokens" numeric,
  	"em_dash_allowed" boolean,
  	"model" varchar,
  	"voice_spec_revision" varchar,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "ideas_tags" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"tag" varchar
  );
  
  CREATE TABLE "ideas" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"idea_status" "enum_ideas_idea_status" DEFAULT 'raw' NOT NULL,
  	"source" varchar,
  	"summary" varchar,
  	"raw_notes" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "ideas_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"surface_templates_id" integer
  );
  
  CREATE TABLE "outlines_beats" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"notes" varchar
  );
  
  CREATE TABLE "outlines" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"outline_status" "enum_outlines_outline_status" DEFAULT 'draft' NOT NULL,
  	"idea_id" integer,
  	"thesis" varchar NOT NULL,
  	"opening_move" varchar NOT NULL,
  	"closing_turn" varchar NOT NULL,
  	"primary_surface_id" integer NOT NULL,
  	"target_length" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "outlines_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"surface_templates_id" integer
  );
  
  CREATE TABLE "drafts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"draft_status" "enum_drafts_draft_status" DEFAULT 'draft' NOT NULL,
  	"outline_id" integer,
  	"body" jsonb NOT NULL,
  	"voice_spec_revision" varchar,
  	"model_used" varchar,
  	"ai_origin" "enum_drafts_ai_origin" DEFAULT 'human-written',
  	"ai_previous_output" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "cuts_media" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"kind" "enum_cuts_media_kind" NOT NULL,
  	"url" varchar NOT NULL,
  	"alt" varchar
  );
  
  CREATE TABLE "cuts" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"cut_status" "enum_cuts_cut_status" DEFAULT 'drafted' NOT NULL,
  	"draft_id" integer NOT NULL,
  	"surface_id" integer NOT NULL,
  	"content" varchar NOT NULL,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "publications" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"pub_status" "enum_publications_pub_status" DEFAULT 'scheduled' NOT NULL,
  	"cut_id" integer NOT NULL,
  	"channel" varchar NOT NULL,
  	"slug" varchar,
  	"excerpt" varchar,
  	"body" jsonb,
  	"scheduled_date" timestamp(3) with time zone NOT NULL,
  	"published_date" timestamp(3) with time zone,
  	"is_backdated" boolean DEFAULT false,
  	"original_written_date" timestamp(3) with time zone,
  	"external_id" varchar,
  	"external_url" varchar,
  	"engagement" jsonb,
  	"notes" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_kv" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar NOT NULL,
  	"data" jsonb NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"global_slug" varchar,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_locked_documents_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer,
  	"voice_principles_id" integer,
  	"lexicon_entries_id" integer,
  	"style_rules_id" integer,
  	"surface_templates_id" integer,
  	"corpus_entries_id" integer,
  	"ideas_id" integer,
  	"outlines_id" integer,
  	"drafts_id" integer,
  	"cuts_id" integer,
  	"publications_id" integer
  );
  
  CREATE TABLE "payload_preferences" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"key" varchar,
  	"value" jsonb,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  CREATE TABLE "payload_preferences_rels" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"order" integer,
  	"parent_id" integer NOT NULL,
  	"path" varchar NOT NULL,
  	"users_id" integer
  );
  
  CREATE TABLE "payload_migrations" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"name" varchar,
  	"batch" numeric,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "users_sessions" ADD CONSTRAINT "users_sessions_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "voice_principles_applies_to" ADD CONSTRAINT "voice_principles_applies_to_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."voice_principles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "surface_templates_rules" ADD CONSTRAINT "surface_templates_rules_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."surface_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "surface_templates_examples_on_voice" ADD CONSTRAINT "surface_templates_examples_on_voice_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."surface_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "surface_templates_examples_off_voice" ADD CONSTRAINT "surface_templates_examples_off_voice_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."surface_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "corpus_entries_tags" ADD CONSTRAINT "corpus_entries_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."corpus_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ideas_tags" ADD CONSTRAINT "ideas_tags_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ideas_rels" ADD CONSTRAINT "ideas_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "ideas_rels" ADD CONSTRAINT "ideas_rels_surface_templates_fk" FOREIGN KEY ("surface_templates_id") REFERENCES "public"."surface_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "outlines_beats" ADD CONSTRAINT "outlines_beats_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."outlines"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "outlines" ADD CONSTRAINT "outlines_idea_id_ideas_id_fk" FOREIGN KEY ("idea_id") REFERENCES "public"."ideas"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "outlines" ADD CONSTRAINT "outlines_primary_surface_id_surface_templates_id_fk" FOREIGN KEY ("primary_surface_id") REFERENCES "public"."surface_templates"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "outlines_rels" ADD CONSTRAINT "outlines_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."outlines"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "outlines_rels" ADD CONSTRAINT "outlines_rels_surface_templates_fk" FOREIGN KEY ("surface_templates_id") REFERENCES "public"."surface_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "drafts" ADD CONSTRAINT "drafts_outline_id_outlines_id_fk" FOREIGN KEY ("outline_id") REFERENCES "public"."outlines"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cuts_media" ADD CONSTRAINT "cuts_media_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."cuts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "cuts" ADD CONSTRAINT "cuts_draft_id_drafts_id_fk" FOREIGN KEY ("draft_id") REFERENCES "public"."drafts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "cuts" ADD CONSTRAINT "cuts_surface_id_surface_templates_id_fk" FOREIGN KEY ("surface_id") REFERENCES "public"."surface_templates"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "publications" ADD CONSTRAINT "publications_cut_id_cuts_id_fk" FOREIGN KEY ("cut_id") REFERENCES "public"."cuts"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_locked_documents"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_voice_principles_fk" FOREIGN KEY ("voice_principles_id") REFERENCES "public"."voice_principles"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_lexicon_entries_fk" FOREIGN KEY ("lexicon_entries_id") REFERENCES "public"."lexicon_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_style_rules_fk" FOREIGN KEY ("style_rules_id") REFERENCES "public"."style_rules"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_surface_templates_fk" FOREIGN KEY ("surface_templates_id") REFERENCES "public"."surface_templates"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_corpus_entries_fk" FOREIGN KEY ("corpus_entries_id") REFERENCES "public"."corpus_entries"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_ideas_fk" FOREIGN KEY ("ideas_id") REFERENCES "public"."ideas"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_outlines_fk" FOREIGN KEY ("outlines_id") REFERENCES "public"."outlines"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_drafts_fk" FOREIGN KEY ("drafts_id") REFERENCES "public"."drafts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_cuts_fk" FOREIGN KEY ("cuts_id") REFERENCES "public"."cuts"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_publications_fk" FOREIGN KEY ("publications_id") REFERENCES "public"."publications"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."payload_preferences"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "payload_preferences_rels" ADD CONSTRAINT "payload_preferences_rels_users_fk" FOREIGN KEY ("users_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "users_sessions_order_idx" ON "users_sessions" USING btree ("_order");
  CREATE INDEX "users_sessions_parent_id_idx" ON "users_sessions" USING btree ("_parent_id");
  CREATE INDEX "users_updated_at_idx" ON "users" USING btree ("updated_at");
  CREATE INDEX "users_created_at_idx" ON "users" USING btree ("created_at");
  CREATE UNIQUE INDEX "users_email_idx" ON "users" USING btree ("email");
  CREATE INDEX "voice_principles_applies_to_order_idx" ON "voice_principles_applies_to" USING btree ("_order");
  CREATE INDEX "voice_principles_applies_to_parent_id_idx" ON "voice_principles_applies_to" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "voice_principles_id_code_idx" ON "voice_principles" USING btree ("id_code");
  CREATE UNIQUE INDEX "voice_principles_slug_idx" ON "voice_principles" USING btree ("slug");
  CREATE INDEX "voice_principles_updated_at_idx" ON "voice_principles" USING btree ("updated_at");
  CREATE INDEX "voice_principles_created_at_idx" ON "voice_principles" USING btree ("created_at");
  CREATE INDEX "lexicon_entries_updated_at_idx" ON "lexicon_entries" USING btree ("updated_at");
  CREATE INDEX "lexicon_entries_created_at_idx" ON "lexicon_entries" USING btree ("created_at");
  CREATE UNIQUE INDEX "style_rules_id_code_idx" ON "style_rules" USING btree ("id_code");
  CREATE INDEX "style_rules_updated_at_idx" ON "style_rules" USING btree ("updated_at");
  CREATE INDEX "style_rules_created_at_idx" ON "style_rules" USING btree ("created_at");
  CREATE INDEX "surface_templates_rules_order_idx" ON "surface_templates_rules" USING btree ("_order");
  CREATE INDEX "surface_templates_rules_parent_id_idx" ON "surface_templates_rules" USING btree ("_parent_id");
  CREATE INDEX "surface_templates_examples_on_voice_order_idx" ON "surface_templates_examples_on_voice" USING btree ("_order");
  CREATE INDEX "surface_templates_examples_on_voice_parent_id_idx" ON "surface_templates_examples_on_voice" USING btree ("_parent_id");
  CREATE INDEX "surface_templates_examples_off_voice_order_idx" ON "surface_templates_examples_off_voice" USING btree ("_order");
  CREATE INDEX "surface_templates_examples_off_voice_parent_id_idx" ON "surface_templates_examples_off_voice" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "surface_templates_surface_id_idx" ON "surface_templates" USING btree ("surface_id");
  CREATE INDEX "surface_templates_updated_at_idx" ON "surface_templates" USING btree ("updated_at");
  CREATE INDEX "surface_templates_created_at_idx" ON "surface_templates" USING btree ("created_at");
  CREATE INDEX "corpus_entries_tags_order_idx" ON "corpus_entries_tags" USING btree ("_order");
  CREATE INDEX "corpus_entries_tags_parent_id_idx" ON "corpus_entries_tags" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "corpus_entries_id_code_idx" ON "corpus_entries" USING btree ("id_code");
  CREATE INDEX "corpus_entries_updated_at_idx" ON "corpus_entries" USING btree ("updated_at");
  CREATE INDEX "corpus_entries_created_at_idx" ON "corpus_entries" USING btree ("created_at");
  CREATE INDEX "ideas_tags_order_idx" ON "ideas_tags" USING btree ("_order");
  CREATE INDEX "ideas_tags_parent_id_idx" ON "ideas_tags" USING btree ("_parent_id");
  CREATE INDEX "ideas_updated_at_idx" ON "ideas" USING btree ("updated_at");
  CREATE INDEX "ideas_created_at_idx" ON "ideas" USING btree ("created_at");
  CREATE INDEX "ideas_rels_order_idx" ON "ideas_rels" USING btree ("order");
  CREATE INDEX "ideas_rels_parent_idx" ON "ideas_rels" USING btree ("parent_id");
  CREATE INDEX "ideas_rels_path_idx" ON "ideas_rels" USING btree ("path");
  CREATE INDEX "ideas_rels_surface_templates_id_idx" ON "ideas_rels" USING btree ("surface_templates_id");
  CREATE INDEX "outlines_beats_order_idx" ON "outlines_beats" USING btree ("_order");
  CREATE INDEX "outlines_beats_parent_id_idx" ON "outlines_beats" USING btree ("_parent_id");
  CREATE INDEX "outlines_idea_idx" ON "outlines" USING btree ("idea_id");
  CREATE INDEX "outlines_primary_surface_idx" ON "outlines" USING btree ("primary_surface_id");
  CREATE INDEX "outlines_updated_at_idx" ON "outlines" USING btree ("updated_at");
  CREATE INDEX "outlines_created_at_idx" ON "outlines" USING btree ("created_at");
  CREATE INDEX "outlines_rels_order_idx" ON "outlines_rels" USING btree ("order");
  CREATE INDEX "outlines_rels_parent_idx" ON "outlines_rels" USING btree ("parent_id");
  CREATE INDEX "outlines_rels_path_idx" ON "outlines_rels" USING btree ("path");
  CREATE INDEX "outlines_rels_surface_templates_id_idx" ON "outlines_rels" USING btree ("surface_templates_id");
  CREATE INDEX "drafts_outline_idx" ON "drafts" USING btree ("outline_id");
  CREATE INDEX "drafts_updated_at_idx" ON "drafts" USING btree ("updated_at");
  CREATE INDEX "drafts_created_at_idx" ON "drafts" USING btree ("created_at");
  CREATE INDEX "cuts_media_order_idx" ON "cuts_media" USING btree ("_order");
  CREATE INDEX "cuts_media_parent_id_idx" ON "cuts_media" USING btree ("_parent_id");
  CREATE INDEX "cuts_draft_idx" ON "cuts" USING btree ("draft_id");
  CREATE INDEX "cuts_surface_idx" ON "cuts" USING btree ("surface_id");
  CREATE INDEX "cuts_updated_at_idx" ON "cuts" USING btree ("updated_at");
  CREATE INDEX "cuts_created_at_idx" ON "cuts" USING btree ("created_at");
  CREATE INDEX "publications_cut_idx" ON "publications" USING btree ("cut_id");
  CREATE UNIQUE INDEX "publications_slug_idx" ON "publications" USING btree ("slug");
  CREATE INDEX "publications_updated_at_idx" ON "publications" USING btree ("updated_at");
  CREATE INDEX "publications_created_at_idx" ON "publications" USING btree ("created_at");
  CREATE UNIQUE INDEX "payload_kv_key_idx" ON "payload_kv" USING btree ("key");
  CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_locked_documents" USING btree ("global_slug");
  CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_locked_documents" USING btree ("updated_at");
  CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_locked_documents" USING btree ("created_at");
  CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_locked_documents_rels" USING btree ("order");
  CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_locked_documents_rels" USING btree ("parent_id");
  CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_locked_documents_rels" USING btree ("path");
  CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_locked_documents_rels" USING btree ("users_id");
  CREATE INDEX "payload_locked_documents_rels_voice_principles_id_idx" ON "payload_locked_documents_rels" USING btree ("voice_principles_id");
  CREATE INDEX "payload_locked_documents_rels_lexicon_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("lexicon_entries_id");
  CREATE INDEX "payload_locked_documents_rels_style_rules_id_idx" ON "payload_locked_documents_rels" USING btree ("style_rules_id");
  CREATE INDEX "payload_locked_documents_rels_surface_templates_id_idx" ON "payload_locked_documents_rels" USING btree ("surface_templates_id");
  CREATE INDEX "payload_locked_documents_rels_corpus_entries_id_idx" ON "payload_locked_documents_rels" USING btree ("corpus_entries_id");
  CREATE INDEX "payload_locked_documents_rels_ideas_id_idx" ON "payload_locked_documents_rels" USING btree ("ideas_id");
  CREATE INDEX "payload_locked_documents_rels_outlines_id_idx" ON "payload_locked_documents_rels" USING btree ("outlines_id");
  CREATE INDEX "payload_locked_documents_rels_drafts_id_idx" ON "payload_locked_documents_rels" USING btree ("drafts_id");
  CREATE INDEX "payload_locked_documents_rels_cuts_id_idx" ON "payload_locked_documents_rels" USING btree ("cuts_id");
  CREATE INDEX "payload_locked_documents_rels_publications_id_idx" ON "payload_locked_documents_rels" USING btree ("publications_id");
  CREATE INDEX "payload_preferences_key_idx" ON "payload_preferences" USING btree ("key");
  CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_preferences" USING btree ("updated_at");
  CREATE INDEX "payload_preferences_created_at_idx" ON "payload_preferences" USING btree ("created_at");
  CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_preferences_rels" USING btree ("order");
  CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_preferences_rels" USING btree ("parent_id");
  CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_preferences_rels" USING btree ("path");
  CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_preferences_rels" USING btree ("users_id");
  CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_migrations" USING btree ("updated_at");
  CREATE INDEX "payload_migrations_created_at_idx" ON "payload_migrations" USING btree ("created_at");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "users_sessions" CASCADE;
  DROP TABLE "users" CASCADE;
  DROP TABLE "voice_principles_applies_to" CASCADE;
  DROP TABLE "voice_principles" CASCADE;
  DROP TABLE "lexicon_entries" CASCADE;
  DROP TABLE "style_rules" CASCADE;
  DROP TABLE "surface_templates_rules" CASCADE;
  DROP TABLE "surface_templates_examples_on_voice" CASCADE;
  DROP TABLE "surface_templates_examples_off_voice" CASCADE;
  DROP TABLE "surface_templates" CASCADE;
  DROP TABLE "corpus_entries_tags" CASCADE;
  DROP TABLE "corpus_entries" CASCADE;
  DROP TABLE "ideas_tags" CASCADE;
  DROP TABLE "ideas" CASCADE;
  DROP TABLE "ideas_rels" CASCADE;
  DROP TABLE "outlines_beats" CASCADE;
  DROP TABLE "outlines" CASCADE;
  DROP TABLE "outlines_rels" CASCADE;
  DROP TABLE "drafts" CASCADE;
  DROP TABLE "cuts_media" CASCADE;
  DROP TABLE "cuts" CASCADE;
  DROP TABLE "publications" CASCADE;
  DROP TABLE "payload_kv" CASCADE;
  DROP TABLE "payload_locked_documents" CASCADE;
  DROP TABLE "payload_locked_documents_rels" CASCADE;
  DROP TABLE "payload_preferences" CASCADE;
  DROP TABLE "payload_preferences_rels" CASCADE;
  DROP TABLE "payload_migrations" CASCADE;
  DROP TYPE "public"."enum_users_role";
  DROP TYPE "public"."enum_voice_principles_kind";
  DROP TYPE "public"."enum_voice_principles_status";
  DROP TYPE "public"."enum_lexicon_entries_rule";
  DROP TYPE "public"."enum_lexicon_entries_status";
  DROP TYPE "public"."enum_style_rules_kind";
  DROP TYPE "public"."enum_style_rules_status";
  DROP TYPE "public"."enum_surface_templates_status";
  DROP TYPE "public"."enum_surface_templates_postiz_platform_type";
  DROP TYPE "public"."enum_corpus_entries_origin";
  DROP TYPE "public"."enum_ideas_idea_status";
  DROP TYPE "public"."enum_outlines_outline_status";
  DROP TYPE "public"."enum_drafts_draft_status";
  DROP TYPE "public"."enum_drafts_ai_origin";
  DROP TYPE "public"."enum_cuts_media_kind";
  DROP TYPE "public"."enum_cuts_cut_status";
  DROP TYPE "public"."enum_publications_pub_status";`)
}

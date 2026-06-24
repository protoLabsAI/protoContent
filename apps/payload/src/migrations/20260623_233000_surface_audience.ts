import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the `audience` select column to surface_templates (v5 two-register
// split: free-practitioner | paid-learner). The collection field landed with
// the v5 voice lock but shipped without this migration — prod runs with
// `push: false`, so once the new image deployed every surface_templates query
// 500'd on the missing column (the MCP voice tools + per-surface /voice/context
// were down). Mirrors the existing enum-column pattern (see the status enum in
// the initial migration). Idempotent (guarded CREATE TYPE + ADD COLUMN IF NOT
// EXISTS) across the local→prod seed/migrate split.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   DO $$ BEGIN
     CREATE TYPE "public"."enum_surface_templates_audience" AS ENUM('free-practitioner', 'paid-learner');
   EXCEPTION WHEN duplicate_object THEN null;
   END $$;

   ALTER TABLE "surface_templates" ADD COLUMN IF NOT EXISTS "audience" "enum_surface_templates_audience" DEFAULT 'free-practitioner';
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "surface_templates" DROP COLUMN IF EXISTS "audience";
   DROP TYPE IF EXISTS "public"."enum_surface_templates_audience";
  `)
}

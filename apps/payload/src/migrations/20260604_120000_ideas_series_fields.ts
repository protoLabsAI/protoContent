import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds `series_slug` + `series_part` to `ideas` — lightweight series grouping so
// the parts of a multi-part blog series (e.g. the agentic-history series) hang
// together across the pipeline. Both nullable: standalone ideas have neither.
// IF NOT EXISTS keeps it idempotent across the local→prod migrate/seed split.
// See docs/explanation/agentic-history-series.md.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ideas" ADD COLUMN IF NOT EXISTS "series_slug" varchar;
   ALTER TABLE "ideas" ADD COLUMN IF NOT EXISTS "series_part" numeric;
   CREATE INDEX IF NOT EXISTS "ideas_series_slug_idx" ON "ideas" USING btree ("series_slug");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX IF EXISTS "ideas_series_slug_idx";
   ALTER TABLE "ideas" DROP COLUMN IF EXISTS "series_part";
   ALTER TABLE "ideas" DROP COLUMN IF EXISTS "series_slug";
  `)
}

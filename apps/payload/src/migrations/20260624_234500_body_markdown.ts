import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds a Markdown source column to Publications + Tutorials (and their version
// tables) so content renders through the DS Markdown renderer (code
// highlighting, copy) instead of the Lexical RichText fallback. Purely
// additive; written by hand (snapshot drift, ADR 0007 / bead studio-3g9).

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "publications" ADD COLUMN "body_markdown" varchar;
  ALTER TABLE "_publications_v" ADD COLUMN "version_body_markdown" varchar;
  ALTER TABLE "tutorials" ADD COLUMN "body_markdown" varchar;
  ALTER TABLE "_tutorials_v" ADD COLUMN "version_body_markdown" varchar;
`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "publications" DROP COLUMN "body_markdown";
  ALTER TABLE "_publications_v" DROP COLUMN "version_body_markdown";
  ALTER TABLE "tutorials" DROP COLUMN "body_markdown";
  ALTER TABLE "_tutorials_v" DROP COLUMN "version_body_markdown";
`)
}

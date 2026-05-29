import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the `intake_key` dedup column + index to `ideas` (protoContent#12 /
// PR #15). The field was added to the collection config without a migration;
// this is the missing migration so fresh/migrate-on-boot deploys get the
// column. Nullable — existing rows and manually-created ideas have no key.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ideas" ADD COLUMN "intake_key" varchar;
   CREATE INDEX "ideas_intake_key_idx" ON "ideas" USING btree ("intake_key");
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP INDEX "ideas_intake_key_idx";
   ALTER TABLE "ideas" DROP COLUMN "intake_key";
  `)
}

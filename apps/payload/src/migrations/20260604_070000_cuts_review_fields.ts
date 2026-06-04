import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the per-surface cut_review result columns to `cuts` (the back-half
// review edge). The afterChange cutReviewHook writes these — advisory, against
// the cut's own surface register; it never advances the cut (approve is human).
// All nullable; the hook no-ops until jon advertises the cut_review skill.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cuts" ADD COLUMN "review_verdict" varchar;
   ALTER TABLE "cuts" ADD COLUMN "review_summary" varchar;
   ALTER TABLE "cuts" ADD COLUMN "review_findings" jsonb;
   ALTER TABLE "cuts" ADD COLUMN "reviewed_at" timestamp(3) with time zone;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "cuts" DROP COLUMN "reviewed_at";
   ALTER TABLE "cuts" DROP COLUMN "review_findings";
   ALTER TABLE "cuts" DROP COLUMN "review_summary";
   ALTER TABLE "cuts" DROP COLUMN "review_verdict";
  `)
}

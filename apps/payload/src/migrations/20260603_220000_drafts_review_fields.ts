import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the fleet content-review result columns to `drafts` (protoContent#81 /
// jon#4 / bead studio-354). The afterChange `content_review` hook writes these
// — advisory, written by the fleet reviewer. All nullable: existing drafts have
// no review yet, and the hook no-ops until jon advertises the skill.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "drafts" ADD COLUMN "review_verdict" varchar;
   ALTER TABLE "drafts" ADD COLUMN "review_summary" varchar;
   ALTER TABLE "drafts" ADD COLUMN "review_findings" jsonb;
   ALTER TABLE "drafts" ADD COLUMN "reviewed_at" timestamp(3) with time zone;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "drafts" DROP COLUMN "reviewed_at";
   ALTER TABLE "drafts" DROP COLUMN "review_findings";
   ALTER TABLE "drafts" DROP COLUMN "review_summary";
   ALTER TABLE "drafts" DROP COLUMN "review_verdict";
  `)
}

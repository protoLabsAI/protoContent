import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds the idea_refine result columns to `ideas` (the front edge of the
// agent-native pipeline). The afterChange ideaRefineHook writes these —
// advisory; a `refine` recommendation advances raw → refined. All nullable:
// existing ideas have no refinement, and the hook no-ops until jon advertises
// the idea_refine skill.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ideas" ADD COLUMN "refine_recommendation" varchar;
   ALTER TABLE "ideas" ADD COLUMN "refine_summary" varchar;
   ALTER TABLE "ideas" ADD COLUMN "refine_findings" jsonb;
   ALTER TABLE "ideas" ADD COLUMN "refined_at" timestamp(3) with time zone;
  `)
}

export async function down({ db }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "ideas" DROP COLUMN "refined_at";
   ALTER TABLE "ideas" DROP COLUMN "refine_findings";
   ALTER TABLE "ideas" DROP COLUMN "refine_summary";
   ALTER TABLE "ideas" DROP COLUMN "refine_recommendation";
  `)
}

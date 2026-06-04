import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds `accepted` to the idea_status enum, between `refined` and `promoted`.
// New meaning of the pipeline's front: raw/refined sparks live in the cockpit
// *inbox*; a human "promotes to workspace" → `accepted` (in a workspace, but
// the outline is still gated — accepted → promoted fires outline_gen as before).
// So `accepted` is the "in a workspace, pre-outline" state. No hook fires on it.
//
// ADD VALUE runs fine inside Payload's migration transaction on PG12+ because we
// don't use the new value in the same transaction. IF NOT EXISTS makes it
// idempotent across the local→prod seed/migrate split.

export async function up({ db }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_ideas_idea_status" ADD VALUE IF NOT EXISTS 'accepted' BEFORE 'promoted';
  `)
}

export async function down(_args: MigrateDownArgs): Promise<void> {
  // Postgres has no DROP VALUE for enums; reverting would mean recreating the
  // type and rewriting every dependent column. Not worth it for an additive
  // value — leaving it in place is harmless (no row is required to use it).
}

import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

// Adds model_cards.node — which physical inference node serves a variant
// ('ava' = A6000/llama.cpp, 'protolab' = Blackwell/vLLM). Required field; the
// /lab board groups + the quality-vs-VRAM chart distinguishes by node (#368,
// two-node infra). Added NOT NULL with a transient DEFAULT so it's safe whether
// or not the model_cards table already holds seeded rows, then the default is
// dropped to match the pushed schema (no column default — the seed always
// supplies node). Additive; touches nothing else.

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
  CREATE TYPE "public"."enum_model_cards_node" AS ENUM('ava', 'protolab');
  ALTER TABLE "model_cards" ADD COLUMN "node" "enum_model_cards_node" NOT NULL DEFAULT 'protolab';
  ALTER TABLE "model_cards" ALTER COLUMN "node" DROP DEFAULT;
`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
  ALTER TABLE "model_cards" DROP COLUMN "node";
  DROP TYPE "public"."enum_model_cards_node";
`)
}

/**
 * Payload config — the studio's marketing hub + content pipeline.
 *
 * The collections defined here mirror the JSON Schemas in `schemas/`. The
 * brand voice is no longer a Python server; it's Payload collections backed
 * by hooks. Content (ideas → outlines → drafts → cuts → publications) lives
 * here as a pipeline of related collections.
 *
 * See docs/decisions/0001-payload-cms-and-ts-consolidation.md for the
 * architectural decision.
 */

import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { buildConfig } from "payload";

import { Users } from "./collections/Users";
import { VoicePrinciples } from "./collections/VoicePrinciples";
import { LexiconEntries } from "./collections/LexiconEntries";
import { StyleRules } from "./collections/StyleRules";
import { SurfaceTemplates } from "./collections/SurfaceTemplates";
import { CorpusEntries } from "./collections/CorpusEntries";
import { Ideas } from "./collections/Ideas";
import { Outlines } from "./collections/Outlines";
import { Drafts } from "./collections/Drafts";
import { Cuts } from "./collections/Cuts";
import { Publications } from "./collections/Publications";
import { voiceEndpoints } from "./endpoints/voice";
import { aiEndpoints } from "./endpoints/ai";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET ?? "",
  admin: {
    user: "users",
    meta: {
      titleSuffix: "— protoLabs.studio",
    },
  },
  editor: lexicalEditor(),
  db: sqliteAdapter({
    client: {
      url: process.env.DATABASE_URI ?? "file:./payload.db",
    },
  }),
  collections: [
    // Auth — studio operators.
    Users,
    // Voice — mirrors schemas/voice/
    VoicePrinciples,
    LexiconEntries,
    StyleRules,
    SurfaceTemplates,
    // Corpus — mirrors schemas/corpus/
    CorpusEntries,
    // Content pipeline — Idea → Outline → Draft → Cuts → Publication.
    Ideas,
    Outlines,
    Drafts,
    Cuts,
    Publications,
  ],
  endpoints: [
    // Voice composition — /api/voice/context, /api/voice/surfaces
    ...voiceEndpoints,
    // AI text ops — /api/ai/rewrite, /api/ai/generate, /api/ai/complete,
    // /api/ai/accept-draft
    ...aiEndpoints,
  ],
  typescript: {
    outputFile: path.resolve(__dirname, "payload-types.ts"),
  },
});

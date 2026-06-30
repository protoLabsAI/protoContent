/**
 * Payload config — the studio's marketing hub + content pipeline.
 *
 * Collections mirror the JSON Schemas in `schemas/`. Brand voice is now
 * Payload collections backed by hooks. Content (ideas → outlines → drafts
 * → cuts → publications) lives here as a pipeline of related collections.
 *
 * Database is chosen by env at boot:
 *   DATABASE_URI=postgres://…   → Postgres (prod, per ADR 0002 / 0003)
 *   DATABASE_URI=file:./…       → SQLite   (dev default)
 *
 * Object storage is chosen by env at boot:
 *   S3_ENDPOINT + S3_BUCKET set  → S3-compatible storage (MinIO in prod)
 *   not set                       → local filesystem (Payload default)
 *
 * See docs/decisions/0001-payload-cms-and-ts-consolidation.md and
 * docs/decisions/0003-deploy-v0-1-and-postiz-integration.md.
 */

import { postgresAdapter } from "@payloadcms/db-postgres";
import { sqliteAdapter } from "@payloadcms/db-sqlite";
import { lexicalEditor } from "@payloadcms/richtext-lexical";
import { s3Storage } from "@payloadcms/storage-s3";
import sharp from "sharp";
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
import { Tutorials } from "./collections/Tutorials";
import { ModelCards } from "./collections/ModelCards";
import { Suites } from "./collections/Suites";
import { BenchmarkResults } from "./collections/BenchmarkResults";
import { Experiments } from "./collections/Experiments";
import { Media } from "./collections/Media";
import { voiceEndpoints } from "./endpoints/voice";
import { aiEndpoints } from "./endpoints/ai";
import { healthEndpoints } from "./endpoints/health";
import { postizEndpoints } from "./endpoints/postiz";
import { contentIntakeEndpoints } from "./endpoints/contentIntake";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const databaseUri = process.env.DATABASE_URI ?? "file:./payload.db";
const isPostgres = databaseUri.startsWith("postgres://") || databaseUri.startsWith("postgresql://");

// PAYLOAD_DB_PUSH=true forces drizzle-kit push-style schema sync on boot.
// Useful for v0.1 / staging where migrations aren't yet checked in. Flip
// off in prod once migrations are wired and run out-of-band.
const pushSchema = process.env.PAYLOAD_DB_PUSH === "true";

const db = isPostgres
  ? postgresAdapter({
      pool: { connectionString: databaseUri },
      push: pushSchema,
    })
  : sqliteAdapter({
      client: { url: databaseUri },
      push: pushSchema,
    });

// NOTE: when this plugin is active it injects S3ClientUploadHandler into the
// admin importMap. The `generate:importmap` script forces S3_* env on so the
// handler is always baked in — otherwise a build without S3 env (e.g. CI's
// prebuild hook) regenerates importMap.js without it and /admin renders blank.
const useS3 = Boolean(process.env.S3_ENDPOINT && process.env.S3_BUCKET);

const plugins = useS3
  ? [
      s3Storage({
        // The Media collection stores files under media/ in the bucket.
        collections: { media: { prefix: "media" } },
        bucket: process.env.S3_BUCKET!,
        config: {
          endpoint: process.env.S3_ENDPOINT!,
          region: process.env.S3_REGION ?? "us-east-1",
          credentials: {
            accessKeyId: process.env.S3_ACCESS_KEY_ID ?? "",
            secretAccessKey: process.env.S3_SECRET_ACCESS_KEY ?? "",
          },
          // MinIO requires path-style addressing.
          forcePathStyle: process.env.S3_FORCE_PATH_STYLE === "true",
        },
      }),
    ]
  : [];

export default buildConfig({
  secret: process.env.PAYLOAD_SECRET ?? "",
  serverURL: process.env.PAYLOAD_PUBLIC_SERVER_URL,
  admin: {
    user: "users",
    meta: {
      titleSuffix: "— protoLabs.studio",
    },
  },
  editor: lexicalEditor(),
  // sharp powers image resizing — the Media collection's imageSizes + OG crop.
  sharp,
  db,
  plugins,
  // GraphQL stays access-controlled (unauth reads return 403) with introspection
  // off in prod. Cap query complexity so a deeply-nested query can't be used for
  // resource exhaustion — the one real residual from protopen #46 / F1.
  graphQL: {
    maxComplexity: 1000,
  },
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
    // Teaching surface — /learn tutorials (ADR 0008), separate from the blog.
    Tutorials,
    // Lab — public data surface for protoLab (issue #368). Mirrors schemas/lab/.
    ModelCards,
    Suites,
    BenchmarkResults,
    Experiments,
    // Uploads — hero cards + in-body graphics (→ MinIO/S3 via s3Storage).
    Media,
  ],
  endpoints: [
    // Voice composition — /api/voice/context, /api/voice/surfaces
    ...voiceEndpoints,
    // AI text ops — /api/ai/rewrite, /api/ai/generate, /api/ai/complete,
    // /api/ai/accept-draft
    ...aiEndpoints,
    // Operational — /api/health
    ...healthEndpoints,
    // Postiz integration — /api/postiz/reconcile, /api/postiz/integrations
    ...postizEndpoints,
    // Fleet → pipeline bridge — POST /api/content-intake (protoContent#12)
    ...contentIntakeEndpoints,
  ],
  typescript: {
    outputFile: path.resolve(__dirname, "payload-types.ts"),
  },
  // Staging escape hatch: PAYLOAD_DISABLE_CSRF=true wipes the CSRF allowlist
  // at boot, so cookies are accepted regardless of Origin / Sec-Fetch-Site.
  // Needed on plain-HTTP Tailscale staging because top-level browser GETs
  // (typed URL, new tab) don't send Origin and the auto-populated csrf
  // entry (serverURL) doesn't match. Leave unset in prod — cloudflared
  // HTTPS termination + matching serverURL makes csrf protection useful.
  onInit: async (payload) => {
    if (process.env.PAYLOAD_DISABLE_CSRF === "true") {
      payload.config.csrf = [];
      payload.logger.warn("PAYLOAD_DISABLE_CSRF=true — CSRF allowlist cleared (staging only).");
    }
  },
});

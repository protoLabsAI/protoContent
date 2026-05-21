# Your first on-brand draft

A guided 15-minute walkthrough. By the end, you'll have drafted a piece of content using the studio's voice context, edited it to taste, and banked the (AI, human) pair to the corpus.

If you're new to studio-brand, do this once before reading anything else. The mechanics make the rest of the docs make sense.

## You'll need

- Node 22+ and pnpm 9+.
- The repo cloned and `pnpm install` run from the root.
- An `OPENAI_API_KEY` for an OpenAI-compatible endpoint (we point at the LiteLLM gateway at `api.proto-labs.ai/v1` by default — any compatible key works).

## Step 1. Boot the stack

In the repo root:

```bash
cd apps/payload
cp .env.example .env.local
# edit .env.local: set PAYLOAD_SECRET to anything 32+ chars and OPENAI_API_KEY
pnpm seed     # populates voice collections from specs/voice/
pnpm dev      # admin at http://localhost:3000/admin
```

You should see something like:

```
✓ Ready in 819ms
```

Open `http://localhost:3000/admin` in a browser, create your first user.

## Step 2. Discover a surface

A *surface* is a content type with its own voice rules — Twitter post, blog opening, release notes, etc.

In the admin, click **Surface templates** in the sidebar. You should see 11 surfaces:

```
twitter-single · twitter-thread
youtube-intro · youtube-outro
blog-opening · release-notes · readme-hero
discord-announcement · reddit-comment · reddit-submission · linkedin
```

For this tutorial, we'll draft a **Twitter post** (`twitter-single`).

## Step 3. Pull the voice context

The voice context is a composed system prompt — the rules an LLM uses to write in protoLabs.studio's voice. Pull it via the API:

```bash
curl -s 'http://localhost:3000/api/voice/context?surface=twitter-single' | head -20
```

You'll see something like:

```
You are drafting copy for **protoLabs.studio** — a build studio for AI-agent
experiments, with open-source patterns as byproducts. Follow these voice rules
exactly...

## Voice principles
- **V1. Specific over abstract** — A number, a name, a repo link, a version...
- **V2. Verbs over adjectives** — ...

## North-star principles (non-negotiable)
- **P1. Show the work** — ...
- **P7. Patterns over products** — ...
```

That whole blob is what an AI uses as the **system prompt** when drafting on-brand content for that surface.

## Step 4. Draft via the AI rewrite endpoint

Take a starting piece of text — even something off-voice on purpose, so we can see the system fix it — and rewrite it on-voice:

```bash
curl -s -X POST http://localhost:3000/api/ai/rewrite \
  -H 'content-type: application/json' \
  -d '{
    "text": "We are SO EXCITED to announce that we just shipped some major improvements to protoMaker! Cant wait for you all to try it!",
    "instruction": "Make it on-voice for a single Twitter post.",
    "surface": "twitter-single"
  }'
```

You'll get back something like:

```json
{
  "output": "protoMaker now batches agent handoffs. Median feature-to-merge dropped from 14m to 9m on the reference repo.\ngithub.com/protoLabsAI/protoMaker",
  "model": "claude-sonnet-4-6",
  "surface": "twitter-single",
  "draft_id": "draft-a1b2c3d4-..."
}
```

The model rewrote your off-voice input into something compliant: specific number, no manufactured excitement, no banned words, link out.

**Save the `draft_id`** — you'll use it in the next step.

## Step 5. Edit and capture

In practice, you almost never paste the AI output verbatim. You edit. That's the most valuable training-data point: *the pair of (AI draft, human-final) tells the corpus how a human moves the bar.*

Edit the output to taste — maybe sharpen a phrase, swap a verb. Say your final version is:

> protoMaker now batches agent handoffs. Median feature-to-merge: 14m → 9m on the reference repo. Submodules in monorepos still fail on first init — fix in PR.
> github.com/protoLabsAI/protoMaker

Capture the pair to the corpus:

```bash
curl -s -X POST http://localhost:3000/api/ai/accept-draft \
  -H 'content-type: application/json' \
  -d '{
    "draft_id": "draft-a1b2c3d4-...",
    "final_content": "protoMaker now batches agent handoffs. Median feature-to-merge: 14m → 9m on the reference repo. Submodules in monorepos still fail on first init — fix in PR.\ngithub.com/protoLabsAI/protoMaker",
    "tags": ["release-note"]
  }'
```

Response:

```json
{
  "corpus_entry_id": "corpus-a1b2c3d4-...",
  "corpus_entry_collection_id": 1
}
```

The corpus entry now exists as `origin: ai-draft-human-edited` with `previous_output` set to the original AI draft. That's a preference pair — fine-tuning gold.

## Step 6. See it in the admin

Click **Corpus entries** in the admin sidebar. You should see your entry. Inspect the fields — `previous_output` (what the AI wrote), `output` (what you shipped), `surface`, `model`, `tags`.

Every on-brand piece of content you put through this loop becomes one more record. The aggregate is what eventually feeds a distribution fine-tune (see [explanation/voice-lineage.md](../explanation/voice-lineage.md) and [decisions/0001](../decisions/0001-payload-cms-and-ts-consolidation.md) for the why).

## What you just learned

- Voice context is data — you can fetch it, version it, and update it without re-pasting prompts.
- One surface = one set of rules. You don't try to be on-voice in the abstract; you're on-voice *for a specific thing*.
- AI draft → human edit is the most valuable shape of content production. Both halves are signal.

## Where to go next

- **To do tasks**: [How-to guides](../how-to/).
- **To understand the brand**: [reference/foundation.md](../reference/foundation.md) and [explanation/story.md](../explanation/story.md).
- **To use this from Claude Code instead of curl**: [how-to/use-the-mcp-tools.md](../how-to/use-the-mcp-tools.md).

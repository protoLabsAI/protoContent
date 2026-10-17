# Media schemas

The archive of **approved media** — the clips, GIFs, stills, cards and montages the operator approved in the brandLaunch agent's Campaign Studio gallery ([`protoLabsAI/campaign-plugin`](https://github.com/protoLabsAI/campaign-plugin)). Like the lab, this is a **data feed owned by another repo**: the plugin writes it, protoContent stores it. See [ADR 0009](../../docs/decisions/0009-media-archive-release-assets-and-catalog.md).

## Where things live

| What | Where | Why |
| --- | --- | --- |
| The files | GitHub **release assets** on this repo, one release per campaign: tag `media/<slug>` | Video doesn't belong in git history. Releases hold large binaries, are versioned with the repo, and share its (private) access. Never marked *latest*; not a software release (nothing in CI fires on a `media/*` tag). |
| The index | [`specs/media/catalog/<slug>.json`](../../specs/media/catalog/) | Committed, reviewable, diffable — the record of what was approved, when, and where its bytes are. |

## Schemas

| Schema | Concrete instances live at | Owner of writes |
| --- | --- | --- |
| [`catalog.schema.json`](catalog.schema.json) | `specs/media/catalog/<slug>.json` (one per campaign) | protoLabsAI/campaign-plugin (data only, via PR) |

## The catalog contract

- **One entry per approved asset**, upserted by `sha256` (the content identity — `id`, the asset's id in one agent's campaign database, isn't unique across agent instances). **Append/update only** — the plugin never removes an entry, even when the asset is later superseded locally.
- **`sha256` is the identity.** Release asset names are `<sha256[:12]>-<file name>`, so the same bytes are uploaded once; a collected copy of an asset in another campaign points at the original release asset (`release_tag` says which).
- **`url`** is the release asset's download URL. The repo is private, so it needs repo access (`gh release download media/<slug> -p <release_asset_name>` works).
- **Batched PRs.** `main` takes changes only through PRs, so the plugin keeps **one open PR per campaign** on branch `media-catalog/<slug>` and adds each new batch of approvals as a commit. Merge it whenever; the next approval after a merge opens a fresh one. A PR closed unmerged is regenerated in full on the next batch.

## Data flow

```
campaign-plugin (brandLaunch agent)
  operator approves an asset in the gallery
      │  upload file → release `media/<slug>` (release asset, content-addressed)
      │  commit entry → branch `media-catalog/<slug>` → one open PR
      ▼
specs/media/catalog/<slug>.json      committed index (merged by a human)
```

Nothing seeds this into Payload yet. A `media` collection reading these files is a natural follow-up, not part of this contract.

# specs/media — the approved-media archive

One catalog per campaign at `catalog/<slug>.json`, validating against [`schemas/media/catalog.schema.json`](../../schemas/media/catalog.schema.json). Written by the brandLaunch agent's Campaign Studio plugin through batched PRs (branch `media-catalog/<slug>`); the files themselves are release assets on the `media/<slug>` release. Don't hand-edit entries — they mirror the agent's campaign database (the plugin only ever adds or updates entries, so a hand edit to an entry it owns is overwritten on its next batch). See [`schemas/media/README.md`](../../schemas/media/README.md) and [ADR 0009](../../docs/decisions/0009-media-archive-release-assets-and-catalog.md).

## Finding and downloading a file

Look the asset up in its campaign's catalog by `id`, `title`, `file_name` or `sha256`. Then download it with the entry's own `release_tag` and `release_asset_name`. Don't rebuild the tag from the catalog's slug: an asset collected into another campaign still points at the release it was first uploaded to. The repo is private, so use a signed-in `gh`:

```bash
jq -r '.assets[] | select(.file_name == "og-1280x640.png")
       | [.release_tag, .release_asset_name, .sha256] | @tsv' specs/media/catalog/protoagent-showcase.json

gh release download media/protoagent-github-trending-launch-oct-13 \
  -R protoLabsAI/protoContent -p '9257882ac2ad-og-1280x640.png'

echo "<sha256 from the entry>  9257882ac2ad-og-1280x640.png" | shasum -a 256 -c   # sha256sum -c on Linux
```

Restoring is this manual download. Nothing writes an archived file back into the agent. Only approved media is here. For where everything else lives on the agent's disk and what survives losing that machine, see the plugin README's [Where your media lives](https://github.com/protoLabsAI/campaign-plugin#where-your-media-lives) and [Getting an archived asset back](https://github.com/protoLabsAI/campaign-plugin#getting-an-archived-asset-back).

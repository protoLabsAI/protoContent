# Recover content

Three layers protect content in the pipeline, from "undo a bad edit" to "the box died." Use the lightest one that gets your content back.

## 1. Restore a previous version (the common case)

Every content collection — Ideas, Outlines, Drafts, Cuts, Publications, CorpusEntries — keeps **version history** (`versions: { maxPerDoc: 100 }`). Every save snapshots the prior state.

In the admin (`/admin`):

1. Open the record (e.g. the Publication).
2. Open the **Versions** tab.
3. **View** a version to diff it against current; **Restore** to make it the live value.

That covers the everyday "I overwrote something / a re-seed clobbered it" — no DB access needed. History starts from the first save after versioning landed (2026-06-24); it isn't retroactive.

## 2. Restore from a nightly backup (the box is fine, the data isn't)

The studio Postgres is dumped nightly at 03:00 by `homelab-iac/scripts/backup-databases.sh` to `/mnt/backup/databases/<YYYYMMDD-HHMMSS>/studio-payload.sql.gz`, kept 30 days, mirrored to `/mnt/backup2` at 05:00. The script aborts if the backup drive isn't mounted and min-size-checks each dump.

On the studio host (ava):

```bash
# what's there
ls /mnt/backup/databases/*/studio-payload.sql.gz

# pull one value back: load a dump into a scratch DB, copy the row out
createdb -h studio-postgres payload_restore   # or: docker exec studio-postgres createdb -U postgres payload_restore
gunzip -c /mnt/backup/databases/20260623-030001/studio-payload.sql.gz \
  | docker exec -i studio-postgres psql -U postgres -d payload_restore
# then SELECT the field from payload_restore and UPDATE it back into `payload`
```

For a full rollback, restore the dump over `payload` — but take a fresh dump first (layer 3). Backups are nightly, so anything edited after 03:00 isn't in the latest dump. That's what version history (layer 1) is for.

## 3. Snapshot before something risky

Before a prod re-seed, a migration, or a bulk edit:

```bash
ssh josh@ava
TS=$(date +%Y%m%d-%H%M%S)
docker exec studio-postgres pg_dump -U postgres -Fc payload > ~/backups/studio/payload-$TS.dump
```

## The rule that prevents most of this

**The seed never overwrites an existing record's body.** Published content lives in the DB and is edited in the admin; the seed (`apps/payload/src/seed/*.ts`) only *creates* records that don't exist yet. A re-seed will not push the seed file's content over a post you've edited. To re-seed fresh content, delete the record first.

See [ADR 0007](../decisions/0007-content-versioning-and-backups.md) for why it's set up this way.

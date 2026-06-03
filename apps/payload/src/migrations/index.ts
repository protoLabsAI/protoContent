import * as migration_20260522_063306_initial from './20260522_063306_initial';
import * as migration_20260529_040000_idea_intake_key from './20260529_040000_idea_intake_key';
import * as migration_20260603_220000_drafts_review_fields from './20260603_220000_drafts_review_fields';

export const migrations = [
  {
    up: migration_20260522_063306_initial.up,
    down: migration_20260522_063306_initial.down,
    name: '20260522_063306_initial'
  },
  {
    up: migration_20260529_040000_idea_intake_key.up,
    down: migration_20260529_040000_idea_intake_key.down,
    name: '20260529_040000_idea_intake_key'
  },
  {
    up: migration_20260603_220000_drafts_review_fields.up,
    down: migration_20260603_220000_drafts_review_fields.down,
    name: '20260603_220000_drafts_review_fields'
  },
];

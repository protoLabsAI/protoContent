import * as migration_20260522_063306_initial from './20260522_063306_initial';
import * as migration_20260529_040000_idea_intake_key from './20260529_040000_idea_intake_key';
import * as migration_20260603_220000_drafts_review_fields from './20260603_220000_drafts_review_fields';
import * as migration_20260604_060000_ideas_refine_fields from './20260604_060000_ideas_refine_fields';
import * as migration_20260604_070000_cuts_review_fields from './20260604_070000_cuts_review_fields';
import * as migration_20260604_093000_ideas_accepted_status from './20260604_093000_ideas_accepted_status';
import * as migration_20260604_120000_ideas_series_fields from './20260604_120000_ideas_series_fields';
import * as migration_20260623_233000_surface_audience from './20260623_233000_surface_audience';
import * as migration_20260624_055424_content_versions from './20260624_055424_content_versions';
import * as migration_20260624_063609_media_hero_image from './20260624_063609_media_hero_image';
import * as migration_20260624_071820_media_image_sizes from './20260624_071820_media_image_sizes';
import * as migration_20260624_233000_tutorials from './20260624_233000_tutorials';
import * as migration_20260624_234500_body_markdown from './20260624_234500_body_markdown';
import * as migration_20260629_234500_lab_collections from './20260629_234500_lab_collections';
import * as migration_20260630_000000_model_card_node from './20260630_000000_model_card_node';

export const migrations = [
  {
    up: migration_20260522_063306_initial.up,
    down: migration_20260522_063306_initial.down,
    name: '20260522_063306_initial',
  },
  {
    up: migration_20260529_040000_idea_intake_key.up,
    down: migration_20260529_040000_idea_intake_key.down,
    name: '20260529_040000_idea_intake_key',
  },
  {
    up: migration_20260603_220000_drafts_review_fields.up,
    down: migration_20260603_220000_drafts_review_fields.down,
    name: '20260603_220000_drafts_review_fields',
  },
  {
    up: migration_20260604_060000_ideas_refine_fields.up,
    down: migration_20260604_060000_ideas_refine_fields.down,
    name: '20260604_060000_ideas_refine_fields',
  },
  {
    up: migration_20260604_070000_cuts_review_fields.up,
    down: migration_20260604_070000_cuts_review_fields.down,
    name: '20260604_070000_cuts_review_fields',
  },
  {
    up: migration_20260604_093000_ideas_accepted_status.up,
    down: migration_20260604_093000_ideas_accepted_status.down,
    name: '20260604_093000_ideas_accepted_status',
  },
  {
    up: migration_20260604_120000_ideas_series_fields.up,
    down: migration_20260604_120000_ideas_series_fields.down,
    name: '20260604_120000_ideas_series_fields',
  },
  {
    up: migration_20260623_233000_surface_audience.up,
    down: migration_20260623_233000_surface_audience.down,
    name: '20260623_233000_surface_audience',
  },
  {
    up: migration_20260624_055424_content_versions.up,
    down: migration_20260624_055424_content_versions.down,
    name: '20260624_055424_content_versions',
  },
  {
    up: migration_20260624_063609_media_hero_image.up,
    down: migration_20260624_063609_media_hero_image.down,
    name: '20260624_063609_media_hero_image',
  },
  {
    up: migration_20260624_071820_media_image_sizes.up,
    down: migration_20260624_071820_media_image_sizes.down,
    name: '20260624_071820_media_image_sizes'
  },
  {
    up: migration_20260624_233000_tutorials.up,
    down: migration_20260624_233000_tutorials.down,
    name: '20260624_233000_tutorials',
  },
  {
    up: migration_20260624_234500_body_markdown.up,
    down: migration_20260624_234500_body_markdown.down,
    name: '20260624_234500_body_markdown',
  },
  {
    up: migration_20260629_234500_lab_collections.up,
    down: migration_20260629_234500_lab_collections.down,
    name: '20260629_234500_lab_collections',
  },
  {
    up: migration_20260630_000000_model_card_node.up,
    down: migration_20260630_000000_model_card_node.down,
    name: '20260630_000000_model_card_node',
  },
];

import * as migration_20260522_063306_initial from './20260522_063306_initial';

export const migrations = [
  {
    up: migration_20260522_063306_initial.up,
    down: migration_20260522_063306_initial.down,
    name: '20260522_063306_initial'
  },
];

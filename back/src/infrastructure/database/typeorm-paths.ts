import { join } from 'path';

const ext = __filename.endsWith('.ts') ? 'ts' : 'js';

export const MIGRATIONS = [join(__dirname, 'migrations', `*.${ext}`)];

export const ENTITIES = [
  join(__dirname, '..', 'repositories', 'postgres', `*.orm-entity.${ext}`),
];

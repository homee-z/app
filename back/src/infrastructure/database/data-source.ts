import 'reflect-metadata';
import { DataSource } from 'typeorm';
import { ENTITIES, MIGRATIONS } from './typeorm-paths';

if (!process.env.DATABASE_URL) {
  throw new Error('DATABASE_URL manquante pour les migrations');
}

export default new DataSource({
  type: 'postgres',
  url: process.env.DATABASE_URL,
  entities: ENTITIES,
  migrations: MIGRATIONS,
});

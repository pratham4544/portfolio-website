import Database from 'better-sqlite3';
import { readdir, readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const databasePath = path.resolve(process.env.DATABASE_PATH || path.join(root, 'data', 'portfolio.sqlite'));
const migrationsPath = path.join(root, 'migrations');

await mkdir(path.dirname(databasePath), { recursive: true });
const database = new Database(databasePath);
database.pragma('journal_mode = WAL');
database.pragma('foreign_keys = ON');
database.exec(`
  CREATE TABLE IF NOT EXISTS ec2_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);

const applied = new Set(database.prepare('SELECT name FROM ec2_migrations').all().map(({ name }) => name));
const hasD1Migrations = database.prepare(
  "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'd1_migrations'"
).get();
if (hasD1Migrations) {
  const columns = database.pragma('table_info(d1_migrations)').map(({ name }) => name);
  if (columns.includes('name')) {
    for (const { name } of database.prepare('SELECT name FROM d1_migrations').all()) {
      applied.add(name);
      applied.add(`${name}.sql`);
    }
  }
}

const files = (await readdir(migrationsPath))
  .filter((name) => /^\d+_.+\.sql$/.test(name))
  .sort();

for (const file of files) {
  if (applied.has(file) || applied.has(file.replace(/\.sql$/, ''))) {
    database.prepare('INSERT OR IGNORE INTO ec2_migrations (name) VALUES (?)').run(file);
    continue;
  }

  const sql = await readFile(path.join(migrationsPath, file), 'utf8');
  const apply = database.transaction(() => {
    database.exec(sql);
    database.prepare('INSERT INTO ec2_migrations (name) VALUES (?)').run(file);
  });
  apply();
  console.log(`Applied ${file}`);
}

database.close();
console.log(`SQLite database ready: ${databasePath}`);

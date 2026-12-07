import Database from 'better-sqlite3';
import { readFile, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const exportPath = process.argv[2] ? path.resolve(process.argv[2]) : '';
const databasePath = path.resolve(process.env.DATABASE_PATH || path.join(root, 'data', 'portfolio.sqlite'));
if (!exportPath) throw new Error('Pass the exported D1 SQL file path after --.');

const sql = await readFile(exportPath, 'utf8');
await mkdir(path.dirname(databasePath), { recursive: true });
const database = new Database(databasePath);
const existingTables = database.prepare(
  "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'"
).all();
if (existingTables.length) {
  database.close();
  throw new Error(`Refusing to overwrite a database that already contains tables: ${databasePath}`);
}

database.pragma('foreign_keys = ON');
database.exec(sql);
const tableExists = database.prepare(
  "SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'd1_migrations'"
).get();
if (!tableExists) {
  database.close();
  throw new Error('The SQL export did not include the D1 migration history table. Export the complete database, including schema and data.');
}

const columns = database.pragma('table_info(d1_migrations)').map(({ name }) => name);
if (!columns.includes('name')) {
  database.close();
  throw new Error('The D1 migration history table has an unsupported schema.');
}

database.exec(`
  CREATE TABLE IF NOT EXISTS ec2_migrations (
    name TEXT PRIMARY KEY,
    applied_at TEXT NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`);
const names = database.prepare('SELECT name FROM d1_migrations').all();
const markApplied = database.prepare('INSERT OR IGNORE INTO ec2_migrations (name) VALUES (?)');
for (const { name } of names) {
  markApplied.run(name);
  if (!name.endsWith('.sql')) markApplied.run(`${name}.sql`);
}

database.close();
console.log(`Imported D1 export into ${databasePath}. Run npm run db:migrate:ec2 to apply newer migrations.`);

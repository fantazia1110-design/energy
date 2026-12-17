import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { migrateCentral } from '../migrate-central.mjs';

const directory = new URL('../central-migrations/', import.meta.url);
const name = '001_control_plane.sql';
const sql = await readFile(new URL(name, directory), 'utf8');
const checksum = createHash('sha256').update(sql).digest('hex');
function client(rows = []) {
  const calls = [];
  return { calls, async query(query, params) {
    calls.push({ query, params });
    return { rows: query === 'SELECT name, checksum FROM central_schema_migrations' ? rows : [] };
  } };
}
const first = client();
await migrateCentral(first, directory);
assert(first.calls.some(({ query }) => query === sql));
assert.equal(first.calls.at(-1).query, 'COMMIT');
const repeat = client([{ name, checksum }]);
await migrateCentral(repeat, directory);
assert(!repeat.calls.some(({ query }) => query === sql));
assert.equal(repeat.calls.at(-1).query, 'COMMIT');
for (const rows of [[{ name, checksum: 'wrong' }], [{ name: '000_missing.sql', checksum }]]) {
  const bad = client(rows);
  await assert.rejects(migrateCentral(bad, directory));
  assert.equal(bad.calls.at(-1).query, 'ROLLBACK');
}
console.log('Central migration tests passed');

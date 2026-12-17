import assert from 'node:assert/strict';
import { localDatabaseUrl } from '../local-init.mjs';
for (const value of ['postgresql://user:pw@127.0.0.1:5432/bravo', 'postgres://u:p@localhost/bravo', 'postgres://u:p@[::1]/bravo']) assert.equal(localDatabaseUrl(value), value);
for (const value of [undefined, '', 'not a url', 'https://localhost/db', 'postgres://u:p@example.com/db', 'postgres://u:p@localhost/', 'postgres://u:p@localhost/db?host=other', 'postgres://u:p@localhost/db#fragment']) assert.throws(() => localDatabaseUrl(value));
console.log('Local-only database connection validation passed');

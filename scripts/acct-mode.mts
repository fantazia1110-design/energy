import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { getAccountingMode } from '../src/lib/accounting-service';
const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@127.0.0.1:55432/app_db' });
const db = drizzle(pool);
const mode = await db.transaction(async (tx) => getAccountingMode(tx));
console.log('MODE=' + mode);
await pool.end();

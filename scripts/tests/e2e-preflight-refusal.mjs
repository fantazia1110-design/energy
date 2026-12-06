import pg from 'pg';
const { Client } = pg;
const url = 'postgresql://postgres:postgres@127.0.0.1:55432/app_db';
const c = new Client({ connectionString: url });
try {
  await c.connect();
  const r = await c.query('SELECT current_database() AS db');
  const db = String(r.rows[0]?.db || '');
  if (db === 'app_db' || db.includes('app_db')) {
    console.log('REFUSED: pointed at app_db =', db);
    process.exit(1);
  }
  console.log('UNEXPECTED ACCEPT: ' + db);
  process.exit(2);
} catch (e) {
  console.log('ERR', String(e.message));
  process.exit(3);
}

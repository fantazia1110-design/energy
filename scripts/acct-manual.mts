import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { postEntry } from '../src/lib/accounting-service';

const pool = new Pool({ connectionString: 'postgresql://postgres:postgres@127.0.0.1:55432/app_db' });
const db = drizzle(pool);

try {
  const e = await db.transaction(async (tx) =>
    postEntry(tx, {
      sourceType: 'manual',
      sourceId: null,
      description: 'قيد يدوي اختبار',
      date: new Date(),
      lines: [
        { account: 'cash', debit: '150.00' },
        { account: 'opening_equity', credit: '150.00' },
      ],
      createdBy: null,
    })
  );
  console.log('MANUAL_OK', e?.entryNumber, e?.totalDebit, e?.totalCredit);
} catch (err) {
  console.log('MANUAL_FAIL', (err as Error).message);
}

try {
  await db.transaction(async (tx) =>
    postEntry(tx, {
      sourceType: 'manual',
      sourceId: null,
      description: 'غير متوازن',
      lines: [
        { account: 'cash', debit: '100.00' },
        { account: 'opening_equity', credit: '90.00' },
      ],
    })
  );
  console.log('UNBALANCED=ALLOWED_BAD');
} catch (err) {
  console.log('UNBALANCED_REJECTED:', (err as Error).message);
}

try {
  await db.transaction(async (tx) =>
    postEntry(tx, {
      sourceType: 'manual',
      sourceId: null,
      description: 'حساب أب',
      lines: [
        { account: 'id:00000000-0000-4000-8000-000000000000', debit: '10' },
        { account: 'cash', credit: '10' },
      ],
    })
  );
} catch (err) {
  console.log('BAD_ACCOUNT_REJECTED:', (err as Error).message);
}
await pool.end();

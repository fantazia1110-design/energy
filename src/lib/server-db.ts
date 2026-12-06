import type { NodePgDatabase } from 'drizzle-orm/node-postgres';

/** عميل قاعدة البيانات (خارج المعاملة) */
export type DbClient = NodePgDatabase;

/** عميل داخل معاملة Drizzle — نفس واجهة الاستعلامات */
export type DbTx = Parameters<Parameters<DbClient['transaction']>[0]>[0];

export type DbExecutor = DbClient | DbTx;

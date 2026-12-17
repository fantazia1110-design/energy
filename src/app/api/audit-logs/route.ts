import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { auditLogs, users } from '@/db/schema';
import { and, desc, eq, gte, lte, sql, type SQL } from 'drizzle-orm';

export const dynamic = 'force-dynamic';

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// GET /api/audit-logs  — قراءة فقط
// فلاتر: userId, entityType, entityId, action, from, to, page, limit
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/audit-logs', readLogs, db);
}

async function readLogs(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const userId = searchParams.get('userId');
    const entityType = searchParams.get('entityType');
    const entityId = searchParams.get('entityId');
    const action = searchParams.get('action');
    const from = searchParams.get('from');
    const to = searchParams.get('to');
    const page = Math.max(1, parseInt(searchParams.get('page') || '1', 10) || 1);
    const limit = Math.min(200, Math.max(1, parseInt(searchParams.get('limit') || '50', 10) || 50));
    const offset = (page - 1) * limit;

    // Legacy audit targets are polymorphic and historical payloads may reference
    // another organization. Do not allow probing by unverified target ID.
    if (identity && ((userId && !UUID_RE.test(userId)) || entityId ||
        (from && Number.isNaN(Date.parse(from))) || (to && Number.isNaN(Date.parse(to))) || !Number.isSafeInteger(offset) || offset > 2_147_483_647)) {
      return NextResponse.json({ success: false, error: 'مرشحات سجل التدقيق غير صالحة' }, { status: 400 });
    }
    const conditions: SQL[] = [];
    // Unowned legacy audit rows cannot safely be assigned to any organization.
    if (identity) conditions.push(eq(auditLogs.organizationId, identity.organizationId));
    if (userId && UUID_RE.test(userId)) {
      conditions.push(eq(auditLogs.userId, userId));
      if (identity) conditions.push(sql`exists (select 1 from ${users} where ${users.id} = ${auditLogs.userId} and ${users.organizationId} = ${identity.organizationId})`);
    }
    if (entityType) conditions.push(eq(auditLogs.entityType, entityType));
    if (entityId && UUID_RE.test(entityId)) conditions.push(eq(auditLogs.entityId, entityId));
    if (action) conditions.push(eq(auditLogs.action, action));
    if (from) conditions.push(gte(auditLogs.createdAt, new Date(from)));
    if (to) conditions.push(lte(auditLogs.createdAt, new Date(to)));
    const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

    const [rows, countResult] = await Promise.all([
      database
        .select({
          id: auditLogs.id,
          userId: identity ? users.id : auditLogs.userId,
          userName: users.name,
          action: auditLogs.action,
          entityType: auditLogs.entityType,
          entityId: auditLogs.entityId,
          oldData: auditLogs.oldData,
          newData: auditLogs.newData,
          ipAddress: auditLogs.ipAddress,
          userAgent: auditLogs.userAgent,
          createdAt: auditLogs.createdAt,
        })
        .from(auditLogs)
        .leftJoin(users, identity ? and(eq(auditLogs.userId, users.id), eq(users.organizationId, identity.organizationId)) : eq(auditLogs.userId, users.id))
        .where(whereClause)
        .orderBy(desc(auditLogs.createdAt))
        .limit(limit)
        .offset(offset),
      database
        .select({ total: sql<number>`COUNT(*)::int` })
        .from(auditLogs)
        .where(whereClause),
    ]);

    const total = Number(countResult[0]?.total) || 0;
    return NextResponse.json({
      success: true,
      // Organization on the audit row does not prove ownership of arbitrary JSON,
      // target IDs, or headers in old records. Hide them until verified/migrated.
      data: identity ? rows.map((row) => ({ ...row, entityId: null, oldData: null, newData: null, ipAddress: null, userAgent: null })) : rows,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.max(1, Math.ceil(total / limit)),
      },
    });
  } catch (error) {
    console.error('Error fetching audit logs:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب سجل التدقيق' },
      { status: 500 }
    );
  }
}

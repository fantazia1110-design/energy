import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { getCheque } from '@/lib/cheques-service';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return isolatedTenantRead(request, '/api/cheques', (req, database, identity) => readDetail(req, { params }, database, identity), db);
}

async function readDetail(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
  database: NodePgDatabase,
  identity: Readonly<TenantIdentity> | null
) {
  try {
    const { id } = await params;
    const data = await getCheque(database, id, identity?.organizationId);
    if (data && sectionGuardFails((data as { section?: string | null }).section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'الشيك غير موجود' }, { status: 404 });
    }
    if (!data) {
      return NextResponse.json({ success: false, error: 'الشيك غير موجود' }, { status: 404 });
    }
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching cheque:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء جلب الشيك' }, { status: 500 });
  }
}

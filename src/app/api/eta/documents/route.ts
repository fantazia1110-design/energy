import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import { isolatedTenantMutation } from '@/lib/isolated-tenant-mutation';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { EtaError, createEtaDocument, listEtaDocuments } from '@/lib/eta-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { parseSectionValue, requestedSection, invalidSectionParam } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/eta/documents', readList, db);
}

async function readList(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const sp = request.nextUrl.searchParams;
    if (invalidSectionParam(request)) {
      return NextResponse.json({ success: false, error: 'القسم غير صالح' }, { status: 400 });
    }
    const data = await listEtaDocuments(database, {
      section: parseSectionValue(sp.get('section')),
      ...(identity && { organizationId: identity.organizationId }),
      invoiceId: sp.get('invoice'),
      status: sp.get('status'),
      limit: sp.get('limit') ? Math.min(500, Math.max(1, parseInt(sp.get('limit') as string, 10) || 100)) : undefined,
    });
    return NextResponse.json({ success: true, data });
  } catch (error) {
    console.error('Error fetching ETA documents:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء جلب مستندات الفاتورة الإلكترونية' }, { status: 500 });
  }
}

// POST: بناء مستند ETA من فاتورة وحفظه مع نتيجة التحقق — بلا إرسال للمصلحة.
export async function POST(request: NextRequest) {
  return isolatedTenantMutation(request, '/api/eta/documents', null, createOne, db);
}

async function createOne(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const body = await request.json();
    const result = await database.transaction(async (tx) => {
      const created = await createEtaDocument(tx, {
        invoiceId: body.invoiceId,
        documentType: body.documentType,
        taxpayerActivityCode: body.taxpayerActivityCode,
        internalID: body.internalID,
        dateTimeIssued: body.dateTimeIssued,
        issuer: body.issuer,
        receiver: body.receiver,
        lineOverrides: body.lineOverrides,
        organizationId: identity ? identity.organizationId : body.organizationId,
        createdBy: identity ? identity.userId : body.createdBy,
        section: requestedSection(request) ?? parseSectionValue(body.section),
      });
      if (!identity) await recordAudit(tx, {
        userId: body.createdBy ?? null,
        organizationId: body.organizationId ?? null,
        action: 'create',
        entityType: 'eta_document',
        entityId: created.document.id,
        newData: {
          internalId: created.document.internalId,
          status: created.document.status,
          invoiceId: created.document.invoiceId,
          errors: created.validation.errors.length,
        },
        ...requestAuditContext(request),
      });
      return created;
    });
    return NextResponse.json({
      success: true,
      data: result.document,
      validation: result.validation,
      message: result.document.status === 'ready'
        ? 'مستند الفاتورة الإلكترونية جاهز (لم يُرسل بعد)'
        : 'حُفظ مستند الفاتورة الإلكترونية كمسودة — راجع أخطاء التحقق',
    }, { status: 201 });
  } catch (error) {
    if (error instanceof EtaError) {
      return NextResponse.json({ success: false, error: error.message, details: error.details }, { status: error.status });
    }
    console.error('Error creating ETA document:', error);
    return NextResponse.json({ success: false, error: 'حدث خطأ أثناء بناء مستند الفاتورة الإلكترونية' }, { status: 500 });
  }
}

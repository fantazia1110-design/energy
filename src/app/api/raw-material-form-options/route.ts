import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { isolatedTenantRead } from '@/lib/isolated-tenant-read';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { TenantIdentity } from '@/saas/tenant-drizzle.mjs';
import { categories, suppliers, units } from '@/db/schema';
import { orderUnitsBySettings } from '@/lib/unit-order';
import { and, eq, isNull, or, type SQL } from 'drizzle-orm';
import { parseSectionValue } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

// خيارات نموذج إضافة مادة خام: تصنيفات وموردون ووحدات قياس حقيقية من قاعدة البيانات
export async function GET(request: NextRequest) {
  return isolatedTenantRead(request, '/api/raw-material-form-options', readOptions, db);
}

async function readOptions(request: NextRequest, database: NodePgDatabase, identity: Readonly<TenantIdentity> | null) {
  try {
    const section = parseSectionValue(request.nextUrl.searchParams.get('section'));

    const supplierConditions: SQL[] = [];
    if (section) supplierConditions.push(eq(suppliers.section, section));

    const categoryConditions: SQL[] = [eq(categories.type, 'raw_material'), eq(categories.isActive, true)];
    if (identity) {
      // Legacy unowned reference records remain shared within a tenant database.
      supplierConditions.push(or(eq(suppliers.organizationId, identity.organizationId), isNull(suppliers.organizationId))!);
      categoryConditions.push(or(eq(categories.organizationId, identity.organizationId), isNull(categories.organizationId))!);
    }
    if (section) {
      /* التصنيفات المشتركة (section IS NULL) لازم تظهر مع أي قسم.
         لو فلترنا بـ eq(section) بس رجع 0 نتيجة، والفورم وقع على
         البيانات التجريبية (id = '1')، والإدخال كان بيرجع 500
         لأن العمود uuid. */
      categoryConditions.push(
        or(eq(categories.section, section), isNull(categories.section))!
      );
    }

    const [categoryRows, supplierRows, unitRows] = await Promise.all([
      database
        .select({ id: categories.id, name: categories.name, color: categories.color })
        .from(categories)
        .where(and(...categoryConditions)),
      database
        .select({ id: suppliers.id, name: suppliers.name })
        .from(suppliers)
        .where(supplierConditions.length > 0 ? and(...supplierConditions) : undefined),
      database.select({ id: units.id, name: units.name, symbol: units.symbol }).from(units)
        .where(identity ? or(eq(units.organizationId, identity.organizationId), isNull(units.organizationId)) : undefined),
    ]);

    return NextResponse.json({
      success: true,
      data: {
        categories: categoryRows.map((c) => ({ id: c.id, name: c.name.ar, color: c.color || undefined })),
        suppliers: supplierRows.map((s) => ({ id: s.id, name: s.name.ar })),
        units: orderUnitsBySettings(unitRows).map((u) => ({ id: u.id, name: u.name.ar, symbol: u.symbol })),
      },
    });
  } catch (error) {
    console.error('Error fetching raw material form options:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب خيارات النموذج' },
      { status: 500 }
    );
  }
}

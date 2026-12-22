import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import {
  addProductBarcode,
  BarcodeError,
  listProductBarcodes,
} from '@/lib/barcode-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { products } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

/** قائمة باركودات منتج واحد */
export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;
    const [guardRow] = await db.select({ section: products.section }).from(products).where(eq(products.id, productId)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(_request))) {
      return NextResponse.json({ success: false, error: 'المنتج غير موجود' }, { status: 404 });
    }
    const data = await db.transaction((tx) => listProductBarcodes(tx, productId));
    return NextResponse.json({ success: true, data });
  } catch (error) {
    if (error instanceof BarcodeError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error fetching product barcodes:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء جلب باركودات المنتج' },
      { status: 500 }
    );
  }
}

/**
 * إضافة باركود — يدوياً أو بالتوليد:
 * { barcode?, type?, isPrimary?, generate?, prefix? }
 */
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id: productId } = await params;
    const [guardRow] = await db.select({ section: products.section }).from(products).where(eq(products.id, productId)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'المنتج غير موجود' }, { status: 404 });
    }
    const body = await request.json();

    const created = await db.transaction(async (tx) => {
      const row = await addProductBarcode(tx, productId, {
        barcode: body.barcode,
        type: body.type,
        isPrimary: body.isPrimary,
        generate: body.generate,
        prefix: body.prefix,
        organizationId: body.organizationId,
      });
      await recordAudit(tx, {
        organizationId: body.organizationId ?? null,
        action: 'create',
        entityType: 'product_barcode',
        entityId: row.id,
        newData: { productId, barcode: row.barcode, type: row.type, isPrimary: row.isPrimary },
        ...requestAuditContext(request),
      });
      return row;
    });

    return NextResponse.json({
      success: true,
      data: created,
      message: 'تمت إضافة الباركود بنجاح',
    });
  } catch (error) {
    if (error instanceof BarcodeError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error adding product barcode:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء إضافة الباركود' },
      { status: 500 }
    );
  }
}

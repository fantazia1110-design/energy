import { NextRequest, NextResponse } from 'next/server';
import { db } from '@/db';
import { BarcodeError, deleteProductBarcode, setPrimaryBarcode } from '@/lib/barcode-service';
import { recordAudit, requestAuditContext } from '@/lib/audit-service';
import { products } from '@/db/schema';
import { eq } from 'drizzle-orm';
import { requestedSection, sectionGuardFails } from '@/lib/api-section';

export const dynamic = 'force-dynamic';

/** تعيين باركود كأساسي (يُزامَن مع products.barcode) */
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; barcodeId: string }> }
) {
  try {
    const { id: productId, barcodeId } = await params;
    const [guardRow] = await db.select({ section: products.section }).from(products).where(eq(products.id, productId)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'المنتج غير موجود' }, { status: 404 });
    }
    const updated = await db.transaction(async (tx) => {
      const row = await setPrimaryBarcode(tx, productId, barcodeId);
      await recordAudit(tx, {
        action: 'update',
        entityType: 'product_barcode',
        entityId: row.id,
        newData: { productId, barcode: row.barcode, isPrimary: true },
        ...requestAuditContext(request),
      });
      return row;
    });

    return NextResponse.json({
      success: true,
      data: updated,
      message: 'تم تعيين الباركود كأساسي',
    });
  } catch (error) {
    if (error instanceof BarcodeError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error setting primary barcode:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء تعيين الباركود الأساسي' },
      { status: 500 }
    );
  }
}

/** حذف باركود — إن كان الأساسي يُرقَّى التالي أو يُفرَّغ products.barcode */
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; barcodeId: string }> }
) {
  try {
    const { id: productId, barcodeId } = await params;
    const [guardRow] = await db.select({ section: products.section }).from(products).where(eq(products.id, productId)).limit(1);
    if (!guardRow || sectionGuardFails(guardRow.section, requestedSection(request))) {
      return NextResponse.json({ success: false, error: 'المنتج غير موجود' }, { status: 404 });
    }
    const result = await db.transaction(async (tx) => {
      const deleted = await deleteProductBarcode(tx, productId, barcodeId);
      await recordAudit(tx, {
        action: 'delete',
        entityType: 'product_barcode',
        entityId: barcodeId,
        newData: { productId, primaryBarcode: deleted.primaryBarcode },
        ...requestAuditContext(request),
      });
      return deleted;
    });

    return NextResponse.json({
      success: true,
      data: result,
      message: 'تم حذف الباركود',
    });
  } catch (error) {
    if (error instanceof BarcodeError) {
      return NextResponse.json(
        { success: false, error: error.message, details: error.details },
        { status: error.status }
      );
    }
    console.error('Error deleting product barcode:', error);
    return NextResponse.json(
      { success: false, error: 'حدث خطأ أثناء حذف الباركود' },
      { status: 500 }
    );
  }
}

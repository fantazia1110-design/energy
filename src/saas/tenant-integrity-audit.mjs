// Read-only pre-migration audit. Never assigns ownership or repairs data.
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const relations = [
  ['material_supplier', 'raw_materials', 'supplier_id', 'suppliers'],
  ['material_category', 'raw_materials', 'category_id', 'categories'],
  ['material_unit', 'raw_materials', 'unit_id', 'units'],
  ['material_warehouse', 'raw_materials', 'warehouse_id', 'warehouses'],
  ['product_formula', 'products', 'formula_id', 'formulas'],
  ['product_category', 'products', 'category_id', 'categories'],
  ['product_unit', 'products', 'unit_id', 'units'],
  ['product_warehouse', 'products', 'warehouse_id', 'warehouses'],
  ['product_packaging_legacy', 'products', 'packaging_id', 'packaging'],
  ['formula_category', 'formulas', 'category_id', 'categories'],
  ['formula_unit', 'formulas', 'batch_unit_id', 'units'],
  ['invoice_customer', 'invoices', 'customer_id', 'customers'],
  ['expense_category', 'expenses', 'category_id', 'categories'],
  ['order_supplier', 'purchase_orders', 'supplier_id', 'suppliers'],
  ['receipt_supplier', 'goods_receipts', 'supplier_id', 'suppliers'],
  ['receipt_order', 'goods_receipts', 'po_id', 'purchase_orders'],
  ['receipt_warehouse', 'goods_receipts', 'warehouse_id', 'warehouses'],
  ['production_product', 'production_batches', 'product_id', 'products'],
];
const quote = value => `"${value.replaceAll('"', '""')}"`;

/** Requires a dedicated client with no existing transaction. Counts only; no row data. */
export async function auditTenantIntegrity(client, tenantId, organizationId) {
  if (typeof tenantId !== 'string' || !UUID.test(tenantId) || typeof organizationId !== 'string' || !UUID.test(organizationId)) throw new Error('INVALID_IDENTITY');
  await client.query('BEGIN TRANSACTION ISOLATION LEVEL REPEATABLE READ READ ONLY');
  try {
    const marker = await client.query('SELECT tenant_id FROM public.bravo_tenant_identity WHERE singleton = true');
    if (marker.rowCount !== 1 || marker.rows[0].tenant_id !== tenantId.toLowerCase()) throw new Error('TENANT_IDENTITY_MISMATCH');
    const org = await client.query('SELECT id FROM public.organizations WHERE id=$1', [organizationId]);
    if (org.rowCount !== 1) throw new Error('ORGANIZATION_NOT_FOUND');
    const tableResult = await client.query(`SELECT c.table_name FROM information_schema.columns c
      JOIN information_schema.tables t ON t.table_schema=c.table_schema AND t.table_name=c.table_name
      WHERE c.table_schema='public' AND c.column_name='organization_id' AND t.table_type='BASE TABLE' ORDER BY c.table_name`);
    const ownership = {};
    for (const { table_name } of tableResult.rows) {
      const q = await client.query(`SELECT count(*)::text AS total,
        count(*) FILTER (WHERE organization_id IS NULL)::text AS unowned,
        count(*) FILTER (WHERE organization_id=$1)::text AS owned,
        count(*) FILTER (WHERE organization_id IS NOT NULL AND organization_id<>$1)::text AS other
        FROM public.${quote(table_name)}`, [organizationId]);
      ownership[table_name] = q.rows[0];
    }
    const crossOrganization = {};
    for (const [name, source, field, target] of relations) {
      const q = await client.query(`SELECT count(*)::text AS count FROM public.${quote(source)} s
        JOIN public.${quote(target)} t ON s.${quote(field)}=t.id
        WHERE s.organization_id IS NOT NULL AND t.organization_id IS NOT NULL AND s.organization_id<>t.organization_id`);
      crossOrganization[name] = q.rows[0].count;
    }
    // Polymorphic item ids are not protected by ordinary SQL foreign keys.
    // Report foreign ownership and missing targets separately; null ownership remains uncertain.
    const polymorphic = {};
    const sources = [
      ['warehouse_stock', 'warehouse_stocks', 'warehouse_id', 'warehouses'],
      ['order_line', 'purchase_order_lines', 'po_id', 'purchase_orders'],
      ['receipt_line', 'goods_receipt_lines', 'receipt_id', 'goods_receipts'],
    ];
    const targets = [['raw_material', 'raw_materials'], ['product', 'products'], ['packaging', 'packaging_items']];
    for (const [prefix, lineTable, parentKey, parentTable] of sources) {
      for (const [type, target] of targets) {
        const q = await client.query(`SELECT
          count(*) FILTER (WHERE t.id IS NULL)::text AS missing,
          count(*) FILTER (WHERE p.organization_id IS NOT NULL AND t.organization_id IS NOT NULL AND p.organization_id<>t.organization_id)::text AS cross_organization,
          count(*) FILTER (WHERE t.id IS NOT NULL AND (p.organization_id IS NULL OR t.organization_id IS NULL))::text AS ambiguous
          FROM public.${quote(lineTable)} l
          JOIN public.${quote(parentTable)} p ON p.id=l.${quote(parentKey)}
          LEFT JOIN public.${quote(target)} t ON t.id=l.item_id WHERE l.item_type=$1`, [type]);
        polymorphic[`${prefix}_${type}`] = q.rows[0];
      }
      const unknown = await client.query(`SELECT count(*)::text AS count FROM public.${quote(lineTable)} WHERE item_type NOT IN ('raw_material','product','packaging') OR item_type IS NULL`);
      polymorphic[`${prefix}_unknown_type`] = unknown.rows[0].count;
    }
    const ingredient = await client.query(`SELECT
      count(*) FILTER (WHERE r.id IS NULL)::text AS missing,
      count(*) FILTER (WHERE f.organization_id IS NOT NULL AND r.organization_id IS NOT NULL AND f.organization_id<>r.organization_id)::text AS cross_organization,
      count(*) FILTER (WHERE r.id IS NOT NULL AND (f.organization_id IS NULL OR r.organization_id IS NULL))::text AS ambiguous
      FROM public.formula_ingredients i JOIN public.formula_versions v ON v.id=i.formula_version_id
      JOIN public.formulas f ON f.id=v.formula_id LEFT JOIN public.raw_materials r ON r.id=i.raw_material_id`);
    polymorphic.formula_ingredient_raw_material = ingredient.rows[0];
    await client.query('COMMIT');
    return { ownership, crossOrganization, polymorphic, limitations: 'Counts only; unit references on polymorphic rows, embedded files, concurrent changes after the snapshot, and application behavior require separate review. Ambiguous ownership does not establish sharing.' };
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  }
}

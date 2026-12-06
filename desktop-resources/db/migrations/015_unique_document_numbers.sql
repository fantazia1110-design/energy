-- 015_unique_document_numbers.sql
-- UNIQUE على أرقام الفاتورة وأمر الشراء والمرتجع.
-- !!! خُذ نسخة احتياطية كاملة من قاعدة البيانات قبل التطبيق !!!
-- لا تُطبَّق على بيانات حقيقية قبل فحص التكرار (الاستعلامات في الأسفل).
-- الهجرة تتوقف بخطأ واضح (ولا تغيّر شيئًا) إن وُجد رقم مكرر.
--
-- فحص يدوي قبل التطبيق:
--   select invoice_number,count(*) from invoices group by 1 having count(*)>1;
--   select po_number,count(*) from purchase_orders group by 1 having count(*)>1;
--   select return_number,count(*) from sales_returns group by 1 having count(*)>1;
DO $$
DECLARE n int;
BEGIN
  SELECT count(*) INTO n FROM (SELECT invoice_number FROM invoices GROUP BY 1 HAVING count(*)>1) d;
  IF n > 0 THEN RAISE EXCEPTION 'duplicate invoice_number values exist (%): fix them first', n; END IF;
  SELECT count(*) INTO n FROM (SELECT po_number FROM purchase_orders GROUP BY 1 HAVING count(*)>1) d;
  IF n > 0 THEN RAISE EXCEPTION 'duplicate po_number values exist (%): fix them first', n; END IF;
  SELECT count(*) INTO n FROM (SELECT return_number FROM sales_returns GROUP BY 1 HAVING count(*)>1) d;
  IF n > 0 THEN RAISE EXCEPTION 'duplicate return_number values exist (%): fix them first', n; END IF;
END $$;
CREATE UNIQUE INDEX IF NOT EXISTS invoices_invoice_number_uq ON invoices (invoice_number);
CREATE UNIQUE INDEX IF NOT EXISTS purchase_orders_po_number_uq ON purchase_orders (po_number);
CREATE UNIQUE INDEX IF NOT EXISTS sales_returns_return_number_uq ON sales_returns (return_number);

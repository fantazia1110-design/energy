-- 014_idempotency_keys.sql
-- منع تكرار العمليات المالية (D1): تسجيل مفتاح لكل عملية إنشاء/دفع.
--
-- التصميم: جدول مستقل بدل إضافة عمود لكل جدول دفع.
--   * يغطي invoice_payments و supplier_payments و payments بنفس الآلية.
--   * قابل للتوسّع لأي عملية مستقبلية (returns, transfers) دون Migration جديدة.
--   * القيد الفريد (scope, key) هو الضمان الحتمي على مستوى قاعدة البيانات.
--
-- دلالة السطور:
--   scope  : نوع العملية، مثل 'invoice.create' أو 'supplier_payment.create'
--   key    : المفتاح الذي يولّده العميل (uuid) لكل محاولة منطقية
--   status : 'pending' أثناء التنفيذ، 'done' بعد الالتزام، 'failed' عند فشل مؤكد
--   result_id : معرّف الكيان المُنشأ (فاتورة/دفعة) لإعادة نفس الاستجابة عند التكرار
--
-- آمنة: إضافية بحتة (CREATE TABLE IF NOT EXISTS). لا تعديل على أي جدول قائم.
-- التراجع: scripts/migrations/014_idempotency_keys.down.sql

CREATE TABLE IF NOT EXISTS idempotency_keys (
  id            uuid        PRIMARY KEY DEFAULT gen_random_uuid(),
  organization_id uuid      REFERENCES organizations(id) ON DELETE CASCADE,
  scope         text        NOT NULL,
  key           text        NOT NULL,
  status        text        NOT NULL DEFAULT 'pending',
  result_id     uuid,
  request_hash  text,
  created_at    timestamptz NOT NULL DEFAULT now(),
  completed_at  timestamptz,
  expires_at    timestamptz NOT NULL DEFAULT (now() + interval '7 days'),
  CONSTRAINT idempotency_keys_status_chk CHECK (status IN ('pending', 'done', 'failed'))
);

-- الضمان الحتمي: لا يمكن تسجيل نفس (scope, key) مرتين — حتى مع طلبات متزامنة.
CREATE UNIQUE INDEX IF NOT EXISTS idempotency_keys_scope_key_uidx
  ON idempotency_keys (scope, key);

-- تنظيف دوري للمفاتيح المنتهية.
CREATE INDEX IF NOT EXISTS idempotency_keys_expires_idx
  ON idempotency_keys (expires_at);

-- بحث سريع عن نتيجة عملية سابقة.
CREATE INDEX IF NOT EXISTS idempotency_keys_result_idx
  ON idempotency_keys (result_id) WHERE result_id IS NOT NULL;

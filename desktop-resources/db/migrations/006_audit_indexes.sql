-- ============================================================
-- 006 - Audit log indexes (additive & safe - no data deletion)
-- يضيف فهارس لتسريع الاستعلام والفلترة في سجل التدقيق.
-- audit_logs موجود مسبقاً (بدون فهارس عليها).
-- ============================================================

CREATE INDEX IF NOT EXISTS idx_audit_logs_entity
  ON audit_logs(entity_type, entity_id);

CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
  ON audit_logs(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_audit_logs_user
  ON audit_logs(user_id);

-- تسريع الفلترة حسب نوع العملية + الكيان معاً
CREATE INDEX IF NOT EXISTS idx_audit_logs_action_entity
  ON audit_logs(action, entity_type);

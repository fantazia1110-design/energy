-- تراجع 014 — آمن: الجدول جديد بالكامل ولا يعتمد عليه أي جدول قائم.
DROP INDEX IF EXISTS idempotency_keys_result_idx;
DROP INDEX IF EXISTS idempotency_keys_expires_idx;
DROP INDEX IF EXISTS idempotency_keys_scope_key_uidx;
DROP TABLE IF EXISTS idempotency_keys;

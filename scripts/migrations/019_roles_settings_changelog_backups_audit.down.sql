-- تراجع 019 — يحذف الجداول الخمسة والعمود users.role_key
DROP TABLE IF EXISTS central_audit_logs;
DROP TABLE IF EXISTS backups;
DROP TABLE IF EXISTS exchange_rate_history;
DROP TABLE IF EXISTS settings_changelog;
DROP TABLE IF EXISTS roles;
ALTER TABLE users DROP COLUMN IF EXISTS role_key;

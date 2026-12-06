-- ============================================================
-- هجرة 003: تجهيز جدول العملات وبذر العملات الافتراضية
-- العملة الأساسية (عملة البرنامج) هي EGP
-- التشغيل: node scripts/migrate.mjs
-- ============================================================

-- إنشاء الجدول للقواعد الجديدة
CREATE TABLE IF NOT EXISTS currencies (
    id uuid DEFAULT gen_random_uuid() NOT NULL,
    organization_id uuid,
    code character varying(10) NOT NULL,
    name jsonb NOT NULL,
    symbol character varying(20) NOT NULL,
    rate numeric(20,6) DEFAULT '1'::numeric NOT NULL,
    is_default boolean DEFAULT false NOT NULL,
    is_active boolean DEFAULT true NOT NULL,
    sort_order integer DEFAULT 0,
    created_at timestamp without time zone DEFAULT now() NOT NULL,
    updated_at timestamp without time zone DEFAULT now() NOT NULL,
    CONSTRAINT currencies_code_key UNIQUE (code)
);

-- أعمدة قد تنقص في نسخ الجدول الأقدم
ALTER TABLE currencies ADD COLUMN IF NOT EXISTS organization_id uuid;
ALTER TABLE currencies ADD COLUMN IF NOT EXISTS is_active boolean NOT NULL DEFAULT true;
ALTER TABLE currencies ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0;

CREATE INDEX IF NOT EXISTS idx_currencies_is_default ON currencies(is_default);

-- بذر العملات الافتراضية (يتخطى الموجود — لا يعتمد على قيد فريد)
-- سعر الصرف = قيمة 1 وحدة من العملة مقابل عملة البرنامج (EGP)
INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'EGP', '{"ar": "جنيه مصري", "en": "Egyptian Pound"}'::jsonb, 'ج.م', 1, true, 0
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'EGP');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'USD', '{"ar": "دولار أمريكي", "en": "US Dollar"}'::jsonb, '$', 51.8269, false, 1
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'USD');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'EUR', '{"ar": "يورو", "en": "Euro"}'::jsonb, '€', 59.8122, false, 2
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'EUR');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'GBP', '{"ar": "جنيه إسترليني", "en": "British Pound"}'::jsonb, '£', 69.9203, false, 3
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'GBP');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'SAR', '{"ar": "ريال سعودي", "en": "Saudi Riyal"}'::jsonb, 'ر.س', 13.8114, false, 4
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'SAR');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'AED', '{"ar": "درهم إماراتي", "en": "UAE Dirham"}'::jsonb, 'د.إ', 14.1028, false, 5
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'AED');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'KWD', '{"ar": "دينار كويتي", "en": "Kuwaiti Dinar"}'::jsonb, 'د.ك', 167.5884, false, 6
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'KWD');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'BHD', '{"ar": "دينار بحريني", "en": "Bahraini Dinar"}'::jsonb, 'د.ب', 137.741, false, 7
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'BHD');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'OMR', '{"ar": "ريال عماني", "en": "Omani Rial"}'::jsonb, 'ر.ع', 134.6983, false, 8
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'OMR');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'JOD', '{"ar": "دينار أردني", "en": "Jordanian Dinar"}'::jsonb, 'د.أ', 73.0514, false, 9
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'JOD');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'QAR', '{"ar": "ريال قطري", "en": "Qatari Riyal"}'::jsonb, 'ر.ق', 14.2286, false, 10
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'QAR');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'TND', '{"ar": "دينار تونسي", "en": "Tunisian Dinar"}'::jsonb, 'د.ت', 17.7261, false, 11
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'TND');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'LYD', '{"ar": "دينار ليبي", "en": "Libyan Dinar"}'::jsonb, 'د.ل', 8.1204, false, 12
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'LYD');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'DZD', '{"ar": "دينار جزائري", "en": "Algerian Dinar"}'::jsonb, 'د.ج', 0.3866, false, 13
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'DZD');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'MAD', '{"ar": "درهم مغربي", "en": "Moroccan Dirham"}'::jsonb, 'د.م', 5.4666, false, 14
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'MAD');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'LBP', '{"ar": "ليرة لبنانية", "en": "Lebanese Pound"}'::jsonb, 'ل.ل', 0.0006, false, 15
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'LBP');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'TRY', '{"ar": "ليرة تركية", "en": "Turkish Lira"}'::jsonb, 'TL', 1.0656, false, 16
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'TRY');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'CNY', '{"ar": "يوان صيني", "en": "Chinese Yuan"}'::jsonb, 'CNY', 7.7012, false, 17
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'CNY');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'JPY', '{"ar": "ين ياباني", "en": "Japanese Yen"}'::jsonb, 'JPY', 0.3352, false, 18
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'JPY');

INSERT INTO currencies (code, name, symbol, rate, is_default, sort_order)
SELECT 'INR', '{"ar": "روبية هندية", "en": "Indian Rupee"}'::jsonb, 'INR', 0.5422, false, 19
WHERE NOT EXISTS (SELECT 1 FROM currencies WHERE code = 'INR');

import { NextResponse } from 'next/server';
import { readServerPolicy } from '@/lib/control-policy-server';
import { DEFAULT_POLICY_VALUES } from '@/design/system/control/runtime-defaults';

export const dynamic = 'force-dynamic';

/**
 * BRAVO — إعدادات المحرك اللي بتُقرأ على مستوى التشغيل (مش الواجهة).
 *
 * · `apiRateLimitPerMin` → محدِّد معدل الطلبات في `src/proxy.ts`.
 * · `autoBackupFrequency` + `encryptBackupsAes256` → `scripts/backup-watch.mjs`
 *   و`scripts/backup-core.mjs` (عبر `scripts/control-policy.mjs`).
 * · `syncImagesOffline` → خيار تاريخي يخص أيقونات البرنامج العامة فقط، لا صور العملاء.
 *
 * القراءة من `settings['ui.policy']` وأي فشل ⇒ القيم الافتراضية المطابقة للمواصفة.
 */
export async function GET() {
  const policy = await readServerPolicy();
  const read = (engine: string, key: string) => {
    const cell = policy?.[engine]?.[key];
    if (cell?.enabled === false) return undefined;
    return cell?.value;
  };

  const limitRaw = Number(read('security_backup', 'apiRateLimitPerMin'));
  const frequency = String(read('security_backup', 'autoBackupFrequency') || '');
  const encryptRaw = read('security_backup', 'encryptBackupsAes256');
  const imagesRaw = read('media', 'syncImagesOffline');

  return NextResponse.json(
    {
      success: true,
      runtime: {
        apiRateLimitPerMin:
          Number.isFinite(limitRaw) && limitRaw > 0
            ? Math.min(2000, Math.max(30, Math.round(limitRaw)))
            : DEFAULT_POLICY_VALUES.apiRateLimitPerMin,
        autoBackupFrequency: ['hourly', 'daily', 'weekly'].includes(frequency)
          ? frequency
          : DEFAULT_POLICY_VALUES.autoBackupFrequency,
        encryptBackupsAes256:
          typeof encryptRaw === 'boolean' ? encryptRaw : DEFAULT_POLICY_VALUES.encryptBackupsAes256,
        syncImagesOffline:
          typeof imagesRaw === 'boolean' ? imagesRaw : DEFAULT_POLICY_VALUES.syncImagesOffline,
      },
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

import { eq, inArray } from 'drizzle-orm';
import { db } from '@/db';
import { organizations, settings } from '@/db/schema';

export interface OrganizationProfile {
  id: string;
  name: { ar: string; en?: string; fr?: string };
  address: string | null;
  phone: string | null;
  email: string | null;
  taxNumber: string | null;
  logo: string | null;
}

const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);

/**
 * بيانات المؤسسة للطباعة: ما حُفظ من شاشة الإعدادات (organization.profile / organization.logo)
 * يتقدم على صف جدول organizations، والصف احتياطي.
 */
export async function getOrganizationProfile(organizationId?: string | null): Promise<OrganizationProfile> {
  const rows = organizationId
    ? await db.select().from(organizations).where(eq(organizations.id, organizationId)).limit(1)
    : await db.select().from(organizations).limit(1);
  const org = rows[0];
  const settingRows = await db
    .select({ key: settings.key, value: settings.value, organizationId: settings.organizationId })
    .from(settings)
    .where(inArray(settings.key, ['organization.profile', 'organization.logo']));
  const pick = (key: string) => {
    const mine = settingRows.filter((r) => r.key === key);
    return (mine.find((r) => org && r.organizationId === org.id) ?? mine.find((r) => !r.organizationId) ?? mine[0])?.value;
  };
  const profile = (pick('organization.profile') ?? {}) as Record<string, unknown>;
  const logo = pick('organization.logo');
  const savedName = str(profile.name);
  return {
    id: org?.id ?? '',
    name: savedName ? { ...(org?.name ?? {}), ar: savedName } : (org?.name ?? { ar: 'برافو' }),
    address: str(profile.address) ?? org?.address ?? null,
    phone: str(profile.phone) ?? org?.phone ?? null,
    email: str(profile.email) ?? org?.email ?? null,
    taxNumber: str(profile.taxNumber) ?? org?.taxNumber ?? null,
    logo: typeof logo === 'string' && logo.startsWith('data:image/') ? logo : (org?.logo ?? null),
  };
}

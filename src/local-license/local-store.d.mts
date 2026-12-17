import type { Pool } from 'pg';
export type LocalLicenseOptions = { trustedKeys: Record<string, string>; today: string };
export function ensureLocalInstallation(pool: Pool): Promise<{contract: string; version: number; installationId: string}>;
export function readLocalInstallation(pool: Pool): Promise<{contract: string; version: number; installationId: string} | null>;
export function importLocalLicense(pool: Pool, envelope: unknown, options: LocalLicenseOptions): Promise<{licenseId: string; status: string; supportActive: boolean}>;
export function readLocalLicense(pool: Pool, options: LocalLicenseOptions): Promise<{payload: Record<string, unknown>; status: string; supportActive: boolean} | null>;

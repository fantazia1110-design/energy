import 'server-only';

/** Values are supplied only by server environment. Never return URLs to clients. */
function configuredTargets(): Record<string, string> {
  const raw = process.env.BRAVO_TENANT_DATABASE_MAP;
  if (!raw) return {};
  if (raw.length > 32000) throw new Error('Invalid target configuration');
  const parsed: unknown = JSON.parse(raw);
  if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed) || Object.keys(parsed).length > 50) throw new Error('Invalid target configuration');
  const entries = Object.entries(parsed);
  for (const [key, value] of entries) {
    if (!/^[a-z0-9][a-z0-9_-]{0,47}$/.test(key) || typeof value !== 'string') throw new Error('Invalid target configuration');
    const url = new URL(value);
    if (!['postgres:', 'postgresql:'].includes(url.protocol) || !url.hostname || !url.username || url.pathname === '/') throw new Error('Invalid target configuration');
    // Best-effort guard; aliases can still refer to the same database.
    for (const reserved of [process.env.CENTRAL_DATABASE_URL, process.env.DATABASE_URL]) {
      if (!reserved) continue;
      const other = new URL(reserved);
      if (url.hostname.toLowerCase() === other.hostname.toLowerCase() && (url.port || '5432') === (other.port || '5432') && url.pathname === other.pathname) throw new Error('Target overlaps an existing database');
    }
  }
  return Object.fromEntries(entries) as Record<string, string>;
}

export function platformTargetNames(): string[] { return Object.keys(configuredTargets()).sort(); }
export async function resolvePlatformTarget(ref: string): Promise<string> {
  const targets = configuredTargets();
  if (!Object.prototype.hasOwnProperty.call(targets, ref)) throw new Error('Unknown target');
  return targets[ref];
}

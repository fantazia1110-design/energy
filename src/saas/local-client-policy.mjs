// Explicit, experimental single-company mode. This does not establish production readiness.
const CONFLICTING = ['BRAVO_SAAS_MODE','BRAVO_TENANT_ROUTING_REQUIRED','BRAVO_TENANT_PILOT_API','BRAVO_PLATFORM_API','BRAVO_PREVIEW','BRAVO_PREVIEW_RUNTIME','BRAVO_DEMO_NO_LOGIN'];
export function localClientMode(env = process.env) { return env.BRAVO_LOCAL_CLIENT_MODE === '1'; }
export function localClientConflict(env = process.env) {
  return localClientMode(env) && CONFLICTING.some(key => env[key] === '1');
}
export function localClientBlockedPath(pathname) {
  if (typeof pathname !== 'string' || !pathname.startsWith('/')) return true;
  let path;
  try { path = decodeURIComponent(pathname); } catch { return true; }
  // Reject encoded separators and backslashes instead of attempting ambiguous normalization.
  if (path.includes('\\') || /%2f|%5c/i.test(pathname) || path.includes('//')) return true;
  return /^\/(?:api\/)?(?:platform|tenant-pilot)(?:\/|$)/i.test(path);
}

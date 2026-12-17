// This is a deliberately shared administrator session for disposable Arena
// development data only. Never enable it for customers or private data.
export function previewAutoLoginAllowed(env = process.env) {
  return env.NODE_ENV === 'development' && !!env.E2B_SANDBOX && env.BRAVO_PREVIEW_RUNTIME === '1' &&
    env.BRAVO_DEMO_NO_LOGIN === '1' && env.BRAVO_PREVIEW_AUTOLOGIN === '1' &&
    env.BRAVO_LOCAL_CLIENT_MODE !== '1' && env.BRAVO_SAAS_MODE !== '1' && env.BRAVO_TENANT_ROUTING_REQUIRED !== '1' &&
    /^[A-Za-z0-9_-]{43}$/.test(env.BRAVO_PREVIEW_SESSION_TOKEN || '');
}

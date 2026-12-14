# Stable preview and live updates

## Run

```sh
npm run build:preview
PORT=5000 npm run start:preview
```

For subsequent source updates, **leave the preview running** and run only:

```sh
npm run build:preview
```

Do not stop the preview for ordinary application updates. Development HMR is not enabled in production mode.

## Update architecture

- Gateway stays on 0.0.0.0:5000. Production backends alternate internal loopback ports 5001/5002.
- Builder alternates isolated `.cache/preview-blue` / `.cache/preview-green` output folders, leaving the active output untouched.
- A lock prevents simultaneous build commands. On failure the active output is unchanged. A build interrupted with SIGKILL can leave `.cache/preview-build.lock`; confirm no build is running before removing this stale lock.
- Build workers run with lower CPU priority (nice 15); heap limit 1536MiB and single build CPU configuration bound resource use.
- Build completion requests SIGUSR2 on the verified supervisor PID. The supervisor starts the candidate and checks `/api/app-version` against its BUILD_ID before changing the upstream destination.
- The active-build pointer is updated only after readiness. Failed candidate readiness retains the old backend. Build command waits for activation confirmation before reporting success.
- Old backend gets 30 seconds to drain existing requests, then shuts down. Writes are never automatically replayed.
- Existing `.cache/production-next` is a backwards-compatible initial build fallback.
- Authentication remains in production mode. Runtime database and environment are required.
- Build artifacts and pointer/PID files live under ignored `.cache`; rebuild after workspace restoration. Do not delete either build slot while the supervisor uses it.

## Incident and evidence (2026-12-11)

User reported Cloudflare 502 at 20:12:20 UTC, Ray `a68724c4ea2ebaf4`. At 20:12:43 local application returned HTTP 200 (~16ms), production Next RSS ~146MiB. This does not establish the external ingress incident cause. Earlier manual stop/build/start updates created avoidable multi-minute periods with no listener. Those update-time gaps are addressed by the persistent gateway and isolated-build workflow.

Verification:

- Gateway tests: 7/7, including changing backend without closing the listener and completing an old in-flight response after the switch.
- First live build: successful activation; 387 local read probes, one 10-second timeout under build load, max successful latency 2906ms. The timeout prompted lower build priority.
- Second live build with lowered priority: 223 seconds, **439 read probes, zero errors**, max successful latency 2659ms. BUILD_ID changed from `it15kG2RygnkASEAn0JiB` to `5kKruwUej_lSSZhCSiVqx`; the gateway process/listener remained running throughout.
- Runtime/config lint, Node syntax checks and whitespace checks passed.

Earlier production UI validation: formula picker and header/search suites passed at phone/tablet/desktop widths. Financial data was not intentionally mutated by availability probes.

## Limits

These are local availability measurements, not public-path validation or an uptime guarantee. The sandbox only allows outbound connections to approved package/GitHub hosts, so the public e2b.app/Cloudflare path could not be independently tested here. A Cloudflare Ray cannot be investigated without platform ingress logs. An E2B sandbox suspension or external gateway failure cannot be prevented by this repository. For service-level always-on availability, use managed hosting and an external persistent database rather than relying on an editing sandbox.

Hashed assets from a previous version are not guaranteed available forever after a switch; the existing client version sync refreshes clients. In-flight operations exceeding the drain window may disconnect; check their outcome before retrying writes. The production backend restart supervisor does not protect against the entire sandbox or gateway process being terminated.

## Local automatic Git saves

`npm run autocommit` watches source, scripts, tests, documentation and key configuration files. It commits after 15 seconds without a watched change, with a 30-second polling fallback. It stays on the branch on which it started and never switches branches or pushes to a remote. Standard Git ignore rules exclude local environment files and runtime/build data. The watcher only runs while its process and sandbox remain alive; restart it after restoring a workspace. Auto-save commits are checkpoints, not proof that tests passed.

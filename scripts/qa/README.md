# scripts/qa: visual and runtime QA helpers

Needs: Node 20+, `playwright-core` (already a dependency), Google Chrome (`CHROME_PATH` if not on the default path), python3 + Pillow, a Postgres server.

1. Take screenshots before a change: `bash scripts/qa/run.sh node scripts/qa/shots.mjs /tmp/before 0 41`
2. Make the change, then: `bash scripts/qa/run.sh node scripts/qa/shots.mjs /tmp/after 0 41`
3. Compare: `node scripts/qa/diff.mjs /tmp/before /tmp/after`

41 static routes under /detergents, desktop 1440 and mobile 390, animations frozen. Demo data comes from `npm run seed:demo`.
Runtime tests: after `run.sh` starts the app on a database named `bravo_idem_test`, the scripts in scripts/tests/ (e2e-integration.mjs etc.) can be run against http://127.0.0.1:3477.
`extract-important.mjs` and `analyze-important.mjs` are experimental (findings in the PR description).

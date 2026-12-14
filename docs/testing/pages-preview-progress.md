# GitHub Pages interactive preview — current coverage

Implemented:
- Explicit `beforeInteractive` loading of demo scripts in static exports only. The former workflow silently searched for a meta tag no longer present.
- Prefix font CSS URLs and preload links with the Pages base path; no typography or viewport dimensions changed.
- Section-linked synthetic formulas, versions, products, ingredients, containers and three manufacturing orders per section.
- Production detail/formula IDs match exported static routes.
- Read-only manufacturing plan simulation: weight/count units, material costs, single packaging cost, availability and shortages. Volume conversion is rejected rather than assigning an undocumented density.
- Versioned localStorage for legacy supported dataset CRUD, reload recovery, quota errors and an explicit demo notice/reset control.
- Unknown API requests return explicit unsupported errors, not fabricated success.

Not complete:
- Creating/editing/executing manufacturing orders is explicitly disabled (501); no stock reservations or financial movements are simulated yet.
- Arbitrary newly created entity IDs do not yet have exported detail routes. Local list persistence is not a guarantee that every new detail URL works.
- Accounting/POS still include older session-only mock state, not a full coherent persistent ERP simulator.
- Full visual parity and every module workflow have not yet been browser-audited.
- Deployment requires merging and a successful Pages run; source changes alone are not deployment confirmation.

Validation:
- `node scripts/tests/pages-demo-runtime.mjs`: linked data, scope, units, cost scaling, validation, missing/unsupported operations and reload persistence passed without any network/database.
- TypeScript and typography guard passed.
- Isolated static export build passed; output HTML includes both demo scripts and prefixed font preloads. All nine seeded production detail routes exist.
- No real customer, stock or financial data was copied to the public demo.

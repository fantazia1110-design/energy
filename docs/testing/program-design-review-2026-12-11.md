# Program-wide design review — 2026-12-11

## Scope and decisions

User requested proactive program-wide organization, consistent gradients and functional/design testing. Applied the same 145-degree two-stop gradient treatment across semantic hues, not an all-amber recoloring. Section hues and red destructive controls remain meaningful. Page headers/content remain white as previously requested. Existing financial and permission behavior was not intentionally changed.

## Implementation

- `24-unified-surfaces.css`: centralized gradient geometry for buttons, header icons, statistics, badges, table headings, selected tabs, view toggles, navigation icons and active filter chips.
- `Button.tsx`: header/action buttons provide their actual action tone, so a red delete button does not inherit an unrelated section color. Existing approved amber actions retain their exact #fbbf24 → #d97706 reference.
- Inactive tabs stay outlined/white; selected tabs are filled and underlined. Pricing location caption explicitly escapes the old absolute-positioned shine pseudo-element.
- Consistent 44px header action/view-toggle touch targets; inherited central typography retained.
- Mobile shared header actions use paired columns and full-width search. Existing three-action pricing history layout retained.
- Removed legacy fit-zoom from headers: desktop header text/controls wrap at natural size instead of shrinking the whole header into miniature text. Visually inspected supplier mobile, pricing mobile and cosmetics raw-materials desktop screenshots locally.
- Quality cards no longer move out of alignment on hover/selection.
- Previously centralized search contract remains active: white inputs, readable hints/text, non-overlapping static icons, section-colored focus.

## Build/runtime repair found during the review

A live build was terminated during TypeScript checking; the active application stayed available. A leftover build worker was stopped. Stable builds now use `tsconfig.preview.json` with scoped source/test/generated-type includes rather than scanning broad historical build output trees. This does not disable type checking. Build subprocesses have their own process group, cleaned on exit to prevent orphan workers. Subsequent builds completed and activated through the persistent blue/green gateway without stopping port 5000.

## Verification

- All **204 non-parameterized static application routes** returned HTTP 200; repeated on the final build.
- Broad browser review: **150/150 passed** (25 destinations × 3 sections × 320/1440 widths). Checks include HTTP response, rendered heading, page overflow, white headers, gradient presence and unhandled page JavaScript errors. This broad run preceded the final header zoom/caption polish; final scoped regression below followed it.
- Final UI regression on build `lBm6t0f-AbgF6b5_ZlHnk`: **46/46 passed** in 4.5 minutes. Covers approved amber actions, responsive formula fields and quality controls, formula importer, POS catalog/cart/payment UI without completing sales, current pricing location, compact history header, retained editor state across tabs, table action alignment, responsive tabs, search controls, badge skin/reduced motion, invoice-line edits without save, and select keyboard/Escape behavior. Widths range from 320 to 1440 including tablet sizes.
- Domain golden suites: **308 assertions passed** across domain/costing/pricing/weight/piece calculations.
- Gateway tests: **7/7 passed**, including in-flight response preservation on upstream switch and no replay of writes.
- Scoped ESLint, production TypeScript checking and whitespace check passed.
- End-of-review local health reports gateway ready/backend listening; port 5000 remains running.

## Failures encountered, not hidden

Early regressions found synthesized amber on picker actions, hover movement of quality cards and unsettled animation geometry in assertions. Amber overrides and stable quality positioning were corrected; geometry checks now poll for settled layout rather than sampling an animation frame. Initial heavy concurrent runs also saw empty data/shift displays and missing table rows; final isolated regression passed. Those transient read failures do not prove an underlying data-service issue is permanently fixed.

## Boundaries

No claim that every possible record, dynamic detail URL, permission role or financial transaction was tested. Browser flows did not intentionally submit/save financial operations, change stock, close/open shifts or mutate balances. A route HTTP 200 alone is not proof every feature works; it is complemented by the browser interaction suites above. External exchange-rate availability and public Cloudflare/E2B ingress are not validated by local tests. Production source changes still require `npm run build:preview`, leaving the running gateway up.

## Follow-up: table whitespace, centering and hover

User screenshot showed intrinsic RTL tables leaving a large unused rail. `25-table-balance.css` replaces `width:max-content` with full viewport width for full/horizontal tables (keeping natural horizontal overflow when necessary), centers header/data content, and sizes action rails by their actual one/two/three-button footprint. Physical hover transforms on rows, cells and action buttons are replaced by stable tint/brightness feedback. Keyboard focus remains visible. Mobile record layout remains available.

Final build: `9alJiJJ4b5dCHFUySD7Gm`, activated without stopping the public listener. Follow-up suite **18/18 passed** across 320/390/768/849/1024/1440, covering pricing header regression and table width/centering, action containment and same-row alignment. Strengthened hover checks then passed **9/9** on formulas, raw materials and suppliers: actual row background changes, button brightness changes, no transform or dimension change. One earlier raw-materials read displayed no rows; isolated retry and final full suite passed. No financial writes were submitted.

### Confirmed RTL end-of-scroll root cause (second screenshot)

Reproduced on raw-materials at 849px **after scrolling to the leftmost end**, which previous tests did not cover. Table width 1228.28px, but scrollWidth 1509px. Legacy heading `th::before` translated -100%, adding approximately 281px of invisible scrollable overflow. The last heading's pseudo-layer width matched the blank rail. Suppressing heading before/after shine layers reduced the table left edge from 307.72px to 26.72px against viewport edge 27px. No injected CSS was used for the final verification screenshot.

Final build `UBCtG51LfpN6f6juM9DJP`: 18/18 tests passed. Strengthened tests now check both RTL scroll endpoints, scrollWidth versus actual table width, and absence of renewed overflow while hovering the final header. Row tint and button brightness checks, stable geometry, centered cells and action containment remain covered. Action-button shine is clipped within each button; headings retain their gradient and stable brightness hover, not the overflowing translated pseudo-element.

### Professional tabs redesign

`27-professional-tabs.css` provides a shared calm segmented rail, neutral inactive destinations, section-gradient active destination with an inset current-position edge, consistent icon/status sizing, paired mobile columns and stable hover/focus. Pricing retains its explicit current-location caption. All styling is shared by PageTabs/FormTabs. TabBar now supports RTL-aware arrows and Home/End with active-tab roving tabindex; focus follows replacement tab strips when pricing panels switch. No financial persistence was invoked.

Fourteen layout/state/retained-editor tests passed at 320/390/768/1440; after the final focus-following refinement, four strengthened keyboard tests passed on final build `cHWR6CZn0c4vvn6IaKQWX`. Source lint/whitespace and production build/type checking passed. Port 5000 stayed running during build/activation.

### Single purchases-reference tab template

All PageTabs and FormTabs now explicitly render the same `data-tabs-template="standard"` TabBar. Removed the purchases-only legacy PageTabs class and screen-specific pricing caption in favor of the same active-state presentation everywhere. Shared dimensions, spacing, 3D icons, keyboard support and form completion badges remain. Tested equivalent tab geometry on purchases, inventory, raw materials, pricing, raw-material creation and supplier creation at 320/390/1440 (3 matrix tests, 18 page/width combinations); all passed. Ten additional pricing/editor/keyboard regressions passed on final build `SaVdfD_NXxI5SaHNhje7-`. Two initially selected form test routes had no tabs and were corrected to actual FormTabs consumers; no new unnecessary tabs were added to those forms.

### Header icons and form-colored close controls

Shared modal close SVG now resolves the modal's own `--sc` accent rather than a fixed slate color, on an opaque white button. Shared page/form/modal icon containers use the same rounded embossed section-colored chrome and white glyph; page icons retain the canonical 48px layout, form/modal icons use 44px. Build `_eCLrxYbUlt3tO2wR-A8Y` deployed without stopping port 5000. Fifteen browser tests passed: 10 page/form routes at mobile/desktop, amber importer close color and dismissal, purple packaging detail close color and dismissal, standard header geometry and pricing-history responsiveness. Inspected actual amber and packaging header screenshots. This is representative shared-component coverage, not an assertion that every application dialog was individually opened.

### Direct detail activation instead of View buttons

Removed explicit View actions from product card variants, supplier/formula/packaging/raw-material cards and the main list tables (including invoices, production and customers), plus legacy section-summary View controls. Cards and rows now expose a focusable detail surface supporting mouse/touch, Enter and Space. The shared handler ignores links, buttons, inputs, selection controls and text selection so edit/delete/print do not inadvertently open detail. Standard action columns no longer render the view kind. Existing modal-vs-detail-page behavior remains unchanged. Build `dVZcEHJfnKhUq7Lqs3w_0` is active on 5000. All 8 direct-details browser matrix tests passed: card/row activation and no View controls across 4 entity lists at 390/1440, plus keyboard detail navigation for formulas, invoices, production and customers. No save/payment/production mutation was performed. Updated packaging header regression to open via its card, not the removed View button.

### Customer action colors and individual deletion

Customer actions now use blue statement / green payment / amber edit / red delete, retaining 48px squares and a single action row. Added per-customer confirmation connected to the existing soft-delete API (deactivation, financial records preserved). Replaced the misleading local-only bulk deletion with the same persisted deactivation path, fixed its removal-set initialization, and retained rows on failed requests. Three browser cases passed at 390/1440, including cancel, mocked successful DELETE, and mocked failure. All DELETE requests were intercepted; no real customer or financial records were changed. Visually inspected the colored action table on deployed build `zWe__T_qDv8ZSnum0lz8J`.

### Reference button skin (statement-button design)

Added final shared `38-reference-buttons.css` for standard `.btn`, header actions, back/form actions, pricing guide controls and POS primary/secondary actions: solid semantic/section color, 10px corners, 42px minimum height, white circular 28px icon background, consistent spacing, restrained hover shadow and no shine/lift. Preserves separate square table-action template and native navigation/selection controls (tabs, dropdowns, switches, category strip) and modal close controls. Overrides previous gradient action styling intentionally in response to the new reference. Validated 3 browser tests covering 6 page/form routes at 390/1440 plus table exclusion, importer close/import styling and working guide toggle. Inspected actual PDF/save button screenshot. Build `lEHE7zSrRc2XOI0BjL1a8` is live on 5000. Historical amber-gradient test expectations predate this intentional design revision and were not asserted as a full-suite pass.

### Reference button hover and icon depth restored

Latest user revision keeps reference geometry but restores lift, stronger color-matched shadow and a swept hover highlight, plus embossed circular icon containers and SVG drop shadows. Table actions remain excluded. Respects reduced-motion preferences and explicit hover-off settings. Build `iU6So2fPu-6KWQp2MRNyv` deployed on 5000. Three reference geometry/function cases passed; dedicated hover, shine, icon-depth, reduced-motion and table-exclusion case passed on rerun after an initial transient empty customer list. Inspected hover screenshot. Icons use CSS depth effects, not new 3D model assets.

### Original header effect recipe, not a replacement approximation

Replaced the custom 0.65s hover sheen with the original shared `--ds-shine-gradient` / `--ds-fx-shine` (`shineSweep`, 1s), shared header transition and original color-matched 8px/16px shadow recipe. Kept the reference rectangle/circular icon geometry. Raised icon medallions now have stronger directional/inset depth and scale(1.1)/rotate(6deg) on pointer hover, with no nested double transformation. Fixed pseudo-element transform priority so keyframes can actually move the highlight. Reduced motion and explicit hover-off still disable motion. Three reference-button tests passed plus dedicated original-hover/depth test on deployed build `kybpa1XYvkjHIn13V9Y6Y`. Customer-list fixture isolates the hover test from intermittent empty API responses; no database writes.

### Raw-material price tab root-cause repair

The prices tab rendered `RawMaterialPricesView` (single-material history) without an id. Its previous unchecked detail fetch accepted the collection's array as an object and displayed an empty name/code/history. Switched the tab to the existing `RawMaterialPricesListView`. Unified list/header icon and search, removed redundant history action buttons in favor of clickable/keyboard-accessible rows. Detail loading now requires an id, HTTP success and a real object id, with explicit load errors and readable name/code fallbacks. Unified history FormCard/empty state/modal accents. Price saving now validates date/price, waits for server confirmation, prevents duplicate submission and retains form data on error instead of announcing success before an unchecked POST. Supplier selection sends an actual supplier id, not an unsaved free-text name. New rows use server data and are date-sorted.

Build `FbMh32s-DeXF2aauL-J4C` active on port 5000. Four browser cases passed: price tab/list/search/row navigation at 390/1440, invalid-price and failed/successful mocked save, and 404 state. All price writes were mocked; no live price changes. Also opened `/detergents/raw-materials/prices` against real local data and inspected screenshot showing 10 loaded materials with names/codes/prices. Source lint and diff whitespace checks passed.

### Tabs must follow the header

Common PageHeader/SectionHeaderBar expose a fallback tab slot after the header. TabsDock searches its nearest page scope, prefers an explicit table slot, and never renders the tab bar at its pre-header source location (including initial render). Verified six routes and raw-material tab switching at 390/1440 via two passing matrix tests in `tabs-after-header.spec.ts`. Build `RPl-nyvZwcAFj1lm1zZ6G` active on 5000.

### Manufacturing ledger rebuild
- Reorganized batch/product/formula, planned vs actual quantities, waste, schedule, costs, status and shared actions. GET now supplies actual product codes, formula versions and units.
- Isolated measurement layout from legacy table CSS; units remain below values, currencies below costs; horizontal table scrolling on narrow screens.
- Preview activated `_5kvdl8_CP-JhxQ5m2MLT` with uninterrupted port 5000 gateway.
- `e2e/production-table.spec.ts`: 2 passed (390/1440px), real rows, unit placement, no document overflow, matching/empty search, filter panel/reset and detail navigation. Non-read API requests blocked; no production start/completion or financial writes.
- Targeted ESLint and git diff --check passed.

### Production order: formula first, packaging second
- Replaced the dense batch detail summary/duplicate tables with a quantity-driven read-only plan, then two stages: formula raw materials (stored percentages) and packaging. Availability loads automatically and stale preview requests are cancelled.
- Each stage shows required/available/missing stock and a shortage-statement modal. Saved-order printing now accepts the preview quantity and phase; create/edit has a shared printable shortage statement without creating an order.
- Create/edit separates raw materials from packaging, adds formula percentages and a next-stage control. Existing execution/quality operations remain in a collapsed section, explicitly applying to the saved order quantity, not preview quantity.
- Shared production service exposes the actual stored ingredient percentage; stock quantities/conversions/reservation logic unchanged.
- Build `ahyiLLB0Q7sgnBSnRJJ-N` activated on persistent port 5000. TypeScript, targeted ESLint and diff check passed.
- `e2e/production-order-workflow.spec.ts`: 4 passed, including 390/1440px real order previews, doubling requirements without changing percentages, missing-stock tables, zero-quantity recovery, packaging step, edit preview/print popup and phase-filtered print report. Tests block mutations (only the read-only preview POST allowed). No live order, inventory or financial changes.

### Factory visual workflow and readable typography
- Redesigned order detail into a production overview, four-stage stepper (materials, manufacturing/mixing, packaging, completion/quality), stage-specific notices and organized ledgers. Uses program --sys-font, 15px/750 item typography, larger quantities, stacked unit badges, precise raw-material quantities.
- Added stage entrance transitions, dimensional step hover, running-machine animation tied to actual persisted execution status, reduced-motion support and responsive two-column stage cards.
- Availability readiness is explicitly distinct from production execution. Start disabled for preview mismatch, incomplete material/packaging availability or closed/running states. Existing inventory start reserves both raw and packaging (clearly disclosed); stage navigation itself never changes stock.
- Activated `ThL8T3JE1ntcJ39AHq5DY` on port 5000. Five browser tests passed, including program font size/weight, stage navigation, real previews/shortage prints. Dedicated state test fixtures the GET status to avoid concurrent live status changes. Non-read writes remain blocked. Targeted lint/diff checks passed.

### Stronger factory colors/effects
- Saturated teal production overview; four distinctive stage gradients (teal/blue/orange/green), white labels, dimensional icons, forward-pop hover, active-stage outline and animated sheen. Stage panel header follows the selected stage color; ledgers retain readable white surfaces and bold program typography.
- Reduced-motion suppresses sheen/hover transforms. Fixed missing deep-blue palette token via derived program-blue shade.
- Activated `_5rKNKEm0S_VUrWxvfa8r` on port 5000; six browser tests passed (including all four computed gradients and reduced-motion behavior), diff check clean. No manufacturing/inventory mutations performed.

### Packaging readiness before manufacturing
- Reordered rail: materials → packaging selection/availability → manufacturing → completion/QC. Added progress bar and explicit ready/shortage/pending/running/completed text (not color alone).
- Packaging cards show saved item name/code/image and allow including/excluding linked product packaging before execution. Server rejects packaging selection edits on reserved/running/closed batches. Symbolic SVG thumbnails explicitly labeled as placeholders; no invented stock photos or item names.
- Optional packaging responsibility declaration requires a note, is persisted in formulaSnapshot and start audit. Server still blocks raw-material shortages. With declaration, unavailable packaging is NOT reserved and no inventory is fabricated; completion still requires actual receipt/stock. Declaration remains in completed snapshot. UI discloses this limitation.
- Seven browser tests passed, including mocked shortage/start payload (no real start), packaging readiness gate, stage order, real read-only quantity/print previews and responsive rendering. Type/lint/build/diff checks passed. No live inventory/manufacturing mutations tested. Production build `Q_bz9QcvQuPF4BsTMH0xE` active on persistent port 5000.

### State-driven stage colors and 3D numbers
- Production rail now colors by semantic status instead of stage identity: ready/complete green, shortage red, running amber gradient, pending slate. Current selection uses an outline without overriding status color.
- Enlarged high-contrast numbered discs (20px desktop/18px mobile), dimensional icon tiles with layered shadows/perspective and forward hover. Retains text labels and reduced-motion fallback.
- Build `J3ylpZqhbPevvSqh8_KDR` active on 5000. Seven browser tests passed; typography/gradient test now checks equal-status colors rather than four arbitrary stage colors. Screenshots inspected. Lint/diff clean; no real writes.

### Readable guidance and production power console
- Replaced tiny preview disclaimer with two prominent icon-led guidance panels explaining proportional calculation vs explicit save, using bold readable program typography.
- Replaced crowded arrow sentence with a production console: large percentage ring, segmented rail, four numbered milestone tiles, next-action guidance and a navigation-only CTA. Four milestones each contribute 25% (materials ready, packaging ready, manufacturing started, completion). Completed=100%, cancelled=0%; labeled as pathway progress, NOT actual produced quantity. Preview differences explicitly labeled.
- Final build `8gphDAIMmisZmkVsR4Kex` active on 5000. Eight browser tests passed including deterministic 50/75/100/0 milestone states and navigation invariance; existing responsive, shortage, print and declaration safety tests retained. Type/lint/diff checks passed and desktop screenshot inspected. No live mutations performed.

### Unified animated production console
- Merged the duplicated milestone list and external stage rail: a single console now contains the percentage meter, segmented bar, four clickable semantic-status cards (each showing its 25% contribution), and next-step action.
- Added staggered entrances, forward 3D icon/card hover, hover/focus gloss, running icon movement, meter depth hover, progress-flow sheen and panel/tag highlighting. Reduced-motion disables the added motion; navigation remains non-mutating.
- Build `F3-6U1RIVegbpuOnHg8UZ` active on persistent port 5000. Nine browser tests passed including single-rail containment, hover transform and reduced-motion checks; responsive/data/print/declaration checks retained. Desktop screenshot inspected; targeted lint/diff passed. No live inventory writes.

### Shared form motion diagnosis and state-responsive production theme
- Browser inspection confirmed existing FormCard header-only hover still ran rmPillShine (1s). The full-card lift was scoped to `.form-tinted` with section exclusions, and generic `.card:hover` only supplied shadow. Therefore the issue reproduced as inconsistent/missing whole-form feedback, not a proven universal animation shutdown. Reduced-motion and hover-off preferences remain honored.
- Added canonical `bravo-form-surface` marker in shared FormCard and stylesheet42: body/header hover triggers repeated header shine, full-card depth/lift/shadow and 3D icon pop, with focused inputs kept spatially stable. No blanket generic table/card transforms.
- Production root accent now reflects status (complete/ready green, shortages red, running amber, cancelled slate); each step independently retains its status color. Meter gains explicit 0/25/50/75/100 scale and smooth numerical hover emphasis.
- Build `4etgtrl6oSpSBvoUCYrer` active on5000. Ten browser tests passed, including shared form body-hover sheen on production-edit and raw-material-new, plus reduced-motion fallback. TypeScript passed. No live writes.

### Rebuilt execution/quality review
- Replaced dense editable-status form/action cluster with four numbered canonical FormCards: produced quantity, waste/reason, costs using shared MeasureField, quality review. Desktop two-column aligned grid; phone stacked. Fixed legacy consecutive-card spacing in these grids.
- Saved-order quantity and persisted status displayed separately. Removed editable status from ordinary save payload, preventing accidental completed/cancelled transitions via save. Closed orders disable editing.
- Separate save bar, contextual operation controls (only relevant start/pause/resume), and explicit final approval with quantity/quality/running checklist. Completion requires positive actual quantity, quality notes and active non-paused execution; existing confirmation still required. Save does not initiate inventory movements; completion still uses existing server transaction.
- Build `5911EHPCA64lMdAgJOLNO` active on5000. Full initial suite14 passed; final targeted6 passed including review at390/1440, aligned desktop cards, mocked save payload lacking status/action, disabled/enabled quality gating and confirmation without actual completion. Type/lint/diff checks passed. No real mutations.

### Cost-field clipping from screenshot
- Confirmed execution MeasureField input was squeezed to ~42px inside a ~203px wrapper, with currency badge displaced below the border. Added scoped flex sizing/reset so input uses remaining width and currency stays inside its own field.
- Activated `xMcF0z8aQme38UEl7gV6P` on5000. Review tests passed at390/1440 with assertions for >100px input width, unclipped value, badge containment and vertical alignment. Updated screenshot visually inspected; no data modified.

### Manufacturing by litres/kilograms and complete order costing
- Added DB-backed weight/volume unit selector to create/edit and read-only detail preview. Server converts requested bulk amount to formula unit with strict density requirement for mass/volume conversions, then derives equivalent product output quantity from package size. Legacy output-count orders retain original semantics; inventory output remains in product units. Requested amount/unit stored in plan snapshot and preserved through plan rebuilds. Preview/availability use the same conversion engine; shortage printing receives normalized output quantity.
- Create/edit now send selected quantityUnitId and operating costs. Transactional create/update normalize planned output quantity, recalculate plans, store six operating-cost categories and total/unit costs. Packaging-only recalculations retain existing operating costs. Completion receives operating costs and rejects negative values; final accounting remains based on actual consumption/output. No negative/phantom stock added.
- Raw/pack ledgers now show stock-unit price and each line's cost. Shared cost controls expose labor, electricity, water, transport, overhead and other costs; summary shows raw+packaging+operations, grand total, product-unit cost and formula-unit (e.g. litre) cost. Pricing uses actual product output count (not sum of different packaging items).
- Shared cost inputs use full-width editable numbers with contained currency badges; corrected operating-field alignment. Added optional id to MeasureField for accessible labels.
- Full suite17 passed on prior build, final6 targeted passed on activated build `1ZK9XX9ygSNeaKqcA3Yg6` (5000). Tests: real read-only 10L=10000mL plans, 20L double-cost, invalid piece-unit rejected; mocked edit payload includes unit+operating costs; responsive preview/review regression. Read-only manual10kg preview used stored density, producing9.900990L. Type/lint/diff passed. Actual create/save/complete NOT executed against live DB; mock writes only.

### Program-wide adjacent field alignment
- Reproduced screenshot defect: second production quantity Field had18.4px top margin from kernel `.input-group + .input-group`; the existing reset recognized only a literal `.grid` class, not custom CSS grid containers.
- Canonical Field now registers its parent with a shared reference-counted layout observer. Actual grid/inline-grid and horizontal flex parents receive data-field-layout=row; row children have zero sibling top margin. Vertical stacks retain existing spacing. Handles parent class/style and responsive changes; observers/listeners clean up on last unmount. No polling or input-value reads.
- Updated kernel row exception and shared stylesheet42, avoiding screen-specific alignment patches.
- Build `pW-G18Luo7tKLBJZh5VYd` active on5000. Four alignment tests passed across production-detail/edit and raw-material-new at390/1200/1440 plus custom row→stack→row changes. Six regression tests passed for cost review, unit/cost payload and non-overlap. Lint/diff clean; no live writes.

### Linked statistics and page consistency review
- Batch stat now displays requested amount in selected unit (kg/L/mL), with formula-unit equivalent separately shown; ingredient count remains a count, contextualized to selected production amount. Packaging shows types and actual required-piece total. Ledger/modal captions carry units; stale responses are excluded by quantity/unit fingerprint.
- Found and fixed cross-context costing: execution review now loads a separate saved-order plan; changing preview amount/unit no longer changes saved-order raw/packaging costs. Explicit product-unit labels on actual/waste fields. Missing saved plan does not silently substitute preview values.
- Packaging stock requirements rounded upward to whole pieces using fixed-point integer arithmetic (no fractional bottles/closures), disclosed next to theoretical equivalent product quantity.
- Full25-test run:24 passed, one strict76px assertion differed by0.00012px due transform/subpixel rounding; changed to tolerance and targeted3 passed. Final8 relevant regressions passed on build `HyLiEWyEfLOMWff-iOb60` (5000), including kg/L/mL stats, invariant saved execution costs, whole packaging pieces, responsive ratios/prints, review and action geometry. Type/lint/diff clean. No real writes.

## Order-driven manufacturing and saved operating formulas — 2026-12-12

Implemented the corrected model: recipe percentages are not an order quantity. New manufacturing forms open with blank order size, measurement unit, piece size and piece unit. Recipe import into pricing clears the order size/piece count rather than reusing a previous pricing run. Removed invented fallback stock (10000/1000) for missing imported materials and automatic category creation on opening a product form.

- Explicit per-order `pieceSize`/`pieceUnitId` pass through preview/create/edit, persist in the order snapshot, and are reused when rebuilding the saved plan and actual consumption. Whole-piece division is fixed-point integer division; unpacked remainder is exposed separately and never rounded up into saleable stock. Explicit piece-mode completion rejects fractional output.
- Creation/editing reject mixing a new piece size into an existing product SKU of a different size. A distinct product card is required for a distinct size. This is an intentional inventory/POS integrity guard, not a fixed order quantity.
- Packaging responsibility is no longer a start bypass: all mandatory shortages block start, in the service as well as the UI. The form's warning modal includes all missing ingredients/packaging, required/available/missing quantities and print.
- Manufacturing now requires source/destination warehouses before start and checks source-warehouse balances. Completion wraps each stock movement with locked before/after warehouse reconciliation; a missing/short/unsynchronized warehouse movement throws within the caller's transaction, rolling back total stock, warehouse stock, consumption records and output together. No change to the legacy inventory synchronization policy outside manufacturing.
- Existing transactional completion still posts raw/pack consumption and actual finished output, costs and source batch. Manufactured product cards are identified as «منتجاتنا». No test performed a real completion or inventory adjustment.
- Added «التركيبات بالتشغيل» pricing tab with saved labor/electricity/water/transport/overhead/other and reopen action. «حفظ التركيبة بالتشغيل» now calls `/api/formula-pricing`, with session/CSRF checks, server formula percentage/material/unit validation, organization-scoped transactional formula/version + pricing snapshot storage and audit. Pricing snapshots use namespaced existing settings storage; no schema migration is needed. Local browser cache is updated only after server success, not used as proof of persistence.
- Formula detail and saved pricing tab link to manufacture-by-formula. A uniquely linked product is selected; order quantity remains blank. If no product SKU exists the workflow explicitly asks for a zero-stock product card, its size and packaging instead of inventing a product/pack size. The product form links the selected formula/name and starts with zero stock. This is not an automatic end-to-end SKU creation wizard: card setup remains an explicit step; pricing/image/packaging details are edited with the existing product form.

Validation: TypeScript and targeted ESLint clean. Latest live build `yfG0lh9US4O4djKqpLDxT`, activated on stable port 5000. Latest full suite: 27/28 pass; one intermittent initial GET/availability failure in the saved-cost statistics test (once showed unavailable order, another run showed loading dash). Isolated saved-cost test passed, and rerun of preceding layout test + saved-cost test passed (2/2). New tests cover explicit piece sizing/remainder, blank new-order inputs and server-loaded operating-formula tab. Earlier targeted 5/5 passed for printable combined shortage, edit cost payload, piece math, blank fields and server tab. All write endpoints intercepted except read-only preview POSTs. Server save route validated by typecheck/lint; real authenticated database writes and real inventory/POS transactions were deliberately not exercised.

Build stability: increased heap is optional via `PREVIEW_BUILD_HEAP_MB`; stable webpack worker is isolated to release compilation so its heap is released before TypeScript. One cached build exhausted 1280MB and one 1792MB build was killed; inactive webpack cache cleared and 1536MB build succeeded, with old gateway kept online throughout.

### Ready recipe selection inside manufacturing
- Replaced list's route-to-formulas start action with an in-place, manufacturing-accent modal. Two server-backed sources: registered formulas and database-saved costing/operating formulas; searchable, explicit loading/error/empty states, no local/seed fallback. Selecting a recipe continues to a blank-size manufacturing order, not the formulas section.
- New-order screen also exposes the same picker and clears previous order size/unit, piece spec and packaging overrides when changing recipes. A uniquely linked product may be selected, not a manufactured quantity.
- Entry choices now use solid manufacturing section color with readable white text. List table renamed to planned quantity and explicit «سجل طلبيات التصنيع» context; removed vague «كمية الأمر المحفوظة» annotation. Stored order/piece specs shown only when present; historical orders untouched.
- Typecheck/targeted ESLint/diff checks passed; four tests passed (mobile/desktop list, blank new order, both modal sources and selection flow). Screenshots inspected in `.cache/browser/production-entry-list-{390,1440}.png`. Live activation verified by build script; no inventory/order writes in tests.

### Strict typography correction
- Removed fixed font-size overrides from shared header/search and manufacturing workflow CSS; semantic roles live in `21-typography.css`, imported after component skins.
- Shared dropdowns, modal controls and table text use the UI font token; semantic sizes respond to `--font-scale`, weights to `data-fw`. Number primitives retain dedicated number fonts outside these text roles.
- Shortage print inherits the live dialog font and computed table size instead of Arial.
- `npm run typography:check` (also in lint) blocks increases in literal font sizes/families per source file. Existing legacy debt is budgeted, not claimed migrated. This is a ratchet, not proof that all old screens have been normalized.
- Typecheck, scoped ESLint, build and typography guard passed. Read-only browser audit checks shared dropdown font family and scale changes without saving settings or financial/inventory writes.

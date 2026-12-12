# Workspace quality review — 2026-12-10

## Scope and safety
Targeted review of shared controls, mobile/desktop layouts and read-only ERP data services. This is **not** certification of every page or financial workflow. Existing uncommitted work was preserved. No invoices, sales, stock movements or payments were submitted by this review. Demo login created a session in the local preview database only.

## Fixes
- Shared `Select`: readable field text/icons on light surfaces across modules; accessible trigger/listbox/search names and relationship; Arrow keys/Home/End option navigation; Escape closes and restores focus; Tab exits the portal; Enter in search skips disabled options.
- Shared mobile workspace: numeric/text fields use at least 16px to avoid iOS focus zoom; selection options have touch-friendly minimum height; focus rings; reduced-motion support for workspace effects.
- Invoice creation: mobile all-fields records instead of a wide editable table. Product, quantity, price, discount, total and removal are readable without horizontal scrolling. Money fields and their currency badges no longer overlap. Desktop keeps table layout. Editable lines never auto-paginate.
- Removed the POS-specific copy of select color rules after centralizing the fix.

## Verification
- `npm run test:domain`: 308 assertions passed across domain, costing, pricing, weight and pieces suites.
- 18 read-only API endpoints returned HTTP 200 and `success: true`, using the local demo session: products, materials, customers, suppliers, inventory movements, packaging, POS lookup, warehouses, transfers, stocktakes, purchase orders, receipts, purchasing summary, production batches, shifts, held sales, settings and formulas.
- Combined browser suite: 27/28 passed initially; the first 320px navigation test timed out waiting for cold-loaded data. It passed on an isolated rerun. This is not an uninterrupted 28/28 run.
- New workspace tests: 4/4 passed again after the final invoice field spacing changes (320/390/1440 invoice editing and shared select keyboard behavior).
- Existing browser suite covers POS, tables, badges, navigation clearance and tabs at widths from 320 to 1440px.
- Read-only route sampling: 18 additional routes returned 200 at 360/1440px with no uncaught page errors or document-level horizontal overflow; earlier sampling also reached dashboard, products, materials, suppliers and customers. Some legacy tables intentionally scroll within their containers. The audit's guessed `/detergents/pricing` URL was 404; it is not an existing page in the app tree and was not counted as a tested product page.
- TypeScript `tsc --noEmit --incremental false` passed with a 1280MB heap.
- Scoped ESLint and `git diff --check` passed.
- Invoice phone screenshot inspected after final spacing changes (temporary evidence under `.cache`, not committed).

## Limits and follow-up
- Full route audit did not complete: development compilation triggered memory-threshold restarts. Smaller sequential sampling recovered. Preview hosting is still a development server, not a production availability guarantee.
- External exchange-rate providers are blocked in this sandbox; the rates endpoint returns 502. No invented rates or silent financial fallback was added.
- Posting sales/invoices, receiving purchases, stock transfers, production completion, destructive actions, restore/backup and complete permission matrices require a separate isolated end-to-end transactional test plan. API GET success is not evidence that those write workflows are correct.
- No full production build or monolithic repository lint was claimed. Checks above are explicitly scoped.

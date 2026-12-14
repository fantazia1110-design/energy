# Shared table-action template

## Contract

- 48 × 48px square, 6px corner radius.
- 15px icon above the visible 11px label.
- Single horizontal action row with 8px gaps.
- White labels/icons, restrained gradient and shadow, visible keyboard focus.
- Blue: statements, print, download and open; green: payments, approval, receiving and start/completion; amber: edit; red: delete/cancel; violet: other secondary actions.
- Table-only styling; header actions and form footer buttons are not recolored.

## New code

Use `src/design/primitives/table/TableAction.tsx` with `label`, `icon`, `onClick` or `href`, and optional explicit `kind` (`info`, `success`, `edit`, `danger`, `secondary`). It preserves native button/link behavior and stops row activation when executing a separate action. Missing or disabled actions render disabled, not misleading clickable links.

The shared `actionsColumn` uses this component. Existing `Button` / `ButtonLink` row variants receive their semantic role from `actionKinds.ts`. Legacy table links are covered by the shared stylesheet using existing titles, routes and Lucide icon classes, without DOM mutation or per-page color dictionaries.

Styles: `src/design/styles/37-table-actions.css`.

## Validation

Playwright `e2e/table-actions-template.spec.ts`: central role resolver plus nine tables (customers, products, suppliers, packaging, raw materials, invoices, production, purchases, formulas) at 320/390/1440px. Checks 48px dimensions, label/icon layout, corner radius, semantic colors, single-row arrangement and no document overflow. One initial 390px run encountered an empty raw-material API response; its isolated rerun passed. The other width cases passed on their first run.

`e2e/customer-actions.spec.ts`: three additional regressions passed for distinct colors, cancel/no request, mocked successful DELETE and mocked failure retaining the row. No live deletion or financial mutation performed. Actual rendered customer action strip was visually inspected. Deployed build: `XbxnZ-USJ5W3WM-rZPccC` on port 5000.

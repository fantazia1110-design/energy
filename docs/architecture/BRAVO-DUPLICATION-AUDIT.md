# BRAVO — Duplication Audit

## Byte-identical groups

These are candidates only; thin route wrappers and migration distribution copies can be legitimate. No file has been deleted.

- `src/app/accounting/aging/page.tsx`, `src/app/cosmetics/accounting/aging/page.tsx`, `src/app/detergents/accounting/aging/page.tsx`, `src/app/perfumes/accounting/aging/page.tsx`
- `src/app/accounting/balance-sheet/page.tsx`, `src/app/cosmetics/accounting/balance-sheet/page.tsx`, `src/app/detergents/accounting/balance-sheet/page.tsx`, `src/app/perfumes/accounting/balance-sheet/page.tsx`
- `src/app/accounting/income-statement/page.tsx`, `src/app/cosmetics/accounting/income-statement/page.tsx`, `src/app/detergents/accounting/income-statement/page.tsx`, `src/app/perfumes/accounting/income-statement/page.tsx`
- `src/app/accounting/journal/page.tsx`, `src/app/cosmetics/accounting/journal/page.tsx`, `src/app/detergents/accounting/journal/page.tsx`, `src/app/perfumes/accounting/journal/page.tsx`
- `src/app/accounting/layout.tsx`, `src/app/cosmetics/accounting/layout.tsx`, `src/app/detergents/accounting/layout.tsx`, `src/app/perfumes/accounting/layout.tsx`
- `src/app/accounting/ledger/page.tsx`, `src/app/cosmetics/accounting/ledger/page.tsx`, `src/app/detergents/accounting/ledger/page.tsx`, `src/app/perfumes/accounting/ledger/page.tsx`
- `src/app/accounting/trial-balance/page.tsx`, `src/app/cosmetics/accounting/trial-balance/page.tsx`, `src/app/detergents/accounting/trial-balance/page.tsx`, `src/app/perfumes/accounting/trial-balance/page.tsx`
- `src/app/cosmetics/accounting/accounts/page.tsx`, `src/app/detergents/accounting/accounts/page.tsx`, `src/app/perfumes/accounting/accounts/page.tsx`

## Similarity / orphan limits

AST arithmetic inventory and no-incoming-import candidates are in source-audit.json. No-incoming does NOT prove unused (Next convention, Electron packaging, CLI scripts, string imports). Token similarity and semantic equivalence require manual review; NOT TESTED.

## Confirmed overlap requiring review

- Two template gate entrypoints (`template-check.cjs`, `.mjs`) have different policies.
- Currency conversion uses floats in currencies.ts; pricing.ts and pricing-totals.ts also use floats.
- Units are represented by units.ts / measurement-units.ts / units-server.ts with different trust and dimension contracts.
- Historical audit reports are claims, not present-tense test evidence.

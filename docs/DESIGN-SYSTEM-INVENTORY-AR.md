# جرد نظام تصميم BRAVO — CSS والتوكنات والمكوّنات وقائمة التغطية

> ملف مولّد آليًا — لا تحرّره يدويًا. إعادة التوليد: `node scripts/design-system-inventory.mjs`
> JSON كامل: `node scripts/design-system-inventory.mjs --json` · تحقق من الحداثة: `--check`
> بصمة المدخلات (SHA-256 على ملفات CSS وTS/TSX الممسوحة): `dbed7de4e7e42d99d5bc883a55db5a764968c5ebde5c3c3a302515da91fe0f0d`

## ملخص الأرقام

| البند | العدد |
| --- | --- |
| ملفات CSS (src) | 99 |
| أسطر CSS | 47473 |
| حجم CSS (بايت) | 2701960 |
| قواعد CSS | 8770 |
| تصريحات CSS | 36833 |
| `!important` | 10945 |
| محددات (selectors) إجمالًا | 10397 |
| محددات مكررة (مميزة) | 1120 |
| محددات مكررة عبر أكثر من ملف | 498 |
| كتل `@media` | 359 |
| `@keyframes` | 71 |
| `@font-face` | 10 |
| ألوان hex خام في CSS | 780 |
| توكنات معرّفة (مميزة / إجمالي التعريفات) | 4713 / 5285 |
| توكنات مستخدمة بـ `var()` (مميزة) | 5179 |
| مفاتيح لوحة P المولّدة | 1057 |
| مكوّنات سجل COMPONENT_REGISTRY | 48 |
| كتل BLOCK_REGISTRY | 5 |
| صفحات src/app (قوالب مسار) | 154 |
| منها داخل [section] × 3 أقسام | 73 × 3 |
| مسارات ملموسة بعد فك [section] | 300 |
| مسارات API (route.ts) | 106 |
| عناصر تنقّل رئيسية / فرعية | 16 / 43 |
| Views أقسام | 57 |
| وحدات src/sections / ملفاتها / صفحاتها | 20 / 88 / 49 |
| ملفات Tabs | 7 |
| ملفات مكوّنات Modal | 7 |

## 1) ملفات CSS كلها

«الترتيب» = موضع الاستيراد في `src/app/layout.tsx` (— = لا يُستورد من layout).

| الترتيب | الملف | أسطر | بايت | قواعد | تصريحات | !important | محددات | محددات مميزة | @media | توكنات معرّفة | hex |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| — | `src/design/screens/views.css` | 566 | 24752 | 83 | 507 | 24 | 89 | 83 | 1 | 31 | 0 |
| 2 | `src/design/styles/01-tokens-2.css` | 948 | 59526 | 91 | 826 | 92 | 97 | 76 | 12 | 531 | 0 |
| 3 | `src/design/styles/01-tokens-3.css` | 384 | 15405 | 6 | 308 | 0 | 6 | 1 | 0 | 308 | 0 |
| 1 | `src/design/styles/01-tokens.css` | 1382 | 53749 | 5 | 1304 | 0 | 5 | 2 | 0 | 1292 | 381 |
| 4 | `src/design/styles/02-fonts.css` | 166 | 10742 | 6 | 69 | 0 | 6 | 4 | 0 | 6 | 0 |
| 14 | `src/design/styles/03-kernel-10.css` | 1170 | 39367 | 178 | 677 | 38 | 197 | 185 | 1 | 16 | 0 |
| 6 | `src/design/styles/03-kernel-2.css` | 1366 | 58305 | 253 | 686 | 270 | 299 | 288 | 0 | 3 | 0 |
| 7 | `src/design/styles/03-kernel-3.css` | 1306 | 55941 | 191 | 684 | 218 | 307 | 292 | 0 | 14 | 0 |
| 8 | `src/design/styles/03-kernel-4.css` | 1398 | 56405 | 187 | 861 | 202 | 246 | 230 | 0 | 12 | 0 |
| 9 | `src/design/styles/03-kernel-5.css` | 1310 | 55963 | 205 | 1006 | 114 | 265 | 208 | 0 | 20 | 0 |
| 10 | `src/design/styles/03-kernel-6.css` | 1372 | 58220 | 184 | 759 | 235 | 256 | 197 | 0 | 21 | 0 |
| 11 | `src/design/styles/03-kernel-7.css` | 1393 | 57603 | 158 | 620 | 269 | 320 | 245 | 0 | 5 | 0 |
| 12 | `src/design/styles/03-kernel-8.css` | 1319 | 56583 | 172 | 689 | 91 | 205 | 193 | 1 | 7 | 0 |
| 13 | `src/design/styles/03-kernel-9.css` | 1352 | 52702 | 215 | 832 | 200 | 260 | 212 | 4 | 0 | 0 |
| 5 | `src/design/styles/03-kernel.css` | 1503 | 57568 | 189 | 737 | 76 | 240 | 223 | 0 | 59 | 0 |
| 15 | `src/design/styles/04-app-overrides.css` | 329 | 23885 | 62 | 91 | 50 | 144 | 137 | 3 | 3 | 0 |
| 17 | `src/design/styles/05-motion-2.css` | 729 | 35037 | 91 | 217 | 17 | 131 | 131 | 1 | 14 | 0 |
| 16 | `src/design/styles/05-motion.css` | 1390 | 55881 | 254 | 655 | 19 | 314 | 306 | 1 | 7 | 0 |
| 19 | `src/design/styles/06-data-views-2.css` | 1829 | 55855 | 238 | 979 | 90 | 260 | 256 | 0 | 1 | 0 |
| 20 | `src/design/styles/06-data-views-3.css` | 75 | 2094 | 9 | 41 | 1 | 10 | 10 | 1 | 0 | 0 |
| 18 | `src/design/styles/06-data-views.css` | 1174 | 58633 | 139 | 493 | 387 | 212 | 181 | 1 | 4 | 0 |
| 22 | `src/design/styles/07-components-2.css` | 493 | 52693 | 365 | 1369 | 0 | 366 | 366 | 0 | 28 | 0 |
| 23 | `src/design/styles/07-components-3.css` | 414 | 52432 | 315 | 1393 | 47 | 322 | 321 | 0 | 1 | 0 |
| 24 | `src/design/styles/07-components-4.css` | 497 | 53319 | 358 | 1235 | 33 | 363 | 363 | 0 | 4 | 0 |
| 25 | `src/design/styles/07-components-5.css` | 1477 | 67133 | 232 | 1173 | 257 | 301 | 284 | 0 | 374 | 0 |
| 26 | `src/design/styles/07-components-6.css` | 1462 | 57256 | 4 | 1269 | 0 | 4 | 1 | 0 | 1269 | 0 |
| 27 | `src/design/styles/07-components-7.css` | 730 | 34842 | 22 | 593 | 0 | 22 | 16 | 0 | 527 | 0 |
| 21 | `src/design/styles/07-components.css` | 951 | 54073 | 328 | 1310 | 2 | 332 | 326 | 1 | 11 | 0 |
| 29 | `src/design/styles/08-screens-2.css` | 958 | 54210 | 219 | 731 | 291 | 267 | 254 | 0 | 8 | 0 |
| 30 | `src/design/styles/08-screens-3.css` | 67 | 2348 | 12 | 57 | 0 | 12 | 12 | 0 | 0 | 0 |
| 28 | `src/design/styles/08-screens.css` | 766 | 52863 | 153 | 574 | 216 | 221 | 182 | 1 | 14 | 0 |
| 32 | `src/design/styles/09-parts-2.css` | 1322 | 55675 | 137 | 413 | 218 | 200 | 185 | 4 | 6 | 0 |
| 33 | `src/design/styles/09-parts-3.css` | 866 | 52441 | 87 | 363 | 220 | 102 | 93 | 3 | 24 | 0 |
| 31 | `src/design/styles/09-parts.css` | 1891 | 54606 | 229 | 1114 | 57 | 237 | 237 | 0 | 3 | 0 |
| 35 | `src/design/styles/10-responsive-2.css` | 1374 | 63934 | 200 | 588 | 396 | 232 | 206 | 51 | 21 | 0 |
| 36 | `src/design/styles/10-responsive-3.css` | 159 | 10810 | 30 | 93 | 86 | 37 | 32 | 7 | 1 | 0 |
| 34 | `src/design/styles/10-responsive.css` | 1441 | 57308 | 298 | 543 | 204 | 403 | 266 | 79 | 18 | 0 |
| 37 | `src/design/styles/11-final-unification.css` | 1005 | 51664 | 192 | 562 | 252 | 203 | 194 | 4 | 17 | 0 |
| 38 | `src/design/styles/12-phone.css` | 530 | 25176 | 87 | 303 | 185 | 121 | 113 | 12 | 1 | 0 |
| 39 | `src/design/styles/13-control-system.css` | 1742 | 58608 | 231 | 941 | 131 | 259 | 235 | 6 | 59 | 2 |
| 40 | `src/design/styles/14-section-console.css` | 200 | 10936 | 21 | 66 | 50 | 38 | 36 | 1 | 11 | 0 |
| 41 | `src/design/styles/15-responsive-tables.css` | 399 | 19341 | 61 | 276 | 242 | 62 | 60 | 3 | 1 | 0 |
| 42 | `src/design/styles/16-unified-badges.css` | 133 | 6664 | 10 | 90 | 82 | 10 | 9 | 2 | 7 | 0 |
| 43 | `src/design/styles/17-mobile-workspace.css` | 239 | 9639 | 32 | 151 | 142 | 37 | 34 | 6 | 0 | 0 |
| 44 | `src/design/styles/18-point-of-sale.css` | 163 | 16266 | 143 | 490 | 52 | 157 | 117 | 6 | 2 | 0 |
| 45 | `src/design/styles/19-form-layout.css` | 108 | 14112 | 47 | 226 | 213 | 47 | 46 | 2 | 2 | 0 |
| 46 | `src/design/styles/20-formula-picker.css` | 96 | 8165 | 43 | 177 | 76 | 45 | 40 | 1 | 0 | 0 |
| 74 | `src/design/styles/21-typography.css` | 93 | 23757 | 43 | 102 | 81 | 48 | 44 | 2 | 11 | 0 |
| 47 | `src/design/styles/22-amber-actions.css` | 203 | 10607 | 32 | 118 | 105 | 32 | 28 | 1 | 4 | 0 |
| 48 | `src/design/styles/23-search-controls.css` | 105 | 19422 | 29 | 148 | 147 | 29 | 29 | 0 | 1 | 6 |
| 49 | `src/design/styles/24-unified-surfaces.css` | 156 | 9774 | 27 | 84 | 78 | 27 | 27 | 3 | 4 | 0 |
| 50 | `src/design/styles/25-table-balance.css` | 134 | 7977 | 26 | 69 | 68 | 27 | 27 | 3 | 0 | 0 |
| 51 | `src/design/styles/26-table-measures.css` | 29 | 1795 | 4 | 17 | 17 | 4 | 4 | 0 | 0 | 0 |
| 52 | `src/design/styles/27-professional-tabs.css` | 139 | 7160 | 15 | 110 | 110 | 15 | 13 | 3 | 0 | 0 |
| 53 | `src/design/styles/28-icon-depth.css` | 37 | 3006 | 5 | 25 | 25 | 5 | 5 | 0 | 0 | 0 |
| 54 | `src/design/styles/29-standard-tabs.css` | 15 | 1376 | 3 | 6 | 6 | 4 | 4 | 0 | 0 | 0 |
| 55 | `src/design/styles/30-lab-requirements.css` | 43 | 2054 | 4 | 35 | 35 | 5 | 5 | 0 | 0 | 0 |
| 56 | `src/design/styles/31-lab-readiness.css` | 82 | 6344 | 29 | 115 | 41 | 31 | 29 | 1 | 0 | 0 |
| 57 | `src/design/styles/32-standard-headers.css` | 95 | 26453 | 41 | 154 | 152 | 41 | 31 | 6 | 0 | 0 |
| 58 | `src/design/styles/33-category-strip.css` | 39 | 5595 | 35 | 163 | 4 | 36 | 23 | 2 | 0 | 0 |
| 59 | `src/design/styles/34-modal-close.css` | 34 | 1823 | 4 | 30 | 30 | 5 | 5 | 0 | 0 | 0 |
| 60 | `src/design/styles/35-header-icon-contract.css` | 19 | 2102 | 5 | 25 | 22 | 5 | 5 | 0 | 0 | 0 |
| 61 | `src/design/styles/36-semantic-actions.css` | 14 | 1407 | 7 | 15 | 7 | 7 | 7 | 0 | 4 | 0 |
| 62 | `src/design/styles/37-table-actions.css` | 31 | 7754 | 13 | 67 | 57 | 14 | 14 | 0 | 2 | 0 |
| 63 | `src/design/styles/38-reference-buttons.css` | 125 | 31468 | 41 | 135 | 130 | 47 | 42 | 7 | 1 | 0 |
| 64 | `src/design/styles/39-colored-tab-edges.css` | 18 | 2780 | 5 | 10 | 10 | 5 | 5 | 0 | 0 | 0 |
| 65 | `src/design/styles/40-production-table.css` | 28 | 10666 | 17 | 80 | 67 | 17 | 16 | 1 | 0 | 0 |
| 67 | `src/design/styles/41-production-workflow-2.css` | 239 | 52310 | 190 | 895 | 456 | 192 | 165 | 9 | 0 | 21 |
| 68 | `src/design/styles/41-production-workflow-3.css` | 99 | 53009 | 62 | 266 | 210 | 62 | 61 | 1 | 0 | 0 |
| 69 | `src/design/styles/41-production-workflow-4.css` | 93 | 52052 | 47 | 204 | 156 | 47 | 38 | 4 | 0 | 0 |
| 70 | `src/design/styles/41-production-workflow-5.css` | 42 | 53005 | 32 | 172 | 170 | 32 | 29 | 2 | 3 | 0 |
| 71 | `src/design/styles/41-production-workflow-6.css` | 29 | 52724 | 28 | 106 | 106 | 28 | 28 | 1 | 1 | 0 |
| 72 | `src/design/styles/41-production-workflow-7.css` | 35 | 50296 | 25 | 113 | 107 | 25 | 25 | 0 | 1 | 0 |
| 66 | `src/design/styles/41-production-workflow.css` | 393 | 52127 | 311 | 970 | 78 | 347 | 220 | 17 | 9 | 0 |
| 73 | `src/design/styles/42-form-motion.css` | 41 | 2942 | 12 | 27 | 4 | 12 | 11 | 3 | 0 | 0 |
| 75 | `src/design/styles/43-no-truncation.css` | 138 | 5150 | 21 | 68 | 29 | 23 | 21 | 1 | 0 | 0 |
| 76 | `src/design/styles/44-audit-fixes.css` | 174 | 9459 | 51 | 166 | 10 | 53 | 48 | 6 | 0 | 28 |
| 77 | `src/design/styles/45-compact-header.css` | 85 | 4341 | 27 | 80 | 80 | 28 | 17 | 4 | 0 | 0 |
| 78 | `src/design/styles/46-organized-tables.css` | 248 | 11409 | 34 | 149 | 149 | 34 | 29 | 3 | 0 | 0 |
| 79 | `src/design/styles/47-compact-tabs.css` | 339 | 13460 | 41 | 259 | 259 | 42 | 14 | 7 | 0 | 0 |
| 80 | `src/design/styles/48-comprehensive-organization.css` | 289 | 14354 | 51 | 217 | 212 | 51 | 50 | 1 | 2 | 0 |
| 81 | `src/design/styles/49-action-buttons-wide.css` | 84 | 3602 | 11 | 50 | 50 | 11 | 9 | 2 | 0 | 0 |
| 82 | `src/design/styles/50-segmented-toggle.css` | 29 | 2212 | 5 | 43 | 43 | 5 | 3 | 1 | 0 | 0 |
| 83 | `src/design/styles/51-warehouse-hub.css` | 85 | 15324 | 78 | 344 | 93 | 79 | 55 | 4 | 6 | 101 |
| 84 | `src/design/styles/52-horizontal-tables.css` | 87 | 13751 | 66 | 211 | 211 | 66 | 36 | 9 | 0 | 0 |
| 85 | `src/design/styles/53-smart-tables.css` | 99 | 15748 | 74 | 249 | 244 | 74 | 54 | 7 | 6 | 23 |
| 86 | `src/design/styles/54-section-home.css` | 153 | 8710 | 59 | 237 | 17 | 69 | 33 | 6 | 0 | 12 |
| 87 | `src/design/styles/55-table-polish.css` | 65 | 6189 | 25 | 94 | 76 | 31 | 28 | 1 | 0 | 24 |
| 88 | `src/design/styles/56-header-first-tabs.css` | 40 | 2759 | 10 | 30 | 30 | 10 | 8 | 1 | 0 | 18 |
| 89 | `src/design/styles/57-stable-images-notifications.css` | 48 | 3555 | 38 | 91 | 0 | 39 | 23 | 4 | 0 | 3 |
| 90 | `src/design/styles/58-desktop-performance.css` | 36 | 1197 | 7 | 9 | 6 | 9 | 8 | 2 | 0 | 0 |
| 91 | `src/design/styles/59-inpage-tabs.css` | 5 | 594 | 3 | 3 | 2 | 3 | 2 | 1 | 0 | 0 |
| 92 | `src/design/styles/60-compact-actions.css` | 119 | 5673 | 17 | 105 | 105 | 17 | 10 | 5 | 0 | 0 |
| 93 | `src/design/styles/61-supplier-hover.css` | 97 | 5226 | 21 | 50 | 32 | 23 | 22 | 2 | 0 | 1 |
| 94 | `src/design/styles/62-columns-subsection-color.css` | 32 | 6225 | 25 | 45 | 43 | 25 | 24 | 2 | 0 | 24 |
| 95 | `src/design/styles/63-phone-like-desktop.css` | 162 | 14512 | 58 | 167 | 166 | 61 | 61 | 1 | 0 | 0 |
| 96 | `src/design/styles/65-qa-fixes.css` | 23 | 3988 | 15 | 57 | 57 | 15 | 15 | 1 | 0 | 6 |
| 97 | `src/design/styles/66-dropdown-arrows.css` | 168 | 7258 | 17 | 87 | 87 | 43 | 36 | 1 | 0 | 0 |
| 98 | `src/design/styles/68-formula-lab-system.css` | 514 | 34749 | 152 | 620 | 620 | 168 | 144 | 6 | 0 | 130 |

## 2) ترتيب الاستيراد

### في `src/app/layout.tsx` (ترتيب الشلال الفعلي)

1. `src/design/styles/01-tokens.css`
2. `src/design/styles/01-tokens-2.css`
3. `src/design/styles/01-tokens-3.css`
4. `src/design/styles/02-fonts.css`
5. `src/design/styles/03-kernel.css`
6. `src/design/styles/03-kernel-2.css`
7. `src/design/styles/03-kernel-3.css`
8. `src/design/styles/03-kernel-4.css`
9. `src/design/styles/03-kernel-5.css`
10. `src/design/styles/03-kernel-6.css`
11. `src/design/styles/03-kernel-7.css`
12. `src/design/styles/03-kernel-8.css`
13. `src/design/styles/03-kernel-9.css`
14. `src/design/styles/03-kernel-10.css`
15. `src/design/styles/04-app-overrides.css`
16. `src/design/styles/05-motion.css`
17. `src/design/styles/05-motion-2.css`
18. `src/design/styles/06-data-views.css`
19. `src/design/styles/06-data-views-2.css`
20. `src/design/styles/06-data-views-3.css`
21. `src/design/styles/07-components.css`
22. `src/design/styles/07-components-2.css`
23. `src/design/styles/07-components-3.css`
24. `src/design/styles/07-components-4.css`
25. `src/design/styles/07-components-5.css`
26. `src/design/styles/07-components-6.css`
27. `src/design/styles/07-components-7.css`
28. `src/design/styles/08-screens.css`
29. `src/design/styles/08-screens-2.css`
30. `src/design/styles/08-screens-3.css`
31. `src/design/styles/09-parts.css`
32. `src/design/styles/09-parts-2.css`
33. `src/design/styles/09-parts-3.css`
34. `src/design/styles/10-responsive.css`
35. `src/design/styles/10-responsive-2.css`
36. `src/design/styles/10-responsive-3.css`
37. `src/design/styles/11-final-unification.css`
38. `src/design/styles/12-phone.css`
39. `src/design/styles/13-control-system.css`
40. `src/design/styles/14-section-console.css`
41. `src/design/styles/15-responsive-tables.css`
42. `src/design/styles/16-unified-badges.css`
43. `src/design/styles/17-mobile-workspace.css`
44. `src/design/styles/18-point-of-sale.css`
45. `src/design/styles/19-form-layout.css`
46. `src/design/styles/20-formula-picker.css`
47. `src/design/styles/22-amber-actions.css`
48. `src/design/styles/23-search-controls.css`
49. `src/design/styles/24-unified-surfaces.css`
50. `src/design/styles/25-table-balance.css`
51. `src/design/styles/26-table-measures.css`
52. `src/design/styles/27-professional-tabs.css`
53. `src/design/styles/28-icon-depth.css`
54. `src/design/styles/29-standard-tabs.css`
55. `src/design/styles/30-lab-requirements.css`
56. `src/design/styles/31-lab-readiness.css`
57. `src/design/styles/32-standard-headers.css`
58. `src/design/styles/33-category-strip.css`
59. `src/design/styles/34-modal-close.css`
60. `src/design/styles/35-header-icon-contract.css`
61. `src/design/styles/36-semantic-actions.css`
62. `src/design/styles/37-table-actions.css`
63. `src/design/styles/38-reference-buttons.css`
64. `src/design/styles/39-colored-tab-edges.css`
65. `src/design/styles/40-production-table.css`
66. `src/design/styles/41-production-workflow.css`
67. `src/design/styles/41-production-workflow-2.css`
68. `src/design/styles/41-production-workflow-3.css`
69. `src/design/styles/41-production-workflow-4.css`
70. `src/design/styles/41-production-workflow-5.css`
71. `src/design/styles/41-production-workflow-6.css`
72. `src/design/styles/41-production-workflow-7.css`
73. `src/design/styles/42-form-motion.css`
74. `src/design/styles/21-typography.css`
75. `src/design/styles/43-no-truncation.css`
76. `src/design/styles/44-audit-fixes.css`
77. `src/design/styles/45-compact-header.css`
78. `src/design/styles/46-organized-tables.css`
79. `src/design/styles/47-compact-tabs.css`
80. `src/design/styles/48-comprehensive-organization.css`
81. `src/design/styles/49-action-buttons-wide.css`
82. `src/design/styles/50-segmented-toggle.css`
83. `src/design/styles/51-warehouse-hub.css`
84. `src/design/styles/52-horizontal-tables.css`
85. `src/design/styles/53-smart-tables.css`
86. `src/design/styles/54-section-home.css`
87. `src/design/styles/55-table-polish.css`
88. `src/design/styles/56-header-first-tabs.css`
89. `src/design/styles/57-stable-images-notifications.css`
90. `src/design/styles/58-desktop-performance.css`
91. `src/design/styles/59-inpage-tabs.css`
92. `src/design/styles/60-compact-actions.css`
93. `src/design/styles/61-supplier-hover.css`
94. `src/design/styles/62-columns-subsection-color.css`
95. `src/design/styles/63-phone-like-desktop.css`
96. `src/design/styles/65-qa-fixes.css`
97. `src/design/styles/66-dropdown-arrows.css`
98. `src/design/styles/68-formula-lab-system.css`

### مستوردو CSS خارج layout

| الملف المستورَد | المستورِد |
| --- | --- |
| `src/design/screens/views.css` | `src/components/formula/FormulaDesignCard.tsx` |
| `src/design/screens/views.css` | `src/components/sections/views/CategoryManagerView.tsx` |
| `src/design/screens/views.css` | `src/components/sections/views/QualityManagerView.tsx` |

### `@import` داخل CSS

| المستورِد | المستورَد |
| --- | --- |
| `src/design/styles/03-kernel.css` | `tailwindcss` |

- ملفات CSS يتيمة (لا يستوردها أحد): لا يوجد
- ملفات CSS مستوردة ومفقودة: لا يوجد
- خروج عن الترتيب الرقمي للطبقات: `src/design/styles/21-typography.css` موضع 74 بعد بادئة 42

## 3) المحددات المكررة

- محددات مميزة مكررة: **1120** (إجمالي مرات ظهورها 2967)
- مكررة داخل نفس سياق `@media`/السياق نفسه: **755**
- مكررة عبر أكثر من ملف: **498**
- القائمة الكاملة في مخرجات `--json` تحت `css.duplicateSelectors.all`؛ هنا أعلى 60.

| مرات | ملفات | المحدد |
| --- | --- | --- |
| 68 | 23 | `:root` |
| 16 | 3 | `.main-content` |
| 16 | 5 | `.sidebar` |
| 11 | 2 | `.hw-actions` |
| 11 | 4 | `.modal-overlay` |
| 11 | 5 | `.page-header` |
| 10 | 2 | `.hw-action` |
| 10 | 5 | `.table th` |
| 10 | 5 | `.table-container` |
| 10 | 3 | `html body #bravo-workspace.app-shell .main-content :is(.rm-action-btn,[data-table-action])` |
| 9 | 5 | `.input` |
| 9 | 4 | `.modal` |
| 9 | 5 | `.select-trigger` |
| 9 | 4 | `.table td` |
| 9 | 4 | `body` |
| 9 | 2 | `html body #bravo-workspace.app-shell .main-content :is(table.table,.bravo-data-table) :is(th,td)` |
| 8 | 4 | `.btn` |
| 8 | 4 | `.hw-banner` |
| 8 | 4 | `.page-header-actions` |
| 7 | 5 | `.card-header` |
| 7 | 3 | `.hw-avatar` |
| 7 | 3 | `.page-title` |
| 7 | 5 | `.select-popup` |
| 7 | 2 | `[data-section="formula-lab"] .lab-wizard-step-btn` |
| 7 | 1 | `[data-section="raw-materials"] .rm-table-card .table td:nth-child(5)` |
| 7 | 1 | `html body .form-tabs[data-tabs-template='standard'] .form-tab` |
| 7 | 1 | `html body .form-tabs[data-tabs-template='standard'] .form-tab .form-tab-label` |
| 6 | 4 | `.card` |
| 6 | 5 | `.card-footer` |
| 6 | 1 | `.factory-step` |
| 6 | 4 | `.field-addon` |
| 6 | 2 | `.hw-action>small` |
| 6 | 4 | `.modal-body` |
| 6 | 4 | `.modal-footer` |
| 6 | 3 | `.page-header-search` |
| 6 | 2 | `.pp-res-hero` |
| 6 | 2 | `.sidebar .nav-flat .nav-item-icon` |
| 6 | 3 | `.sidebar-toggle` |
| 6 | 1 | `[data-section="raw-materials"] .rm-table-card .table td:nth-child(4)` |
| 6 | 2 | `[data-section="raw-materials"] .rm-table-card .table td:nth-child(6)` |
| 6 | 1 | `html body #bravo-workspace.app-shell .main-content :is(table.table,.bravo-data-table) :is(.bravo-badge,.badge,.rm-status-pill,.rm-code-badg…` |
| 5 | 2 | `.grid-cols-6` |
| 5 | 3 | `.hw-welcome strong` |
| 5 | 4 | `.input:focus` |
| 5 | 2 | `.pp-res-grp-tiles.is-cost` |
| 5 | 2 | `.pp-res-grp-tiles.is-sell` |
| 5 | 2 | `.pp-res-meta` |
| 5 | 2 | `.sidebar .nav-flat` |
| 5 | 2 | `.sidebar .nav-flat.active .nav-item-icon` |
| 5 | 2 | `.sidebar .nav-flat:hover .nav-item-icon` |
| 5 | 2 | `.sidebar .nav-sub-item.active` |
| 5 | 2 | `.sidebar .sidebar-nav .nav-item:hover .nav-item-icon` |
| 5 | 2 | `.toast-container` |
| 5 | 3 | `.unit-select-trigger` |
| 5 | 3 | `[data-section="formula-lab"] .input` |
| 5 | 3 | `[data-section="formula-lab"] .lab-step-guide-body` |
| 5 | 4 | `[data-section="formula-lab"] .lab-step-guide-toggle` |
| 5 | 3 | `[data-section="formula-lab"] .lab-wizard-stepper` |
| 5 | 2 | `[data-section="formula-lab"] .lab-wizard-steps` |
| 5 | 3 | `[data-section="formula-lab"] .table th` |

## 4) التوكنات

- معرّفة: 4713 مميزة (5285 تعريفًا) · مستخدمة: 5179 مميزة
- مستخدمة وغير معرّفة في CSS: 632 · معرّفة وغير مستخدمة: 166
- مفاتيح `P` المولّدة في `src/design/system/palette.ts`: 1057
- ملفات لوحات الشاشات: 14 · صادراتها: 71

### التوكنات حسب البادئة

| البادئة | توكنات مميزة |
| --- | --- |
| `--p-*` | 1217 |
| `--ds-*` | 398 |
| `--prc-*` | 131 |
| `--hov-*` | 130 |
| `--pc-*` | 120 |
| `--fd-*` | 111 |
| `--flab-*` | 104 |
| `--fs-*` | 102 |
| `--pr-*` | 77 |
| `--sp-*` | 76 |
| `--sys-*` | 73 |
| `--fdd-*` | 71 |
| `--fsf-*` | 69 |
| `--c-*` | 66 |
| `--pp-*` | 66 |
| `--fcc-*` | 59 |
| `--msc-*` | 52 |
| `--pnt-*` | 51 |
| `--ce-*` | 50 |
| `--tbl-*` | 43 |
| `--rml-*` | 42 |
| `--sf-*` | 41 |
| `--cfg-*` | 37 |
| `--ing-*` | 36 |
| `--iu-*` | 35 |
| `--ff-*` | 34 |
| `--um-*` | 34 |
| `--prd-*` | 33 |
| `--fl-*` | 32 |
| `--lnc-*` | 32 |
| `--px-*` | 30 |
| `--btn-*` | 29 |
| `--ct-*` | 28 |
| `--prs-*` | 27 |
| `--formulacarddesigns-*` | 24 |
| `--mpm-*` | 23 |
| `--pdv-*` | 23 |
| `--rem-*` | 23 |
| `--fcd-*` | 22 |
| `--r-*` | 22 |
| `--sizing-*` | 22 |
| `--bhv-*` | 21 |
| `--gap-*` | 21 |
| `--formulatables-*` | 20 |
| `--rmd-*` | 19 |
| `--suc-*` | 18 |
| `--badge-*` | 17 |
| `--hp-*` | 17 |
| `--pdt-*` | 17 |
| `--cmr-*` | 16 |
| `--pkg-*` | 16 |
| `--pps-*` | 16 |
| `--rmv-*` | 16 |
| `--formulaform-*` | 15 |
| `--pd-*` | 15 |
| `--tsb-*` | 15 |
| `--dcv-*` | 14 |
| `--prv-*` | 14 |
| `--rad-*` | 14 |
| `--bravo-*` | 13 |
| `--fv-*` | 13 |
| `--tone-*` | 13 |
| `--puv-*` | 12 |
| `--rs-*` | 12 |
| `--flp-*` | 11 |
| `--ivv-*` | 11 |
| `--rmf-*` | 11 |
| `--rmp-*` | 11 |
| `--sdt-*` | 11 |
| `--slv-*` | 11 |
| `--categorymanager-*` | 10 |
| `--cus-*` | 10 |
| `--dbv-*` | 10 |
| `--packaging-*` | 10 |
| `--sc-*` | 10 |
| `--type-*` | 10 |
| `--sup-*` | 9 |
| `--bu-*` | 8 |
| `--components-*` | 8 |
| `--inv-*` | 8 |
| `--sb-*` | 8 |
| `--tbv-*` | 8 |
| `--u-*` | 8 |
| `--cm-*` | 7 |
| `--dropdownunified-*` | 7 |
| `--font-*` | 7 |
| `--radius-*` | 7 |
| `--shadow-*` | 7 |
| `--space-*` | 7 |
| `--table-*` | 7 |
| `--whv-*` | 7 |
| `--exp-*` | 6 |
| `--hub-*` | 6 |
| `--layout-*` | 6 |
| `--locked-*` | 6 |
| `--qp-*` | 6 |
| `--supf-*` | 6 |
| `--ui-*` | 6 |
| `--factory-*` | 5 |
| `--qualitymanager-*` | 5 |
| `--scrollbarunified-*` | 5 |
| `--sdb-*` | 5 |
| `--badgeunified-*` | 4 |
| `--card-*` | 4 |
| `--efm-*` | 4 |
| `--field-*` | 4 |
| `--imp-*` | 4 |
| `--primary-*` | 4 |
| `--select-*` | 4 |
| `--tpl-*` | 4 |
| `--z-*` | 4 |
| `--cat-*` | 3 |
| `--error-*` | 3 |
| `--lwz-*` | 3 |
| `--smooth-*` | 3 |
| `--ssb-*` | 3 |
| `--step-*` | 3 |
| `--text-*` | 3 |
| `--touch-*` | 3 |
| `--amn-*` | 2 |
| `--chip-*` | 2 |
| `--cmv-*` | 2 |
| `--customer-*` | 2 |
| `--default-*` | 2 |
| `--designoverrides-*` | 2 |
| `--fw-*` | 2 |
| `--hie-*` | 2 |
| `--info-*` | 2 |
| `--kpi-*` | 2 |
| `--lh-*` | 2 |
| `--org-*` | 2 |
| `--panel-*` | 2 |
| `--pchip-*` | 2 |
| `--pill-*` | 2 |
| `--po-*` | 2 |
| `--pos-*` | 2 |
| `--prow-*` | 2 |
| `--qm-*` | 2 |
| `--sd-*` | 2 |
| `--sec-*` | 2 |
| `--secondary-*` | 2 |
| `--stage-*` | 2 |
| `--success-*` | 2 |
| `--surface-*` | 2 |
| `--tst-*` | 2 |
| `--warning-*` | 2 |
| `--02typographybuttonscards-c-059669-*` | 1 |
| `--02typographybuttonscards-c-0f172a-*` | 1 |
| `--02typographybuttonscards-c-111827-*` | 1 |
| `--02typographybuttonscards-c-2563eb-*` | 1 |
| `--02typographybuttonscards-c-3b82f6-*` | 1 |
| `--02typographybuttonscards-c-4f46e5-*` | 1 |
| `--02typographybuttonscards-c-7c3aed-*` | 1 |
| `--02typographybuttonscards-c-7f1d1d-*` | 1 |
| `--02typographybuttonscards-c-b91c1c-*` | 1 |
| `--02typographybuttonscards-c-d97706-*` | 1 |
| `--02typographybuttonscards-c-dc2626-*` | 1 |
| `--02typographybuttonscards-c-ef4444-*` | 1 |
| `--02typographybuttonscards-c-fecaca-*` | 1 |
| `--02typographybuttonscards-c-fff-*` | 1 |
| `--02typographybuttonscards-c-ffffff-*` | 1 |
| `--02typographybuttonscards-rgba-0-0-0-0-*` | 1 |
| `--02typographybuttonscards-rgba-0-0-0-0-3-*` | 1 |
| `--02typographybuttonscards-rgba-0-0-0-0-45-*` | 1 |
| `--02typographybuttonscards-rgba-0-0-0-0-5-*` | 1 |
| `--02typographybuttonscards-rgba-127-29-29-0-6-*` | 1 |
| `--02typographybuttonscards-rgba-15-23-42-0-18-*` | 1 |
| `--02typographybuttonscards-rgba-220-38-38-0-4-*` | 1 |
| `--02typographybuttonscards-rgba-220-38-38-0-45-*` | 1 |
| `--02typographybuttonscards-rgba-220-38-38-0-5-*` | 1 |
| `--02typographybuttonscards-rgba-239-68-68-0-65-*` | 1 |
| `--02typographybuttonscards-rgba-241-245-249-0-9-*` | 1 |
| `--02typographybuttonscards-rgba-248-250-252-0-9-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-1-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-15-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-16-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-25-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-34-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-35-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-45-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-5-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-55-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-8-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-9-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-92-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-0-95-*` | 1 |
| `--02typographybuttonscards-rgba-255-255-255-1-*` | 1 |
| `--02typographybuttonscards-rgba-37-99-235-0-45-*` | 1 |
| `--02typographybuttonscards-rgba-37-99-235-0-5-*` | 1 |
| `--02typographybuttonscards-rgba-5-150-105-0-4-*` | 1 |
| `--02typographybuttonscards-rgba-59-130-246-0-5-*` | 1 |
| `--02typographybuttonscards-rgba-59-130-246-0-6-*` | 1 |
| `--02typographybuttonscards-rgba-79-70-229-0-35-*` | 1 |
| `--03toastsbadges-c-000000-*` | 1 |
| `--03toastsbadges-c-1e293b-*` | 1 |
| `--03toastsbadges-c-2563eb-*` | 1 |
| `--03toastsbadges-c-334155-*` | 1 |
| `--03toastsbadges-c-475569-*` | 1 |
| `--03toastsbadges-c-64748b-*` | 1 |
| `--03toastsbadges-c-b45309-*` | 1 |
| `--03toastsbadges-c-ffffff-*` | 1 |
| `--03toastsbadges-rgba-0-0-0-0-1-*` | 1 |
| `--03toastsbadges-rgba-0-0-0-0-15-*` | 1 |
| `--03toastsbadges-rgba-0-0-0-0-22-*` | 1 |
| `--03toastsbadges-rgba-0-0-0-0-35-*` | 1 |
| `--03toastsbadges-rgba-0-0-0-0-4-*` | 1 |
| `--03toastsbadges-rgba-15-23-42-0-3-*` | 1 |
| `--03toastsbadges-rgba-255-255-255-0-*` | 1 |
| `--03toastsbadges-rgba-255-255-255-0-15-*` | 1 |
| `--03toastsbadges-rgba-255-255-255-0-2-*` | 1 |
| `--03toastsbadges-rgba-255-255-255-0-35-*` | 1 |
| `--03toastsbadges-rgba-255-255-255-0-55-*` | 1 |
| `--03toastsbadges-rgba-255-255-255-0-6-*` | 1 |
| `--03toastsbadges-rgba-255-255-255-0-9-*` | 1 |
| `--04tablesstatsshell-c-000000-*` | 1 |
| `--04tablesstatsshell-c-0f172a-*` | 1 |
| `--04tablesstatsshell-c-15803d-*` | 1 |
| `--04tablesstatsshell-c-334155-*` | 1 |
| `--04tablesstatsshell-c-bbf7d0-*` | 1 |
| `--04tablesstatsshell-c-bfdbfe-*` | 1 |
| `--04tablesstatsshell-c-dc2626-*` | 1 |
| `--04tablesstatsshell-c-e2e8f0-*` | 1 |
| `--04tablesstatsshell-c-ffffff-*` | 1 |
| `--04tablesstatsshell-rgba-0-0-0-0-04-*` | 1 |
| `--04tablesstatsshell-rgba-0-0-0-0-2-*` | 1 |
| `--04tablesstatsshell-rgba-0-0-0-5-*` | 1 |
| `--04tablesstatsshell-rgba-0-0-0-55-*` | 1 |
| `--04tablesstatsshell-rgba-255-255-255-0-1-*` | 1 |
| `--04tablesstatsshell-rgba-255-255-255-0-95-*` | 1 |
| `--04tablesstatsshell-rgba-255-255-255-16-*` | 1 |
| `--04tablesstatsshell-rgba-255-255-255-28-*` | 1 |
| `--04tablesstatsshell-rgba-255-255-255-3-*` | 1 |
| `--04tablesstatsshell-rgba-255-255-255-6-*` | 1 |
| `--04tablesstatsshell-rgba-255-255-255-8-*` | 1 |
| `--04tablesstatsshell-rgba-255-255-255-95-*` | 1 |
| `--05overlayscards-c-059669-*` | 1 |
| `--05overlayscards-c-06b6d4-*` | 1 |
| `--05overlayscards-c-0891b2-*` | 1 |
| `--05overlayscards-c-10b981-*` | 1 |
| `--05overlayscards-c-1d4ed8-*` | 1 |
| `--05overlayscards-c-2563eb-*` | 1 |
| `--05overlayscards-c-3b82f6-*` | 1 |
| `--05overlayscards-c-64748b-*` | 1 |
| `--05overlayscards-c-be185d-*` | 1 |
| `--05overlayscards-c-d97706-*` | 1 |
| `--05overlayscards-c-e2e8f0-*` | 1 |
| `--05overlayscards-c-ea580c-*` | 1 |
| `--05overlayscards-c-ec4899-*` | 1 |
| `--05overlayscards-c-f59e0b-*` | 1 |
| `--05overlayscards-c-f97316-*` | 1 |
| `--05overlayscards-c-fbbf24-*` | 1 |
| `--05overlayscards-c-ffffff-*` | 1 |
| `--05overlayscards-rgba-0-0-0-0-05-*` | 1 |
| `--05overlayscards-rgba-0-0-0-0-18-*` | 1 |
| `--05overlayscards-rgba-0-0-0-0-25-*` | 1 |
| `--05overlayscards-rgba-0-0-0-0-3-*` | 1 |
| `--05overlayscards-rgba-0-0-0-0-5-*` | 1 |
| `--05overlayscards-rgba-255-255-255-0-3-*` | 1 |
| `--05overlayscards-rgba-255-255-255-0-4-*` | 1 |
| `--05overlayscards-rgba-255-255-255-0-8-*` | 1 |
| `--05overlayscards-rgba-255-255-255-0-88-*` | 1 |
| `--05overlayscards-rgba-255-255-255-0-9-*` | 1 |
| `--05overlayscards-rgba-255-255-255-0-95-*` | 1 |
| `--06statesutilities-c-334155-*` | 1 |
| `--06statesutilities-c-3b82f6-*` | 1 |
| `--06statesutilities-c-6d28d9-*` | 1 |
| `--06statesutilities-c-7c3aed-*` | 1 |
| `--06statesutilities-c-b45309-*` | 1 |
| `--06statesutilities-c-e2e8f0-*` | 1 |
| `--06statesutilities-c-f1f5f9-*` | 1 |
| `--06statesutilities-c-fde68a-*` | 1 |
| `--06statesutilities-c-ffffff-*` | 1 |
| `--06statesutilities-rgba-0-0-0-0-22-*` | 1 |
| `--06statesutilities-rgba-0-0-0-0-35-*` | 1 |
| `--06statesutilities-rgba-245-158-11-0-3-*` | 1 |
| `--06statesutilities-rgba-255-255-255-0-55-*` | 1 |
| `--06statesutilities-rgba-255-255-255-0-6-*` | 1 |
| `--06statesutilities-rgba-255-255-255-0-85-*` | 1 |
| `--06statesutilities-rgba-4-7-22-0-6-*` | 1 |
| `--14rawmaterialsfixes-c-0f172a-*` | 1 |
| `--14rawmaterialsfixes-c-64748b-*` | 1 |
| `--14rawmaterialsfixes-c-cbd5e1-*` | 1 |
| `--14rawmaterialsfixes-c-e2e8f0-*` | 1 |
| `--14rawmaterialsfixes-rgba-15-23-42-0-1-*` | 1 |
| `--14rawmaterialsfixes-rgba-255-255-255-0-75-*` | 1 |
| `--15templategalleryfields-c-000000-*` | 1 |
| `--15templategalleryfields-c-15803d-*` | 1 |
| `--15templategalleryfields-c-16a34a-*` | 1 |
| `--15templategalleryfields-c-22c55e-*` | 1 |
| `--15templategalleryfields-c-2563eb-*` | 1 |
| `--15templategalleryfields-c-334155-*` | 1 |
| `--15templategalleryfields-c-475569-*` | 1 |
| `--15templategalleryfields-c-4f46e5-*` | 1 |
| `--15templategalleryfields-c-64748b-*` | 1 |
| `--15templategalleryfields-c-94a3b8-*` | 1 |
| `--15templategalleryfields-c-dc2626-*` | 1 |
| `--15templategalleryfields-c-e2e8f0-*` | 1 |
| `--15templategalleryfields-c-ffffff-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-22-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-25-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-28-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-32-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-35-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-4-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-45-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-5-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-6-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-7-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-9-*` | 1 |
| `--15templategalleryfields-rgba-0-0-0-0-95-*` | 1 |
| `--15templategalleryfields-rgba-120-53-15-0-45-*` | 1 |
| `--15templategalleryfields-rgba-15-23-42-0-05-*` | 1 |
| `--15templategalleryfields-rgba-15-23-42-0-09-*` | 1 |
| `--15templategalleryfields-rgba-15-23-42-0-1-*` | 1 |
| `--15templategalleryfields-rgba-15-23-42-0-42-*` | 1 |
| `--15templategalleryfields-rgba-22-163-74-0-08-*` | 1 |
| `--15templategalleryfields-rgba-22-163-74-0-14-*` | 1 |
| `--15templategalleryfields-rgba-22-163-74-0-22-*` | 1 |
| `--15templategalleryfields-rgba-22-163-74-0-45-*` | 1 |
| `--15templategalleryfields-rgba-220-38-38-0-5-*` | 1 |
| `--15templategalleryfields-rgba-220-38-38-0-55-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-14-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-16-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-24-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-25-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-35-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-45-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-5-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-6-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-75-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-85-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-9-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-94-*` | 1 |
| `--15templategalleryfields-rgba-255-255-255-0-98-*` | 1 |
| `--accent-*` | 1 |
| `--amber-*` | 1 |
| `--anim-*` | 1 |
| `--aud-*` | 1 |
| `--background-*` | 1 |
| `--bell-*` | 1 |
| `--books-*` | 1 |
| `--border-*` | 1 |
| `--curr-*` | 1 |
| `--d-*` | 1 |
| `--density-*` | 1 |
| `--engine-*` | 1 |
| `--flg-*` | 1 |
| `--form-*` | 1 |
| `--hdr-*` | 1 |
| `--ls-*` | 1 |
| `--manufacturing-*` | 1 |
| `--money-*` | 1 |
| `--nav-*` | 1 |
| `--op-*` | 1 |
| `--pbg1-*` | 1 |
| `--pbg2-*` | 1 |
| `--pbg3-*` | 1 |
| `--pborder-*` | 1 |
| `--pchip1-*` | 1 |
| `--pchip2-*` | 1 |
| `--pg-*` | 1 |
| `--phone-*` | 1 |
| `--plabel-*` | 1 |
| `--popup-*` | 1 |
| `--pricing-*` | 1 |
| `--production-*` | 1 |
| `--prow2-*` | 1 |
| `--pshadow-*` | 1 |
| `--ptext-*` | 1 |
| `--ptext2-*` | 1 |
| `--pwarn-*` | 1 |
| `--qa-*` | 1 |
| `--qc-*` | 1 |
| `--raw-*` | 1 |
| `--reference-*` | 1 |
| `--rpl-*` | 1 |
| `--sab-*` | 1 |
| `--sal-*` | 1 |
| `--sar-*` | 1 |
| `--sat-*` | 1 |
| `--search-*` | 1 |
| `--sh-*` | 1 |
| `--sidebar-*` | 1 |
| `--spp-*` | 1 |
| `--unit-*` | 1 |

### الأكثر إعادة تعريف

| التوكن | تعريفات | ملفات |
| --- | --- | --- |
| `--bu-c` | 59 | 14 |
| `--btn-c` | 36 | 16 |
| `--stage-color` | 15 | 1 |
| `--stage-deep` | 15 | 1 |
| `--pp-shadow` | 14 | 4 |
| `--sc` | 13 | 8 |
| `--pp-shadow-hover` | 12 | 3 |
| `--rs-table-natural-w` | 11 | 1 |
| `--hub-a` | 10 | 2 |
| `--hub-b` | 10 | 2 |
| `--hub-ink` | 10 | 2 |
| `--hub-line` | 10 | 2 |
| `--hub-shadow` | 10 | 2 |
| `--hub-soft` | 10 | 2 |
| `--btn-own` | 9 | 5 |
| `--cat-c` | 8 | 1 |
| `--cat-light` | 8 | 1 |
| `--pill-bg` | 8 | 6 |
| `--btn-chip` | 7 | 2 |
| `--layout-gutter` | 7 | 1 |
| `--panel-color` | 7 | 1 |
| `--panel-deep` | 7 | 1 |
| `--pp-out-bg` | 7 | 1 |
| `--sc-soft` | 7 | 3 |
| `--pill-border` | 6 | 4 |
| `--pp-hover` | 6 | 2 |
| `--pp-ink` | 6 | 2 |
| `--sc-light` | 6 | 2 |
| `--locked-deep` | 5 | 1 |
| `--locked-ink` | 5 | 1 |

### مستخدمة وغير معرّفة في CSS (قد تأتي من JS وقت التشغيل)

`--ab-color`، `--ab-hover-bg`، `--ab-hover-shadow`، `--ab-idle-shadow`، `--badge-tone`، `--bell-color`، `--bg-card`، `--bg-muted`، `--bh-dyn-1`، `--bh-dyn-10`، `--bh-dyn-11`، `--bh-dyn-12`، `--bh-dyn-13`، `--bh-dyn-14`، `--bh-dyn-15`، `--bh-dyn-16`، `--bh-dyn-17`، `--bh-dyn-18`، `--bh-dyn-19`، `--bh-dyn-2`، `--bh-dyn-20`، `--bh-dyn-21`، `--bh-dyn-22`، `--bh-dyn-23`، `--bh-dyn-3`، `--bh-dyn-4`، `--bh-dyn-5`، `--bh-dyn-6`، `--bh-dyn-7`، `--bh-dyn-8`، `--bh-dyn-9`، `--border-color`، `--bottom-nav-occupied-height`، `--bravo-contact-c`، `--bravo-contact-icon-bg`، `--bravo-contact-rgb`، `--bravo-cost-card-shadow-hover`، `--bravo-cost-head-shadow-hover`، `--bravo-cost-head-shadow-idle`، `--bravo-cost-pick-border-hover`، `--bravo-cost-pick-edge-h`، `--bravo-cost-pick-edge-v`، `--bravo-cost-pick-shadow-hover`، `--bravo-cost-pick-shadow-idle`، `--bravo-cost-row-border-hover`، `--bravo-cost-row-border-idle`، `--bravo-cost-row-shadow-hover`، `--bravo-cost-row-shadow-idle`، `--bravo-cost-static-border-hover`، `--bravo-cost-static-shadow-hover`، `--bravo-cost-static-shadow-idle`، `--bravo-ing-p-border-hover`، `--bravo-ing-p-edge-h`، `--bravo-ing-p-edge-v`، `--bravo-ing-p-shadow-hover`، `--bravo-ing-p-shadow-idle`، `--bravo-ing-pill-border-hover`، `--bravo-ing-pill-shadow-hover`، `--bravo-ing-pill-shadow-idle`، `--bravo-ing-v-border-hover`، `--bravo-ing-v-edge-h`، `--bravo-ing-v-edge-v`، `--bravo-ing-v-shadow-hover`، `--bravo-ing-v-shadow-idle`، `--bravo-lab-ing-rgb`، `--bravo-lab-pick-rgb`، `--bravo-lab-step-hover-solid`، `--bravo-lab-step-rgb`، `--bravo-note-shadow-hover`، `--bravo-note-shadow-idle`، `--bravo-orange-pick-rgb`، `--bravo-pd-lt-bg-hover`، `--bravo-pd-lt-bg-idle`، `--bravo-pd-lt-filter-hover`، `--bravo-pd-lt-shadow-hover`، `--bravo-pd-lt-shadow-idle`، `--bravo-rm-unit-chip-light`، `--bravo-rm-unit-chip-main`، `--bravo-unit-option-bg-hover`، `--bravo-unit-option-bg-idle`، `--bravo-vbox-rgb`، `--bravo-warn-rgb`، `--btn-danger-soft`، `--btn-neutral-c`، `--bu-r`، `--bu-s`، `--bu-t`، `--c`، `--c-amber-900`، `--c-emerald-600`، `--c-emerald-800`، `--c-emerald-900`، `--c-orange-700`، `--c-teal-50`، `--c-teal-600`، `--c-teal-700`، `--c-teal-900`، `--card`، `--card-border-ds`، `--cat-bg`، `--cat-cl`، `--cat-deep`، `--cat-glow`، `--cat-hover`، `--cat-hover2`، `--cat-soft`، `--ce-dyn-1`، `--ce-dyn-10`، `--ce-dyn-11`، `--ce-dyn-12`، `--ce-dyn-13`، `--ce-dyn-14`، `--ce-dyn-15`، `--ce-dyn-16`، `--ce-dyn-17`، `--ce-dyn-18`، `--ce-dyn-19`، `--ce-dyn-2`، `--ce-dyn-20`، `--ce-dyn-23`، `--ce-dyn-24`، `--ce-dyn-25`، `--ce-dyn-26`، `--ce-dyn-27`، `--ce-dyn-28`، `--ce-dyn-3`، `--ce-dyn-33`، `--ce-dyn-34`، `--ce-dyn-35`، `--ce-dyn-36`، `--ce-dyn-37`، `--ce-dyn-38`، `--ce-dyn-4`، `--ce-dyn-5`، `--ce-dyn-6`، `--ce-dyn-7`، `--ce-dyn-8`، `--ce-dyn-9`، `--cmr-dyn-1`، `--cmr-dyn-2`، `--cmr-dyn-3`، `--cmr-dyn-4`، `--cmr-dyn-5`، `--cmr-dyn-6`، `--cmr-dyn-7`، `--cmr-dyn-8`، `--cmv-slate-500`، `--cpv-dyn-1`، `--ct-dyn-10`، `--ct-dyn-11`، `--ct-dyn-12`، `--ct-dyn-13`، `--ct-dyn-14`، `--ct-dyn-15`، `--ct-dyn-16`، `--ct-dyn-17`، `--ct-dyn-18`، `--ct-dyn-19`، `--ct-dyn-2`، `--ct-dyn-3`، `--ct-dyn-4`، `--ct-dyn-5`، `--ct-dyn-6`، `--ct-dyn-7`، `--ct-dyn-8`، `--ct-dyn-9`، `--ctl-bw`، `--ctl-dis`، `--ctl-icon`، `--curr-chip-alpha`، `--curr-chip-dur`، `--curr-gleam-alpha`، `--curr-gleam-delay`، `--curr-gleam-dur`، `--cus-dyn-1`، `--cus-dyn-2`، `--cusf-dyn-1`، `--d`، `--danger`، `--dbv-dyn-1`، `--dbv-dyn-2`، `--destructive`، `--ds-nav-hover`، `--ds-nav-radius`، `--ds-shine-opacity`، `--ds-table-border`، `--ds-table-head-weight`، `--ds-theme-text`، `--dt-fit-scale`، `--exf-dyn-1`، `--exf-dyn-2`، `--exf-dyn-3`، `--exf-dyn-4`، `--exf-dyn-5`، `--exf-dyn-6`، `--exf-dyn-7`، `--exf-dyn-8`، `--expv-dyn-1`، `--factory-progress`، `--fcc-dyn-3`، `--fcc-dyn-4`، `--fcc-dyn-5`، `--fcc-dyn-6`، `--fcc-dyn-7`، `--ff-dyn-1`، `--ff-dyn-2`، `--ff-dyn-3`، `--ff-dyn-4`، `--flvp-dyn-1`، `--flvp-dyn-2`، `--flvp-dyn-3`، `--flvp-dyn-4`، `--flvp-dyn-5`، `--flvp-dyn-6`، `--flvp-dyn-7`، `--flvp-dyn-8`، `--flvp-dyn-9`، `--font-body`، `--font-num`، `--font-num-tracking`، `--font-ui`، `--foreground`، `--from`، `--hdr-accent`، `--hint-alert`، `--hr-border`، `--icon-bg`، `--icon-color`، `--idv-dyn-1`، `--infv-dyn-1`، `--ing-accent`، `--ing-accent-dark`، `--ing-accent-light`، `--ing-btn-shadow`، `--ing-deep`، `--ing-dyn-1`، `--ing-dyn-2`، `--ing-dyn-3`، `--ing-dyn-4`، `--ing-dyn-5`، `--ing-dyn-6`، `--ing-dyn-7`، `--ing-dyn-8`، `--ing-glow`، `--ing-ring`، `--ing-row-a`، `--ing-row-b`، `--ing-row-border`، `--ing-row-c`، `--ing-row-shadow`، `--ing-shadow`، `--ing-strip-a`، `--ing-strip-b`، `--ing-strip-c`، `--ink`، `--inv-dyn-1`، `--inv-dyn-10`، `--inv-dyn-11`، `--inv-dyn-2`، `--inv-dyn-3`، `--inv-dyn-4`، `--inv-dyn-5`، `--inv-dyn-6`، `--inv-dyn-7`، `--inv-dyn-8`، `--inv-dyn-9`، `--inva-dyn-1`، `--io-rgb`، `--kb-bg`، `--kb-border`، `--kb-fg`، `--kb-sh-active`، `--lab-progress`، `--lab-select-color`، `--lc-color`، `--lc-cta-hover-bg`، `--lc-cta-hover-shadow`، `--lc-cta-idle-bg`، `--lc-cta-idle-border`، `--lc-hover-shadow`، `--lc-stat-hover-shadow`، `--li-border`، `--li-color`، `--li-color-soft`، `--li-hover-bg`، `--li-hover-shadow`، `--li-visual-hover-bg`، `--li-visual-hover-shadow`، `--li-visual-idle-bg`، `--line`، `--lnc-dyn-1`، `--lnc-dyn-2`، `--lnc-dyn-3`، `--lnc-dyn-4`، `--lnc-dyn-5`، `--lnc-dyn-6`، `--lnc-ring`، `--lw-dyn-1`، `--lw-dyn-2`، `--lw-dyn-3`، `--mp-dark`، `--mp-light`، `--mp-main`، `--mp-rowborder`، `--mp-text`، `--mpa-dyn-1`، `--mpa-dyn-10`، `--mpa-dyn-11`، `--mpa-dyn-12`، `--mpa-dyn-13`، `--mpa-dyn-14`، `--mpa-dyn-15`، `--mpa-dyn-16`، `--mpa-dyn-17`، `--mpa-dyn-18`، `--mpa-dyn-19`، `--mpa-dyn-2`، `--mpa-dyn-20`، `--mpa-dyn-21`، `--mpa-dyn-22`، `--mpa-dyn-23`، `--mpa-dyn-24`، `--mpa-dyn-25`، `--mpa-dyn-26`، `--mpa-dyn-27`، `--mpa-dyn-28`، `--mpa-dyn-29`، `--mpa-dyn-3`، `--mpa-dyn-30`، `--mpa-dyn-31`، `--mpa-dyn-32`، `--mpa-dyn-33`، `--mpa-dyn-34`، `--mpa-dyn-35`، `--mpa-dyn-36`، `--mpa-dyn-37`، `--mpa-dyn-38`، `--mpa-dyn-39`، `--mpa-dyn-4`، `--mpa-dyn-40`، `--mpa-dyn-5`، `--mpa-dyn-6`، `--mpa-dyn-7`، `--mpa-dyn-8`، `--mpa-dyn-9`، `--msc-dyn-1`، `--msc-dyn-10`، `--msc-dyn-11`، `--msc-dyn-12`، `--msc-dyn-13`، `--msc-dyn-2`، `--msc-dyn-3`، `--msc-dyn-4`، `--msc-dyn-5`، `--msc-dyn-6`، `--msc-dyn-7`، `--msc-dyn-9`، `--muted`، `--muted-foreground`، `--nav-c`، `--op-edit-bg`، `--op-edit-sh`، `--op-edit-sh-hover`، `--pbp-dyn-1`، `--pbp-dyn-2`، `--pc-dyn-1`، `--pc-dyn-2`، `--pc-dyn-3`، `--pc-dyn-4`، `--pc-dyn-5`، `--pc-dyn-6`، `--pc-dyn-7`، `--pc-dyn-8`، `--pdft-dyn-1`، `--pdft-dyn-2`، `--pdt-accent`، `--pdt-accent-light`، `--pdt-dyn-1`، `--pdt-sc`، `--pdtl-dyn-1`، `--pdv-dyn-1`، `--pdv-dyn-10`، `--pdv-dyn-11`، `--pdv-dyn-12`، `--pdv-dyn-13`، `--pdv-dyn-14`، `--pdv-dyn-15`، `--pdv-dyn-16`، `--pdv-dyn-17`، `--pdv-dyn-18`، `--pdv-dyn-19`، `--pdv-dyn-2`، `--pdv-dyn-22`، `--pdv-dyn-23`، `--pdv-dyn-24`، `--pdv-dyn-25`، `--pdv-dyn-3`، `--pdv-dyn-4`، `--pdv-dyn-5`، `--pdv-dyn-6`، `--pdv-dyn-7`، `--pdv-dyn-8`، `--pdv-dyn-9`، `--pfv-dyn-1`، `--pfv-dyn-2`، `--pg-color`، `--pg-dyn-1`، `--pg-dyn-2`، `--pg-dyn-3`، `--pg-dyn-4`، `--pg-dyn-5`، `--pg-dyn-6`، `--pg-dyn-7`، `--pg-dyn-8`، `--pg-dyn-9`، `--pg-value`، `--pill-c`، `--pkg-dyn-1`، `--pkg-dyn-2`، `--pkg-dyn-3`، `--pkg-hover-border`، `--pkg-hover-shadow`، `--pkg-idle-border`، `--pkg-idle-shadow`، `--pp-cell-ink`، `--pp-row-bg`، `--pp-row-dot`، `--ppsp-dyn-1`، `--ppsp-dyn-2`، `--ppsp-dyn-3`، `--ppsp-dyn-4`، `--prdf-dyn-1`، `--pui-dyn-1`، `--puv-dyn-1`، `--puv-dyn-2`، `--puv-dyn-3`، `--puv-dyn-4`، `--puv-dyn-5`، `--puv-dyn-6`، `--puv-dyn-7`، `--qa-color`، `--qa-color-light`، `--qa-hover-shadow`، `--qa-idle-shadow`، `--r`، `--rdv-dyn-1`، `--rdv-dyn-2`، `--rmd-dyn-10`، `--rmd-dyn-2`، `--rmd-dyn-5`، `--rmd-dyn-6`، `--rmd-dyn-7`، `--rmd-dyn-8`، `--rmd-dyn-9`، `--rmf-dyn-1`، `--rmf-dyn-2`، `--rmf-dyn-3`، `--rmf-dyn-4`، `--rmf-dyn-5`، `--rmf-dyn-6`، `--rmp-dyn-1`، `--rmp-dyn-2`، `--rmp-dyn-3`، `--rmp-dyn-4`، `--rmp-dyn-5`، `--rmp-dyn-6`، `--rmpl-dyn-1`، `--rmv-dyn-1`، `--rpv-dyn-1`، `--rpv-dyn-2`، `--rs-scroll-fab-space`، `--sb-c`، `--sb-deep`، `--sb-sh`، `--sb-sh-hover`، `--sbr-dyn-1`، `--sbr-dyn-10`، `--sbr-dyn-11`، `--sbr-dyn-12`، `--sbr-dyn-13`، `--sbr-dyn-14`، `--sbr-dyn-15`، `--sbr-dyn-2`، `--sbr-dyn-3`، `--sbr-dyn-4`، `--sbr-dyn-5`، `--sbr-dyn-6`، `--sbr-dyn-7`، `--sbr-dyn-8`، `--sbr-dyn-9`، `--sc-22`، `--sc-55`، `--sc-66`، `--sc-88`، `--sc-deep`، `--sc-on`، `--sc-pale`، `--sd-dyn-1`، `--sd-dyn-10`، `--sd-dyn-11`، `--sd-dyn-12`، `--sd-dyn-13`، `--sd-dyn-2`، `--sd-dyn-3`، `--sd-dyn-4`، `--sd-dyn-5`، `--sd-dyn-6`، `--sd-dyn-7`، `--sd-dyn-8`، `--sd-dyn-9`، `--sec-accent`، `--secp-dyn-1`، `--secp-dyn-10`، `--secp-dyn-11`، `--secp-dyn-12`، `--secp-dyn-13`، `--secp-dyn-14`، `--secp-dyn-15`، `--secp-dyn-16`، `--secp-dyn-17`، `--secp-dyn-18`، `--secp-dyn-19`، `--secp-dyn-2`، `--secp-dyn-20`، `--secp-dyn-3`، `--secp-dyn-4`، `--secp-dyn-5`، `--secp-dyn-6`، `--secp-dyn-7`، `--secp-dyn-8`، `--secp-dyn-9`، `--section-color`، `--section-color-border`، `--section-color-light`، `--sh`، `--shadow-`، `--sizing-element-scale`، `--sizing-type-scale`، `--sl-color`، `--sls-dyn-1`، `--sls-dyn-10`، `--sls-dyn-2`، `--sls-dyn-3`، `--sls-dyn-4`، `--sls-dyn-5`، `--sls-dyn-6`، `--sls-dyn-7`، `--sls-dyn-8`، `--sls-dyn-9`، `--sp-action-color`، `--sp-action-shadow`، `--sp-c`، `--sp-cl`، `--sp-tc`، `--spp-dyn-1`، `--ssb-dyn-1`، `--ssb-dyn-12`، `--ssb-dyn-13`، `--ssb-dyn-14`، `--ssb-dyn-15`، `--ssb-dyn-2`، `--ssb-dyn-3`، `--ssb-dyn-4`، `--ssb-dyn-5`، `--ssb-dyn-6`، `--ssb-dyn-7`، `--ssb-dyn-8`، `--ssb-dyn-9`، `--st`، `--stat-t`، `--stv-dyn-1`، `--stv-dyn-2`، `--stv-dyn-3`، `--stv-dyn-4`، `--sup-hover-border`، `--sup-hover-shadow`، `--sup-idle-border`، `--sup-idle-shadow`، `--sup-selected-border`، `--sup-selected-shadow`، `--supf-dyn-1`، `--supf-dyn-2`، `--supf-dyn-3`، `--supf-dyn-4`، `--supf-dyn-5`، `--supv-dyn-1`، `--supv-dyn-2`، `--supv-dyn-3`، `--supv-dyn-4`، `--supv-dyn-5`، `--supv-dyn-6`، `--supv-dyn-7`، `--supv-dyn-8`، `--supv-dyn-9`، `--surface-2`، `--surface-muted`، `--swatch-color`، `--table-unified-zoom`، `--text`، `--text-main`، `--to`، `--toast-icon-bg`، `--tp-base`، `--tp-deep`، `--tp-search`، `--tp-soft`، `--tsb-dyn-10`، `--tsb-dyn-11`، `--tsb-dyn-12`، `--tsb-dyn-13`، `--tsb-dyn-14`، `--tsb-dyn-15`، `--tsb-dyn-16`، `--tsb-dyn-17`، `--tsb-dyn-2`، `--tsb-dyn-3`، `--tsb-dyn-4`، `--tsb-dyn-5`، `--tsb-dyn-6`، `--tsb-dyn-7`، `--tsb-dyn-8`، `--tsb-dyn-9`، `--wh-color`، `--wh-dyn-1`، `--wh-dyn-2`، `--wh-dyn-3`، `--wh-dyn-4`، `--wh-dyn-5`، `--wh-dyn-6`، `--wh-dyn-7`، `--wh-dyn-8`، `--wh-light`

### صادرات لوحات الشاشات

| الصادر | الملف |
| --- | --- |
| `BCD_COLORS` | `src/design/palette/screens/inventory.ts` |
| `BKV_COLORS` | `src/design/palette/screens/settings.ts` |
| `CDV_COLORS` | `src/design/palette/screens/customers.ts` |
| `CE_COLORS` | `src/design/palette/screens/formulas.ts` |
| `CE_PALETTE_HEXES` | `src/design/palette/screens/formulas.ts` |
| `CMR_COLORS` | `src/design/palette/screens/formulas.ts` |
| `CPV_COLORS` | `src/design/palette/screens/customers.ts` |
| `CST_COLORS` | `src/design/palette/screens/inventory.ts` |
| `CSV_COLORS` | `src/design/palette/screens/customers.ts` |
| `CUSF_COLORS` | `src/design/palette/screens/customers.ts` |
| `CUS_COLORS` | `src/design/palette/screens/customers.ts` |
| `DBC_COLORS` | `src/design/palette/screens/debts.ts` |
| `DBV_COLORS` | `src/design/palette/screens/debts.ts` |
| `DCV_COLORS` | `src/design/palette/screens/debts.ts` |
| `DECK_COLORS` | `src/design/palette/screens/core.ts` |
| `DEFAULT_COLORS` | `src/design/palette/screens/core.ts` |
| `DEFAULT_MODULES` | `src/design/palette/screens/core.ts` |
| `DEFAULT_MP_ACCENT` | `src/design/palette/screens/formulas.ts` |
| `DEMOT_COLORS` | `src/design/palette/screens/core.ts` |
| `DT_COLORS` | `src/design/palette/screens/core.ts` |
| `EXF_COLORS` | `src/design/palette/screens/expenses.ts` |
| `EXPV_COLORS` | `src/design/palette/screens/expenses.ts` |
| `FF_COLORS` | `src/design/palette/screens/formulas.ts` |
| `FLVP_COLORS` | `src/design/palette/screens/formulas.ts` |
| `FORMULAS_COLORS` | `src/design/palette/screens/formulas.ts` |
| `FORMULA_LAB_COLORS` | `src/design/palette/screens/formulas.ts` |
| `FST_COLORS` | `src/design/palette/screens/formulas.ts` |
| `IDV_COLORS` | `src/design/palette/screens/sales.ts` |
| `INFV_COLORS` | `src/design/palette/screens/sales.ts` |
| `ING_COLORS` | `src/design/palette/screens/formulas.ts` |
| `INVA_COLORS` | `src/design/palette/screens/inventory.ts` |
| `INV_COLORS` | `src/design/palette/screens/sales.ts` |
| `IV_COLORS` | `src/design/palette/screens/inventory.ts` |
| `LW_COLORS` | `src/design/palette/screens/formulas.ts` |
| `MP_COLORS` | `src/design/palette/screens/formulas.ts` |
| `MSC_COLORS` | `src/design/palette/screens/formulas.ts` |
| `PBP_COLORS` | `src/design/palette/screens/production.ts` |
| `PDTL_COLORS` | `src/design/palette/screens/production.ts` |
| `PDV_COLORS` | `src/design/palette/screens/production.ts` |
| `PFV_COLORS` | `src/design/palette/screens/production.ts` |
| `PG_COLORS` | `src/design/palette/screens/core.ts` |
| `PKG_COLORS` | `src/design/palette/screens/inventory.ts` |
| `POSP_COLORS` | `src/design/palette/screens/pos.ts` |
| `PPSP_COLORS` | `src/design/palette/screens/formulas.ts` |
| `PPS_COLORS` | `src/design/palette/screens/formulas.ts` |
| `PRDF_COLORS` | `src/design/palette/screens/production.ts` |
| `PRODUCTION_COLORS` | `src/design/palette/screens/production.ts` |
| `PRODUCTS_COLORS` | `src/design/palette/screens/production.ts` |
| `PURCHASES_COLORS` | `src/design/palette/screens/purchases.ts` |
| `QM_COLORS` | `src/design/palette/screens/quality.ts` |
| `QS_COLORS` | `src/design/palette/screens/quality.ts` |
| `RDV_COLORS` | `src/design/palette/screens/reports.ts` |
| `RMF_CATEGORY_COLORS` | `src/design/palette/screens/raw-materials.ts` |
| `RMF_CAT_COLOR_FAMILIES` | `src/design/palette/screens/raw-materials.ts` |
| `RMF_COLORS` | `src/design/palette/screens/raw-materials.ts` |
| `RMF_UNIT_CATEGORY_COLORS` | `src/design/palette/screens/raw-materials.ts` |
| `RMF_UNIT_SC` | `src/design/palette/screens/raw-materials.ts` |
| `RMPL_COLORS` | `src/design/palette/screens/raw-materials.ts` |
| `RMP_COLORS` | `src/design/palette/screens/raw-materials.ts` |
| `RMV_COLORS` | `src/design/palette/screens/raw-materials.ts` |
| `RPV_COLORS` | `src/design/palette/screens/reports.ts` |
| `SBR_COLORS` | `src/design/palette/screens/core.ts` |
| `SD_COLORS` | `src/design/palette/screens/purchases.ts` |
| `SECTION_PALETTE` | `src/design/palette/screens/core.ts` |
| `SHELL_COLORS` | `src/design/palette/screens/core.ts` |
| `SLS_COLORS` | `src/design/palette/screens/sales.ts` |
| `SUPF_COLORS` | `src/design/palette/screens/purchases.ts` |
| `SUPV_COLORS` | `src/design/palette/screens/purchases.ts` |
| `THEME_PALETTES` | `src/design/palette/screens/core.ts` |
| `VC_COLORS` | `src/design/palette/screens/core.ts` |
| `WH_COLORS` | `src/design/palette/screens/inventory.ts` |

## 5) المكوّنات والسجلات

- ملفات `src/design` (ts/tsx): 135 · primitives: 67 · صادرات `@/design/system`: 37

| مجلد | ملفات |
| --- | --- |
| `src/design/blocks` | 20 |
| `src/design/control` | 14 |
| `src/design/form` | 2 |
| `src/design/palette` | 14 |
| `src/design/primitives` | 67 |
| `src/design/quality` | 1 |
| `src/design/registry.ts` | 1 |
| `src/design/system` | 15 |
| `src/design/table` | 1 |

### صادرات النظام المركزي (`src/design/system/index.ts`)

`ActionButton`، `ActionTone`، `Alert`، `AutoGrowTextarea`، `Badge`، `Button`، `ButtonLink`، `Card`، `CardShell`، `ConfirmDialog`، `CurrencyBadge`، `DataTable`، `DeleteConfirm`، `Field`، `FieldIcon`، `FormActionBar`، `FormCard`، `FormFooter`، `FormModal`، `FormPage`، `FormProgress`، `HeaderActionButton`، `Input`، `Modal`، `NumberField`، `PageHeader`، `RMStatusPill`، `RMTableCard`، `Select`، `Sidebar`، `StatCard`، `StatusBadge`، `Tabs`، `TextField`، `ToastProvider`، `UnitBadge`، `useToast`

### سجل المكوّنات (`src/design/registry.ts`)

- معرّفات DESIGN_COMPONENT_IDS: 48 · مسارات تنفيذ: 48 · variants إجمالًا: 134 · states إجمالًا: 178
- مفاتيح SECTION_COMPONENT_INVENTORY: 21 (`academy`، `books`، `category-manager`، `currencies-manager`، `customers`، `dashboard`، `debts`، `expenses`، `formula-lab`، `formulas`، `inventory`، `invoices`، `pricing-drafts`، `production`، `products`، `raw-materials`، `reports`، `sales`، `settings`، `suppliers`، `units-manager`)

- [ ] `button`
- [ ] `action-button`
- [ ] `header-action-button`
- [ ] `card`
- [ ] `form-card`
- [ ] `stat-card`
- [ ] `table-card`
- [ ] `badge`
- [ ] `status-badge`
- [ ] `currency-badge`
- [ ] `unit-badge`
- [ ] `text`
- [ ] `field`
- [ ] `text-input`
- [ ] `number-input`
- [ ] `money-input`
- [ ] `measure-input`
- [ ] `select`
- [ ] `unit-select`
- [ ] `date-input`
- [ ] `datetime-input`
- [ ] `toggle`
- [ ] `checkbox`
- [ ] `textarea`
- [ ] `color-input`
- [ ] `color-swatches`
- [ ] `color-families`
- [ ] `search-field`
- [ ] `chips`
- [ ] `chip`
- [ ] `skeleton`
- [ ] `progress`
- [ ] `alert`
- [ ] `filter-bar`
- [ ] `filter-chips`
- [ ] `toast`
- [ ] `data-table`
- [ ] `text-cell`
- [ ] `code-cell`
- [ ] `money-cell`
- [ ] `measure-cell`
- [ ] `status-cell`
- [ ] `actions-cell`
- [ ] `modal`
- [ ] `confirm-dialog`
- [ ] `delete-confirm`
- [ ] `feedback`
- [ ] `empty-state`

### سجل الكتل (`src/design/blocks/registry.ts`)

| الكتلة | الحالة | variants | states | placements | التنفيذ |
| --- | --- | --- | --- | --- | --- |
| `filter-bar` | active | 3 | 4 | 1 | `src/design/blocks/filter-bar/index.tsx` |
| `list-selection-actions` | active | 3 | 3 | 11 | `src/design/blocks/list-selection-actions/index.tsx` |
| `overlay` | active | 3 | 2 | 4 | `src/design/blocks/overlay/index.tsx` |
| `quality-family` | active | 2 | 4 | 5 | `src/design/blocks/quality-family/index.tsx` |
| `restore-choice` | active | 1 | 3 | 2 | `src/design/blocks/restore-choice/index.tsx` |

### القوالب والوصفات (`src/config/templates.ts`)

- SECTION_TEMPLATES: 17 · SHARED_COMPONENTS: 20 · PAGE_RECIPES: 9 · BlockKind: 19 (`header`، `material-form`، `formula-form`، `supplier-cards`، `form-parts`، `form-card`، `method-card`، `material-picker`، `material-creator`، `warning-card`، `tip-card`، `table-kit`، `select-kit`، `form-kit`، `inventory`، `badges`، `modal`، `stats`، `supplier-cards`)

| قالب قسم | الاسم |
| --- | --- |
| `raw-materials` | المواد الخام |
| `customers` | العملاء |
| `suppliers` | الموردون |
| `formulas` | التركيبات |
| `formula-lab` | تكلفة وتسعير الطلبية |
| `products` | المنتجات |
| `production` | التصنيع |
| `inventory` | المخزون |
| `sales` | المبيعات |
| `invoices` | الفواتير |
| `debts` | الديون |
| `expenses` | المصروفات |
| `reports` | التقارير |
| `academy` | الأكاديمية |
| `books` | الكتب |
| `settings` | الإعدادات |
| `dashboard` | لوحة التحكم |

| وصفة صفحة | القالب | الملف |
| --- | --- | --- |
| `dashboard` | `DashboardTemplate` | `src/components/templates/DashboardTemplate.tsx` |
| `pos` | `PosPage` | `src/sections/pos/pages/pos-page.tsx` |
| `report` | `ReportsListPage` | `src/sections/reports/pages/reports-list-page.tsx` |
| `list` | `ListPageTemplate` | `src/components/templates/ListPageTemplate.tsx` |
| `financial-list` | `FinancialPageTemplate` | `src/components/templates/DomainTemplates.tsx` |
| `inventory-list` | `InventoryPageTemplate` | `src/components/templates/DomainTemplates.tsx` |
| `form` | `FormPageTemplate` | `src/components/templates/PageArchetypes.tsx` |
| `detail` | `DetailPageTemplate` | `src/components/templates/PageArchetypes.tsx` |
| `settings` | `SettingsPageTemplate` | `src/components/templates/PageArchetypes.tsx` |

| مكوّن مشترك | الملف المسجّل |
| --- | --- |
| `PageHeader` | `src/components/shell/PageHeader.tsx` |
| `SectionHeaderBar` | `src/components/ui/SectionHeaderBar.tsx` |
| `FormCard` | `src/components/ui/FormCard.tsx` |
| `Field` | `src/components/ui/Field.tsx` |
| `FieldAddon` | `src/components/ui/FieldAddon.tsx` |
| `DataTable` | `src/components/ui/DataTable.tsx` |
| `Select` | `src/components/ui/Select.tsx` |
| `UnitSelect` | `src/components/ui/UnitSelect.tsx` |
| `StatusBadge` | `src/components/ui/StatusBadge.tsx` |
| `RMStatusPill` | `src/components/ui/rm-table.tsx` |
| `CurrencyBadge` | `src/components/ui/CurrencyBadge.tsx` |
| `UnitBadge` | `src/design/primitives/UnitBadge.tsx` |
| `MoneyAmount` | `src/components/ui/MoneyAmount.tsx` |
| `HeaderActionButton` | `src/components/ui/HeaderActionButton.tsx` |
| `HeaderImportExport` | `src/design/primitives/HeaderImportExport.tsx` |
| `ActionButton` | `src/components/ui/ActionButton.tsx` |
| `ActionMenu` | `src/design/primitives/overlay/ActionMenu.tsx` |
| `StatCard` | `src/components/ui/StatCard.tsx` |
| `Modal` | `src/components/ui/Modal.tsx` |
| `EmptyState` | `src/components/ui/EmptyState.tsx` |

### التحكم: ثيمات وخطوط ومحركات وإعدادات

- ثيمات: 1 (`light_professional`)
- خطوط عربي/UI: 13 · إنجليزي: 6 · فرنسي: 6 · أرقام: 7
- محركات ENGINES: 10 (`layout`، `theme`، `animation`، `visual_effects`، `table_grid`، `media`، `localization`، `currency_units`، `permissions_workflow`، `security_backup`)
- مواصفات إعدادات DEFAULT_SETTINGS_SPECS: 57 مفتاحًا
- أقسام سجل التحكم: `cosmetics`، `detergents`، `perfumes`

### مراجع ملفات في السجلات/القوالب لا وجود لها على القرص

- `src/components/ui/ActionButton.tsx`
- `src/components/ui/AutoGrowTextarea.tsx`
- `src/components/ui/CurrencyBadge.tsx`
- `src/components/ui/DataTable.tsx`
- `src/components/ui/DeleteConfirm.tsx`
- `src/components/ui/EmptyState.tsx`
- `src/components/ui/Field.tsx`
- `src/components/ui/FieldAddon.tsx`
- `src/components/ui/FormCard.tsx`
- `src/components/ui/HeaderActionButton.tsx`
- `src/components/ui/MeasureField.tsx`
- `src/components/ui/Modal.tsx`
- `src/components/ui/MoneyAmount.tsx`
- `src/components/ui/SectionHeaderBar.tsx`
- `src/components/ui/Select.tsx`
- `src/components/ui/StatCard.tsx`
- `src/components/ui/StatusBadge.tsx`
- `src/components/ui/UnitSelect.tsx`
- `src/components/ui/rm-table.tsx`
- `src/design/primitives/feedback/Progress.tsx`

## 6) الأقسام الثلاثة والتنقّل (`src/config/navigation.ts`)

| القسم | الاسم | المسار الأساسي |
| --- | --- | --- |
| `detergents` | المنظفات | `/detergents` |
| `cosmetics` | مستحضرات التجميل | `/cosmetics` |
| `perfumes` | العطور | `/perfumes` |

مجموعات التنقّل: «التركيبات والمنتجات»، «التصنيع والمخزن»، «التصنيع والمخزون»، «المبيعات والمالية»، «المدخلات والمشتريات»، «المعرفة والإعداد»

- [ ] **الموردون** `suppliers` — `/suppliers` (section · المدخلات والمشتريات · module: `suppliers`)
  - [ ] الكل `all/suppliers` — `/suppliers`
  - [ ] إضافة مورد `new/suppliers` — `/suppliers/new`
- [ ] **المشتريات** `purchases` — `/purchases` (section · المدخلات والمشتريات · module: `purchases`)
  - [ ] أوامر الشراء `pur-orders` — `/purchases`
  - [ ] أمر شراء جديد `pur-new` — `/purchases/new`
  - [ ] أذون الاستلام `pur-receipts` — `/purchases/receipts`
  - [ ] حسابات الموردين `pur-accounts` — `/purchases/accounts`
  - [ ] تقرير المشتريات `pur-report` — `/purchases/report`
- [ ] **التركيبات** `formulas` — `/formulas` (section · التركيبات والمنتجات · module: `formulas`)
  - [ ] الكل `all/formulas` — `/formulas`
  - [ ] إضافة تركيبة `new/formulas` — `/formulas/new`
  - [ ] أقسام التركيبات `f-cats` — `/formulas/categories`
  - [ ] إدارة الجودات `f-qualities` — `/formulas/qualities`
- [ ] **تكلفة وتسعير الطلبية** `formula-lab` — `/formula-lab` (section · التركيبات والمنتجات · module: `formula-lab`)
  - [ ] تسعير الطلبية `fl-lab` — `/formula-lab`
  - [ ] معرض فلتر الأقسام `fl-designs` — `/formula-lab/filter-designs`
- [ ] **المنتجات** `products` — `/products` (section · التركيبات والمنتجات · module: `products`)
  - [ ] الكل `all/products` — `/products`
  - [ ] إضافة منتج `new/products` — `/products/new`
- [ ] **التصنيع** `production` — `/production` (section · التصنيع والمخزون · module: `production`)
  - [ ] الكل `all/production` — `/production`
  - [ ] أمر تصنيع جديد `new/production` — `/production/new`
- [ ] **المخزن** `inventory` — `/inventory` (section · التصنيع والمخزن · module: `inventory`)
  - [ ] مخزن الخامات `wh-raw` — `/raw-materials`
  - [ ] العبوات والتغليف `wh-packaging` — `/packaging`
  - [ ] مخزن المنتجات `wh-products` — `/products`
  - [ ] المخزون `inv-all` — `/inventory`
  - [ ] الحركات `inv-mov` — `/inventory/movements`
  - [ ] المستودعات `wh-all` — `/warehouses`
  - [ ] التحويلات بين المستودعات `wh-transfers` — `/warehouses?tab=transfers`
  - [ ] جرد المستودعات `wh-stocktakes` — `/warehouses?tab=stocktakes`
- [ ] **الكاشير (POS)** `pos` — `/pos` (section · المبيعات والمالية · module: `pos`)
- [ ] **الفواتير والمبيعات** `invoices` — `/invoices` (section · المبيعات والمالية · module: `invoices`)
  - [ ] الفواتير `inv-all` — `/invoices`
  - [ ] المبيعات `sale-all` — `/sales`
  - [ ] فاتورة جديدة `new/invoices` — `/invoices/new`
  - [ ] بيع جديد `new/sales` — `/sales/new`
- [ ] **العملاء** `customers` — `/customers` (section · المبيعات والمالية · module: `customers`)
  - [ ] الكل `all/customers` — `/customers`
  - [ ] إضافة عميل `cu-new` — `/customers?new=1`
- [ ] **المديونيات** `debts` — `/debts` (section · المبيعات والمالية · module: `debts`)
  - [ ] الكل `all/debts` — `/debts`
  - [ ] التحصيل `db-collect` — `/debts/collect`
- [ ] **المصروفات** `expenses` — `/expenses` (section · المبيعات والمالية · module: `expenses`)
  - [ ] الكل `all/expenses` — `/expenses`
  - [ ] مصروف جديد `new/expenses` — `/expenses/new`
- [ ] **التقارير** `reports` — `/reports` (section · المبيعات والمالية · module: `reports`)
  - [ ] الكل `all/reports` — `/reports`
- [ ] **الكورسات والكتب** `academy` — `/academy` (global · المعرفة والإعداد · module: `academy`)
- [ ] **الحسابات** `accounting` — `/accounting` (global · المبيعات والمالية · module: `accounting`)
  - [ ] شجرة الحسابات `acc-tree` — `/accounting/accounts`
  - [ ] القيود اليومية `acc-journal` — `/accounting/journal`
  - [ ] دفتر الأستاذ `acc-ledger` — `/accounting/ledger`
  - [ ] ميزان المراجعة `acc-tb` — `/accounting/trial-balance`
  - [ ] قائمة الدخل `acc-is` — `/accounting/income-statement`
  - [ ] الميزانية العمومية `acc-bs` — `/accounting/balance-sheet`
  - [ ] أعمار الديون `acc-aging` — `/accounting/aging`
- [ ] **الإعدادات** `settings` — `/settings` (global · المعرفة والإعداد · module: `settings`)

## 7) المسارات والصفحات (`src/app`) وقائمة التغطية

- قوالب مسار: 154 (داخل [section]: 73 · عامة: 81) · ملموسة بعد فك الأقسام الثلاثة: 300 · API: 106
- layouts: 4 · loading: 2 · error: 0 · not-found: 0
- مسارات مزدوجة المصدر ([section] + جذر): 71

### قائمة تغطية كل صفحة — الأقسام الثلاثة × أوضاع العرض

- [ ] `/` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/academy` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/academy/[id]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/accounting` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/accounting/accounts` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/accounting/aging` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/accounting/balance-sheet` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/accounting/income-statement` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/accounting/journal` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/accounting/ledger` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/accounting/trial-balance` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/books` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/customers` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/customers/[id]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/customers/[id]/edit` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/customers/[id]/payment` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/customers/[id]/statement` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/customers/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/debts` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/debts/[id]/collect` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/debts/collect` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/expenses` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/expenses/[id]/edit` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/expenses/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formula-lab` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formula-lab/drafts` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formula-lab/filter-designs` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formulas` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formulas/[id]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formulas/[id]/edit` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formulas/[id]/versions` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formulas/categories` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formulas/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/formulas/qualities` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/inventory` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/inventory/add` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/inventory/movements` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/invoices` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/invoices/[id]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/invoices/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/packaging` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/packaging/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/pos` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/production` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/production/[id]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/production/[id]/edit` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/production/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/products` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/products/[id]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/products/[id]/edit` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/products/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/purchases` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/purchases/accounts` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/purchases/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/purchases/receipts` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/purchases/report` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/raw-materials` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/raw-materials/[id]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/raw-materials/[id]/edit` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/raw-materials/[id]/prices` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/raw-materials/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/raw-materials/prices` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/reports` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/reports/[...type]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/sales` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/sales/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/settings` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/suppliers` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/suppliers/[id]` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/suppliers/[id]/edit` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/suppliers/[id]/materials` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/suppliers/new` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/[section]/warehouses` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/academy` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/academy/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/accounting` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/accounting/accounts` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/accounting/aging` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/accounting/balance-sheet` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/accounting/income-statement` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/accounting/journal` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/accounting/ledger` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/accounting/trial-balance` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/books` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/customers` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/customers/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/customers/[id]/edit` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/customers/[id]/payment` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/customers/[id]/statement` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/customers/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/debts` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/debts/[id]/collect` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/debts/collect` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/design-system` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/detergents/settings/control` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/expenses` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/expenses/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/forbidden` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/formula-lab` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/formula-lab/drafts` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/formulas` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/formulas/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/formulas/[id]/edit` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/formulas/[id]/versions` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/formulas/categories` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/formulas/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/formulas/qualities` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/inventory` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/inventory/add` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/inventory/movements` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/invoices` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/invoices/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/invoices/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/login` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/packaging` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/packaging/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/platform` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/platform/login` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/pos` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/print/invoice/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/print/production-shortage/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/print/purchase-order/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/production` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/production/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/production/[id]/edit` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/production/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/products` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/products/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/products/[id]/edit` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/products/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/purchases` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/purchases/accounts` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/purchases/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/purchases/receipts` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/purchases/report` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/raw-materials` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/raw-materials/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/raw-materials/[id]/edit` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/raw-materials/[id]/prices` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/raw-materials/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/raw-materials/prices` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/reports` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/reports/[...type]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/sales` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/sales/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/settings` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/suppliers` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/suppliers/[id]` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/suppliers/[id]/edit` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/suppliers/[id]/materials` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/suppliers/new` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/templates` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `/warehouses` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

### هيكل المسارات

- layouts: `src/app/[section]/accounting/layout.tsx`، `src/app/[section]/layout.tsx`، `src/app/accounting/layout.tsx`، `src/app/layout.tsx`
- loading: `src/app/[section]/loading.tsx`، `src/app/loading.tsx`
- error: لا يوجد ⚠️
- not-found: لا يوجد ⚠️

### تقاطع التنقّل مع المسارات

- وجهات تنقّل بلا صفحة: لا يوجد
- صفحات [section] خارج التنقّل (30، غالبها تفاصيل/تعديل/جديد): `/`، `/academy/[id]`، `/books`، `/customers/[id]`، `/customers/[id]/edit`، `/customers/[id]/payment`، `/customers/[id]/statement`، `/customers/new`، `/debts/[id]/collect`، `/expenses/[id]/edit`، `/formula-lab/drafts`، `/formulas/[id]`، `/formulas/[id]/edit`، `/formulas/[id]/versions`، `/inventory/add`، `/invoices/[id]`، `/packaging/new`، `/production/[id]`، `/production/[id]/edit`، `/products/[id]`، `/products/[id]/edit`، `/raw-materials/[id]`، `/raw-materials/[id]/edit`، `/raw-materials/[id]/prices`، `/raw-materials/new`، `/raw-materials/prices`، `/reports/[...type]`، `/suppliers/[id]`، `/suppliers/[id]/edit`، `/suppliers/[id]/materials`
- صفحات عامة خارج التنقّل (39): `/`، `/academy/[id]`، `/books`، `/customers/[id]`، `/customers/[id]/edit`، `/customers/[id]/payment`، `/customers/[id]/statement`، `/customers/new`، `/debts/[id]/collect`، `/design-system`، `/detergents/settings/control`، `/forbidden`، `/formula-lab/drafts`، `/formulas/[id]`، `/formulas/[id]/edit`، `/formulas/[id]/versions`، `/inventory/add`، `/invoices/[id]`، `/login`، `/packaging/new`، `/platform`، `/platform/login`، `/print/invoice/[id]`، `/print/production-shortage/[id]`، `/print/purchase-order/[id]`، `/production/[id]`، `/production/[id]/edit`، `/products/[id]`، `/products/[id]/edit`، `/raw-materials/[id]`، `/raw-materials/[id]/edit`، `/raw-materials/[id]/prices`، `/raw-materials/new`، `/raw-materials/prices`، `/reports/[...type]`، `/suppliers/[id]`، `/suppliers/[id]/edit`، `/suppliers/[id]/materials`، `/templates`
- مسارات مزدوجة المصدر (71): `/`، `/academy`، `/academy/[id]`، `/accounting`، `/accounting/accounts`، `/accounting/aging`، `/accounting/balance-sheet`، `/accounting/income-statement`، `/accounting/journal`، `/accounting/ledger`، `/accounting/trial-balance`، `/books`، `/customers`، `/customers/[id]`، `/customers/[id]/edit`، `/customers/[id]/payment`، `/customers/[id]/statement`، `/customers/new`، `/debts`، `/debts/[id]/collect`، `/debts/collect`، `/expenses`، `/expenses/new`، `/formula-lab`، `/formula-lab/drafts`، `/formulas`، `/formulas/[id]`، `/formulas/[id]/edit`، `/formulas/[id]/versions`، `/formulas/categories`، `/formulas/new`، `/formulas/qualities`، `/inventory`، `/inventory/add`، `/inventory/movements`، `/invoices`، `/invoices/[id]`، `/invoices/new`، `/packaging`، `/packaging/new`، `/pos`، `/production`، `/production/[id]`، `/production/[id]/edit`، `/production/new`، `/products`، `/products/[id]`، `/products/[id]/edit`، `/products/new`، `/purchases`، `/purchases/accounts`، `/purchases/new`، `/purchases/receipts`، `/purchases/report`، `/raw-materials`، `/raw-materials/[id]`، `/raw-materials/[id]/edit`، `/raw-materials/[id]/prices`، `/raw-materials/new`، `/raw-materials/prices`، `/reports`، `/reports/[...type]`، `/sales`، `/sales/new`، `/settings`، `/suppliers`، `/suppliers/[id]`، `/suppliers/[id]/edit`، `/suppliers/[id]/materials`، `/suppliers/new`، `/warehouses`

## 8) Views الأقسام وقائمة تغطيتها

| مجلد مكوّنات | ملفات |
| --- | --- |
| `src/components/design-system` | 1 |
| `src/components/formula` | 20 |
| `src/components/production` | 7 |
| `src/components/products` | 1 |
| `src/components/providers` | 3 |
| `src/components/purchases` | 2 |
| `src/components/sections` | 77 |
| `src/components/settings` | 24 |
| `src/components/shell` | 32 |
| `src/components/templates` | 6 |

### طبقة صفحات الأقسام (`src/sections/<module>/pages`)

وحدات: 20 · ملفات: 88 · صفحات: 49 · ملفات `src/registry`: `src/registry/registry.json`

| الوحدة | ملفات | صفحات |
| --- | --- | --- |
| `academy` | 4 | 2 |
| `books` | 3 | 1 |
| `customers` | 7 | 5 |
| `debts` | 5 | 3 |
| `expenses` | 4 | 2 |
| `formula-lab` | 1 | 0 |
| `formulas` | 9 | 7 |
| `inventory` | 5 | 3 |
| `invoices` | 5 | 3 |
| `packaging` | 3 | 1 |
| `pos` | 3 | 1 |
| `production` | 5 | 3 |
| `products` | 5 | 3 |
| `purchases` | 3 | 1 |
| `raw-materials` | 8 | 5 |
| `reports` | 4 | 2 |
| `sales` | 4 | 2 |
| `settings` | 3 | 1 |
| `suppliers` | 6 | 4 |
| `warehouses` | 1 | 0 |

- [ ] `src/sections/academy/pages/academy-lesson-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/academy/pages/academy-list-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/books/pages/books-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/customers/pages/details.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/customers/pages/form.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/customers/pages/list.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/customers/pages/payment.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/customers/pages/statement.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/debts/pages/debts-collect-detail-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/debts/pages/debts-collect-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/debts/pages/debts-list-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/expenses/pages/expense-form-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/expenses/pages/expenses-list-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/formulas/pages/category-manager-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/formulas/pages/formula-detail-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/formulas/pages/formula-form-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/formulas/pages/formula-store-gate.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/formulas/pages/formula-versions-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/formulas/pages/formulas-list-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/formulas/pages/quality-manager-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/inventory/pages/add.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/inventory/pages/list.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/inventory/pages/movements.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/invoices/pages/detail.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/invoices/pages/form.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/invoices/pages/list.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/packaging/pages/packaging-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/pos/pages/pos-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/production/pages/production-detail-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/production/pages/production-form-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/production/pages/production-list-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/products/pages/detail.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/products/pages/form.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/products/pages/list.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/purchases/pages/purchases.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/raw-materials/pages/details.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/raw-materials/pages/form.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/raw-materials/pages/list.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/raw-materials/pages/price-list.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/raw-materials/pages/prices.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/reports/pages/report-detail-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/reports/pages/reports-list-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/sales/pages/sales-form-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/sales/pages/sales-list-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/settings/pages/settings-page.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/suppliers/pages/details.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/suppliers/pages/form.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/suppliers/pages/list.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/sections/suppliers/pages/materials.tsx` — منظفات ☐ · تجميل ☐ · عطور ☐ · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

### Views (`src/components/sections/views`)

- [ ] `src/components/sections/views/AcademyLessonView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/AccountsTreeView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/AgingView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/BalanceSheetView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CategoryManagerView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CustomerDetailView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CustomerFormView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CustomerPaymentView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CustomerStatementView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CustomersView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/DebtsCollectDetailView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/DebtsCollectView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/DebtsView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ExpenseForm.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ExpensesView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulaDetailView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulaFormView/view.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulaLabView.parts.tsx` ⚠️ لا تشير إليها صفحة مباشرة — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulaLabView.tsx` ⚠️ لا تشير إليها صفحة مباشرة — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulaVersionsView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulasView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/IncomeStatementView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InventoryAddView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InventoryMovementsView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InventoryView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InvoiceDetailView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InvoiceFormView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InvoicesView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/JournalView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/LedgerView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/PackagingView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/PosView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/PricingDraftsView.tsx` ⚠️ لا تشير إليها صفحة مباشرة — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductDetailView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductFormView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductionDetailView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductionFormView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductionView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductsView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/PurchasesView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/QualityManagerView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/RawMaterialDetailsView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/RawMaterialForm/view.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/RawMaterialPricesListView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/RawMaterialPricesView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/RawMaterialsView/view.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ReportDetailView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ReportsView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/SalesView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/SavedOperatingFormulasView.tsx` ⚠️ لا تشير إليها صفحة مباشرة — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/SupplierDetailsView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/SupplierMaterialsView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/SuppliersForm.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/SuppliersView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/TrialBalanceView.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/WarehousesView.tsx` ⚠️ لا تشير إليها صفحة مباشرة — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/warehouse-select.tsx` ⚠️ لا تشير إليها صفحة مباشرة — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

## 9) التبويبات

- قيم `?tab=` المكتشفة: `formula-lab`، `formulas`، `invoices`، `production`، `products`، `raw`، `stocktakes`، `transfers`
- ملفات تقرأ باراميتر tab: 3

| مكوّن تبويب | استخدامات | ملفات |
| --- | --- | --- |
| `PageTabs` | 11 | 11 |
| `FormTabs` | 13 | 9 |
| `TabBar` | 5 | 4 |
| `TabsDock` | 3 | 3 |
| `Tabs` | 1 | 1 |

### `src/components/sections/FormulaLabTabs.tsx`

- [ ] تبويب `lab` — تسعير الطلبية · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] تبويب `saved` — التركيبات بالتشغيل · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] تبويب `drafts` — مسودات التسعير · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

### `src/components/sections/InventoryWarehousesTabs.tsx`

- [ ] تبويب `inventory` — المخزون · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] تبويب `warehouses` — المستودعات · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] تبويب `transfers` — التحويلات · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] تبويب `stocktakes` — الجرد · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

### `src/components/sections/RawMaterialsTabs.tsx`

- [ ] تبويب `materials` — المواد الخام · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] تبويب `prices` — أسعار الخامات · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

### `src/components/sections/SalesInvoicesTabs.tsx`

- [ ] تبويب `invoices` — الفواتير · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] تبويب `sales` — المبيعات · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

### `src/components/shell/AcademyBooksTabs.tsx`

- [ ] تبويب `academy` — الكورسات · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] تبويب `books` — الكتب الرقمية · هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

### `src/design/primitives/FormTabs.tsx`

- [ ] ⚠️ لم تُستخرج مفاتيح تبويبات ساكنًا من هذا الملف — تحقق يدويًا.

### `src/design/primitives/PageTabs.tsx`

- [ ] ⚠️ لم تُستخرج مفاتيح تبويبات ساكنًا من هذا الملف — تحقق يدويًا.

## 10) النوافذ (Modals)

| المكوّن | استخدامات | ملفات |
| --- | --- | --- |
| `Modal` | 61 | 35 |
| `FormModal` | 3 | 2 |
| `EntityDetailsModal` | 6 | 6 |
| `DeleteConfirm` | 44 | 26 |
| `ConfirmDialog` | 4 | 3 |
| `useConfirm` | 5 | 4 |
| `Overlay` | 1 | 1 |

### ملفات مكوّنات النوافذ

- [ ] `src/components/formula/MaterialPickerModal.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/production/ProductionShortageModal.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/ManualEntryModal.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/OpeningBalancesModal.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/primitives/overlay/EntityDetailsModal.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/primitives/overlay/Modal.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/system/FormModal.tsx` — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

### ملفات تستخدم النوافذ (قائمة فحص)

- [ ] `src/components/formula/FormulaRevisionHistory.tsx` (Modal)
- [ ] `src/components/production/ProductionFormulaPicker.tsx` (Modal)
- [ ] `src/components/production/ProductionShortageModal.tsx` (Modal)
- [ ] `src/components/products/ProductBarcodesPanel.tsx` (Modal)
- [ ] `src/components/sections/ManualEntryModal.tsx` (Modal)
- [ ] `src/components/sections/OpeningBalancesModal.tsx` (Modal)
- [ ] `src/components/sections/views/CategoryManagerView.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/sections/views/CustomersView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/DebtsCollectDetailView.tsx` (Modal)
- [ ] `src/components/sections/views/DebtsCollectView.tsx` (Modal)
- [ ] `src/components/sections/views/DebtsView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/ExpensesView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/FormulaDetailView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/FormulaFormView/view.tsx` (Modal)
- [ ] `src/components/sections/views/FormulaLabView.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/sections/views/FormulasView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/InvoiceDetailView.tsx` (Modal، useConfirm)
- [ ] `src/components/sections/views/InvoicesView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/PackagingView.tsx` (FormModal، EntityDetailsModal)
- [ ] `src/components/sections/views/PosView.tsx` (Modal، useConfirm)
- [ ] `src/components/sections/views/PricingDraftsView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/ProductionDetailView.tsx` (Modal، useConfirm)
- [ ] `src/components/sections/views/ProductionView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/ProductsView.tsx` (EntityDetailsModal، DeleteConfirm)
- [ ] `src/components/sections/views/PurchasesView.tsx` (Modal)
- [ ] `src/components/sections/views/QualityManagerView.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/sections/views/RawMaterialDetailsView.tsx` (Modal)
- [ ] `src/components/sections/views/RawMaterialForm/view.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/sections/views/RawMaterialPricesView.tsx` (Modal)
- [ ] `src/components/sections/views/RawMaterialsView/view.tsx` (EntityDetailsModal، DeleteConfirm)
- [ ] `src/components/sections/views/SalesView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/SupplierDetailsView.tsx` (DeleteConfirm)
- [ ] `src/components/sections/views/SuppliersView.tsx` (Modal، EntityDetailsModal، DeleteConfirm)
- [ ] `src/components/sections/views/WarehousesView.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/settings/AcademyView.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/settings/BooksView.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/settings/CategoriesManagerView.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/settings/CurrenciesManagerView.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/settings/UnitsManagerView.tsx` (Modal، DeleteConfirm)
- [ ] `src/components/settings/UsersRolesSections.tsx` (Modal)
- [ ] `src/components/shell/SectionPage.tsx` (EntityDetailsModal)
- [ ] `src/config/templates.ts` (Modal، DeleteConfirm)
- [ ] `src/design/blocks/TemplateBlockView.tsx` (Modal، DeleteConfirm)
- [ ] `src/design/blocks/overlay/index.tsx` (Modal، Overlay)
- [ ] `src/design/blocks/quality-family/index.tsx` (Modal)
- [ ] `src/design/primitives/overlay/DeleteConfirm.tsx` (DeleteConfirm، ConfirmDialog)
- [ ] `src/design/primitives/overlay/Dialogs.tsx` (Modal، ConfirmDialog)
- [ ] `src/design/primitives/overlay/EntityDetailsModal.tsx` (Modal، EntityDetailsModal)
- [ ] `src/design/primitives/overlay/Modal.tsx` (Modal)
- [ ] `src/design/primitives/overlay/useConfirm.tsx` (ConfirmDialog، useConfirm)
- [ ] `src/design/system/FormModal.tsx` (Modal، FormModal)

## 11) القوائم المنسدلة (Dropdowns)

| المكوّن | استخدامات | ملفات |
| --- | --- | --- |
| `Select` | 165 | 64 |
| `UnitSelect` | 10 | 7 |
| `ActionMenu` | 3 | 3 |
| `ChoiceFields` | 0 | 0 |
| `ColorPickerField` | 7 | 6 |
| `DateTimePicker` | 19 | 11 |

- `<select>` أصلي: 2 ملف — `src/components/sections/views/InventoryView.tsx`، `src/design/primitives/field/Select.tsx`

- [ ] `src/app/platform/page.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/formula/CostEntryTables/view.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/formula/CostTable.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/formula/IngredientTemplate.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/formula/ProductPricingSection.tsx` (UnitSelect) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/production/ProductionCostControls.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/products/ProductBarcodesPanel.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/ManualEntryModal.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CategoryManagerView.tsx` (ColorPickerField) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CustomerFormView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CustomerPaymentView.tsx` (Select، DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/CustomersView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/DebtsCollectView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/DebtsView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ExpenseForm.tsx` (Select، DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ExpensesView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulaDetailView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulaFormView/view.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulaLabView.tsx` (Select، UnitSelect) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/FormulasView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InventoryAddView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InventoryMovementsView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InventoryView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InvoiceDetailView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InvoiceFormView.tsx` (Select، DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/InvoicesView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/LedgerView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/PackagingView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/PosView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/PricingDraftsView.tsx` (Select، ActionMenu) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductFormView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductionFormView.tsx` (Select، DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductionView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ProductsView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/PurchasesView.tsx` (Select، UnitSelect، DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/QualityManagerView.tsx` (ColorPickerField) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/RawMaterialForm/view.tsx` (Select، UnitSelect) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/RawMaterialPricesView.tsx` (Select، DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/RawMaterialsView/view.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ReportDetailView.tsx` (DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/ReportsView.tsx` (DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/SalesView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/SuppliersForm.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/SuppliersView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/WarehousesView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/sections/views/warehouse-select.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/AcademyView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/AuditLogsView.tsx` (Select، DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/BackupHistoryView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/BadgeSection.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/BooksView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/CategoriesManagerView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/ColorSourceSection.tsx` (ColorPickerField) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/ColorsSection.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/CurrenciesManagerView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/HoverSection.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/SettingsView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/StyleControlsSection.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/TableSection.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/UnitsManagerView.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/settings/UsersRolesSections.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/components/shell/SectionPage.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/config/templates.ts` (Select، UnitSelect، ActionMenu) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/blocks/TemplateBlockView.tsx` (Select، UnitSelect) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/blocks/quality-family/index.tsx` (ColorPickerField) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/control/DesignAppearancePanel.tsx` (ColorPickerField) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/control/FontStudio.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/control/FxStudio.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/control/controls.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/form/FormRenderer.tsx` (Select، DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/primitives/field/ColorField.tsx` (ColorPickerField) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/primitives/field/DateTimePicker.tsx` (DateTimePicker) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/primitives/field/Select.tsx` (Select) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/primitives/field/UnitSelect.tsx` (UnitSelect) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐
- [ ] `src/design/primitives/overlay/ActionMenu.tsx` (Select، ActionMenu) — هاتف ☐ · كمبيوتر بمقاسات الهاتف ☐ · كمبيوتر ☐

## 12) الحالات (States)

| الحالة/المكوّن | استخدامات | ملفات |
| --- | --- | --- |
| `EmptyState` | 26 | 22 |
| `Skeleton` | 3 | 2 |
| `Spinner` | 2 | 2 |
| `Alert` | 5 | 2 |
| `useToast` | 60 | 58 |
| `ToastProvider` | 2 | 2 |
| `Feedback` | 0 | 0 |

- `aria-expanded`: 7 ملف · `aria-selected`: 7 ملف · `disabled`: 76 ملف

### حالات CSS الزائفة (pseudo-classes) في المحددات

| الحالة | مرات |
| --- | --- |
| `:not` | 16603 |
| `:hover` | 1065 |
| `:is` | 1051 |
| `:disabled` | 197 |
| `:nth-child` | 193 |
| `:has` | 184 |
| `:focus-visible` | 157 |
| `:focus` | 140 |
| `:first-child` | 122 |
| `:active` | 120 |
| `:last-child` | 100 |
| `:focus-within` | 91 |
| `:where` | 17 |
| `:checked` | 5 |

- [ ] حالة تحميل (loading) لكل صفحة في القسم 7
- [ ] حالة فارغة (empty) لكل قائمة/جدول
- [ ] حالة خطأ (error) لكل صفحة — لا يوجد error.tsx حاليًا
- [ ] حالة غير موجود (not-found) — لا يوجد not-found.tsx حاليًا
- [ ] hover / focus-visible / active / disabled / selected لكل زر وحقل وتبويب

## 13) العرض: هاتف وكمبيوتر ووضعا الإعدادات

- قيم `data-bravo-display-mode` المكتشفة: `desktop-phone`
- خيارات الإعدادات: `phone` = «شكل الهاتف» · `desktop-phone` = «شكل الكمبيوتر بمقاسات الهاتف»
- ملفات TS/TSX تقرأ وضع العرض: `src/app/layout.tsx`، `src/design/primitives/table/DataTable.tsx`، `src/lib/display-mode.ts`
- محددات CSS مشروطة بوضع العرض: 65 في 2 ملف (`src/design/styles/63-phone-like-desktop.css` ×57، `src/design/styles/65-qa-fixes.css` ×8)
- مكوّنات هيكل التنقّل (سايدبار/شريط سفلي): `src/components/shell/BottomNav.tsx`، `src/components/shell/BottomNavItems.tsx`، `src/components/shell/MobileSidebarToggle.tsx`، `src/components/shell/SectionSidebar.tsx`، `src/components/shell/Sidebar.tsx`، `src/components/shell/SidebarCollapseButton.tsx`، `src/components/shell/SidebarLogoutButton.tsx`، `src/components/shell/TabsDock.tsx`

### نقاط التحول (breakpoints) في `@media`

| نقطة التحول | مرات |
| --- | --- |
| `max-width: 767px` | 103 |
| `min-width: 768px` | 37 |
| `max-width: 640px` | 25 |
| `max-width: 1023px` | 23 |
| `max-width: 1279px` | 12 |
| `max-width: 600px` | 11 |
| `max-width: 1024px` | 9 |
| `max-width: 639px` | 9 |
| `min-width: 1024px` | 9 |
| `min-width: 1025px` | 9 |
| `min-width: 640px` | 9 |
| `max-width: 760px` | 6 |
| `max-width: 768px` | 6 |
| `max-width: 1535px` | 4 |
| `max-width: 479px` | 4 |
| `min-width: 480px` | 4 |
| `max-width: 420px` | 3 |
| `max-width: 520px` | 3 |
| `min-width: 1280px` | 3 |
| `min-width: 1536px` | 3 |
| `max-width: 1100px` | 2 |
| `max-width: 1280px` | 2 |
| `max-width: 800px` | 2 |
| `min-width: 1920px` | 2 |
| `max-height: 568px` | 1 |
| `max-width: 1000px` | 1 |
| `max-width: 1150px` | 1 |
| `max-width: 1200px` | 1 |
| `max-width: 480px` | 1 |
| `max-width: 540px` | 1 |
| `max-width: 900px` | 1 |
| `min-width: 1100px` | 1 |
| `min-width: 769px` | 1 |

- [ ] كل صفحة/تبويب/نافذة/قائمة في القوائم أعلاه على: هاتف (شكل الهاتف) ☐ · هاتف (شكل الكمبيوتر بمقاسات الهاتف) ☐ · كمبيوتر ☐

## 14) فجوات الاكتشاف

1. CSS يُستورد خارج layout فيتوقف ترتيبه في الشلال على ترتيب تحميل المكوّن (3 استيراد): `src/design/screens/views.css` ← `src/components/formula/FormulaDesignCard.tsx`؛ `src/design/screens/views.css` ← `src/components/sections/views/CategoryManagerView.tsx`؛ `src/design/screens/views.css` ← `src/components/sections/views/QualityManagerView.tsx`
2. خروج عن الترتيب الرقمي لطبقات CSS داخل layout: `src/design/styles/21-typography.css` (بادئة 21) في الموضع 74 بعد بادئة 42
3. مسارات مزدوجة المصدر: نفس الصفحة موجودة داخل [section] وخارجها (71 مسار) — مصدرا مسار لنفس الشاشة.
4. لا يوجد أي error.tsx في src/app — حالة الخطأ على مستوى المسار غير مكتشفة ساكنًا.
5. لا يوجد أي not-found.tsx في src/app — حالة «غير موجود» غير مكتشفة ساكنًا.
6. مراجع ملفات في السجلات/القوالب لا وجود لها على القرص (20): `src/components/ui/ActionButton.tsx`، `src/components/ui/AutoGrowTextarea.tsx`، `src/components/ui/CurrencyBadge.tsx`، `src/components/ui/DataTable.tsx`، `src/components/ui/DeleteConfirm.tsx`، `src/components/ui/EmptyState.tsx`، `src/components/ui/Field.tsx`، `src/components/ui/FieldAddon.tsx`، `src/components/ui/FormCard.tsx`، `src/components/ui/HeaderActionButton.tsx`، `src/components/ui/MeasureField.tsx`، `src/components/ui/Modal.tsx`، `src/components/ui/MoneyAmount.tsx`، `src/components/ui/SectionHeaderBar.tsx`، `src/components/ui/Select.tsx`، `src/components/ui/StatCard.tsx`، `src/components/ui/StatusBadge.tsx`، `src/components/ui/UnitSelect.tsx`، `src/components/ui/rm-table.tsx`، `src/design/primitives/feedback/Progress.tsx`
7. Views لا تشير إليها أي صفحة مباشرة (6 من 57) — قد تُركَّب داخل View آخر أو ميتة: `FormulaLabView.parts`، `FormulaLabView`، `PricingDraftsView`، `SavedOperatingFormulasView`، `WarehousesView`، `warehouse-select`
8. توكنات مستخدمة بـ var() وغير معرّفة في أي CSS (632): `--ab-color`، `--ab-hover-bg`، `--ab-hover-shadow`، `--ab-idle-shadow`، `--badge-tone`، `--bell-color`، `--bg-card`، `--bg-muted`، `--bh-dyn-1`، `--bh-dyn-10`، `--bh-dyn-11`، `--bh-dyn-12`، `--bh-dyn-13`، `--bh-dyn-14`، `--bh-dyn-15`، `--bh-dyn-16`، `--bh-dyn-17`، `--bh-dyn-18`، `--bh-dyn-19`، `--bh-dyn-2`، `--bh-dyn-20`، `--bh-dyn-21`، `--bh-dyn-22`، `--bh-dyn-23`، `--bh-dyn-3`، `--bh-dyn-4`، `--bh-dyn-5`، `--bh-dyn-6`، `--bh-dyn-7`، `--bh-dyn-8`… — قد تُعرَّف وقت التشغيل من JS (policy/DesignProvider).
9. استخدام <select> أصلي خارج مكوّن Select المركزي في 1 ملف: `src/components/sections/views/InventoryView.tsx`
10. ملفات Tabs لم تُستخرج منها مفاتيح تبويبات ساكنًا (تعريف ديناميكي غالبًا): `src/design/primitives/FormTabs.tsx`، `src/design/primitives/PageTabs.tsx`

## 15) حدود هذا الجرد

- اكتشاف ساكن بالتعبيرات النمطية وتحليل CSS مبسّط: التبويبات/النوافذ/القوائم المبنية من بيانات وقت التشغيل (DB/API/props) لا تظهر مفاتيحها هنا.
- عدّ `!important` والتوكنات والمحددات بعد حذف تعليقات CSS؛ العدّ الخام بـ grep أعلى لأنه يشمل ما داخل التعليقات.
- حالات وقت التشغيل (تحميل فعلي، خطأ شبكة، صلاحيات، بيانات فارغة حقيقية) تحتاج فحصًا حيًا؛ هذا الجرد يعدّ مواضعها في الكود فقط.
- تكرار المحدد لا يعني تعارضًا بصريًا بالضرورة؛ الحكم يحتاج مقارنة الخصائص والشلال وسياق `@media`.
- مسارات `[id]`/`[...type]` قوالب: تغطيتها الفعلية تحتاج معرّفات بيانات حقيقية لكل قسم.
- التوكنات المستخدمة وغير المعرّفة في CSS قد تُعرَّف من JS (policy/DesignProvider/أنماط inline).

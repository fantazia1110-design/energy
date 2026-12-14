# تقرير تدقيق التوكنات (المرحلة ٤ — الجزء ١)

مولَّد بواسطة: `node scripts/dead-tokens-audit.mjs --write` · التاريخ: 2026-12-07

## المنهج
لكل توكن معرّف في `src/**/*.css` بنعدّ المستهلكين الأربعة التالية أسماؤهم:
`var(--x)` في CSS · `var(--x)`/`'--x'` في TS/TSX/JS · `P['key']` لمفاتيح `--p-*` · `PALETTE_USAGE` (محرر الألوان).
التوكن اللي عدّاده صفر في الأربعة كلهم = **ميت**، والباقي **مستهلك** ومش بنلمسه.

## الإجمالي
| المقياس | العدد |
|---|---|
| توكنات فريدة معرّفة | 5802 |
| تعريفات (مع التكرار بين الملفات) | 6252 |
| **ميت (صفر مستهلك)** | **705** |
| مستهلك (محتفظ به) | 5097 |

## التوزيع بالعائلة
| العائلة | عدد الميت |
|---|---|
| `--p-*` | 395 |
| `--lsc-c-*` | 25 |
| `أخرى` | 23 |
| `--hov-rgba-*` | 14 |
| `--rsb-c-*` | 14 |
| `--rsb-rgba-*` | 14 |
| `--prs-rgba-*` | 12 |
| `--mot-rgba-*` | 8 |
| `--pwz-rgba-*` | 7 |
| `--lsc-rgba-*` | 7 |
| `--tbl-rgba-*` | 6 |
| `--pwz-c-*` | 6 |
| `--prc-c-*` | 6 |
| `--prc-rgba-*` | 6 |
| `--rml-c-*` | 6 |
| `--rml-rgba-*` | 6 |
| `--sys-z-*` | 5 |
| `--shadow-*` | 5 |
| `--fdd-rgba-*` | 5 |
| `--pp-grad-*` | 4 |
| `--fs-*` | 4 |
| `--rem-*` | 4 |
| `--sp-*` | 4 |
| `--flab-c-*` | 4 |
| `--sc-cn-*` | 4 |
| `--sys-fs-*` | 3 |
| `--sys-lh-*` | 3 |
| `--sys-h-*` | 3 |
| `--sys-pad-*` | 3 |
| `--sys-icon-*` | 3 |
| `--ui-card-*` | 3 |
| `--ds-theme-*` | 3 |
| `--sdb-amber-*` | 3 |
| `--spp-red-*` | 3 |
| `--pnt-rgba-*` | 3 |
| `--prs-c-*` | 3 |
| `--sys-s-*` | 2 |
| `--ui-btn-*` | 2 |
| `--ui-field-*` | 2 |
| `--c-emerald-*` | 2 |
| `--c-green-*` | 2 |
| `--c-pink-*` | 2 |
| `--fs-em-*` | 2 |
| `--tbl-c-*` | 2 |
| `--sf-c-*` | 2 |
| `--sf-rgba-*` | 2 |
| `--fsf-c-*` | 2 |
| `--fsf-rgba-*` | 2 |
| `--sys-ease-*` | 1 |
| `--sys-*` | 1 |
| `--sys-shell-*` | 1 |
| `--sys-card-*` | 1 |
| `--sys-row-*` | 1 |
| `--ui-popup-*` | 1 |
| `--ui-table-*` | 1 |
| `--ui-focus-*` | 1 |
| `--space-field-*` | 1 |
| `--ds-t-*` | 1 |
| `--ds-fx-*` | 1 |
| `--ds-popup-*` | 1 |
| `--ds-number-*` | 1 |
| `--ds-stat-*` | 1 |
| `--ds-pkg-*` | 1 |
| `--fd-emerald-*` | 1 |
| `--pc-*` | 1 |
| `--ds-chip-*` | 1 |
| `--c-gray-*` | 1 |
| `--c-red-*` | 1 |
| `--c-yellow-*` | 1 |
| `--ds-shadow-*` | 1 |
| `--success-*` | 1 |
| `--skin-*` | 1 |
| `--personal-*` | 1 |
| `--select-search-*` | 1 |
| `--sec-*` | 1 |
| `--pp-*` | 1 |
| `--pp-piece-*` | 1 |
| `--pp-dist-*` | 1 |
| `--sizing-fluid-*` | 1 |
| `--tw-ring-*` | 1 |
| `--sp-purple-*` | 1 |
| `--ff-black-*` | 1 |
| `--rmd-black-*` | 1 |
| `--pkg-slate-*` | 1 |
| `--hp-slate-*` | 1 |
| `--tsb-white-*` | 1 |
| `--cus-amber-*` | 1 |
| `--cus-blue-*` | 1 |
| `--cus-cyan-*` | 1 |
| `--cus-green-*` | 1 |
| `--sdb-*` | 1 |
| `--sdb-white-*` | 1 |
| `--mpm-violet-*` | 1 |
| `--spp-white-*` | 1 |
| `--hov-c-*` | 1 |
| `--ftq-rgba-*` | 1 |
| `--ftq-c-*` | 1 |
| `--pnt-c-*` | 1 |
| `--fdd-c-*` | 1 |
| `--mot-c-*` | 1 |
| `--dropdownunified-rgba-*` | 1 |
| `--sidebar-*` | 1 |

## التوزيع بالملف
| الملف | تعريفات ميتة |
|---|---|
| `src/design/styles/01-tokens.css` | 477 |
| `src/design/styles/07-components.css` | 213 |
| `src/design/styles/03-kernel.css` | 15 |
| `src/design/styles/14-section-console.css` | 4 |
| `src/design/styles/08-screens.css` | 3 |
| `src/design/styles/10-responsive.css` | 1 |

## قائمة التوكنات الميتة
- `--p-111111` — src/design/styles/01-tokens.css:67
- `--p-171717` — src/design/styles/01-tokens.css:77
- `--p-3b2416` — src/design/styles/01-tokens.css:109
- `--p-7c3aed-2` — src/design/styles/01-tokens.css:159
- `--p-aa7c11` — src/design/styles/01-tokens.css:215
- `--p-fffaf0` — src/design/styles/01-tokens.css:422
- `--p-rgb-0-0-0-0-05` — src/design/styles/01-tokens.css:511
- `--p-rgb-0-0-0-0-07` — src/design/styles/01-tokens.css:512
- `--p-rgb-0-0-0-0-12` — src/design/styles/01-tokens.css:515
- `--p-rgb-0-0-0-0-15` — src/design/styles/01-tokens.css:516
- `--p-rgb-0-0-0-0-2` — src/design/styles/01-tokens.css:518
- `--p-rgb-15-23-42-0-22` — src/design/styles/01-tokens.css:525
- `--p-rgb-255-255-255-0-35` — src/design/styles/01-tokens.css:534
- `--p-rgba-0-0-0-0-04-2` — src/design/styles/01-tokens.css:550
- `--p-rgba-0-0-0-0-1-2` — src/design/styles/01-tokens.css:556
- `--p-rgba-0-0-0-0-15-2` — src/design/styles/01-tokens.css:560
- `--p-rgba-0-0-0-0-16-2` — src/design/styles/01-tokens.css:562
- `--p-rgba-0-0-0-0-18-2` — src/design/styles/01-tokens.css:564
- `--p-rgba-0-0-0-0-2-2` — src/design/styles/01-tokens.css:566
- `--p-rgba-0-0-0-0-22-2` — src/design/styles/01-tokens.css:569
- `--p-rgba-0-0-0-0-25-2` — src/design/styles/01-tokens.css:571
- `--p-rgba-0-0-0-0-28-2` — src/design/styles/01-tokens.css:574
- `--p-rgba-0-0-0-0-3-2` — src/design/styles/01-tokens.css:576
- `--p-rgba-0-0-0-0-35-2` — src/design/styles/01-tokens.css:580
- `--p-rgba-0-0-0-0-4-2` — src/design/styles/01-tokens.css:582
- `--p-rgba-0-0-0-0-45-2` — src/design/styles/01-tokens.css:584
- `--p-rgba-0-0-0-0-5-2` — src/design/styles/01-tokens.css:586
- `--p-rgba-0-0-0-0-55-2` — src/design/styles/01-tokens.css:588
- `--p-rgba-0-0-0-1-2` — src/design/styles/01-tokens.css:596
- `--p-rgba-0-0-0-18-2` — src/design/styles/01-tokens.css:602
- `--p-rgba-0-0-0-2-2` — src/design/styles/01-tokens.css:604
- `--p-rgba-0-0-0-22-2` — src/design/styles/01-tokens.css:606
- `--p-rgba-0-0-0-25-2` — src/design/styles/01-tokens.css:608
- `--p-rgba-0-0-0-28-2` — src/design/styles/01-tokens.css:610
- `--p-rgba-0-0-0-3-2` — src/design/styles/01-tokens.css:612
- `--p-rgba-0-0-0-35-2` — src/design/styles/01-tokens.css:616
- `--p-rgba-0-0-0-4-2` — src/design/styles/01-tokens.css:619
- `--p-rgba-0-0-0-45-2` — src/design/styles/01-tokens.css:621
- `--p-rgba-0-0-0-5-2` — src/design/styles/01-tokens.css:623
- `--p-rgba-0-0-0-55-2` — src/design/styles/01-tokens.css:625
- `--p-rgba-109-40-217-0-08-2` — src/design/styles/01-tokens.css:641
- `--p-rgba-120-53-15-0-5-2` — src/design/styles/01-tokens.css:654
- `--p-rgba-120-53-15-5-2` — src/design/styles/01-tokens.css:667
- `--p-rgba-120-53-15-55-2` — src/design/styles/01-tokens.css:669
- `--p-rgba-120-53-15-75-2` — src/design/styles/01-tokens.css:674
- `--p-rgba-120-53-15-85-2` — src/design/styles/01-tokens.css:676
- `--p-rgba-124-45-18-3-2` — src/design/styles/01-tokens.css:681
- `--p-rgba-124-45-18-35-2` — src/design/styles/01-tokens.css:683
- `--p-rgba-124-58-237-0-18-2` — src/design/styles/01-tokens.css:686
- `--p-rgba-124-58-237-0-45-2` — src/design/styles/01-tokens.css:693
- `--p-rgba-124-58-237-0-65-2` — src/design/styles/01-tokens.css:699
- `--p-rgba-127-29-29-0-96-2` — src/design/styles/01-tokens.css:719
- `--p-rgba-127-29-29-35-2` — src/design/styles/01-tokens.css:721
- `--p-rgba-146-64-14-68-2` — src/design/styles/01-tokens.css:739
- `--p-rgba-15-23-42-0-05-2` — src/design/styles/01-tokens.css:741
- `--p-rgba-15-23-42-0-08-2` — src/design/styles/01-tokens.css:744
- `--p-rgba-15-23-42-0-2-2` — src/design/styles/01-tokens.css:753
- `--p-rgba-15-23-42-0-25-2` — src/design/styles/01-tokens.css:756
- `--p-rgba-15-23-42-0-35-2` — src/design/styles/01-tokens.css:761
- `--p-rgba-15-23-42-0-4-2` — src/design/styles/01-tokens.css:763
- `--p-rgba-15-23-42-0-45-2` — src/design/styles/01-tokens.css:766
- `--p-rgba-15-23-42-0-55-2` — src/design/styles/01-tokens.css:768
- `--p-rgba-15-23-42-45-2` — src/design/styles/01-tokens.css:780
- `--p-rgba-15-23-42-5-2` — src/design/styles/01-tokens.css:782
- `--p-rgba-153-27-27-0-93-2` — src/design/styles/01-tokens.css:789
- `--p-rgba-153-27-27-95-2` — src/design/styles/01-tokens.css:795
- `--p-rgba-180-83-9-95-2` — src/design/styles/01-tokens.css:813
- `--p-rgba-185-28-28-1-2` — src/design/styles/01-tokens.css:824
- `--p-rgba-21-128-61-95-2` — src/design/styles/01-tokens.css:850
- `--p-rgba-217-119-6-0-35-2` — src/design/styles/01-tokens.css:860
- `--p-rgba-217-119-6-0-45-2` — src/design/styles/01-tokens.css:862
- `--p-rgba-217-119-6-3-2` — src/design/styles/01-tokens.css:872
- `--p-rgba-217-119-6-45-2` — src/design/styles/01-tokens.css:877
- `--p-rgba-217-119-6-55-2` — src/design/styles/01-tokens.css:880
- `--p-rgba-217-119-6-6-2` — src/design/styles/01-tokens.css:882
- `--p-rgba-217-119-6-65-2` — src/design/styles/01-tokens.css:884
- `--p-rgba-217-119-6-7-2` — src/design/styles/01-tokens.css:886
- `--p-rgba-22-163-74-0-45-2` — src/design/styles/01-tokens.css:898
- `--p-rgba-220-38-38-0-08-2` — src/design/styles/01-tokens.css:910
- `--p-rgba-220-38-38-0-15-2` — src/design/styles/01-tokens.css:914
- `--p-rgba-220-38-38-0-25-2` — src/design/styles/01-tokens.css:917
- `--p-rgba-220-38-38-0-4-2` — src/design/styles/01-tokens.css:921
- `--p-rgba-220-38-38-0-55-2` — src/design/styles/01-tokens.css:925
- `--p-rgba-220-38-38-35-2` — src/design/styles/01-tokens.css:934
- `--p-rgba-248-250-252-0-9-2` — src/design/styles/01-tokens.css:954
- `--p-rgba-249-115-22-45-2` — src/design/styles/01-tokens.css:970
- `--p-rgba-249-115-22-55-2` — src/design/styles/01-tokens.css:973
- `--p-rgba-249-115-22-65-2` — src/design/styles/01-tokens.css:975
- `--p-rgba-255-255-255-0-06-2` — src/design/styles/01-tokens.css:1011
- `--p-rgba-255-255-255-0-1-2` — src/design/styles/01-tokens.css:1015
- `--p-rgba-255-255-255-0-11` — src/design/styles/01-tokens.css:1017
- `--p-rgba-255-255-255-0-12-2` — src/design/styles/01-tokens.css:1019
- `--p-rgba-255-255-255-0-14-2` — src/design/styles/01-tokens.css:1021
- `--p-rgba-255-255-255-0-15-2` — src/design/styles/01-tokens.css:1023
- `--p-rgba-255-255-255-0-16-2` — src/design/styles/01-tokens.css:1025
- `--p-rgba-255-255-255-0-18-2` — src/design/styles/01-tokens.css:1027
- `--p-rgba-255-255-255-0-2-2` — src/design/styles/01-tokens.css:1029
- `--p-rgba-255-255-255-0-22-2` — src/design/styles/01-tokens.css:1032
- `--p-rgba-255-255-255-0-25-2` — src/design/styles/01-tokens.css:1035
- `--p-rgba-255-255-255-0-28-2` — src/design/styles/01-tokens.css:1038
- `--p-rgba-255-255-255-0-3-2` — src/design/styles/01-tokens.css:1040
- `--p-rgba-255-255-255-0-32-2` — src/design/styles/01-tokens.css:1042
- `--p-rgba-255-255-255-0-35-2` — src/design/styles/01-tokens.css:1045
- `--p-rgba-255-255-255-0-4-2` — src/design/styles/01-tokens.css:1048
- `--p-rgba-255-255-255-0-45-2` — src/design/styles/01-tokens.css:1050
- `--p-rgba-255-255-255-0-5-2` — src/design/styles/01-tokens.css:1052
- `--p-rgba-255-255-255-0-55-2` — src/design/styles/01-tokens.css:1054
- `--p-rgba-255-255-255-0-6-2` — src/design/styles/01-tokens.css:1057
- `--p-rgba-255-255-255-0-65-2` — src/design/styles/01-tokens.css:1059
- `--p-rgba-255-255-255-0-7-2` — src/design/styles/01-tokens.css:1061
- `--p-rgba-255-255-255-0-72-2` — src/design/styles/01-tokens.css:1063
- `--p-rgba-255-255-255-0-75-2` — src/design/styles/01-tokens.css:1065
- `--p-rgba-255-255-255-0-8-2` — src/design/styles/01-tokens.css:1067
- `--p-rgba-255-255-255-0-85-2` — src/design/styles/01-tokens.css:1070
- `--p-rgba-255-255-255-0-9-2` — src/design/styles/01-tokens.css:1074
- `--p-rgba-255-255-255-0-92-2` — src/design/styles/01-tokens.css:1076
- `--p-rgba-255-255-255-0-95-2` — src/design/styles/01-tokens.css:1079
- `--p-rgba-255-255-255-0-98-2` — src/design/styles/01-tokens.css:1082
- `--p-rgba-255-255-255-06-2` — src/design/styles/01-tokens.css:1085
- `--p-rgba-255-255-255-1-3` — src/design/styles/01-tokens.css:1090
- `--p-rgba-255-255-255-12-2` — src/design/styles/01-tokens.css:1092
- `--p-rgba-255-255-255-14-2` — src/design/styles/01-tokens.css:1094
- `--p-rgba-255-255-255-16-2` — src/design/styles/01-tokens.css:1097
- `--p-rgba-255-255-255-18-2` — src/design/styles/01-tokens.css:1099
- `--p-rgba-255-255-255-2-2` — src/design/styles/01-tokens.css:1101
- `--p-rgba-255-255-255-22-2` — src/design/styles/01-tokens.css:1103
- `--p-rgba-255-255-255-25-2` — src/design/styles/01-tokens.css:1106
- `--p-rgba-255-255-255-28-2` — src/design/styles/01-tokens.css:1108
- `--p-rgba-255-255-255-3-2` — src/design/styles/01-tokens.css:1110
- `--p-rgba-255-255-255-32-2` — src/design/styles/01-tokens.css:1112
- `--p-rgba-255-255-255-35-2` — src/design/styles/01-tokens.css:1114
- `--p-rgba-255-255-255-38-2` — src/design/styles/01-tokens.css:1116
- `--p-rgba-255-255-255-4-2` — src/design/styles/01-tokens.css:1118
- `--p-rgba-255-255-255-42-2` — src/design/styles/01-tokens.css:1120
- `--p-rgba-255-255-255-45-2` — src/design/styles/01-tokens.css:1122
- `--p-rgba-255-255-255-5-2` — src/design/styles/01-tokens.css:1124
- `--p-rgba-255-255-255-55-2` — src/design/styles/01-tokens.css:1126
- `--p-rgba-255-255-255-6-2` — src/design/styles/01-tokens.css:1129
- `--p-rgba-255-255-255-62-2` — src/design/styles/01-tokens.css:1131
- `--p-rgba-255-255-255-65-2` — src/design/styles/01-tokens.css:1133
- `--p-rgba-255-255-255-7-2` — src/design/styles/01-tokens.css:1135
- `--p-rgba-255-255-255-72-2` — src/design/styles/01-tokens.css:1137
- `--p-rgba-255-255-255-75-2` — src/design/styles/01-tokens.css:1139
- `--p-rgba-255-255-255-78-2` — src/design/styles/01-tokens.css:1141
- `--p-rgba-255-255-255-8-2` — src/design/styles/01-tokens.css:1143
- `--p-rgba-255-255-255-85-2` — src/design/styles/01-tokens.css:1146
- `--p-rgba-255-255-255-9-2` — src/design/styles/01-tokens.css:1150
- `--p-rgba-255-255-255-92-2` — src/design/styles/01-tokens.css:1152
- `--p-rgba-255-255-255-95-2` — src/design/styles/01-tokens.css:1155
- `--p-rgba-255-255-255-96-2` — src/design/styles/01-tokens.css:1157
- `--p-rgba-37-99-235` — src/design/styles/01-tokens.css:1182
- `--p-rgba-37-99-235-0-3-2` — src/design/styles/01-tokens.css:1184
- `--p-rgba-37-99-235-0-45-2` — src/design/styles/01-tokens.css:1188
- `--p-rgba-37-99-235-0-5-2` — src/design/styles/01-tokens.css:1190
- `--p-rgba-37-99-235-0-55-2` — src/design/styles/01-tokens.css:1192
- `--p-rgba-59-130-246-0-08-2` — src/design/styles/01-tokens.css:1219
- `--p-rgba-90-40-0-5-2` — src/design/styles/01-tokens.css:1268
- `--p-px-0-3` — src/design/styles/01-tokens.css:1309
- `--p-px-0-5` — src/design/styles/01-tokens.css:1310
- `--p-px-1-6` — src/design/styles/01-tokens.css:1315
- `--p-px-1-75` — src/design/styles/01-tokens.css:1316
- `--p-px-3-5` — src/design/styles/01-tokens.css:1320
- `--p-px-7-2` — src/design/styles/01-tokens.css:1325
- `--p-px-8-8` — src/design/styles/01-tokens.css:1327
- `--p-px-10-7` — src/design/styles/01-tokens.css:1330
- `--p-px-13-6` — src/design/styles/01-tokens.css:1336
- `--p-px-16-8` — src/design/styles/01-tokens.css:1341
- `--p-px-17` — src/design/styles/01-tokens.css:1342
- `--p-px-17-6` — src/design/styles/01-tokens.css:1343
- `--p-px-27` — src/design/styles/01-tokens.css:1352
- `--p-px-29` — src/design/styles/01-tokens.css:1354
- `--p-px-33` — src/design/styles/01-tokens.css:1358
- `--p-px-34` — src/design/styles/01-tokens.css:1359
- `--p-px-35` — src/design/styles/01-tokens.css:1360
- `--p-px-38` — src/design/styles/01-tokens.css:1362
- `--p-px-39` — src/design/styles/01-tokens.css:1363
- `--p-px-48` — src/design/styles/01-tokens.css:1369
- `--p-px-51` — src/design/styles/01-tokens.css:1371
- `--p-px-53` — src/design/styles/01-tokens.css:1373
- `--p-px-56` — src/design/styles/01-tokens.css:1376
- `--p-px-58` — src/design/styles/01-tokens.css:1377
- `--p-px-62` — src/design/styles/01-tokens.css:1379
- `--p-px-65` — src/design/styles/01-tokens.css:1381
- `--p-px-66` — src/design/styles/01-tokens.css:1382
- `--p-px-74` — src/design/styles/01-tokens.css:1386
- `--p-px-75` — src/design/styles/01-tokens.css:1387
- `--p-px-76` — src/design/styles/01-tokens.css:1388
- `--p-px-83` — src/design/styles/01-tokens.css:1391
- `--p-px-84` — src/design/styles/01-tokens.css:1392
- `--p-px-86` — src/design/styles/01-tokens.css:1393
- `--p-px-90` — src/design/styles/01-tokens.css:1395
- `--p-px-92` — src/design/styles/01-tokens.css:1396
- `--p-px-94` — src/design/styles/01-tokens.css:1397
- `--p-px-99` — src/design/styles/01-tokens.css:1399
- `--p-px-104` — src/design/styles/01-tokens.css:1401
- `--p-px-106` — src/design/styles/01-tokens.css:1402
- `--p-px-108` — src/design/styles/01-tokens.css:1403
- `--p-px-116` — src/design/styles/01-tokens.css:1406
- `--p-px-118` — src/design/styles/01-tokens.css:1407
- `--p-px-120` — src/design/styles/01-tokens.css:1408
- `--p-px-128` — src/design/styles/01-tokens.css:1409
- `--p-px-130` — src/design/styles/01-tokens.css:1410
- `--p-px-132` — src/design/styles/01-tokens.css:1411
- `--p-px-148` — src/design/styles/01-tokens.css:1413
- `--p-px-152` — src/design/styles/01-tokens.css:1415
- `--p-px-158` — src/design/styles/01-tokens.css:1416
- `--p-px-165` — src/design/styles/01-tokens.css:1418
- `--p-px-172` — src/design/styles/01-tokens.css:1421
- `--p-px-175` — src/design/styles/01-tokens.css:1422
- `--p-px-184` — src/design/styles/01-tokens.css:1424
- `--p-px-188` — src/design/styles/01-tokens.css:1425
- `--p-px-190` — src/design/styles/01-tokens.css:1426
- `--p-px-196` — src/design/styles/01-tokens.css:1427
- `--p-px-210` — src/design/styles/01-tokens.css:1429
- `--p-px-218` — src/design/styles/01-tokens.css:1430
- `--p-px-230` — src/design/styles/01-tokens.css:1432
- `--p-px-232` — src/design/styles/01-tokens.css:1433
- `--p-px-250` — src/design/styles/01-tokens.css:1435
- `--p-px-254` — src/design/styles/01-tokens.css:1436
- `--p-px-255` — src/design/styles/01-tokens.css:1437
- `--p-px-256` — src/design/styles/01-tokens.css:1438
- `--p-px-268` — src/design/styles/01-tokens.css:1441
- `--p-px-275` — src/design/styles/01-tokens.css:1442
- `--p-px-290` — src/design/styles/01-tokens.css:1444
- `--p-px-300` — src/design/styles/01-tokens.css:1445
- `--p-px-344` — src/design/styles/01-tokens.css:1447
- `--p-px-352` — src/design/styles/01-tokens.css:1448
- `--p-px-390` — src/design/styles/01-tokens.css:1450
- `--p-px-440` — src/design/styles/01-tokens.css:1452
- `--p-px-479` — src/design/styles/01-tokens.css:1453
- `--p-px-480` — src/design/styles/01-tokens.css:1454
- `--p-px-481` — src/design/styles/01-tokens.css:1455
- `--p-px-568` — src/design/styles/01-tokens.css:1457
- `--p-px-600` — src/design/styles/01-tokens.css:1458
- `--p-px-620` — src/design/styles/01-tokens.css:1459
- `--p-px-639` — src/design/styles/01-tokens.css:1460
- `--p-px-700` — src/design/styles/01-tokens.css:1463
- `--p-px-767` — src/design/styles/01-tokens.css:1465
- `--p-px-768` — src/design/styles/01-tokens.css:1466
- `--p-px-800` — src/design/styles/01-tokens.css:1468
- `--p-px-899` — src/design/styles/01-tokens.css:1469
- `--p-px-970` — src/design/styles/01-tokens.css:1471
- `--p-px-980` — src/design/styles/01-tokens.css:1472
- `--p-px-1000` — src/design/styles/01-tokens.css:1474
- `--p-px-1023` — src/design/styles/01-tokens.css:1475
- `--p-px-1024` — src/design/styles/01-tokens.css:1476
- `--p-px-1025` — src/design/styles/01-tokens.css:1477
- `--p-px-1050` — src/design/styles/01-tokens.css:1478
- `--p-px-1100` — src/design/styles/01-tokens.css:1480
- `--p-px-1130` — src/design/styles/01-tokens.css:1481
- `--p-px-1140` — src/design/styles/01-tokens.css:1482
- `--p-px-1160` — src/design/styles/01-tokens.css:1483
- `--p-px-1180` — src/design/styles/01-tokens.css:1484
- `--p-px-1199` — src/design/styles/01-tokens.css:1485
- `--p-px-1220` — src/design/styles/01-tokens.css:1486
- `--p-px-1240` — src/design/styles/01-tokens.css:1487
- `--p-px-1279` — src/design/styles/01-tokens.css:1488
- `--p-px-1280` — src/design/styles/01-tokens.css:1489
- `--p-px-1300` — src/design/styles/01-tokens.css:1490
- `--p-px-1360` — src/design/styles/01-tokens.css:1491
- `--p-px-1400` — src/design/styles/01-tokens.css:1492
- `--p-px-1440` — src/design/styles/01-tokens.css:1493
- `--p-px-1520` — src/design/styles/01-tokens.css:1494
- `--p-px-1535` — src/design/styles/01-tokens.css:1495
- `--p-px-1536` — src/design/styles/01-tokens.css:1496
- `--p-px-1550` — src/design/styles/01-tokens.css:1497
- `--p-px-1560` — src/design/styles/01-tokens.css:1498
- `--p-px-1599` — src/design/styles/01-tokens.css:1499
- `--p-px-1600` — src/design/styles/01-tokens.css:1500
- `--p-px-1920` — src/design/styles/01-tokens.css:1501
- `--p-rem-0-02` — src/design/styles/01-tokens.css:1503
- `--p-rem-0-03` — src/design/styles/01-tokens.css:1504
- `--p-rem-0-04` — src/design/styles/01-tokens.css:1505
- `--p-rem-0-05` — src/design/styles/01-tokens.css:1506
- `--p-rem-0-06` — src/design/styles/01-tokens.css:1507
- `--p-rem-0-0625` — src/design/styles/01-tokens.css:1508
- `--p-rem-0-08` — src/design/styles/01-tokens.css:1510
- `--p-rem-0-12` — src/design/styles/01-tokens.css:1512
- `--p-rem-0-125` — src/design/styles/01-tokens.css:1513
- `--p-rem-0-1875` — src/design/styles/01-tokens.css:1518
- `--p-rem-0-24` — src/design/styles/01-tokens.css:1521
- `--p-rem-0-26` — src/design/styles/01-tokens.css:1523
- `--p-rem-0-34` — src/design/styles/01-tokens.css:1527
- `--p-rem-0-36` — src/design/styles/01-tokens.css:1529
- `--p-rem-0-375` — src/design/styles/01-tokens.css:1530
- `--p-rem-0-4375` — src/design/styles/01-tokens.css:1534
- `--p-rem-0-56` — src/design/styles/01-tokens.css:1538
- `--p-rem-0-5625` — src/design/styles/01-tokens.css:1539
- `--p-rem-0-625` — src/design/styles/01-tokens.css:1544
- `--p-rem-0-67` — src/design/styles/01-tokens.css:1549
- `--p-rem-0-71` — src/design/styles/01-tokens.css:1552
- `--p-rem-0-73` — src/design/styles/01-tokens.css:1554
- `--p-rem-0-8125` — src/design/styles/01-tokens.css:1560
- `--p-rem-0-83` — src/design/styles/01-tokens.css:1562
- `--p-rem-0-84` — src/design/styles/01-tokens.css:1563
- `--p-rem-0-86` — src/design/styles/01-tokens.css:1565
- `--p-rem-0-87` — src/design/styles/01-tokens.css:1566
- `--p-rem-0-875` — src/design/styles/01-tokens.css:1567
- `--p-rem-0-925` — src/design/styles/01-tokens.css:1571
- `--p-rem-0-9375` — src/design/styles/01-tokens.css:1572
- `--p-rem-0-94` — src/design/styles/01-tokens.css:1573
- `--p-rem-0-96` — src/design/styles/01-tokens.css:1575
- `--p-rem-0-98` — src/design/styles/01-tokens.css:1576
- `--p-rem-1-02` — src/design/styles/01-tokens.css:1578
- `--p-rem-1-04` — src/design/styles/01-tokens.css:1579
- `--p-rem-1-08` — src/design/styles/01-tokens.css:1581
- `--p-rem-1-12` — src/design/styles/01-tokens.css:1583
- `--p-rem-1-125` — src/design/styles/01-tokens.css:1584
- `--p-rem-1-14` — src/design/styles/01-tokens.css:1585
- `--p-rem-1-18` — src/design/styles/01-tokens.css:1587
- `--p-rem-1-22` — src/design/styles/01-tokens.css:1589
- `--p-rem-1-28` — src/design/styles/01-tokens.css:1591
- `--p-rem-1-3` — src/design/styles/01-tokens.css:1592
- `--p-rem-1-34` — src/design/styles/01-tokens.css:1593
- `--p-rem-1-375` — src/design/styles/01-tokens.css:1595
- `--p-rem-1-4` — src/design/styles/01-tokens.css:1596
- `--p-rem-1-55` — src/design/styles/01-tokens.css:1599
- `--p-rem-1-62` — src/design/styles/01-tokens.css:1601
- `--p-rem-1-65` — src/design/styles/01-tokens.css:1602
- `--p-rem-1-8` — src/design/styles/01-tokens.css:1605
- `--p-rem-1-875` — src/design/styles/01-tokens.css:1607
- `--p-rem-1-9` — src/design/styles/01-tokens.css:1608
- `--p-rem-1-95` — src/design/styles/01-tokens.css:1609
- `--p-rem-02` — src/design/styles/01-tokens.css:1611
- `--p-rem-2-05` — src/design/styles/01-tokens.css:1612
- `--p-rem-2-15` — src/design/styles/01-tokens.css:1614
- `--p-rem-2-3` — src/design/styles/01-tokens.css:1617
- `--p-rem-2-35` — src/design/styles/01-tokens.css:1618
- `--p-rem-2-375` — src/design/styles/01-tokens.css:1619
- `--p-rem-2-45` — src/design/styles/01-tokens.css:1621
- `--p-rem-2-55` — src/design/styles/01-tokens.css:1623
- `--p-rem-2-65` — src/design/styles/01-tokens.css:1625
- `--p-rem-2-7` — src/design/styles/01-tokens.css:1626
- `--p-rem-2-75` — src/design/styles/01-tokens.css:1627
- `--p-rem-2-8` — src/design/styles/01-tokens.css:1628
- `--p-rem-2-9` — src/design/styles/01-tokens.css:1629
- `--p-rem-3-05` — src/design/styles/01-tokens.css:1631
- `--p-rem-3-1` — src/design/styles/01-tokens.css:1632
- `--p-rem-3-2` — src/design/styles/01-tokens.css:1633
- `--p-rem-3-25` — src/design/styles/01-tokens.css:1634
- `--p-rem-3-3` — src/design/styles/01-tokens.css:1635
- `--p-rem-3-625` — src/design/styles/01-tokens.css:1638
- `--p-rem-3-75` — src/design/styles/01-tokens.css:1639
- `--p-rem-3-9` — src/design/styles/01-tokens.css:1641
- `--p-rem-4-2` — src/design/styles/01-tokens.css:1643
- `--p-rem-4-35` — src/design/styles/01-tokens.css:1644
- `--p-rem-4-4` — src/design/styles/01-tokens.css:1645
- `--p-rem-4-5` — src/design/styles/01-tokens.css:1646
- `--p-rem-4-6` — src/design/styles/01-tokens.css:1647
- `--p-rem-4-9` — src/design/styles/01-tokens.css:1648
- `--p-rem-05` — src/design/styles/01-tokens.css:1650
- `--p-rem-5-4` — src/design/styles/01-tokens.css:1651
- `--p-rem-5-5` — src/design/styles/01-tokens.css:1652
- `--p-rem-6-2` — src/design/styles/01-tokens.css:1655
- `--p-rem-6-5` — src/design/styles/01-tokens.css:1656
- `--p-rem-7` — src/design/styles/01-tokens.css:1657
- `--p-rem-7-5` — src/design/styles/01-tokens.css:1658
- `--p-rem-8-5` — src/design/styles/01-tokens.css:1660
- `--p-rem-8-6` — src/design/styles/01-tokens.css:1661
- `--p-rem-9-5` — src/design/styles/01-tokens.css:1663
- `--p-rem-9-75` — src/design/styles/01-tokens.css:1664
- `--p-rem-10` — src/design/styles/01-tokens.css:1665
- `--p-rem-11` — src/design/styles/01-tokens.css:1666
- `--p-rem-12` — src/design/styles/01-tokens.css:1667
- `--p-rem-13` — src/design/styles/01-tokens.css:1668
- `--p-rem-13-5` — src/design/styles/01-tokens.css:1669
- `--p-rem-14-5` — src/design/styles/01-tokens.css:1671
- `--p-rem-15` — src/design/styles/01-tokens.css:1672
- `--p-rem-16` — src/design/styles/01-tokens.css:1673
- `--p-rem-21` — src/design/styles/01-tokens.css:1676
- `--p-rem-22` — src/design/styles/01-tokens.css:1677
- `--p-rem-24` — src/design/styles/01-tokens.css:1678
- `--p-rem-25` — src/design/styles/01-tokens.css:1679
- `--p-rem-26` — src/design/styles/01-tokens.css:1680
- `--p-rem-30` — src/design/styles/01-tokens.css:1682
- `--p-rem-32` — src/design/styles/01-tokens.css:1683
- `--p-rem-34` — src/design/styles/01-tokens.css:1684
- `--p-rem-35` — src/design/styles/01-tokens.css:1685
- `--p-rem-36` — src/design/styles/01-tokens.css:1686
- `--p-rem-38` — src/design/styles/01-tokens.css:1687
- `--p-rem-42` — src/design/styles/01-tokens.css:1688
- `--p-rem-44` — src/design/styles/01-tokens.css:1689
- `--p-rem-46` — src/design/styles/01-tokens.css:1691
- `--p-rem-54` — src/design/styles/01-tokens.css:1692
- `--p-rem-58` — src/design/styles/01-tokens.css:1694
- `--p-rem-62-4375` — src/design/styles/01-tokens.css:1695
- `--p-rem-65` — src/design/styles/01-tokens.css:1696
- `--p-rem-66` — src/design/styles/01-tokens.css:1697
- `--p-rem-75` — src/design/styles/01-tokens.css:1698
- `--p-rem-85` — src/design/styles/01-tokens.css:1700
- `--p-rem-95` — src/design/styles/01-tokens.css:1701
- `--p-rem-125` — src/design/styles/01-tokens.css:1702
- `--p-rem-624-938` — src/design/styles/01-tokens.css:1703
- `--p-rem-0625` — src/design/styles/01-tokens.css:1704
- `--p-rem-625` — src/design/styles/01-tokens.css:1705
- `--sys-fs-18` — src/design/styles/01-tokens.css:1774
- `--sys-fs-28` — src/design/styles/01-tokens.css:1777
- `--sys-fs-32` — src/design/styles/01-tokens.css:1778
- `--sys-lh-tight` — src/design/styles/01-tokens.css:1786
- `--sys-lh-normal` — src/design/styles/01-tokens.css:1788
- `--sys-lh-relaxed` — src/design/styles/01-tokens.css:1789
- `--sys-s-7` — src/design/styles/01-tokens.css:1798
- `--sys-s-10` — src/design/styles/01-tokens.css:1800
- `--sys-ease-out` — src/design/styles/01-tokens.css:1824
- `--sys-transition` — src/design/styles/01-tokens.css:1825
- `--sys-h-sm` — src/design/styles/01-tokens.css:1828
- `--sys-h-lg` — src/design/styles/01-tokens.css:1830
- `--sys-h-header` — src/design/styles/01-tokens.css:1831
- `--sys-pad-x-sm` — src/design/styles/01-tokens.css:1832
- `--sys-pad-x-md` — src/design/styles/01-tokens.css:1833
- `--sys-pad-x-lg` — src/design/styles/01-tokens.css:1834
- `--sys-icon-sm` — src/design/styles/01-tokens.css:1835
- `--sys-icon-md` — src/design/styles/01-tokens.css:1836
- `--sys-icon-lg` — src/design/styles/01-tokens.css:1837
- `--sys-shell-gap` — src/design/styles/01-tokens.css:1841
- `--sys-card-pad` — src/design/styles/01-tokens.css:1842
- `--sys-row-h` — src/design/styles/01-tokens.css:1844
- `--sys-z-base` — src/design/styles/01-tokens.css:1845
- `--sys-z-sticky` — src/design/styles/01-tokens.css:1846
- `--sys-z-popup` — src/design/styles/01-tokens.css:1847
- `--sys-z-modal` — src/design/styles/01-tokens.css:1848
- `--sys-z-toast` — src/design/styles/01-tokens.css:1849
- `--ui-btn-radius` — src/design/styles/01-tokens.css:1856
- `--ui-btn-h` — src/design/styles/01-tokens.css:1857
- `--ui-field-radius` — src/design/styles/01-tokens.css:1858
- `--ui-field-h` — src/design/styles/01-tokens.css:1859
- `--ui-card-radius` — src/design/styles/01-tokens.css:1860
- `--ui-card-shadow` — src/design/styles/01-tokens.css:1861
- `--ui-card-border` — src/design/styles/01-tokens.css:1862
- `--ui-popup-radius` — src/design/styles/01-tokens.css:1863
- `--ui-table-radius` — src/design/styles/01-tokens.css:1866
- `--ui-focus-ring` — src/design/styles/01-tokens.css:1867
- `--space-field-gap` — src/design/styles/01-tokens.css:2077
- `--shadow-1` — src/design/styles/01-tokens.css:2129
- `--shadow-2` — src/design/styles/01-tokens.css:2130
- `--shadow-4` — src/design/styles/01-tokens.css:2132
- `--shadow-5` — src/design/styles/01-tokens.css:2133
- `--ds-t-3` — src/design/styles/01-tokens.css:2220
- `--ds-fx-edge` — src/design/styles/01-tokens.css:2268
- `--ds-popup-scroll-size` — src/design/styles/01-tokens.css:2344
- `--ds-number-weight` — src/design/styles/01-tokens.css:2382
- `--ds-stat-gap` — src/design/styles/01-tokens.css:2433
- `--ds-pkg-entity-ph-border` — src/design/styles/01-tokens.css:2456
- `--fd-emerald-800` — src/design/styles/01-tokens.css:2604
- `--pp-grad-amber-soft` — src/design/styles/01-tokens.css:2616
- `--pp-grad-green-soft` — src/design/styles/01-tokens.css:2618
- `--pp-grad-red-soft` — src/design/styles/01-tokens.css:2620
- `--pp-grad-violet-soft` — src/design/styles/01-tokens.css:2622
- `--pc-black` — src/design/styles/01-tokens.css:2731
- `--ds-theme-badge-border` — src/design/styles/01-tokens.css:2742
- `--ds-theme-badge-shadow` — src/design/styles/01-tokens.css:2743
- `--ds-theme-shadow-2xl` — src/design/styles/01-tokens.css:2810
- `--ds-chip-height` — src/design/styles/01-tokens.css:2864
- `--c-emerald-400` — src/design/styles/01-tokens.css:2909
- `--c-emerald-600` — src/design/styles/01-tokens.css:2912
- `--c-gray-700` — src/design/styles/01-tokens.css:2918
- `--c-green-200` — src/design/styles/01-tokens.css:2920
- `--c-green-400` — src/design/styles/01-tokens.css:2921
- `--c-pink-100` — src/design/styles/01-tokens.css:2930
- `--c-pink-600` — src/design/styles/01-tokens.css:2931
- `--c-red-800` — src/design/styles/01-tokens.css:2945
- `--c-yellow-500` — src/design/styles/01-tokens.css:2968
- `--fs-r93` — src/design/styles/01-tokens.css:3008
- `--rem-5` — src/design/styles/01-tokens.css:3067
- `--rem-75` — src/design/styles/01-tokens.css:3068
- `--rem-85` — src/design/styles/01-tokens.css:3069
- `--rem-2-5` — src/design/styles/01-tokens.css:3072
- `--fs-em-72` — src/design/styles/01-tokens.css:3083
- `--fs-em-85` — src/design/styles/01-tokens.css:3086
- `--sp-5` — src/design/styles/01-tokens.css:3159
- `--sp-6` — src/design/styles/01-tokens.css:3160
- `--sp-8` — src/design/styles/01-tokens.css:3161
- `--sp-10` — src/design/styles/01-tokens.css:3162
- `--fs-r122` — src/design/styles/01-tokens.css:3197
- `--fs-r205` — src/design/styles/01-tokens.css:3210
- `--fs-r210` — src/design/styles/01-tokens.css:3211
- `--ds-shadow-lift-sm` — src/design/styles/01-tokens.css:3225
- `--success-glow` — src/design/styles/03-kernel.css:66
- `--skin-care` — src/design/styles/03-kernel.css:75
- `--personal-care` — src/design/styles/03-kernel.css:76
- `--shadow-glow` — src/design/styles/03-kernel.css:85
- `--select-search-fg` — src/design/styles/03-kernel.css:3128 · src/design/styles/03-kernel.css:9984 · src/design/styles/08-screens.css:53 · src/design/styles/08-screens.css:1135 · src/design/styles/08-screens.css:1179
- `--sec-glow` — src/design/styles/03-kernel.css:4029
- `--pp-piece` — src/design/styles/03-kernel.css:5233 · src/design/styles/03-kernel.css:5248
- `--pp-piece-bg` — src/design/styles/03-kernel.css:5234 · src/design/styles/03-kernel.css:5249
- `--pd` — src/design/styles/03-kernel.css:6984 · src/design/styles/03-kernel.css:7017
- `--pp-dist-grpbd` — src/design/styles/03-kernel.css:7007
- `--sizing-fluid-title` — src/design/styles/03-kernel.css:12469
- `--tw-ring-color` — src/design/styles/07-components.css:1243 · src/design/styles/07-components.css:1267
- `--sp-purple-500` — src/design/styles/07-components.css:3622
- `--ff-black-55` — src/design/styles/07-components.css:3712
- `--rmd-black-55` — src/design/styles/07-components.css:4019
- `--pkg-slate-400` — src/design/styles/07-components.css:4250
- `--hp-slate-400` — src/design/styles/07-components.css:4341
- `--tsb-white-14` — src/design/styles/07-components.css:4381
- `--cus-amber-600` — src/design/styles/07-components.css:4392
- `--cus-blue-600` — src/design/styles/07-components.css:4393
- `--cus-cyan-600` — src/design/styles/07-components.css:4394
- `--cus-green-600` — src/design/styles/07-components.css:4395
- `--sdb-amber-400` — src/design/styles/07-components.css:4507
- `--sdb-amber-600` — src/design/styles/07-components.css:4508
- `--sdb-amber-600-70` — src/design/styles/07-components.css:4509
- `--sdb-white` — src/design/styles/07-components.css:4512
- `--sdb-white-85` — src/design/styles/07-components.css:4514
- `--mpm-violet-300` — src/design/styles/07-components.css:4551
- `--spp-red-200` — src/design/styles/07-components.css:4645
- `--spp-red-600` — src/design/styles/07-components.css:4646
- `--spp-red-600-15` — src/design/styles/07-components.css:4647
- `--spp-white-95` — src/design/styles/07-components.css:4649
- `--tbl-rgba-255-255-255-0-95` — src/design/styles/07-components.css:4769
- `--tbl-rgba-0-0-0-0-1` — src/design/styles/07-components.css:4770
- `--tbl-c-334155` — src/design/styles/07-components.css:4790
- `--tbl-rgba-255-255-255-0-8` — src/design/styles/07-components.css:4799
- `--tbl-rgba-15-23-42-0-18` — src/design/styles/07-components.css:4808
- `--tbl-rgba-255-255-255-0-38` — src/design/styles/07-components.css:4811
- `--tbl-rgba-0-0-0-0-2` — src/design/styles/07-components.css:4820
- `--tbl-c-e2e8f0` — src/design/styles/07-components.css:4821
- `--pwz-rgba-255-255-255-82` — src/design/styles/07-components.css:4834
- `--pwz-rgba-249-115-22-8` — src/design/styles/07-components.css:4836
- `--pwz-c-e7e5e4` — src/design/styles/07-components.css:4847
- `--pwz-rgba-249-115-22-85` — src/design/styles/07-components.css:4854
- `--pwz-rgba-0-0-0-35` — src/design/styles/07-components.css:4884
- `--pwz-rgba-255-255-255-45` — src/design/styles/07-components.css:4916
- `--pwz-rgba-22-163-74-35` — src/design/styles/07-components.css:4917
- `--pwz-c-14532d` — src/design/styles/07-components.css:4918
- `--pwz-rgba-21-128-61-6` — src/design/styles/07-components.css:4919
- `--pwz-c-fffbeb` — src/design/styles/07-components.css:4925
- `--pwz-c-f0e2c8` — src/design/styles/07-components.css:4931
- `--pwz-c-fff9f0` — src/design/styles/07-components.css:4933
- `--pwz-c-f59e0b` — src/design/styles/07-components.css:4935
- `--prc-c-fffbeb` — src/design/styles/07-components.css:4972
- `--prc-c-fff7ed` — src/design/styles/07-components.css:4973
- `--prc-rgba-146-64-14-55` — src/design/styles/07-components.css:4975
- `--prc-c-9a3412` — src/design/styles/07-components.css:4979
- `--prc-rgba-255-255-255-45` — src/design/styles/07-components.css:5001
- `--prc-rgba-120-53-15-32` — src/design/styles/07-components.css:5002
- `--prc-rgba-90-40-0-5` — src/design/styles/07-components.css:5003
- `--prc-c-e6d3a8` — src/design/styles/07-components.css:5006
- `--prc-rgba-255-255-255-95` — src/design/styles/07-components.css:5010
- `--prc-c-a16207` — src/design/styles/07-components.css:5012
- `--prc-c-fffdf5` — src/design/styles/07-components.css:5018
- `--prc-rgba-90-40-0-55` — src/design/styles/07-components.css:5019
- `--hov-rgba-0-0-0-18` — src/design/styles/07-components.css:5125
- `--hov-rgba-245-158-11-16` — src/design/styles/07-components.css:5132
- `--hov-c-f0fdf4` — src/design/styles/07-components.css:5171
- `--hov-rgba-21-128-61-7` — src/design/styles/07-components.css:5173
- `--hov-rgba-0-60-30-85` — src/design/styles/07-components.css:5176
- `--hov-rgba-90-10-10-85` — src/design/styles/07-components.css:5177
- `--hov-rgba-21-128-61-9` — src/design/styles/07-components.css:5178
- `--hov-rgba-153-27-27-9` — src/design/styles/07-components.css:5179
- `--hov-rgba-255-255-255-58` — src/design/styles/07-components.css:5247
- `--hov-rgba-255-255-255-82` — src/design/styles/07-components.css:5249
- `--hov-rgba-36-28-79-4` — src/design/styles/07-components.css:5250
- `--hov-rgba-217-119-6-7` — src/design/styles/07-components.css:5253
- `--hov-rgba-217-119-6-85` — src/design/styles/07-components.css:5254
- `--hov-rgba-220-38-38-7` — src/design/styles/07-components.css:5255
- `--hov-rgba-217-119-6-75` — src/design/styles/07-components.css:5256
- `--ftq-rgba-255-255-255-0-32` — src/design/styles/07-components.css:5311
- `--ftq-c-dc2626` — src/design/styles/07-components.css:5314
- `--sf-c-d97706` — src/design/styles/07-components.css:5371
- `--sf-rgba-255-255-255-0-12` — src/design/styles/07-components.css:5372
- `--sf-rgba-255-255-255-0` — src/design/styles/07-components.css:5374
- `--sf-c-dc2626` — src/design/styles/07-components.css:5379
- `--pnt-rgba-220-38-38-0-15` — src/design/styles/07-components.css:5391
- `--pnt-rgba-220-38-38-0-5` — src/design/styles/07-components.css:5392
- `--pnt-rgba-15-23-42-0-08` — src/design/styles/07-components.css:5393
- `--pnt-c-000000` — src/design/styles/07-components.css:5400
- `--fdd-c-0f172a` — src/design/styles/07-components.css:5493
- `--fdd-rgba-34-197-94-0-12` — src/design/styles/07-components.css:5517
- `--fdd-rgba-139-92-246-0-12` — src/design/styles/07-components.css:5518
- `--fdd-rgba-6-182-212-0-12` — src/design/styles/07-components.css:5519
- `--fdd-rgba-249-115-22-0-12` — src/design/styles/07-components.css:5520
- `--fdd-rgba-220-38-38-0-12` — src/design/styles/07-components.css:5521
- `--rml-c-eef2f7` — src/design/styles/07-components.css:5526
- `--rml-rgba-15-23-42-0-25` — src/design/styles/07-components.css:5528
- `--rml-c-60a5fa` — src/design/styles/07-components.css:5529
- `--rml-rgba-30-64-175-0-35` — src/design/styles/07-components.css:5532
- `--rml-rgba-37-99-235-0-3` — src/design/styles/07-components.css:5533
- `--rml-rgba-255-255-255-0-5` — src/design/styles/07-components.css:5534
- `--rml-c-16a34a` — src/design/styles/07-components.css:5553
- `--rml-c-15803d` — src/design/styles/07-components.css:5554
- `--rml-c-22c55e` — src/design/styles/07-components.css:5556
- `--rml-c-f59e0b` — src/design/styles/07-components.css:5557
- `--rml-rgba-22-163-74-0-5` — src/design/styles/07-components.css:5558
- `--rml-rgba-217-119-6-0-5` — src/design/styles/07-components.css:5560
- `--prs-rgba-255-255-255-7` — src/design/styles/07-components.css:5594
- `--prs-rgba-0-0-0-4` — src/design/styles/07-components.css:5600
- `--prs-rgba-255-255-255-8` — src/design/styles/07-components.css:5602
- `--prs-rgba-255-255-255-0-16` — src/design/styles/07-components.css:5606
- `--prs-rgba-255-255-255-0-5` — src/design/styles/07-components.css:5607
- `--prs-rgba-255-255-255-35` — src/design/styles/07-components.css:5608
- `--prs-rgba-255-255-255-9` — src/design/styles/07-components.css:5611
- `--prs-rgba-255-255-255-14` — src/design/styles/07-components.css:5612
- `--prs-rgba-255-255-255-28` — src/design/styles/07-components.css:5614
- `--prs-rgba-220-38-38-0-55` — src/design/styles/07-components.css:5617
- `--prs-c-b91c1c` — src/design/styles/07-components.css:5618
- `--prs-c-8a94a6` — src/design/styles/07-components.css:5621
- `--prs-rgba-255-255-255-0-18` — src/design/styles/07-components.css:5622
- `--prs-rgba-255-255-255-0-95` — src/design/styles/07-components.css:5623
- `--prs-c-e6edf7` — src/design/styles/07-components.css:5624
- `--rsb-c-f3f8ff` — src/design/styles/07-components.css:5666
- `--rsb-c-e9f2fc` — src/design/styles/07-components.css:5669
- `--rsb-c-cfdff2` — src/design/styles/07-components.css:5670
- `--rsb-rgba-15-23-42-0-18` — src/design/styles/07-components.css:5671
- `--rsb-c-334155` — src/design/styles/07-components.css:5672
- `--rsb-rgba-255-255-255-0-35` — src/design/styles/07-components.css:5673
- `--rsb-c-ffffff` — src/design/styles/07-components.css:5674
- `--rsb-c-64748b` — src/design/styles/07-components.css:5675
- `--rsb-c-000000` — src/design/styles/07-components.css:5676
- `--rsb-c-d3e2f2` — src/design/styles/07-components.css:5677
- `--rsb-c-d9e6f5` — src/design/styles/07-components.css:5678
- `--rsb-rgba-255-255-255-0-65` — src/design/styles/07-components.css:5679
- `--rsb-rgba-255-255-255-0-3` — src/design/styles/07-components.css:5680
- `--rsb-rgba-255-255-255-0-9` — src/design/styles/07-components.css:5681
- `--rsb-rgba-0-0-0-0-55` — src/design/styles/07-components.css:5682
- `--rsb-rgba-255-255-255-0-24` — src/design/styles/07-components.css:5683
- `--rsb-rgba-255-255-255-0-45` — src/design/styles/07-components.css:5684
- `--rsb-c-475569` — src/design/styles/07-components.css:5685
- `--rsb-c-fef2f2` — src/design/styles/07-components.css:5686
- `--rsb-c-fecaca` — src/design/styles/07-components.css:5687
- `--rsb-c-dc2626` — src/design/styles/07-components.css:5688
- `--rsb-rgba-220-38-38-0-55` — src/design/styles/07-components.css:5689
- `--rsb-c-b91c1c` — src/design/styles/07-components.css:5690
- `--rsb-rgba-255-255-255-0-4` — src/design/styles/07-components.css:5691
- `--rsb-rgba-0-0-0-0-45` — src/design/styles/07-components.css:5692
- `--rsb-rgba-255-255-255-0-88` — src/design/styles/07-components.css:5693
- `--rsb-rgba-255-255-255-0-14` — src/design/styles/07-components.css:5694
- `--rsb-rgba-255-255-255-0-5` — src/design/styles/07-components.css:5695
- `--lsc-c-f3ecff` — src/design/styles/07-components.css:5717
- `--lsc-c-e9dcff` — src/design/styles/07-components.css:5718
- `--lsc-c-059669` — src/design/styles/07-components.css:5719
- `--lsc-c-e6fbf3` — src/design/styles/07-components.css:5720
- `--lsc-c-ccf6e6` — src/design/styles/07-components.css:5721
- `--lsc-c-a21caf` — src/design/styles/07-components.css:5722
- `--lsc-c-fbeaff` — src/design/styles/07-components.css:5723
- `--lsc-c-f6d6ff` — src/design/styles/07-components.css:5724
- `--lsc-c-d97706` — src/design/styles/07-components.css:5725
- `--lsc-c-fff5e6` — src/design/styles/07-components.css:5726
- `--lsc-c-ffe9c7` — src/design/styles/07-components.css:5727
- `--lsc-c-e4faf8` — src/design/styles/07-components.css:5729
- `--lsc-c-c7f3ef` — src/design/styles/07-components.css:5730
- `--lsc-c-0284c7` — src/design/styles/07-components.css:5731
- `--lsc-c-e6f5ff` — src/design/styles/07-components.css:5732
- `--lsc-c-cbe9ff` — src/design/styles/07-components.css:5733
- `--lsc-c-e11d48` — src/design/styles/07-components.css:5734
- `--lsc-c-ffecf1` — src/design/styles/07-components.css:5735
- `--lsc-c-ffd6e0` — src/design/styles/07-components.css:5736
- `--lsc-c-fff0e6` — src/design/styles/07-components.css:5738
- `--lsc-c-ffdcc7` — src/design/styles/07-components.css:5739
- `--lsc-rgba-255-255-255-92` — src/design/styles/07-components.css:5740
- `--lsc-rgba-255-255-255-9` — src/design/styles/07-components.css:5741
- `--lsc-rgba-0-0-0-25` — src/design/styles/07-components.css:5742
- `--lsc-c-00000033` — src/design/styles/07-components.css:5757
- `--lsc-c-ffffff40` — src/design/styles/07-components.css:5758
- `--lsc-c-00000040` — src/design/styles/07-components.css:5759
- `--lsc-rgba-255-255-255-22` — src/design/styles/07-components.css:5760
- `--lsc-rgba-255-255-255-35` — src/design/styles/07-components.css:5761
- `--lsc-rgba-0-0-0-0-15` — src/design/styles/07-components.css:5762
- `--lsc-rgba-71-85-105-0-45` — src/design/styles/07-components.css:5764
- `--lsc-c-000` — src/design/styles/07-components.css:5769
- `--flab-c-fff8e1` — src/design/styles/07-components.css:5874
- `--flab-c-ffe082` — src/design/styles/07-components.css:5875
- `--flab-c-ffd54f` — src/design/styles/07-components.css:5876
- `--flab-c-000000` — src/design/styles/07-components.css:5885
- `--fsf-c-000000` — src/design/styles/07-components.css:5891
- `--fsf-c-dc2626` — src/design/styles/07-components.css:5915
- `--fsf-rgba-220-38-38-0-85` — src/design/styles/07-components.css:5916
- `--fsf-rgba-76-29-149-0-35` — src/design/styles/07-components.css:5921
- `--mot-rgba-255-255-255-0-92` — src/design/styles/07-components.css:6014
- `--mot-rgba-255-255-255-0-95` — src/design/styles/07-components.css:6015
- `--mot-rgba-100-116-139-0-12` — src/design/styles/07-components.css:6018
- `--mot-rgba-100-116-139-0-25` — src/design/styles/07-components.css:6019
- `--mot-rgba-0-0-0-0-06` — src/design/styles/07-components.css:6024
- `--mot-c-1f2937` — src/design/styles/07-components.css:6025
- `--mot-rgba-255-255-255-0-2` — src/design/styles/07-components.css:6027
- `--mot-rgba-0-0-0-0-2` — src/design/styles/07-components.css:6028
- `--mot-rgba-13-148-136-0-08` — src/design/styles/07-components.css:6115
- `--02typographybuttonscards-rgba-5-150-105-0-5` — src/design/styles/07-components.css:6137
- `--02typographybuttonscards-c-8b5cf6` — src/design/styles/07-components.css:6142
- `--02typographybuttonscards-c-16a34a` — src/design/styles/07-components.css:6150
- `--02typographybuttonscards-rgba-255-255-255-0-85` — src/design/styles/07-components.css:6163
- `--02typographybuttonscards-c-fde68a` — src/design/styles/07-components.css:6167
- `--15templategalleryfields-rgba-255-255-255-0-2` — src/design/styles/07-components.css:6219
- `--15templategalleryfields-rgba-255-255-255-0-32` — src/design/styles/07-components.css:6220
- `--15templategalleryfields-rgba-0-0-0-0-3` — src/design/styles/07-components.css:6221
- `--15templategalleryfields-rgba-255-255-255-0-88` — src/design/styles/07-components.css:6222
- `--03toastsbadges-rgba-255-255-255-0-1` — src/design/styles/07-components.css:6242
- `--03toastsbadges-c-cbd5e1` — src/design/styles/07-components.css:6257
- `--05overlayscards-c-1e293b` — src/design/styles/07-components.css:6267
- `--05overlayscards-c-475569` — src/design/styles/07-components.css:6268
- `--05overlayscards-c-16a34a` — src/design/styles/07-components.css:6297
- `--04tablesstatsshell-rgba-248-250-252-0-95` — src/design/styles/07-components.css:6305
- `--04tablesstatsshell-rgba-255-255-255-0-8` — src/design/styles/07-components.css:6306
- `--04tablesstatsshell-rgba-59-130-246-0-08` — src/design/styles/07-components.css:6307
- `--06statesutilities-c-0f172a` — src/design/styles/07-components.css:6331
- `--dropdownunified-rgba-255-255-255-12` — src/design/styles/07-components.css:6418
- `--20inventorytabs-rgba-255-255-255-0-8` — src/design/styles/07-components.css:6491
- `--20inventorytabs-rgba-15-23-42-0-05` — src/design/styles/07-components.css:6492
- `--20inventorytabs-c-ffffff` — src/design/styles/07-components.css:6493
- `--20inventorytabs-rgba-255-255-255-0-9` — src/design/styles/07-components.css:6494
- `--sidebar-w` — src/design/styles/10-responsive.css:39
- `--sc-cn-tint` — src/design/styles/14-section-console.css:22
- `--sc-cn-tint-2` — src/design/styles/14-section-console.css:23
- `--sc-cn-ink-deep` — src/design/styles/14-section-console.css:29
- `--sc-cn-glow` — src/design/styles/14-section-console.css:34

---

## نتيجة التنفيذ (المرحلة ٤ — الجزء ١)

| الدورة | التوكنات المحذوفة | المتبقي |
|---|---|---|
| ١أ — `--p-*` | 395 | 310 |
| ١ب — عائلات الأسماء القديمة | 262 | 48 |
| ١ج — `--sys/--ui/--ds` + تتابع `--p-*` | 113 | 2 |
| ١د — تتابع أخير | 2 | **0** |

- **الإجمالي المحذوف: 705 توكن** — كلهم عدّادهم صفر في البوابات الأربعة (CSS · TS/TSX/JS · `P['key']` · `PALETTE_USAGE`).
- المتبقي الآن: **5,030 توكن كلهم مستهلكون** (إعادة التدقيق بعد الحذف = 0 ميت).
- توكنات اللوحة `--p-*`: 1,518 → **1,059** (وبالتالي `palette.ts` 1,518 → 1,059 مفتاح).
- محرر الألوان (`PALETTE_USAGE`): 100 مفتاح، **صفر مفتاح مفقود** بعد الحذف (اتأكد بالتشغيل).
- «الحذف التتابعي» (48 + 2) = توكنات كانت مستهلكة **فقط** بواسطة توكنات اتشالت في الدورة اللي قبلها.
- القرارات المسجّلة: `--sys-*`/`--ui-*`/`--ds-*` الميتة اتشالت (37 + 11)؛ التوكنات **المستهلكة**
  في العائلات القديمة (`--mot-*`, `--pwz-*`, `--ftq-*`, `--lsc-*`) مااتلمستش هنا — ترحيلها في الجزء ٤.

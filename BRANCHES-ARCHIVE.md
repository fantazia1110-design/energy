# أرشيف مراجع الفروع — قبل التوحيد في main فقط

تاريخ الحفظ: 2026-12-27 (UTC) — بناءً على طلب مالك الريبو: يبقى فرع `main` فقط على GitHub، وتتحذف باقي الفروع.

رجوع أي فرع من الـSHA:
```bash
git fetch origin
git push origin <SHA>:refs/heads/<branch-name>
```
> ملحوظة: الـcommits بيفضل ممكن استرجاعها من الـSHA المحفوظ هنا؛ يُفضّل الاسترجاع بسرعة لأن GitHub بيجمّع الـobjects غير المرتبطة بأي فرع بعد فترة.

| الفرع | الـSHA (tip) | آخر commit |
|---|---|---|
| arena/088a0f68-energy | 331a4e241162ac2732ecb5008cc25d7616e06f9e | Make desktop Pages preview more compact |
| arena/2fbf034e-energy | fc3b23a1eed7fef95302f791bbd11c560d6a6a1d | fix(costing): تكلفة الخامات مشتقة من الكمية والسعر والوحدة — لا معامل افتراضي ولا إجمالي جزئي |
| arena/347d403b-energy | 3b9fd92527673da9c62584ba10b037833fa330ca | Prevent shared image cache from serving customer images |
| arena/38873cda-energy | 01d24d485aeff51862168b0198aa89de6d2bb7a8 | Add offline license contract and local product assessment |
| arena/4da9d7cf-energy | b7883a3d28f615f6316fa0b39cfce1272b314775 | Trigger updated Pages preview |
| arena/50be3739-energy | 46280a93a281bfbb596f3de8e35aacbd1e0bf5f9 | Fix Pages validation for current design architecture |
| arena/5967685c-energy | cb971f4936a658fe86f9444f4ca613620d45f7de | Add experimental local client security guards |
| arena/7030dcde-energy | 4d39af3745988dd19f7356f1ed4f8bf13deb15ae | إصلاح بوابات التصميم المتبقية وتفعيل بناء المعاينة |
| arena/8b3d0ef0-energy | 83b6aa0812cc30abd28de98647aa6f6212aec47a | Add initial mobile web install metadata |
| arena/af1b8e81-energy | 92b22674ede9c4b7ab9077f4834c363c06711a0a | Add safe local PostgreSQL initialization guide |
| arena/c4a8f0fd-energy | d0f2da32f552c03fd3599828fbcec1c351179920 | Protect inventory units from direct metadata edits |
| arena/f3384b91-energy | 7fd430684c9cbf8ec6f72b8b9de1bf6ee483d7cc | Integrate current branch history and validate Pages demo preview |
| gh-pages | bc31f3acca65da96f45bff3db91ab043b9f0cef4 | site: static export of BRAVO-ERP @0ecd2be (BASE_PATH=/energy) |
| main | a4ec4bde55abba54b63a58df9152f2046b575e5c | BRAVO file reduction 112 CSS layers to 10 central, POS/lab/settings/new-screens fixes |
| restored-buttons-detergents | a78ed735e9566d65deb8022c96e12e1aa0012454 | BRAVO restored base: remove post-restore file |

الفروع الثابتة:
- `main` هو الفرع الوحيد الباقي على GitHub بعد التنظيف.
- PR #2 (Fix GitHub Pages preview loading, fonts and linked demo data) كان على الفرع `arena/f3384b91-energy` وتم قفله ضمن التنظيف — الـtip بتاعه محفوظ في الجدول فوق.
- `arena/57d982a0-energy` هو فرع جلسة Arena الحالية (اللي أضاف الملف ده)؛ محتواه اتدمج في `main` قبل حذف الفرع من الريموت.

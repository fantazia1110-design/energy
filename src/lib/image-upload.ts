/* نظام موحد لإضافة صور (الموردين / المواد الخام / التركيبات / المنتجات).
 * بعد اختيار الصورة يفتح حوار يسأل المستخدم: الاحتفاظ بالخلفية أم إزالتها تلقائياً.
 * تعمل بالكامل داخل المتصفح، وإزالة الخلفية تتم محلياً عبر @imgly/background-removal.
 */

export function fileToDataUrl(file: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
}

import { policyCompressionQuality, policyUploadMaxMb } from '@/design/system/control/policy';

export function blobToDataUrl(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

function downscaleForRemoval(src: string, maxDim = 640): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let w = img.width;
      let h = img.height;
      if (!w || !h) { resolve(src); return; }
      if (Math.max(w, h) <= maxDim) { resolve(src); return; }
      const r = Math.min(maxDim / w, maxDim / h);
      w = Math.round(w * r);
      h = Math.round(h * r);
      const c = document.createElement('canvas');
      c.width = w;
      c.height = h;
      const ctx = c.getContext('2d');
      if (!ctx) { resolve(src); return; }
      ctx.drawImage(img, 0, 0, w, h);
      resolve(c.toDataURL('image/jpeg', policyCompressionQuality(0.85)));
    };
    img.onerror = () => resolve(src);
    img.src = src;
  });
}

/**
 * تنظيف الحواف بعد إزالة الخلفية — إزالة البقع نهائياً.
 * - أي بكسل غير معبأ بالكامل (شفاف/شبه شفاف) يُستبدل لونه بلون أقرب بكسل معبأ
 *   (decontamination) فيختفي الهالة البيضاء/الملونة نهائياً.
 * - أي بكسل شبه شفاف حوله بكسلز شفافة يُقطع (شفاف تماماً) ليزيل البقع الخشنة.
 */
function defringeImage(dataUrl: string, erode = 1): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      try {
        const c = document.createElement('canvas');
        c.width = img.width;
        c.height = img.height;
        const ctx = c.getContext('2d');
        if (!ctx) { resolve(dataUrl); return; }
        ctx.drawImage(img, 0, 0);
        const d = ctx.getImageData(0, 0, c.width, c.height);
        const px = d.data;
        const W = c.width;
        const H = c.height;
        const out = new Uint8ClampedArray(px);

        const alphaAt = (x: number, y: number) => px[(y * W + x) * 4 + 3];
        const nearestSolidColor = (sx: number, sy: number): { r: number; g: number; b: number } | null => {
          // نصف قطر 4 بدل 8: أسرع بشكل كبير، ونادراً ما يحتاج الهالات أكثر من 3-4 بكسلات
          for (let r = 1; r <= 4; r++) {
            for (let dy = -r; dy <= r; dy++) {
              for (let dx = -r; dx <= r; dx++) {
                if (Math.abs(dx) !== r && Math.abs(dy) !== r) continue;
                const nx = sx + dx;
                const ny = sy + dy;
                if (nx < 0 || ny < 0 || nx >= W || ny >= H) continue;
                if (alphaAt(nx, ny) > 245) {
                  return {
                    r: px[(ny * W + nx) * 4],
                    g: px[(ny * W + nx) * 4 + 1],
                    b: px[(ny * W + nx) * 4 + 2],
                  };
                }
              }
            }
          }
          return null;
        };

        // خطوة 1: تآكل أقوى — أي بكسل شبه شفاف محاط ببكسلات شفافة يُقطع نهائياً
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            const a = px[i + 3];
            if (a > 0 && a < 255) {
              let solid = 0;
              let transparent = 0;
              for (let dy = -erode; dy <= erode; dy++) {
                for (let dx = -erode; dx <= erode; dx++) {
                  const nx = x + dx;
                  const ny = y + dy;
                  if (nx >= 0 && ny >= 0 && nx < W && ny < H) {
                    const na = alphaAt(nx, ny);
                    if (na > 200) solid++;
                    else if (na < 30) transparent++;
                  }
                }
              }
              // التآكل الأكثر صرامة: يقطع أي بكسل شبه شفاف حوله شفافية أكثر من اللون
              if (transparent > solid && transparent >= 2) {
                out[i + 3] = 0;
              }
            }
          }
        }

        // خطوة 2: تسوية الحواف الصلبة — أي بكسل معبأ بالكامل محاط بـ 4 بكسلات شفافة
        // هو «ذيل/نتوء» ملتصق بالحواف، يُقطع نهائياً (يزيل بقايا الحواف الخشنة).
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            if (out[i + 3] >= 250) {
              let trans = 0;
              for (let dy = -1; dy <= 1; dy++) {
                for (let dx = -1; dx <= 1; dx++) {
                  if (dx === 0 && dy === 0) continue;
                  const nx = x + dx;
                  const ny = y + dy;
                  if (nx >= 0 && ny >= 0 && nx < W && ny < H && out[(ny * W + nx) * 4 + 3] < 30) trans++;
                }
              }
              if (trans >= 4) out[i + 3] = 0;
            }
          }
        }

        // خطوة 3: الاحتفاظ بأكبر المكونات المتصلة فقط — إزالة نهائية لأي بقع منفصلة.
        // نجمع كل الجزر المتصلة (8-اتجاهات) مع تخزين رقم المكوّن لكل بكسل،
        // ثم نمسح كل المكوّنات عدا الأكبر + الأجزاء الحقيقية الكبيرة الواضحة
        // (أي مكوّن حجمه ≥ نسبة من الجسم الرئيسي).
        // هذا يزيل كل البقع البيضاء/الملونة في الجوانب والفضاء مهما كان حجمها،
        // مع الحفاظ على المنتجات المركّبة من أكثر من جزء (غطاء، يد، ملحق...).
        // عتبة شمول منخفضة (alpha > 40): تدخل كل البكسلات شبه الشفافة في عدّ المكوّنات،
        // فيبقى الجسم بهالته مكوّن واحد ضخم، بينما كل البقع/الحبيبات الشفافة الباهتة
        // المنفصلة عن الجسم تصبح مكوّنات صغيرة مستقلة تُحذف نهائياً مهما كان لونها أو خفاؤها.
        const alive = (x: number, y: number) => out[(y * W + x) * 4 + 3] > 40;
        const visited = new Uint8Array(W * H);
        const stack = new Int32Array(Math.max(64, W * H));
        const compOf = new Uint32Array(W * H);
        const compSizes: number[] = [];
        for (let sy = 0; sy < H; sy++) {
          for (let sx = 0; sx < W; sx++) {
            const idx = sy * W + sx;
            if (visited[idx] || !alive(sx, sy)) continue;
            const cid = compSizes.length;
            let top = 0;
            let compLen = 0;
            stack[top++] = idx;
            visited[idx] = 1;
            while (top > 0) {
              const cur = stack[--top];
              compOf[cur] = cid;
              compLen++;
              const cx = cur % W;
              const cy = (cur / W) | 0;
              if (cx > 0) { const n = cur - 1; if (!visited[n] && alive(cx - 1, cy)) { visited[n] = 1; stack[top++] = n; } }
              if (cx < W - 1) { const n = cur + 1; if (!visited[n] && alive(cx + 1, cy)) { visited[n] = 1; stack[top++] = n; } }
              if (cy > 0) { const n = cur - W; if (!visited[n] && alive(cx, cy - 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cy < H - 1) { const n = cur + W; if (!visited[n] && alive(cx, cy + 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cx > 0 && cy > 0) { const n = cur - W - 1; if (!visited[n] && alive(cx - 1, cy - 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cx < W - 1 && cy > 0) { const n = cur - W + 1; if (!visited[n] && alive(cx + 1, cy - 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cx > 0 && cy < H - 1) { const n = cur + W - 1; if (!visited[n] && alive(cx - 1, cy + 1)) { visited[n] = 1; stack[top++] = n; } }
              if (cx < W - 1 && cy < H - 1) { const n = cur + W + 1; if (!visited[n] && alive(cx + 1, cy + 1)) { visited[n] = 1; stack[top++] = n; } }
            }
            compSizes.push(compLen);
          }
        }
        // تحديد المكوّنات المحتفظ بها: الأكبر دائماً + كل ما لا يقل عن 8% منه
        const keep = new Uint8Array(compSizes.length);
        let mainSize = 0;
        for (let ci = 0; ci < compSizes.length; ci++) if (compSizes[ci] > mainSize) mainSize = compSizes[ci];
        const keepMin = Math.max(300, mainSize * 0.08);
        for (let ci = 0; ci < compSizes.length; ci++) {
          if (compSizes[ci] >= keepMin) keep[ci] = 1;
        }
        // تمرير واحد: حذف كل البكسلات التي تنتمي لمكوّن غير محتفظ به (البقع)
        for (let i = 0; i < W * H; i++) {
          if (!alive(i % W, (i / W) | 0)) continue;
          if (!keep[compOf[i]]) out[i * 4 + 3] = 0;
        }

        // خطوة 4: decontamination — أعد لون أي بكسل شبه شفاف من أقرب بكسل معبأ
        // لو ما لقيش لون معبأ قريب (هالة بيضاء/ملونة منعزلة) يُمسح من الأساس.
        for (let y = 0; y < H; y++) {
          for (let x = 0; x < W; x++) {
            const i = (y * W + x) * 4;
            const a = out[i + 3];
            if (a > 0 && a < 250) {
              const col = nearestSolidColor(x, y);
              if (!col) {
                out[i + 3] = 0;
              } else {
                out[i] = col.r;
                out[i + 1] = col.g;
                out[i + 2] = col.b;
              }
            }
          }
        }

        ctx.clearRect(0, 0, W, H);
        ctx.putImageData(new ImageData(out, W, H), 0, 0);
        resolve(c.toDataURL('image/png'));
      } catch {
        resolve(dataUrl);
      }
    };
    img.onerror = () => resolve(dataUrl);
    img.src = dataUrl;
  });
}

async function removeImageBackground(src: string, onState?: (label: string, pct?: number) => void): Promise<string> {
  const { removeBackground } = await import('@imgly/background-removal');

  const report = (label: string, pct: number) => {
    onState?.(`${label} ${Math.round(Math.min(Math.max(pct, 0), 100))}%`, Math.round(Math.min(Math.max(pct, 0), 100)));
  };

  const start = Date.now();
  report('جارٍ تجهيز الصورة', 0);

  // تصغير الصورة قبل المعالجة لتقليل وقت الحساب (أسرع وأخف على المعالج)
  // 384 بدل 512: أسرع بشكل ملحوظ دون فقدان دقة إزالة الخلفية المطلوبة
  const smallSrc = await downscaleForRemoval(src, 384);
  report('جارٍ إزالة الخلفية', 5);

  let libRatio = 0;
  const makeConfig = (device: string) => ({
    model: 'isnet_quint8' as const,
    output: { format: 'image/png' as const },
    device,
    proxyToWorker: true,
    progress: (_key: string, current: number, total: number) => {
      const r = total > 0 ? current / total : 0;
      libRatio = Math.max(libRatio, r);
      // خريطة نسبة المكتبة من 5% حتى 85%
      report('جارٍ إزالة الخلفية', 5 + libRatio * 80);
    },
  });

  // CPU أولاً لأنه النموذج الأكثر توفراً من حيث الكاش (warm cache)
  // فلا يُعاد تحميل النموذج من الـ CDN، والرجوع للـ GPU عند الفشل.
  // مع إعادة محاولة تلقائية لتحميل النموذج (أخطاء الاتصال بالـ CDN وقتية غالباً).
  const runWithRetries = async (device: 'gpu' | 'cpu', attempts: number): Promise<Blob> => {
    let last: unknown;
    for (let i = 0; i < attempts; i++) {
      try {
        return await removeBackground(smallSrc, makeConfig(device) as never);
      } catch (e) {
        last = e;
        await new Promise((r) => setTimeout(r, 400));
      }
    }
    throw last;
  };

  let blob: Blob;
  try {
    blob = await runWithRetries('cpu', 1);
  } catch {
    blob = await runWithRetries('gpu', 2);
  }
  const outRaw = await blobToDataUrl(blob);

  report('تنظيف الحواف وإزالة البقع', 88);
  await new Promise((r) => setTimeout(r, 30));
  const out = await defringeImage(outRaw, 2);

  const took = Math.round((Date.now() - start) / 1000);
  report(`تمت الإزالة بنجاح (${took} ثوانٍ)`, 100);
  return out;
}

/**
 * حوار DOM خفيف: يسأل أولاً «مع الخلفية / بدون خلفية»، وعند اختيار «بدون خلفية»
 * يبدأ «جارٍ إزالة الخلفية» بشريط متعدد الألوان وعدّاد + مراحل ملونة بسلاسة.
 * يرجع: بيانات الصورة النهائية (base64) أو null عند الإلغاء.
 */
function askBgDialog(previewSrc: string): Promise<string | null> {
  return new Promise((resolve) => {
    if (typeof document === 'undefined') {
      resolve(previewSrc);
      return;
    }

    const overlay = document.createElement('div');
    overlay.className = 'iu-overlay';

    const card = document.createElement('div');
    card.className = 'iu-card';

    const closeBtn = document.createElement('button');
    closeBtn.textContent = '✕';
    closeBtn.setAttribute('aria-label', 'إلغاء');
    closeBtn.className = 'iu-close';
    card.appendChild(closeBtn);

    const img = document.createElement('img');
    img.src = previewSrc;
    img.alt = '';
    img.className = 'iu-preview iu-lift';

    const title = document.createElement('p');
    title.className = 'iu-title iu-lift';

    const sub = document.createElement('p');
    sub.className = 'iu-sub iu-lift';

    const row = document.createElement('div');
    row.className = 'iu-row';

    // تبديل محتوى الصف بسلاسة (تلاشي قصير)
    const swapContent = (nodes: Node[], dir: 'row' | 'column'): Promise<void> =>
      new Promise((res) => {
        row.style.opacity = '0';
        row.style.transform = 'translateY(var(--p-px-6))';
        setTimeout(() => {
          row.innerHTML = '';
          row.style.flexDirection = dir;
          nodes.forEach((n) => row.appendChild(n));
          requestAnimationFrame(() => {
            row.style.transition = 'opacity .16s ease, transform .18s ease';
            row.style.opacity = '1';
            row.style.transform = 'translateY(0)';
            setTimeout(res, 180);
          });
        }, 150);
      });

    const setTitle = (text: string, tone: 'default' | 'violet' | 'green' | 'red') => {
      title.textContent = text;
      title.className = `iu-title iu-lift iu-title--${tone}`;
    };

    // ===== مراحل ملونة تُمتلئ تباعاً حتى الاكتمال =====
    const chipsWrap = document.createElement('div');
    chipsWrap.className = 'iu-stages';
    const stages = [
      { key: 'prep', label: 'تجهيز' },
      { key: 'remove', label: 'إزالة الخلفية' },
      { key: 'clean', label: 'تنظيف الحواف' },
    ] as const;
    const chipEls = stages.map((s) => {
      const c = document.createElement('span');
      c.textContent = s.label;
      c.className = `iu-stage iu-stage--${s.key} iu-lift`;
      chipsWrap.appendChild(c);
      return { el: c, key: s.key };
    });

    const spin = document.createElement('div');
    spin.className = 'spinner iu-spinner iu-lift';

    const barWrap = document.createElement('div');
    barWrap.className = 'iu-bar-wrap';
    const barFill = document.createElement('div');
    barFill.className = 'iu-bar-fill iu-bar--prep';
    barWrap.appendChild(barFill);

    const msg = document.createElement('p');
    msg.className = 'iu-msg iu-lift';

    const buildButton = (variant: string, text: string): HTMLButtonElement => {
      const b = document.createElement('button');
      b.className = `iu-btn iu-btn--${variant}`;
      b.textContent = text;
      return b;
    };

    // ===== شاشة الاختيار: مع الخلفية / بدون خلفية =====
    const btnKeep = buildButton('keep', 'مع الخلفية');
    const btnRemove = buildButton('remove', 'بدون خلفية');

    row.append(btnRemove, btnKeep);
    card.append(img, title, sub, row);
    overlay.appendChild(card);
    document.body.appendChild(overlay);

    requestAnimationFrame(() => {
      overlay.classList.add('is-open');
      card.classList.add('is-open');
    });

    let done = false;
    let cancelled = false;
    let progressTimer: ReturnType<typeof setInterval> | null = null;
    let phase = 'choice';

    const finish = (value: string | null) => {
      if (done) return;
      done = true;
      if (progressTimer) clearInterval(progressTimer);
      overlay.classList.remove('is-open');
      overlay.classList.add('is-closing');
      setTimeout(() => overlay.remove(), 220);
      resolve(value);
    };

    setTitle('ماذا تريد أن تفعل بالصورة؟', 'default');
    sub.textContent = 'يمكنك إزالة الخلفية تلقائياً لتظهر الصورة بدون خلفية';
    btnKeep.onclick = () => finish(previewSrc);
    // زر الإغلاق شغال دائماً: أثناء الاختيار يلغي (يرجع null)، وأثناء المعالجة/النتيجة يلغي ويحتفظ بالصورة الأصلية
    closeBtn.onclick = () => {
      if (phase === 'choice') {
        finish(null);
      } else {
        cancelled = true;
        finish(previewSrc);
      }
    };

    const pctLabel = (pct: number) => {
      if (pct <= 5) return 'جارٍ تجهيز الصورة';
      if (pct < 86) return 'جارٍ إزالة الخلفية';
      if (pct < 100) return 'تنظيف الحواف وإزالة البقع';
      return 'تمت الإزالة بنجاح';
    };

    const setProgressStyle = (pct: number) => {
      const clamped = Math.min(Math.max(Math.round(pct), 0), 100);
      const isDone = clamped >= 100;
      const tone = isDone ? 'done' : clamped > 85 ? 'clean' : clamped > 5 ? 'remove' : 'prep';
      chipEls.forEach((s) => {
        const on = (s.key === 'prep' && clamped > 0) ||
          (s.key === 'remove' && clamped > 5) ||
          (s.key === 'clean' && clamped > 85) ||
          isDone;
        s.el.classList.toggle('is-on', on);
        s.el.classList.toggle('is-done', isDone);
      });
      barFill.style.width = `${clamped}%`;
      barFill.className = `iu-bar-fill iu-bar--${tone}`;
      msg.textContent = `${pctLabel(clamped)}... ${clamped}%`;
      msg.className = `iu-msg iu-lift iu-msg--${tone}`;
    };

    let retries = 0;
    const progRow = document.createElement('div');
    progRow.className = 'iu-progress-row';
    progRow.append(chipsWrap, spin, barWrap, msg);

    const runRemoval = async () => {
      if (cancelled) return;
      if (phase === 'error') await swapContent([progRow], 'column');
      phase = 'progress';
      setTitle('جارٍ إزالة الخلفية', 'violet');
      sub.textContent = retries > 0
        ? 'جارٍ إزالة الخلفية من جديد — حظ موفق هذه المرة'
        : 'إزالة الخلفية تعمل تلقائياً داخل المتصفح — لحظات وتنتهي';
      setProgressStyle(0);
      // امنح المتصفح فرصة لرسم الواجهة قبل بدء المعالجة الثقيلة (منع الإحساس بالتهنيج)
      await new Promise((r) => setTimeout(r, 80));

      const target = { value: 0 };
      const shown = { value: 0 };
      progressTimer = setInterval(() => {
        const next = shown.value + 1;
        if (next <= target.value) {
          shown.value = next;
          setProgressStyle(next);
        } else if (target.value >= 100 && shown.value >= 100) {
          if (progressTimer) clearInterval(progressTimer);
          progressTimer = null;
        }
      }, 50);

      const removal = removeImageBackground(previewSrc, (_s, pct) => {
        if (typeof pct === 'number') {
          target.value = Math.min(Math.max(pct, 0), 100);
        }
      });

      removal.then(async (out) => {
        if (cancelled) return;
        target.value = 100;
        await new Promise((r) => setTimeout(r, 250));
        if (cancelled) return;
        phase = 'done';
        setTitle('تمت إزالة الخلفية بنجاح', 'green');
        sub.textContent = 'راجع النتيجة ثم أكّد الصورة أو ألغِ';
        img.src = out;
        setProgressStyle(100);

        const btnCancel = buildButton('cancel', 'إلغاء');
        btnCancel.onclick = () => finish(null);

        const btnOk = buildButton('ok', 'تأكيد الصورة');
        btnOk.onclick = () => finish(out);

        await swapContent([btnOk, btnCancel], 'row');
      }).catch(async () => {
        if (cancelled) return;
        phase = 'error';
        setTitle('تعذر إزالة الخلفية', 'red');
        sub.textContent = 'تحقق من اتصال الإنترنت ثم حاول مجدداً';

        const btnRetry = buildButton('remove', 'إعادة المحاولة');
        btnRetry.onclick = () => { retries += 1; void runRemoval(); };

        const btnKeepBack = buildButton('keep', 'إبقاء الصورة بالخلفية');
        btnKeepBack.onclick = () => finish(previewSrc);

        await swapContent([btnRetry, btnKeepBack], 'row');
      });
    };

    const startRemoval = async () => {
      if (phase !== 'choice' || cancelled) return;
      phase = 'progress';
      btnKeep.classList.add('is-disabled');
      btnRemove.classList.add('is-disabled');

      setTitle('جارٍ إزالة الخلفية', 'violet');
      sub.textContent = 'إزالة الخلفية تعمل تلقائياً داخل المتصفح — لحظات وتنتهي';

      const btnKeepSmall = buildButton('keep-small', 'إبقاء الصورة بالخلفية');
      btnKeepSmall.onclick = () => finish(previewSrc);
      progRow.appendChild(btnKeepSmall);

      await swapContent([progRow], 'column');
      await runRemoval();
    };

    btnRemove.onclick = () => void startRemoval();
  });
}

/**
 * التدفق الموحد: تحقق الحجم + قراءة الصورة + حوار (بخلفية / بدون خلفية).
 * يرجع بيانات الصورة النهائية أو null عند الإلغاء.
 */
export async function processImageUpload(file: Blob, maxMB = policyUploadMaxMb(), onError?: (message: string) => void): Promise<string | null> {
  if (file.size > maxMB * 1024 * 1024) {
    onError?.(`حجم الصورة كبير — يرجى اختيار صورة أقل من ${maxMB} ميجابايت`);
    return null;
  }
  const src = await fileToDataUrl(file);
  return askBgDialog(src);
}
'use client';

// وحدات قاعدة البيانات بعد مزامنتها مع شاشة «وحدات القياس».
// شاشة الإعدادات بتحفظ الترتيب محلياً وبتبعت نسخة '/api/units/sync'،
// لكن لو المستخدم فتح نموذج قبل أول حفظ (أو قاعدة البيانات قديمة) بتفتقد
// بعض الوحدات الافتراضية (زي كرتونة). هنا بنضمن وجودها مرة واحدة لكل جلسة
// عشان القوائم المعتمدة على UUID تقدر تعرض كل وحدات الإعدادات وتحفظها.

import { useEffect, useState } from 'react';
import { getUnits, syncUnitsToDb } from './measurement-units';
import { orderUnitsBySettings } from './unit-order';

export interface DbUnit {
  id: string;
  name?: string | { ar?: string };
  symbol: string;
}

let syncPromise: Promise<void> | null = null;

function syncSettingsToDb(): Promise<void> {
  if (syncPromise) return syncPromise;
  syncPromise = syncUnitsToDb(getUnits()).then((res) => {
    /* اسمح بإعادة المحاولة عند فتح نموذج تالي لو الاتصال/الصلاحية فشلت */
    if (!res) syncPromise = null;
  });
  return syncPromise;
}

/** قراءة وحدات قاعدة البيانات بترتيب الإعدادات، بعد التأكد من مزامنتها */
export function useDbUnits(): DbUnit[] {
  const [units, setUnits] = useState<DbUnit[]>([]);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        const res = await fetch('/api/units', { cache: 'no-store' });
        const json = await res.json();
        if (!cancelled && json?.success && Array.isArray(json.data)) {
          setUnits(orderUnitsBySettings(json.data as DbUnit[]));
        }
      } catch {
        /* تبقى القائمة فاضية لحد ما تتعمل مزامنة تانية */
      }
    };
    void load();
    void syncSettingsToDb().then(() => {
      if (!cancelled) void load();
    });
    return () => {
      cancelled = true;
    };
  }, []);

  return units;
}

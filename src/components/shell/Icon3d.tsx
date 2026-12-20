'use client';

import React from 'react';
import { Img } from '@/design/primitives/Image';
import { ICON_3D } from '@/design/system/icons3d';

/** أيقونة ثلاثية الأبعاد بنفس صور موقع المرجع. لو المفتاح مالوش أيقونة بيرجع null. */
export default function Icon3d({ name, className }: { name: string; className?: string }) {
  const file = ICON_3D[name];
  if (!file) return null;
  return <Img src={`/images/3d/${file}.png`} alt="" draggable={false} width={320} height={300} loading="eager" className={`icon3d${className ? ` ${className}` : ''}`} />;
}

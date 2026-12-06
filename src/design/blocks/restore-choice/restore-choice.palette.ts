import type { CSSProperties } from 'react';
import type { RestoreChoiceAccent } from './restore-choice.types';

/**
 * ملف هوية معلن (ملحق §9.3 من العقد) — الألوان كأصل وحيد هنا.
 * القيم منقولة حرفيًا من التنفيذين الأصليين لضمان تطابق 0 بكسل.
 */

export function labelStyle(): CSSProperties {
  return { color: 'var(--text-main)' };
}

export function choiceStyle(selected: boolean, accent: RestoreChoiceAccent): CSSProperties {
  return {
    borderColor: selected ? accent.main : 'var(--border)',
    background: selected ? accent.selectedBg : 'var(--bg-card)',
    boxShadow: selected ? accent.selectedShadow : 'none',
  };
}

export function iconStyle(selected: boolean, accent: RestoreChoiceAccent): CSSProperties {
  return {
    background: selected ? accent.main : 'var(--bg-muted)',
    color: selected ? accent.iconColor : 'var(--text-muted)',
  };
}

export function titleStyle(selected: boolean, accent: RestoreChoiceAccent): CSSProperties {
  return { color: selected ? accent.main : 'var(--text-main)' };
}

export function warningStyle(accent: RestoreChoiceAccent): CSSProperties {
  return { color: accent.warning };
}

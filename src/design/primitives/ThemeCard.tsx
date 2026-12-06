'use client';

import React from 'react';

/**
 * بطاقة ثيم واحدة في صفحة التحكم بالشكل.
 * المعاينة مربع صغير بيحاكي شكل الشاشة بلون الثيم نفسه.
 * طبقة التصميم هي المسموح لها بالأنماط المضمّنة للألوان الديناميكية.
 */
export interface ThemeCardProps {
  name: string;
  note?: string;
  background: string;
  surface: string;
  primary: string;
  selected?: boolean;
  onSelect?: () => void;
}

export function ThemeCard({ name, note, background, surface, primary, selected, onSelect }: ThemeCardProps) {
  return (
    <button
      type="button"
      className={`ds-theme-card${selected ? ' is-selected' : ''}`}
      onClick={onSelect}
      aria-pressed={selected}
      title={name}
    >
      <span className="ds-theme-preview" style={{ background }}>
        <span className="ds-theme-bar" style={{ background: primary }} />
        <span className="ds-theme-mini" style={{ background: surface }}>
          <span className="ds-theme-line is-short" />
          <span className="ds-theme-line" />
          <span className="ds-theme-pill" style={{ background: primary }} />
        </span>
      </span>
      <span className="ds-theme-name">{name}</span>
      {note ? <span className="ds-theme-note">{note}</span> : null}
    </button>
  );
}

export default ThemeCard;

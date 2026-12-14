'use client';

import React from 'react';
import Link from 'next/link';
import { tableActionKind, type TableActionKind } from './actionKinds';

/** Canonical compact table action. All geometry and semantic colors live in
 * 37-table-actions.css; this component owns accessible labels and activation. */
export default function TableAction({ label, icon, href, onClick, kind, disabled = false }: {
  label: string;
  icon: React.ReactNode;
  href?: string;
  onClick?: () => void;
  kind?: TableActionKind;
  disabled?: boolean;
}) {
  const props = {
    className: 'rm-action-btn table-action',
    'data-table-action': kind || tableActionKind(label),
    title: label,
    'aria-label': label,
  };
  const content = <>{icon}<span>{label}</span></>;
  if (href && !disabled) return <Link {...props} href={href} onClick={event => event.stopPropagation()}>{content}</Link>;
  return <button {...props} type="button" disabled={disabled || (!onClick && !href)} onClick={event => { event.stopPropagation(); onClick?.(); }}>{content}</button>;
}

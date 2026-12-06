'use client';

import React from 'react';
import { ConfirmDialog } from './Dialogs';

export interface ConfirmOptions {
  title: string;
  /** السطر الرئيسي داخل النافذة — الافتراضي: نفس العنوان */
  message?: React.ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  tone?: 'default' | 'danger' | 'warning';
}

interface ConfirmState {
  options: ConfirmOptions;
  resolve: (value: boolean) => void;
}

/**
 * useConfirm — بديل window.confirm المركزي.
 *
 *   const { confirm, confirmDialog } = useConfirm();
 *   ...
 *   if (await confirm({ title: 'حذف الصنف', message: 'هيختفي خلاص', tone: 'danger' })) { ... }
 *   ...
 *   {confirmDialog}
 */
export function useConfirm() {
  const [state, setState] = React.useState<ConfirmState | null>(null);

  const confirm = React.useCallback(
    (options: ConfirmOptions) =>
      new Promise<boolean>((resolve) => {
        setState({ options, resolve });
      }),
    [],
  );

  const close = React.useCallback((accepted: boolean) => {
    setState((current) => {
      current?.resolve(accepted);
      return null;
    });
  }, []);

  const confirmDialog = state ? (
    <ConfirmDialog
      isOpen
      onClose={() => close(false)}
      onConfirm={() => close(true)}
      title={state.options.title}
      headline={state.options.message ?? state.options.title}
      confirmLabel={state.options.confirmLabel}
      cancelLabel={state.options.cancelLabel}
      tone={state.options.tone}
    />
  ) : null;

  return { confirm, confirmDialog };
}

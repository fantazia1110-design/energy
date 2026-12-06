'use client';

/** Canonical overlay primitives. Implementations live in ./overlay/* (verbatim
 *  originals); legacy `@/components/ui` paths are compatibility facades. */
export { default as Modal } from './overlay/Modal';
export { ConfirmDialog, ResultDialog, Drawer } from './overlay/Dialogs';
export { useConfirm } from './overlay/useConfirm';
export type { ConfirmOptions } from './overlay/useConfirm';
export { default as DeleteConfirm } from './overlay/DeleteConfirm';

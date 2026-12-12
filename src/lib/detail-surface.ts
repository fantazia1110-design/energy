import type React from 'react';

/** Make a card/row open details without stealing clicks from its own controls. */
export function detailSurface(open: () => void) {
  return {
    tabIndex: 0,
    'data-detail-surface': 'true',
    onClick: (event: React.MouseEvent<HTMLElement>) => {
      if ((event.target as HTMLElement).closest('a,button,input,select,textarea,[role="button"],[role="checkbox"]')) return;
      if (window.getSelection()?.toString()) return;
      open();
    },
    onKeyDown: (event: React.KeyboardEvent<HTMLElement>) => {
      if (event.target !== event.currentTarget || !['Enter', ' '].includes(event.key)) return;
      event.preventDefault();
      open();
    },
  };
}

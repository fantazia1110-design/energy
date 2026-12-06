'use client';

import { Menu, X } from 'lucide-react';
import React from 'react';
import { Button } from '@/design/primitives/Button';

export interface MobileSidebarToggleProps {
  isOpen: boolean;
  onToggle: () => void;
  onClose: () => void;
  className?: string;
  labels?: { open: string; close: string };
}

/** زر فتح القائمة + الخلفية المعتمة — كان مكررًا في Sidebar وSectionSidebar. */
export function MobileSidebarToggle({
  isOpen,
  onToggle,
  onClose,
  className = 'sidebar-toggle',
  labels = { open: 'فتح القائمة', close: 'إغلاق القائمة' },
}: MobileSidebarToggleProps) {
  return (
    <>
      <Button
        bare
        className={className}
        onClick={onToggle}
        ariaLabel={isOpen ? labels.close : labels.open}
        ariaExpanded={isOpen}
      >
        {isOpen ? <X size={24} /> : <Menu size={24} />}
      </Button>
      {isOpen && <div className="sidebar-overlay" onClick={onClose} />}
    </>
  );
}

'use client';

import * as React from 'react';
import { Plus, type LucideIcon } from 'lucide-react';
import { cn } from '../../thu_vien/utils/cn';

export interface NutFABProps {
  onClick: () => void;
  nhan?: string;
  icon?: LucideIcon;
  className?: string;
}

/**
 * Nút hành động nổi (Floating Action Button) chuẩn Mobile:
 * - Kích thước 52x52px, đặt tại vùng ngón tay cái góc dưới phải, nằm trên Bottom Bar.
 * - Chỉ hiển thị trên mobile (< 640px).
 */
export function NutFAB({
  onClick,
  nhan = 'Tạo mới',
  icon: Icon = Plus,
  className
}: NutFABProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={nhan}
      title={nhan}
      className={cn(
        'sm:hidden fixed right-4 bottom-[calc(84px+env(safe-area-inset-bottom,0px))] z-40',
        'size-[52px] rounded-2xl bg-[#107555] hover:bg-[#0d6146] text-white',
        'shadow-[0_8px_24px_rgba(16,117,85,0.32)] flex items-center justify-center',
        'active:scale-95 transition-transform duration-150 cursor-pointer',
        className
      )}
    >
      <Icon className="size-6" strokeWidth={2.4} />
    </button>
  );
}

export default NutFAB;

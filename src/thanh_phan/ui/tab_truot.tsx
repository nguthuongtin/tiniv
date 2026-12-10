'use client';

import * as React from 'react';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '../../thu_vien/utils/cn';

export interface MucTabTruot<T extends string = string> {
  khoa: T;
  nhan: string;
  so_luong?: number;
  icon?: React.ComponentType<{ className?: string }>;
}

export interface ThanhTabTruotProps<T extends string = string> {
  muc: MucTabTruot<T>[];
  gia_tri: T;
  khi_doi: (khoa: T) => void;
  kieu?: 'underline' | 'pill';
  className?: string;
}

/**
 * Thanh chuyển tab hiện đại có con trượt (sliding indicator) mượt mà.
 * - `underline`: thanh gạch chân trượt theo tab đang chọn (phù hợp tab chế độ xem chính).
 * - `pill`: viên thuốc trắng trượt mượt trên nền xám nhạt (phù hợp 2–3 lựa chọn nhanh).
 */
export function ThanhTabTruot<T extends string = string>({
  muc,
  gia_tri,
  khi_doi,
  kieu = 'underline',
  className
}: ThanhTabTruotProps<T>) {
  const khungRef = useRef<HTMLDivElement | null>(null);
  const nutRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const [viTri, setViTri] = useState<{ left: number; width: number; sanSang: boolean }>({
    left: 0,
    width: 0,
    sanSang: false
  });

  const capNhatViTri = React.useCallback(() => {
    const nut = nutRefs.current[gia_tri];
    if (!nut) return;
    setViTri({
      left: nut.offsetLeft,
      width: nut.offsetWidth,
      sanSang: true
    });
  }, [gia_tri]);

  useLayoutEffect(() => {
    capNhatViTri();
  }, [capNhatViTri, muc]);

  useEffect(() => {
    const nut = nutRefs.current[gia_tri];
    if (nut && kieu === 'underline') {
      nut.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
    }
  }, [gia_tri, kieu]);

  useEffect(() => {
    const el = khungRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => capNhatViTri());
    ro.observe(el);
    return () => ro.disconnect();
  }, [capNhatViTri]);

  if (kieu === 'pill') {
    return (
      <div
        ref={khungRef}
        role="tablist"
        className={cn(
          'relative inline-flex items-center p-1 rounded-full bg-slate-200/75 select-none',
          className
        )}
      >
        {viTri.sanSang && (
          <span
            aria-hidden="true"
            className="absolute top-1 bottom-1 left-0 rounded-full bg-white shadow-xs transition-all duration-200 ease-out pointer-events-none"
            style={{
              transform: `translateX(${viTri.left}px)`,
              width: `${viTri.width}px`
            }}
          />
        )}
        {muc.map((m) => {
          const active = m.khoa === gia_tri;
          const Icon = m.icon;
          return (
            <button
              key={m.khoa}
              ref={(el) => {
                nutRefs.current[m.khoa] = el;
              }}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => khi_doi(m.khoa)}
              className={cn(
                'relative z-10 flex-1 min-h-10 px-3.5 py-1.5 rounded-full text-xs font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap transition-colors duration-200 cursor-pointer',
                active ? 'text-slate-900' : 'text-slate-600 hover:text-slate-900'
              )}
            >
              {Icon && <Icon className={cn('size-3.5 shrink-0', active ? 'text-[#107555]' : 'text-slate-500')} />}
              <span>{m.nhan}</span>
              {m.so_luong !== undefined && (
                <span
                  className={cn(
                    'tabular-nums text-xs font-bold',
                    active ? 'text-[#107555]' : 'text-slate-500'
                  )}
                >
                  ({m.so_luong})
                </span>
              )}
            </button>
          );
        })}
      </div>
    );
  }

  return (
    <div
      ref={khungRef}
      role="tablist"
      className={cn(
        'relative flex items-center gap-1 overflow-x-auto no-scrollbar border-b border-slate-200/80 select-none',
        className
      )}
    >
      {muc.map((m) => {
        const active = m.khoa === gia_tri;
        const Icon = m.icon;
        return (
          <button
            key={m.khoa}
            ref={(el) => {
              nutRefs.current[m.khoa] = el;
            }}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => khi_doi(m.khoa)}
            className={cn(
              'relative min-h-11 px-3.5 py-2.5 text-[13px] font-bold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer',
              active ? 'text-[#107555]' : 'text-slate-500 hover:text-slate-800'
            )}
          >
            {Icon && <Icon className={cn('size-4 shrink-0', active ? 'text-[#107555]' : 'text-slate-400')} />}
            <span>{m.nhan}</span>
            {m.so_luong !== undefined && (
              <span className="tabular-nums text-xs font-semibold opacity-80">({m.so_luong})</span>
            )}
          </button>
        );
      })}
      {viTri.sanSang && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-[2.5px] rounded-full bg-[#107555] transition-all duration-200 ease-out pointer-events-none"
          style={{
            transform: `translateX(${viTri.left}px)`,
            width: `${viTri.width}px`
          }}
        />
      )}
    </div>
  );
}

export default ThanhTabTruot;

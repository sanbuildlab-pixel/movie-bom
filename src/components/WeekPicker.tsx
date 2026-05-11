'use client';

import { useState, useEffect, useRef } from 'react';
import { WeekOption } from '@/lib/format';

interface Props {
  selectedDt: string;
  options: WeekOption[];
  onChange: (targetDt: string) => void;
}

export default function WeekPicker({ selectedDt, options, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  const selected = options.find((o) => o.targetDt === selectedDt) ?? options[0];

  useEffect(() => {
    if (!open) return;
    const handler = (e: MouseEvent) => {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const handler = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      {/* 트리거 버튼 */}
      <button
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-1.5 group"
        aria-expanded={open}
        aria-haspopup="listbox"
      >
        {/* 달력 아이콘 */}
        <svg
          className="w-3.5 h-3.5 text-gray-400 group-hover:text-[#3182F6] transition-colors shrink-0"
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2}
            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z" />
        </svg>
        <span className="text-xs text-gray-500 group-hover:text-gray-800 transition-colors">
          {selected?.label} 기준
        </span>
        <svg
          className={`w-3 h-3 text-gray-400 group-hover:text-gray-600 transition-all ${open ? 'rotate-180' : ''}`}
          fill="none" viewBox="0 0 24 24" stroke="currentColor"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 9l-7 7-7-7" />
        </svg>
      </button>

      {/* 드롭다운 */}
      {open && (
        <div
          role="listbox"
          className="absolute left-0 top-full mt-2 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-30 w-[260px]"
        >
          {options.map((option) => {
            const isSelected = option.targetDt === selectedDt;
            return (
              <button
                key={option.targetDt}
                role="option"
                aria-selected={isSelected}
                onClick={() => { onChange(option.targetDt); setOpen(false); }}
                className={`w-full flex items-center justify-between px-4 py-3 text-left transition-colors
                  ${isSelected
                    ? 'bg-blue-50 hover:bg-blue-50'
                    : 'hover:bg-gray-50'
                  }`}
              >
                <span className={`text-sm font-medium ${isSelected ? 'text-[#3182F6]' : 'text-gray-700'}`}>
                  {option.label}
                </span>
                <div className="flex items-center gap-2 shrink-0 ml-3">
                  <span className={`text-xs ${isSelected ? 'text-[#3182F6] font-semibold' : 'text-gray-400'}`}>
                    {option.sublabel}
                  </span>
                  {isSelected && (
                    <svg className="w-3.5 h-3.5 text-[#3182F6]" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M5 13l4 4L19 7" />
                    </svg>
                  )}
                </div>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

import React, { useState, useRef, useEffect, useMemo } from 'react';
import { ChevronDown, Check, Search } from 'lucide-react';

export interface ThemeSelectOption {
  value: string;
  label: string;
}

interface ThemeSelectProps {
  id?: string;
  ariaLabel?: string;
  value: string;
  options: ThemeSelectOption[];
  placeholder?: string;
  onChange: (value: string) => void;
  onBlur?: () => void;
  icon?: React.ReactNode;
  searchable?: boolean;
  searchPlaceholder?: string;
  compact?: boolean;
  hasError?: boolean;
  className?: string;
}

/**
 * Kodomamo warm-cream custom dropdown select with themed rounded scrollbar.
 * Replaces harsh native OS <select> menus for consistent visual harmony.
 */
export function ThemeSelect({
  id,
  ariaLabel,
  value,
  options,
  placeholder = 'เลือกตัวเลือก...',
  onChange,
  onBlur,
  icon,
  searchable = false,
  searchPlaceholder = 'พิมพ์ค้นหา...',
  compact = false,
  hasError = false,
  className = '',
}: ThemeSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  const selectedOption = options.find((o) => o.value === value);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return options;
    return options.filter((o) => o.label.toLowerCase().includes(q));
  }, [options, query]);

  useEffect(() => {
    if (!open) {
      setQuery('');
      return;
    }
    if (searchable) {
      window.setTimeout(() => searchInputRef.current?.focus(), 40);
    }

    const handleClickOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
        onBlur?.();
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
        onBlur?.();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [open, searchable, onBlur]);

  return (
    <div ref={containerRef} className={`relative ${className}`}>
      <button
        id={id}
        type="button"
        role="combobox"
        aria-expanded={open}
        aria-haspopup="listbox"
        aria-label={ariaLabel}
        aria-invalid={hasError}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full flex items-center justify-between gap-2 text-left transition-all cursor-pointer select-none ${
          compact
            ? `px-2.5 py-1.5 rounded-xl bg-white border-2 text-xs font-extrabold text-k-ink ${
                open ? 'border-k-blue shadow-xs' : 'border-k-border hover:border-k-ink/35'
              }`
            : `py-2.5 ${icon ? 'pl-10' : 'pl-3.5'} pr-3.5 rounded-2xl border-2 text-xs font-semibold ${
                hasError
                  ? 'bg-k-surface border-k-coral text-k-ink'
                  : open
                    ? 'bg-white border-k-blue text-k-ink shadow-xs'
                    : 'bg-k-surface border-transparent hover:border-k-border hover:bg-white text-k-ink'
              }`
        }`}
      >
        {icon && !compact && (
          <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-k-muted pointer-events-none">
            {icon}
          </span>
        )}
        <span className={`truncate ${selectedOption ? 'text-k-ink' : 'text-k-muted font-medium'}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown
          className={`w-4 h-4 text-k-muted shrink-0 transition-transform duration-200 ${
            open ? 'rotate-180 text-k-blue' : ''
          }`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          className={`absolute left-0 right-0 z-50 mt-1.5 bg-white rounded-2xl border-2 border-k-border shadow-card-lift overflow-hidden ${
            compact ? 'min-w-[132px]' : ''
          }`}
        >
          {searchable && (
            <div className="p-2 border-b border-k-border bg-k-cream/65">
              <div className="relative">
                <Search className="w-3.5 h-3.5 text-k-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  ref={searchInputRef}
                  type="text"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder={searchPlaceholder}
                  className="w-full pl-8 pr-3 py-1.5 rounded-xl bg-white border border-k-border text-xs font-medium text-k-ink placeholder:text-k-muted focus:outline-none focus:border-k-blue"
                />
              </div>
            </div>
          )}

          <div className="max-h-56 overflow-y-auto theme-scrollbar p-1.5 space-y-0.5">
            {filteredOptions.length === 0 ? (
              <div className="px-3 py-4 text-center text-xs text-k-muted font-medium">
                ไม่พบตัวเลือกที่ค้นหา
              </div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isSelected}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                    className={`w-full px-3 py-2 rounded-xl text-left text-xs transition-colors flex items-center justify-between gap-2 ${
                      isSelected
                        ? 'bg-k-blue-soft text-k-blue-deep font-extrabold'
                        : 'text-k-ink hover:bg-k-cream font-semibold'
                    }`}
                  >
                    <span className="leading-snug">{opt.label}</span>
                    {isSelected && <Check className="w-3.5 h-3.5 text-k-blue shrink-0" />}
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

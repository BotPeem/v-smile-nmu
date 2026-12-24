import { useState, useEffect, useMemo } from 'react';
import { createPortal } from 'react-dom';
import { CalendarDays, ChevronLeft, ChevronRight, X, CalendarOff } from 'lucide-react';
import { ThemeSelect, ThemeSelectOption } from './ThemeSelect';
import {
  CLINIC_SERVICE_DAYS_LABEL,
  CLINIC_SERVICE_HOURS_LABEL,
  isServiceDayDate,
} from '../data/affiliations';
import { AppLang, useLanguage } from '../contexts/LanguageContext';

export interface ServiceDayOption {
  value: string;
  dayShort: string;
  dateNum: string;
  monthShort: string;
  isoKey: string;
}

export const THAI_DAYS_SHORT = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
export const EN_DAYS_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const THAI_MONTHS_SHORT = [
  'ม.ค.', 'ก.พ.', 'มี.ค.', 'เม.ย.', 'พ.ค.', 'มิ.ย.',
  'ก.ค.', 'ส.ค.', 'ก.ย.', 'ต.ค.', 'พ.ย.', 'ธ.ค.',
];
export const THAI_MONTHS_FULL = [
  'มกราคม', 'กุมภาพันธ์', 'มีนาคม', 'เมษายน', 'พฤษภาคม', 'มิถุนายน',
  'กรกฎาคม', 'สิงหาคม', 'กันยายน', 'ตุลาคม', 'พฤศจิกายน', 'ธันวาคม',
];
export const EN_MONTHS_SHORT = [
  'Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun',
  'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec',
];
export const EN_MONTHS_FULL = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

export function toIsoKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

/**
 * Formats YYYY-MM-DD strictly as DD/MM/YYYY (Thai Buddhist Era พ.ศ. in Thai, CE in English).
 */
export function formatIsoToDmy(isoDate: string, lang: AppLang = 'th'): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dd = String(d).padStart(2, '0');
  const mm = String(m).padStart(2, '0');
  const displayYear = lang === 'en' ? y : y + 543;
  return `${dd}/${mm}/${displayYear}`;
}

export function formatIsoToShortLabel(isoDate: string, lang: AppLang = 'th'): string {
  const [y, m, d] = isoDate.split('-').map(Number);
  if (!y || !m || !d) return isoDate;
  const dateObj = new Date(y, m - 1, d);
  const nowYear = new Date().getFullYear();
  if (lang === 'en') {
    const dayShort = EN_DAYS_SHORT[dateObj.getDay()];
    const monthShort = EN_MONTHS_SHORT[dateObj.getMonth()];
    return y === nowYear ? `${dayShort} ${d} ${monthShort}` : `${dayShort} ${d} ${monthShort} ${y}`;
  }
  const dayShort = THAI_DAYS_SHORT[dateObj.getDay()];
  const monthShort = THAI_MONTHS_SHORT[dateObj.getMonth()];
  const beShort = String((y + 543) % 100);
  return y === nowYear
    ? `${dayShort} ${d} ${monthShort}`
    : `${dayShort} ${d} ${monthShort} ${beShort}`;
}

export function formatThaiDateOption(d: Date): ServiceDayOption {
  const nowYear = new Date().getFullYear();
  const dayShort = THAI_DAYS_SHORT[d.getDay()];
  const dateNum = String(d.getDate());
  const monthShort = THAI_MONTHS_SHORT[d.getMonth()];
  const beShort = String((d.getFullYear() + 543) % 100);
  const value =
    d.getFullYear() === nowYear
      ? `${dayShort} ${dateNum} ${monthShort}`
      : `${dayShort} ${dateNum} ${monthShort} ${beShort}`;
  return {
    value,
    dayShort,
    dateNum,
    monthShort,
    isoKey: toIsoKey(d),
  };
}

export interface ThaiCalendarModalProps {
  isOpen: boolean;
  selectedIso: string | null;
  onSelectDate: (date: Date, isoKey: string) => void;
  onClose: () => void;
  onlyServiceDays?: boolean;
  allowPastDates?: boolean;
  allowToday?: boolean;
  closedDatesMap?: Record<string, string>;
  disableClosedDates?: boolean;
  title?: string;
  subtitle?: string;
}

export function ThaiCalendarModal({
  isOpen,
  selectedIso,
  onSelectDate,
  onClose,
  onlyServiceDays = true,
  allowPastDates = false,
  allowToday = false,
  closedDatesMap = {},
  disableClosedDates = true,
  title,
  subtitle,
}: ThaiCalendarModalProps) {
  const { lang, isEn } = useLanguage();

  const minSelectableDate = useMemo(() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    if (!allowToday) {
      d.setDate(d.getDate() + 1);
    }
    return d;
  }, [allowToday]);

  const currentCeYear = new Date().getFullYear();
  const yearOptions = useMemo(
    () =>
      allowPastDates
        ? [currentCeYear - 1, currentCeYear, currentCeYear + 1, currentCeYear + 2]
        : [currentCeYear, currentCeYear + 1, currentCeYear + 2],
    [currentCeYear, allowPastDates]
  );

  const monthNames = isEn ? EN_MONTHS_FULL : THAI_MONTHS_FULL;
  const dayNames = isEn ? EN_DAYS_SHORT : THAI_DAYS_SHORT;

  const monthSelectOptions: ThemeSelectOption[] = useMemo(
    () => monthNames.map((mName, idx) => ({ value: String(idx), label: mName })),
    [monthNames]
  );

  const yearSelectOptions: ThemeSelectOption[] = useMemo(
    () =>
      yearOptions.map((ceY) => ({
        value: String(ceY),
        label: isEn ? `${ceY}` : `พ.ศ. ${ceY + 543}`,
      })),
    [yearOptions, isEn]
  );

  const [viewYear, setViewYear] = useState(minSelectableDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(minSelectableDate.getMonth());
  const [hoveredClosedReason, setHoveredClosedReason] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setHoveredClosedReason(null);
    if (selectedIso) {
      const [y, m] = selectedIso.split('-').map(Number);
      if (y && m) {
        setViewYear(y);
        setViewMonth(m - 1);
      }
    }
  }, [isOpen, selectedIso]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells: (Date | null)[] = [];
  for (let i = 0; i < firstDayOfMonth; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push(new Date(viewYear, viewMonth, day));
  }

  const minYear = yearOptions[0];
  const maxYear = yearOptions[yearOptions.length - 1];
  const canGoPrev =
    allowPastDates
      ? viewYear > minYear || (viewYear === minYear && viewMonth > 0)
      : viewYear > minYear || (viewYear === minYear && viewMonth > minSelectableDate.getMonth());
  const canGoNext = viewYear < maxYear || (viewYear === maxYear && viewMonth < 11);

  const handlePrevMonth = () => {
    if (!canGoPrev) return;
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    if (!canGoNext) return;
    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const todayIso = toIsoKey(new Date());

  // Closed dates inside current visible month for helpful mini-legend
  const closedInMonth = Object.entries(closedDatesMap)
    .filter(([iso]) => {
      const [y, m] = iso.split('-').map(Number);
      return y === viewYear && m === viewMonth + 1;
    })
    .sort(([a], [b]) => a.localeCompare(b));

  const modalTitle =
    title || (isEn ? 'Select Date (DD/MM/YYYY)' : 'กำหนดวันที่ (วัน/เดือน/ปี พ.ศ.)');
  const modalSubtitle =
    subtitle ||
    (onlyServiceDays
      ? isEn
        ? 'Available Monday / Tuesday / Wednesday only'
        : 'เลือกได้เฉพาะวันจันทร์ / อังคาร / พุธ (พ.ศ.)'
      : isEn
        ? 'Select any calendar date'
        : 'เลือกวันที่จากปฏิทิน พ.ศ.');

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="thai-calendar-title"
      className="fixed inset-0 z-[90] m-0 bg-k-ink/60 backdrop-blur-md flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-squircle-lg max-w-sm w-full p-5 sm:p-6 shadow-2xl border-2 border-k-border space-y-4 animate-fadeIn"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="w-9 h-9 rounded-xl bg-k-blue-soft text-k-blue-deep flex items-center justify-center shrink-0">
              <CalendarDays className="w-4 h-4" />
            </span>
            <div>
              <h3 id="thai-calendar-title" className="text-sm font-extrabold text-k-ink">
                {modalTitle}
              </h3>
              <p className="text-[11px] text-k-muted font-medium">{modalSubtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={isEn ? 'Close calendar' : 'ปิดปฏิทิน'}
            className="w-8 h-8 rounded-full bg-k-surface hover:bg-[#E9DFC9] flex items-center justify-center text-k-ink transition-colors shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Month & Year Controls */}
        <div className="flex items-center justify-between gap-1.5 bg-k-cream p-2 rounded-2xl border border-k-border">
          <button
            type="button"
            onClick={handlePrevMonth}
            disabled={!canGoPrev}
            aria-label={isEn ? 'Previous month' : 'เดือนก่อนหน้า'}
            className="w-8 h-8 rounded-xl bg-white border border-k-border flex items-center justify-center text-k-ink hover:border-k-ink/40 disabled:opacity-35 disabled:pointer-events-none transition-all shrink-0"
          >
            <ChevronLeft className="w-4 h-4" />
          </button>

          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            <ThemeSelect
              ariaLabel={isEn ? 'Select month' : 'เลือกเดือน'}
              compact
              value={String(viewMonth)}
              options={monthSelectOptions}
              onChange={(v) => setViewMonth(Number(v))}
              className="flex-1 min-w-0"
            />
            <ThemeSelect
              ariaLabel={isEn ? 'Select year' : 'เลือกปี พ.ศ.'}
              compact
              value={String(viewYear)}
              options={yearSelectOptions}
              onChange={(v) => setViewYear(Number(v))}
              className="w-[108px] shrink-0"
            />
          </div>

          <button
            type="button"
            onClick={handleNextMonth}
            disabled={!canGoNext}
            aria-label={isEn ? 'Next month' : 'เดือนถัดไป'}
            className="w-8 h-8 rounded-xl bg-white border border-k-border flex items-center justify-center text-k-ink hover:border-k-ink/40 disabled:opacity-35 disabled:pointer-events-none transition-all shrink-0"
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>

        {/* Weekday Headers */}
        <div className="grid grid-cols-7 gap-1 text-center">
          {dayNames.map((dLabel, idx) => {
            const isOpenDay = idx === 1 || idx === 2 || idx === 3;
            return (
              <span
                key={dLabel}
                className={`text-[11px] font-extrabold py-1 rounded-lg ${
                  !onlyServiceDays || isOpenDay
                    ? 'text-k-mint-deep bg-k-mint-soft/75'
                    : 'text-k-muted/55'
                }`}
              >
                {dLabel}
              </span>
            );
          })}
        </div>

        {/* Calendar Cells */}
        <div className="grid grid-cols-7 gap-1">
          {cells.map((cellDate, idx) => {
            if (!cellDate) {
              return <div key={`empty-${idx}`} className="h-9" />;
            }

            const iso = toIsoKey(cellDate);
            const isOpenServiceDay = isServiceDayDate(cellDate);
            const isBeforeMin = !allowPastDates && cellDate.getTime() < minSelectableDate.getTime();
            const closedReason = closedDatesMap[iso];
            const isClosedHoliday = Boolean(closedReason);
            const isDisabled =
              (onlyServiceDays && !isOpenServiceDay) ||
              isBeforeMin ||
              (disableClosedDates && isClosedHoliday);
            const isSelected = selectedIso === iso;
            const isToday = iso === todayIso;

            return (
              <button
                key={iso}
                type="button"
                disabled={isDisabled}
                title={
                  isClosedHoliday
                    ? `${isEn ? 'Closed' : 'ปิดให้บริการ'}: ${closedReason}`
                    : `${formatIsoToDmy(iso, lang)}`
                }
                onMouseEnter={() => {
                  if (isClosedHoliday) {
                    setHoveredClosedReason(`${formatIsoToDmy(iso, lang)} — ${closedReason}`);
                  }
                }}
                onMouseLeave={() => setHoveredClosedReason(null)}
                onClick={() => {
                  onSelectDate(cellDate, iso);
                  onClose();
                }}
                aria-label={`${cellDate.getDate()} ${monthNames[cellDate.getMonth()]} ${isEn ? cellDate.getFullYear() : cellDate.getFullYear() + 543}${isClosedHoliday ? ` (${closedReason})` : ''}`}
                className={`relative h-9 rounded-xl text-xs font-bold flex items-center justify-center transition-all ${
                  isSelected
                    ? 'bg-k-ink text-white shadow-sm font-extrabold'
                    : isClosedHoliday
                      ? disableClosedDates
                        ? 'bg-k-coral-soft/80 text-k-coral-deep/75 line-through cursor-not-allowed border border-k-coral/35'
                        : 'bg-k-coral-soft text-k-coral-deep border border-k-coral/50 hover:bg-k-coral hover:text-white active:scale-95'
                      : isDisabled
                        ? 'text-gray-300 cursor-not-allowed'
                        : isToday
                          ? 'bg-k-blue-soft text-k-blue-deep ring-1 ring-k-blue'
                          : 'text-k-ink bg-k-cream/65 hover:bg-k-mint-soft hover:text-k-mint-deep active:scale-95'
                }`}
              >
                <span>{cellDate.getDate()}</span>
                {isClosedHoliday && !isSelected && (
                  <span className="absolute bottom-1 w-1 h-1 rounded-full bg-k-coral" />
                )}
              </button>
            );
          })}
        </div>

        {/* Closed-Holiday Alert Strip if this month has holidays */}
        {(hoveredClosedReason || closedInMonth.length > 0) && (
          <div className="p-2.5 rounded-xl bg-k-coral-soft/75 border border-k-coral/35 text-[11px] text-k-coral-deep space-y-1">
            <div className="font-extrabold flex items-center gap-1.5">
              <CalendarOff className="w-3.5 h-3.5 shrink-0" />
              <span>
                {hoveredClosedReason ||
                  (isEn ? 'Closed holidays in this month:' : 'วันหยุด / ปิดให้บริการในเดือนนี้:')}
              </span>
            </div>
            {!hoveredClosedReason && (
              <ul className="space-y-0.5 pl-5 list-disc font-semibold text-[10px]">
                {closedInMonth.slice(0, 4).map(([iso, reason]) => (
                  <li key={iso}>
                    {formatIsoToDmy(iso, lang)} — {reason}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}

        {/* Footnote */}
        <p className="text-[11px] text-k-muted text-center pt-2 border-t border-k-border leading-relaxed">
          {isEn ? (
            <>
              Suphorn Center operates <strong>Mon / Tue / Wed</strong> only
              <br />
              09:00–12:00 &amp; 13:00–15:00 (excluding public holidays)
            </>
          ) : (
            <>
              ศูนย์ศุภรเปิดให้บริการเฉพาะวัน<strong>{CLINIC_SERVICE_DAYS_LABEL}</strong>
              <br />
              เวลา {CLINIC_SERVICE_HOURS_LABEL} (เว้นวันหยุดนักขัตฤกษ์)
            </>
          )}
        </p>
      </div>
    </div>,
    document.body
  );
}

interface ThaiDateInputButtonProps {
  valueIso: string;
  onChangeIso: (iso: string) => void;
  onlyServiceDays?: boolean;
  allowPastDates?: boolean;
  allowToday?: boolean;
  closedDatesMap?: Record<string, string>;
  disableClosedDates?: boolean;
  title?: string;
  subtitle?: string;
  placeholder?: string;
  className?: string;
  error?: boolean;
}

/**
 * Replaces native `<input type="date">` across the entire web app with a warm-cream
 * unified Thai B.E. DD/MM/YYYY date button + modal calendar.
 */
export function ThaiDateInputButton({
  valueIso,
  onChangeIso,
  onlyServiceDays = false,
  allowPastDates = false,
  allowToday = true,
  closedDatesMap = {},
  disableClosedDates = false,
  title,
  subtitle,
  placeholder,
  className = '',
  error = false,
}: ThaiDateInputButtonProps) {
  const { lang, isEn } = useLanguage();
  const [open, setOpen] = useState(false);

  const dmyText = valueIso ? formatIsoToDmy(valueIso, lang) : '';
  const shortText = valueIso ? formatIsoToShortLabel(valueIso, lang) : '';
  const closedReason = valueIso ? closedDatesMap[valueIso] : undefined;

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`w-full inline-flex items-center justify-between gap-2.5 px-3.5 py-2.5 rounded-2xl border-2 bg-k-surface hover:bg-white transition-all text-left active:scale-[0.99] ${
          error
            ? 'border-k-coral bg-k-coral-soft/30'
            : closedReason
              ? 'border-k-coral/60 bg-k-coral-soft/25'
              : 'border-k-border hover:border-k-blue/60'
        } ${className}`}
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="w-8 h-8 rounded-xl bg-white border border-k-border text-k-blue flex items-center justify-center shrink-0">
            <CalendarDays className="w-4 h-4" />
          </span>
          <div className="min-w-0">
            <span className="block text-xs sm:text-sm font-extrabold text-k-ink tabular-nums truncate">
              {dmyText || placeholder || (isEn ? 'Choose date (DD/MM/YYYY)' : 'เลือกวัน/เดือน/ปี (พ.ศ.)')}
            </span>
            {shortText && (
              <span className="block text-[10px] font-bold text-k-slate truncate">
                {shortText}
                {closedReason ? ` • ปิด (${closedReason})` : ''}
              </span>
            )}
          </div>
        </div>
        <span className="text-[11px] font-extrabold text-k-blue-deep bg-k-blue-soft px-2.5 py-1 rounded-full shrink-0">
          {isEn ? 'Change' : 'เลือกวัน'}
        </span>
      </button>

      <ThaiCalendarModal
        isOpen={open}
        selectedIso={valueIso || null}
        onSelectDate={(_date, iso) => onChangeIso(iso)}
        onClose={() => setOpen(false)}
        onlyServiceDays={onlyServiceDays}
        allowPastDates={allowPastDates}
        allowToday={allowToday}
        closedDatesMap={closedDatesMap}
        disableClosedDates={disableClosedDates}
        title={title}
        subtitle={subtitle}
      />
    </>
  );
}

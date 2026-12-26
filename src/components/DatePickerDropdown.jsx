import { useEffect, useRef, useState } from 'react';
import { Calendar as CalendarIcon, ChevronLeft, ChevronRight } from 'lucide-react';
import { TRANSLATIONS } from '../constants/translations';
import { MONTHS_EN, MONTHS_TH } from '../constants/dateTime';

// ==================== REUSABLE CALENDAR ICON DROPDOWN PICKER ====================
export default function DatePickerDropdown({ value, onChange, placeholder, lang = 'en' }) {
  const [open, setOpen] = useState(false);
  const [viewYear, setViewYear] = useState(() => new Date().getFullYear());
  const [viewMonth, setViewMonth] = useState(() => new Date().getMonth());
  const containerRef = useRef(null);
  const t = TRANSLATIONS[lang] || TRANSLATIONS.en;

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const firstDay = new Date(viewYear, viewMonth, 1).getDay();
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstDay; i++) cells.push(null);
  for (let d = 1; d <= daysInMonth; d++) cells.push(d);

  const handleSelectDay = (day) => {
    const dd = String(day).padStart(2, '0');
    const mm = String(viewMonth + 1).padStart(2, '0');
    onChange(`${dd}/${mm}/${viewYear}`);
    setOpen(false);
  };

  const monthLabel =
    lang === 'th'
      ? `${MONTHS_TH[viewMonth]} ${viewYear + 543}`
      : `${MONTHS_EN[viewMonth]} ${viewYear}`;

  const todayObj = new Date();
  const todayDD = String(todayObj.getDate()).padStart(2, '0');
  const todayMM = String(todayObj.getMonth() + 1).padStart(2, '0');
  const todayYYYY = todayObj.getFullYear();
  const todayStr = `${todayDD}/${todayMM}/${todayYYYY}`;

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="min-h-11 w-full flex items-center justify-between gap-2 text-xs border border-gray-200 hover:border-[#4B89F3] rounded-lg px-3 py-2 bg-white text-left transition cursor-pointer"
      >
        <span className={value ? 'text-gray-800 font-medium' : 'text-gray-400'}>
          {value || placeholder || t.selectDate}
        </span>
        <CalendarIcon className="w-4 h-4 text-[#4B89F3] shrink-0" />
      </button>

      {open && (
        <div className="absolute left-0 mt-1.5 w-64 bg-white rounded-xl border border-gray-200 shadow-xl p-3 z-50">
          <div className="flex items-center justify-between mb-2">
            <button
              type="button"
              onClick={() => {
                if (viewMonth === 0) {
                  setViewMonth(11);
                  setViewYear(viewYear - 1);
                } else {
                  setViewMonth(viewMonth - 1);
                }
              }}
              className="p-1 rounded hover:bg-gray-100"
            >
              <ChevronLeft className="w-4 h-4 text-gray-600" />
            </button>
            <span className="text-xs font-bold text-gray-800">{monthLabel}</span>
            <button
              type="button"
              onClick={() => {
                if (viewMonth === 11) {
                  setViewMonth(0);
                  setViewYear(viewYear + 1);
                } else {
                  setViewMonth(viewMonth + 1);
                }
              }}
              className="p-1 rounded hover:bg-gray-100"
            >
              <ChevronRight className="w-4 h-4 text-gray-600" />
            </button>
          </div>

          <div className="grid grid-cols-7 text-center text-[10px] font-semibold text-gray-400 mb-1">
            {(lang === 'th' ? ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'] : ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']).map((day) => <div key={day}>{day}</div>)}
          </div>

          <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
            {cells.map((day, idx) => {
              if (!day) return <div key={`e-${idx}`} />;
              const formatted = `${String(day).padStart(2, '0')}/${String(viewMonth + 1).padStart(
                2,
                '0'
              )}/${viewYear}`;
              const isSelected = value === formatted;
              const isToday =
                todayObj.getDate() === day &&
                todayObj.getMonth() === viewMonth &&
                todayObj.getFullYear() === viewYear;

              return (
                <button
                  key={day}
                  type="button"
                  onClick={() => handleSelectDay(day)}
                  className={`py-1.5 rounded-lg text-[11px] font-medium transition cursor-pointer relative ${
                    isSelected
                      ? 'bg-[#4B89F3] text-white font-bold shadow-xs'
                      : isToday
                      ? 'bg-blue-100 text-[#1D63ED] font-bold border-2 border-[#4B89F3] ring-1 ring-blue-300'
                      : 'hover:bg-blue-50 text-gray-700'
                  }`}
                  title={isToday ? `${t.today} (${formatted})` : formatted}
                >
                  {day}
                  {isToday && !isSelected && (
                    <span className="absolute bottom-0.5 left-1/2 -translate-x-1/2 w-1.5 h-1.5 bg-[#1D63ED] rounded-full" />
                  )}
                </button>
              );
            })}
          </div>

          <div className="mt-2 pt-2 border-t border-gray-100 flex items-center justify-between text-[11px]">
            <button
              type="button"
              onClick={() => {
                onChange(todayStr);
                setOpen(false);
              }}
              className="text-[#4B89F3] font-bold hover:underline flex items-center gap-1"
            >
              <span>{t.today}:</span>
              <span className="underline">{todayStr}</span>
            </button>
            {value && (
              <button
                type="button"
                onClick={() => {
                  onChange('');
                  setOpen(false);
                }}
                className="text-gray-400 hover:text-rose-500"
              >
                {t.clear}
              </button>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

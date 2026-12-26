import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { Clock } from 'lucide-react';
import { TIME_SLOTS } from '../constants/dateTime';
import { TRANSLATIONS } from '../constants/translations';

// ==================== REUSABLE CLOCK ICON TIME DROPDOWN PICKER ====================
export default function TimeRangePickerDropdown({ value, onChange, placeholder, lang = 'en', portal = false }) {
  const [open, setOpen] = useState(false);
  const [startT, setStartT] = useState('10:00');
  const [endT, setEndT] = useState('11:00');
  const [dropdownPosition, setDropdownPosition] = useState(null);
  const containerRef = useRef(null);
  const dropdownRef = useRef(null);
  const t = TRANSLATIONS[lang];

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target) &&
        !dropdownRef.current?.contains(e.target)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (!open || !portal) return undefined;

    const updateDropdownPosition = () => {
      const bounds = containerRef.current?.getBoundingClientRect();
      if (!bounds) return;

      const dropdownHeight = 250;
      const dropdownWidth = 256;
      const gap = 8;
      const hasRoomBelow = bounds.bottom + gap + dropdownHeight <= window.innerHeight - 8;
      setDropdownPosition({
        top: hasRoomBelow
          ? bounds.bottom + gap
          : Math.max(8, bounds.top - dropdownHeight - gap),
        left: Math.max(8, Math.min(bounds.left, window.innerWidth - dropdownWidth - 8)),
      });
    };

    updateDropdownPosition();
    window.addEventListener('resize', updateDropdownPosition);
    window.addEventListener('scroll', updateDropdownPosition, true);
    return () => {
      window.removeEventListener('resize', updateDropdownPosition);
      window.removeEventListener('scroll', updateDropdownPosition, true);
    };
  }, [open, portal]);

  const handleApply = (s = startT, e = endT) => {
    onChange(`${s} - ${e}`);
    setOpen(false);
  };

  const timeDropdown = open ? (
    <div
      ref={dropdownRef}
      className={`${
        portal ? 'fixed z-[60]' : 'absolute left-0 mt-1.5 z-50'
      } w-64 bg-white rounded-xl border border-gray-200 shadow-xl p-3 space-y-2.5`}
      style={
        portal && dropdownPosition
          ? { top: dropdownPosition.top, left: dropdownPosition.left }
          : undefined
      }
    >
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div>
          <div className="text-[10px] font-bold text-gray-500 mb-1">{t.startTime}</div>
          <div className="max-h-36 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-50">
            {TIME_SLOTS.map((slot) => (
              <button
                key={`s-${slot}`}
                type="button"
                onClick={() => setStartT(slot)}
                className={`w-full py-1 px-2 text-left text-[11px] cursor-pointer ${
                  startT === slot
                    ? 'bg-[#4B89F3] text-white font-bold'
                    : 'hover:bg-blue-50 text-gray-700'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>

        <div>
          <div className="text-[10px] font-bold text-gray-500 mb-1">{t.endTime}</div>
          <div className="max-h-36 overflow-y-auto border border-gray-100 rounded-lg divide-y divide-gray-50">
            {TIME_SLOTS.map((slot) => (
              <button
                key={`e-${slot}`}
                type="button"
                onClick={() => setEndT(slot)}
                className={`w-full py-1 px-2 text-left text-[11px] cursor-pointer ${
                  endT === slot
                    ? 'bg-[#4B89F3] text-white font-bold'
                    : 'hover:bg-blue-50 text-gray-700'
                }`}
              >
                {slot}
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center justify-between pt-2 border-t border-gray-100">
        {value ? (
          <button
            type="button"
            onClick={() => {
              onChange('');
              setOpen(false);
            }}
            className="text-[11px] text-gray-400 hover:text-rose-500"
          >
            {t.clear}
          </button>
        ) : (
          <span className="text-[11px] font-semibold text-gray-600">
            {startT} - {endT}
          </span>
        )}
        <button
          type="button"
          onClick={() => handleApply()}
          className="bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-[11px] font-semibold px-3 py-1 rounded-lg cursor-pointer"
        >
          {t.applyTime}
        </button>
      </div>
    </div>
  ) : null;

  return (
    <div ref={containerRef} className="relative w-full">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="min-h-11 w-full flex items-center justify-between gap-2 text-xs border border-gray-200 hover:border-[#4B89F3] rounded-lg px-3 py-2 bg-white text-left transition cursor-pointer"
      >
        <span className={value ? 'text-gray-800 font-medium' : 'text-gray-400'}>
          {value || placeholder || t.selectTime}
        </span>
        <Clock className="w-4 h-4 text-[#4B89F3] shrink-0" />
      </button>

      {portal && timeDropdown && dropdownPosition
        ? createPortal(timeDropdown, document.body)
        : !portal && timeDropdown}
    </div>
  );
}

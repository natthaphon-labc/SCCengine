import {
  Check,
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import { MONTHS_EN, MONTHS_TH } from '../constants/dateTime';
import { HIGHLIGHT_COLORS } from '../constants/highlightColors';
import TimeRangePickerDropdown from '../components/TimeRangePickerDropdown';
import { useApp } from '../context/AppContext';

export default function CalendarView() {
  const {
    calMonth,
    calYear,
    calendarCells,
    currentUser,
    departments,
    formatDateKey,
    handleAddHighlight,
    highlights,
    hlColor,
    hlDepartment,
    hlDetail,
    hlTime,
    hlTitle,
    hlVisType,
    lang,
    railView,
    selectedDateKey,
    setCalMonth,
    setCalYear,
    setHighlights,
    setHlColor,
    setHlDepartment,
    setHlDetail,
    setHlTime,
    setHlTitle,
    setHlVisType,
    setSelectedDateKey,
    t,
    visibleHighlights,
  } = useApp();

  return (
    <>
        {railView === 'calendar' && (
          <main className="order-1 md:order-2 flex-1 p-3 sm:p-6 overflow-y-auto">
            <div className="max-w-5xl mx-auto bg-white rounded-2xl border border-gray-200/90 shadow-2xs overflow-hidden">
              <div className="p-4 sm:p-5 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h1 className="text-lg font-bold text-gray-900">{t.calendarTitle}</h1>
                  <p className="text-xs text-gray-500">{t.calendarDesc}</p>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      if (calMonth === 0) {
                        setCalMonth(11);
                        setCalYear(calYear - 1);
                      } else {
                        setCalMonth(calMonth - 1);
                      }
                    }}
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                  >
                    <ChevronLeft className="w-4 h-4" />
                  </button>
                  <span className="text-sm font-bold text-gray-800 min-w-[140px] text-center">
                    {lang === 'th'
                      ? `${MONTHS_TH[calMonth]} ${calYear + 543}`
                      : `${MONTHS_EN[calMonth]} ${calYear}`}
                  </span>
                  <button
                    onClick={() => {
                      if (calMonth === 11) {
                        setCalMonth(0);
                        setCalYear(calYear + 1);
                      } else {
                        setCalMonth(calMonth + 1);
                      }
                    }}
                    className="p-2 rounded-lg border border-gray-200 hover:bg-gray-50"
                  >
                    <ChevronRight className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 bg-gray-50 border-b border-gray-200 text-center text-[11px] font-bold text-gray-600 py-2.5">
                <div className="text-rose-500">Sun</div>
                <div>Mon</div>
                <div>Tue</div>
                <div>Wed</div>
                <div>Thu</div>
                <div>Fri</div>
                <div className="text-blue-600">Sat</div>
              </div>

              <div className="grid grid-cols-7 auto-rows-[95px] sm:auto-rows-[115px] divide-x divide-y divide-gray-100">
                {calendarCells.map((day, index) => {
                  if (!day) {
                    return <div key={`empty-${index}`} className="bg-gray-50/40" />;
                  }
                  const dateKey = formatDateKey(calYear, calMonth, day);
                  const dayHighlights = visibleHighlights.filter((h) => h.dateKey === dateKey);
                  const now = new Date();
                  const todayKey = formatDateKey(now.getFullYear(), now.getMonth(), now.getDate());
                  const isToday = dateKey === todayKey;

                  return (
                    <div
                      key={dateKey}
                      onClick={() => {
                        setSelectedDateKey(dateKey);
                        setHlTitle('');
                        setHlTime('');
                        setHlDetail('');
                        setHlColor('blue');
                        setHlVisType('all');
                        setHlDepartment('');
                      }}
                      className={`p-1.5 sm:p-2 cursor-pointer transition flex flex-col overflow-hidden group relative ${
                        isToday
                          ? 'bg-blue-50/60 border-2 border-[#4B89F3] ring-1 ring-blue-300 shadow-2xs'
                          : 'hover:bg-blue-50/30'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`text-xs font-bold w-6 h-6 rounded-full flex items-center justify-center ${
                              isToday
                                ? 'bg-[#4B89F3] text-white shadow-xs'
                                : dayHighlights.length > 0
                                ? 'bg-gray-800 text-white'
                                : 'text-gray-700 group-hover:bg-gray-200/70'
                            }`}
                          >
                            {day}
                          </span>
                          {isToday && (
                            <span className="text-[9px] font-bold text-[#1D63ED] bg-blue-100 px-1.5 py-0.2 rounded-full border border-blue-200">
                              {lang === 'th' ? 'วันนี้' : 'Today'}
                            </span>
                          )}
                        </div>
                        <Plus className="w-3.5 h-3.5 text-gray-300 opacity-0 group-hover:opacity-100" />
                      </div>

                      <div className="mt-1 space-y-1 overflow-y-auto flex-1">
                        {dayHighlights.map((hl) => {
                          const c = HIGHLIGHT_COLORS[hl.color] || HIGHLIGHT_COLORS.blue;
                          return (
                            <div
                              key={hl.id}
                              className={`text-[10px] px-1.5 py-0.5 rounded font-medium truncate ${c.bg} ${c.text}`}
                              title={`${hl.title} (${hl.time})`}
                            >
                              {hl.title}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </main>
        )}
      {/* ==================== MODAL: CALENDAR DATE HIGHLIGHT (WITH CLOCK ICON DROPDOWN) ==================== */}
      {selectedDateKey && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setSelectedDateKey(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-xl max-h-[calc(100dvh-2rem)] overflow-y-auto space-y-4">
            <div className="flex justify-between items-center pb-2.5">
              <h3 className="text-sm font-bold text-gray-900">
                Highlight Date: {selectedDateKey}
              </h3>
              <button onClick={() => setSelectedDateKey(null)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            {visibleHighlights.some((h) => h.dateKey === selectedDateKey) && (
              <div className="space-y-2 max-h-40 overflow-y-auto">
                {visibleHighlights
                  .filter((h) => h.dateKey === selectedDateKey)
                  .map((hl) => {
                    const c = HIGHLIGHT_COLORS[hl.color] || HIGHLIGHT_COLORS.blue;
                    return (
                      <div
                        key={hl.id}
                        className={`p-3 rounded-xl border ${c.border} ${c.bg} flex items-start justify-between gap-2 text-xs`}
                      >
                        <div>
                          <div className={`font-bold ${c.text} flex items-center gap-1.5`}>
                            <span>{hl.title}</span>
                            <span className="text-[10px] font-bold px-1.5 py-0.5 rounded bg-white/80 text-gray-700 border border-gray-200">
                              ⛳ {hl.course || 'ALL'}
                            </span>
                          </div>
                          <div className="text-gray-700 text-[11px] mt-0.5">
                            {hl.time && `⏰ ${hl.time} • `}
                            {hl.detail}
                          </div>
                          <div className="text-[10px] text-gray-500 mt-0.5">
                            Visible to:{' '}
                            {hl.visibilityType === 'departments'
                              ? (hl.allowedDepartments || []).join(', ')
                              : hl.visibilityType}
                          </div>
                        </div>
                        {(currentUser.role === 'admin' || hl.createdBy === currentUser.fullName) && (
                          <button
                            onClick={() =>
                              setHighlights(highlights.filter((item) => item.id !== hl.id))
                            }
                            className="text-rose-600 hover:bg-white/60 p-1 rounded"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
              </div>
            )}

            <form
              onSubmit={handleAddHighlight}
              className="pt-3 space-y-3 text-xs"
            >
              <div className="font-bold text-gray-800">+ Add Highlight on this Date</div>
              <input
                type="text"
                required
                placeholder="Highlight Title / Event..."
                value={hlTitle}
                onChange={(e) => setHlTitle(e.target.value)}
                className="w-full border border-gray-200 rounded-lg p-2"
              />
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <TimeRangePickerDropdown
                  value={hlTime}
                  onChange={setHlTime}
                  placeholder={t.selectTime}
                  lang={lang}
                  portal
                />
                <input
                  type="text"
                  placeholder="Location / Details"
                  value={hlDetail}
                  onChange={(e) => setHlDetail(e.target.value)}
                  className="border border-gray-200 rounded-lg p-2"
                />
              </div>

              <div className="flex items-center gap-2">
                <span className="font-semibold text-gray-700">Highlight Color:</span>
                {Object.entries(HIGHLIGHT_COLORS).map(([key, val]) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setHlColor(key)}
                    className={`w-6 h-6 rounded-full ${val.dot} flex items-center justify-center text-white cursor-pointer ${
                      hlColor === key ? 'ring-2 ring-offset-1 ring-gray-800' : ''
                    }`}
                  >
                    {hlColor === key && <Check className="w-3.5 h-3.5" />}
                  </button>
                ))}
              </div>

              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                <label className="block font-bold text-gray-800">
                  Who can see this highlight?
                </label>
                <select
                  value={hlVisType === 'departments' ? `department:${hlDepartment}` : hlVisType}
                  onChange={(e) => {
                    const value = e.target.value;
                    if (value.startsWith('department:')) {
                      setHlVisType('departments');
                      setHlDepartment(value.slice('department:'.length));
                    } else {
                      setHlVisType(value);
                      setHlDepartment('');
                    }
                  }}
                  className="w-full bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs"
                >
                  <option value="all">{t.highlightEveryone}</option>
                  <option value="caddie">{t.highlightCaddies}</option>
                  <option value="staff">{t.highlightStaff}</option>
                  {departments.map((department) => (
                    <option key={department} value={`department:${department}`}>
                      {department}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setSelectedDateKey(null)}
                  className="px-3 py-1.5 border border-[#D5D5D5] rounded-lg"
                >
                  {t.cancel}
                </button>
                <button
                  type="submit"
                  className="px-4 py-1.5 bg-[#4B89F3] text-white rounded-lg font-semibold"
                >
                  {t.save}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  );
}

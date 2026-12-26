import { useEffect, useRef, useState } from 'react';
import { AtSign } from 'lucide-react';
import { isCaddieEmpId, resolveUserCourse } from '../utils/employeeId';

// ==================== REUSABLE DEAR MENTION DROPDOWN & VALIDATOR ====================
export default function DearInputDropdown({
  value,
  onChange,
  users = [],
  departments = [],
  lang = 'en',
  placeholder,
}) {
  const [open, setOpen] = useState(false);
  const [typedText, setTypedText] = useState(value || '@All');
  const containerRef = useRef(null);

  useEffect(() => {
    setTypedText(value || '');
  }, [value]);

  // Validation function: check if typedText matches @All, any department, or any user (by empId or fullName)
  const validateDear = (text) => {
    const trimmed = (text || '').trim();
    if (!trimmed) return { isValid: true, formatted: '' };
    const clean = trimmed.replace(/^@/, '').toLowerCase().trim();
    if (clean === 'all') return { isValid: true, matchedType: 'all', formatted: '@All' };

    // Match department
    const matchedDept = departments.find(
      (d) => d.toLowerCase() === clean
    );
    if (matchedDept) {
      return { isValid: true, matchedType: 'dept', formatted: `@${matchedDept}` };
    }

    // Match user by empId
    const matchedUsersByEmpId = users.filter((u) => String(u.empId || '').trim().toLowerCase() === clean);
    if (isCaddieEmpId(clean) && matchedUsersByEmpId.length > 1) {
      return { isValid: false, matchedType: 'ambiguous-caddie', formatted: `@${clean}` };
    }
    const matchedUserByEmpId = matchedUsersByEmpId[0];
    if (matchedUserByEmpId) {
      return {
        isValid: true,
        matchedType: 'user',
        formatted: `@${matchedUserByEmpId.fullName}`,
        user: matchedUserByEmpId,
      };
    }

    // Match user by exact full name or first name
    const matchedUserByName = users.find(
      (u) =>
        u.fullName.toLowerCase() === clean ||
        u.fullName.split(' ')[0].toLowerCase() === clean
    );
    if (matchedUserByName) {
      return {
        isValid: true,
        matchedType: 'user',
        formatted: `@${matchedUserByName.fullName}`,
        user: matchedUserByName,
      };
    }

    // Partial prefix match
    const partialUser = users.find((u) => u.fullName.toLowerCase().startsWith(clean));
    if (partialUser) {
      return {
        isValid: true,
        matchedType: 'user',
        formatted: `@${partialUser.fullName}`,
        user: partialUser,
      };
    }

    return {
      isValid: false,
      matchedType: 'none',
      formatted: trimmed.startsWith('@') ? trimmed : `@${trimmed}`,
    };
  };

  const validation = validateDear(typedText);
  const isInvalid = typedText.trim() !== '' && !validation.isValid;

  const normalizeAndCommit = (text) => {
    const res = validateDear(text);
    if (res.isValid && res.formatted) {
      setTypedText(res.formatted);
      onChange(res.formatted);
    } else {
      const formatted = text.trim() ? (text.trim().startsWith('@') ? text.trim() : `@${text.trim()}`) : '';
      setTypedText(formatted);
      onChange(formatted);
    }
  };

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setOpen(false);
        normalizeAndCommit(typedText);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, [typedText, departments, users]);

  const handleSelectOption = (formattedVal) => {
    setTypedText(formattedVal);
    onChange(formattedVal);
    setOpen(false);
  };

  const cleanQuery = (typedText || '').replace(/^@/, '').toLowerCase().trim();

  // Combine matching options and strictly limit to MAX 4 items as requested
  const suggestions = [];
  if (!cleanQuery || 'all'.includes(cleanQuery)) {
    suggestions.push({
      type: 'all',
      key: 'all',
      label: '@All',
      subtext: lang === 'th' ? 'ทุกคนในองค์กร' : 'Everyone in company',
      formatted: '@All',
    });
  }
  departments.forEach((d) => {
    if (!cleanQuery || d.toLowerCase().includes(cleanQuery)) {
      suggestions.push({
        type: 'dept',
        key: `dept-${d}`,
        label: `@${d}`,
        subtext: lang === 'th' ? 'แผนก' : 'Department',
        formatted: `@${d}`,
      });
    }
  });
  users.forEach((u) => {
    if (
      !cleanQuery ||
      u.fullName.toLowerCase().includes(cleanQuery) ||
      String(u.empId ?? '').toLowerCase().includes(cleanQuery) ||
      (u.position && u.position.toLowerCase().includes(cleanQuery))
    ) {
      suggestions.push({
        type: 'user',
        key: `user-${u.id}`,
        label: `@${u.fullName}`,
        subtext: `${lang === 'th' ? 'รหัส' : 'ID'}: ${u.empId} • ${u.position || ''} • ⛳ ${resolveUserCourse(u) || '—'}`,
        formatted: `@${u.fullName}`,
        avatar: u.fullName.charAt(0),
      });
    }
  });

  const displayedSuggestions = suggestions.slice(0, 4);

  return (
    <div ref={containerRef} className="relative w-full">
      <div className="relative">
        <input
          type="text"
          value={typedText}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setTypedText(e.target.value);
            setOpen(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              normalizeAndCommit(typedText);
              setOpen(false);
            }
          }}
          placeholder={placeholder || (lang === 'th' ? 'Dear : @All, @แผนก หรือพิมพ์ชื่อ/เลขพนักงาน' : 'Dear : @All, @Dept or type Name/ID')}
          className={`min-h-11 w-full text-xs rounded-lg pl-3 pr-8 py-2 transition focus:outline-none ${
            isInvalid
              ? 'border-2 border-rose-500 bg-rose-50/60 text-rose-800 ring-2 ring-rose-200'
              : 'border border-gray-200 bg-white text-gray-800 focus:border-[#4B89F3]'
          }`}
        />
        <button
          type="button"
          onClick={() => setOpen(!open)}
          className="absolute right-2 top-1/2 -translate-y-1/2 p-1 text-gray-400 hover:text-[#4B89F3] transition cursor-pointer"
          title={lang === 'th' ? 'เลือก @ หรือบุคคล' : 'Choose a mention'}
        >
          <AtSign className="w-3.5 h-3.5" />
        </button>
      </div>

      {isInvalid && (
        <div className="text-[10px] text-rose-600 mt-1 font-semibold flex items-center gap-1 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
          <span>⚠️</span>
          <span>
            {validation.matchedType === 'ambiguous-caddie'
              ? (lang === 'th' ? 'เบอร์แคดดี้นี้มีมากกว่าหนึ่งสนาม กรุณาเลือกชื่อจากรายการ' : 'This caddie number belongs to more than one course. Select a name from the list.')
              : lang === 'th'
              ? 'ไม่พบรายชื่อหรือแผนกนี้ในระบบ (การแสดงผลจะเป็น @ตามด้วยชื่อ หรือ แผนกเท่านั้น)'
              : 'Name or department not found in system (Format must be @Name or @Department)'}
          </span>
        </div>
      )}

      {open && (
        <div className="absolute left-0 mt-1.5 w-full min-w-[270px] max-w-sm bg-white rounded-xl border border-gray-200 shadow-xl py-1.5 z-50 text-xs">
          {displayedSuggestions.length > 0 ? (
            <div className="divide-y divide-gray-50">
              {displayedSuggestions.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => handleSelectOption(item.formatted)}
                  className="w-full text-left px-3 py-2 hover:bg-blue-50/70 flex items-center justify-between transition cursor-pointer"
                >
                  <div className="flex items-center gap-2 truncate">
                    {item.type === 'user' ? (
                      <span className="w-6 h-6 rounded-full bg-emerald-100 text-emerald-800 flex items-center justify-center text-[10px] font-bold shrink-0">
                        {item.avatar}
                      </span>
                    ) : item.type === 'dept' ? (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-100 text-blue-700 shrink-0">
                        DEPT
                      </span>
                    ) : (
                      <span className="px-1.5 py-0.5 rounded text-[10px] font-bold bg-amber-100 text-amber-700 shrink-0">
                        ALL
                      </span>
                    )}
                    <span className="font-semibold text-gray-800 truncate">
                      {item.label}
                    </span>
                  </div>
                  <span className="text-[10px] text-gray-400 shrink-0 ml-2">
                    {item.subtext}
                  </span>
                </button>
              ))}
            </div>
          ) : (
            <div className="px-4 py-3 text-center text-gray-400 text-xs">
              {lang === 'th' ? 'ไม่พบข้อมูลที่ตรงกับคำค้นหา' : 'No matching names or departments'}
            </div>
          )}

          {suggestions.length > 4 && (
            <div className="px-3 pt-1 text-[10px] text-gray-400 text-center border-t border-gray-100 mt-1">
              {lang === 'th'
                ? `(แสดง 4 รายการแรกจาก ${suggestions.length} รายการที่ค้นพบ)`
                : `(Showing first 4 of ${suggestions.length} matching items)`}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

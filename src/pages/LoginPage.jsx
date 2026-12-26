import {
  KeyRound,
  User,
} from 'lucide-react';
import BrandLogo from '../components/BrandLogo';
import LanguageToggle from '../components/LanguageToggle';
import { useApp } from '../context/AppContext';
import { COURSE_DETAILS } from '../constants/courses';
import { getCourseFromEmpId, isCaddieEmpId, resolveUserCourse } from '../utils/employeeId';

export default function LoginPage() {
  const {
    handleLogin,
    courses,
    lang,
    loginEmpId,
    loginCourse,
    loginError,
    loginPassword,
    navigateTo,
    setLang,
    setLoginEmpId,
    setLoginCourse,
    setLoginError,
    setLoginPassword,
    t,
    users,
  } = useApp();

  const inferredCourse = getCourseFromEmpId(loginEmpId);
  const caddieLogin = isCaddieEmpId(loginEmpId);
  const loginCourses = Array.from(new Set([...courses, ...users.map(resolveUserCourse).filter(Boolean)]));

    return (
      <div className="min-h-screen bg-[#F7F8FA] flex flex-col items-center justify-center p-4">
        <div className="bg-white rounded-2xl border border-gray-200/90 shadow-sm max-w-md w-full p-6 sm:p-8 space-y-6">
          <div className="flex justify-end">
            <LanguageToggle lang={lang} onChange={setLang} />
          </div>

          <div className="flex flex-col items-center text-center space-y-2">
            <BrandLogo />
            <h1 className="text-lg font-bold text-gray-900 pt-2">{t.appTitle}</h1>
            <p className="text-xs text-gray-500">{t.loginSubtitle}</p>
          </div>

          {loginError && (
            <div className="bg-rose-50 border border-rose-200 text-rose-600 text-xs px-3.5 py-2.5 rounded-xl text-center font-medium">
              {loginError}
            </div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                {t.empIdLabel}
              </label>
              <div className="relative">
                <User className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  required
                  placeholder={t.empIdPlaceholder}
                  value={loginEmpId}
                  onChange={(e) => { setLoginEmpId(e.target.value); setLoginCourse(''); setLoginError(''); }}
                  className="w-full text-xs border border-gray-200 rounded-xl pl-10 pr-3.5 py-2.5 focus:outline-none focus:border-[#4B89F3]"
                />
              </div>
              {inferredCourse && <p className="mt-2 inline-flex rounded-lg bg-emerald-50 px-2 py-1 text-xs font-semibold text-emerald-700">⛳ {lang === 'th' ? COURSE_DETAILS[inferredCourse]?.nameTh : `${COURSE_DETAILS[inferredCourse]?.name} (${inferredCourse})`}</p>}
            </div>

            {caddieLogin && (
              <div>
                <label htmlFor="login-course" className="mb-1.5 block text-xs font-semibold text-gray-700">{t.golfCourse} *</label>
                <select id="login-course" required value={loginCourse} onInvalid={() => setLoginError(t.chooseCaddieCourse)} onChange={(event) => { setLoginCourse(event.target.value); setLoginError(''); }} className="w-full rounded-xl border border-gray-200 bg-white px-3 py-2.5 text-xs">
                  <option value="">{t.selectGolfCourse}</option>
                  {loginCourses.map((course) => <option key={course} value={course}>{course} — {lang === 'th' ? (COURSE_DETAILS[course]?.nameTh || course) : (COURSE_DETAILS[course]?.name || course)}</option>)}
                </select>
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-gray-700 mb-1.5">
                {t.passwordLabel}
              </label>
              <div className="relative">
                <KeyRound className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="password"
                  required
                  placeholder={t.passwordPlaceholder}
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full text-xs border border-gray-200 rounded-xl pl-10 pr-3.5 py-2.5 focus:outline-none focus:border-[#4B89F3]"
                />
              </div>
            </div>

            <button
              type="submit"
              className="w-full bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold py-3 rounded-xl shadow-xs transition cursor-pointer"
            >
              {t.loginBtn}
            </button>
          </form>

          {/* Quick Test Accounts */}
          {import.meta.env.DEV && <div className="pt-4 border-t border-gray-100 space-y-2">
            <div className="text-[11px] text-gray-400 text-center">{t.quickDemoLabel}</div>
            <div className="grid grid-cols-3 gap-2">
              {users.slice(0, 3).map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setLoginEmpId(u.empId);
                    setLoginPassword(u.password);
                    setLoginCourse(isCaddieEmpId(u.empId) ? (resolveUserCourse(u) || '') : '');
                    setLoginError('');
                  }}
                  className="p-2 rounded-lg border border-gray-200 hover:border-[#4B89F3] hover:bg-blue-50/40 text-center transition cursor-pointer"
                >
                  <div className="text-xs font-bold text-gray-800">{u.empId}</div>
                  <div className="text-[10px] text-gray-500 truncate">{u.position} • ⛳ {u.course || 'OC'}</div>
                </button>
              ))}
            </div>
          </div>}

          <div className="text-center pt-1">
            <button
              onClick={() => navigateTo('#/admin')}
              className="text-[11px] text-gray-500 hover:text-[#4B89F3] underline"
            >
              {t.adminLinkText}
            </button>
          </div>
        </div>
      </div>
    );
}

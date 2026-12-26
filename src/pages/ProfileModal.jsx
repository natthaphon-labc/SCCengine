import { useState } from 'react';
import {
  Eye,
  EyeOff,
  LogOut,
  X,
} from 'lucide-react';
import { getTrainingDurationHours } from '../utils/trainingHelpers';
import { useApp } from '../context/AppContext';

function PasswordChange({ currentUser, setUsers, t }) {
  const [open, setOpen] = useState(false);
  const [values, setValues] = useState({ current: '', next: '', confirm: '' });
  const [shown, setShown] = useState({});
  const [message, setMessage] = useState(null);
  const submit = (event) => {
    event.preventDefault();
    if (values.current !== currentUser.password) {
      setMessage({ error: true, text: t.passwordCurrentIncorrect });
      return;
    }
    if (!values.next || values.next !== values.confirm) {
      setMessage({ error: true, text: t.passwordMismatch });
      return;
    }
    setUsers((users) => users.map((user) => user.id === currentUser.id ? { ...user, password: values.next } : user));
    setValues({ current: '', next: '', confirm: '' });
    setMessage({ error: false, text: t.passwordChanged });
  };
  return (
    <section className="rounded-xl border border-gray-200 p-4">
      <button type="button" onClick={() => { setOpen(!open); setMessage(null); setValues({ current: '', next: '', confirm: '' }); setShown({}); }} aria-expanded={open} className="min-h-11 text-xs font-semibold text-blue-700">
        {t.changePassword}
      </button>
      {open && (
        <form onSubmit={submit} className="mt-2 space-y-3 text-xs">
          {[["current", t.currentPassword], ["next", t.newPassword], ["confirm", t.confirmNewPassword]].map(([key, label]) => (
            <label key={key} className="block font-semibold text-gray-700">
              {label}
              <span className="relative mt-1 block">
                <input type={shown[key] ? 'text' : 'password'} value={values[key]} required autoComplete={key === 'current' ? 'current-password' : 'new-password'} onChange={(event) => { setValues({ ...values, [key]: event.target.value }); setMessage(null); }} className="w-full rounded-lg border border-gray-200 px-3 py-2 pr-10 font-normal" />
                <button type="button" aria-label={shown[key] ? `${t.hidePassword}: ${label}` : `${t.showPassword}: ${label}`} onClick={() => setShown({ ...shown, [key]: !shown[key] })} className="absolute inset-y-0 right-0 px-3 text-gray-500">{shown[key] ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}</button>
              </span>
            </label>
          ))}
          {message && <p role={message.error ? 'alert' : 'status'} className={message.error ? 'text-rose-700' : 'text-emerald-700'}>{message.text}</p>}
          <button type="submit" className="min-h-11 rounded-lg bg-[#4B89F3] px-4 font-semibold text-white hover:bg-blue-600">{t.savePassword}</button>
        </form>
      )}
    </section>
  );
}

export default function ProfileModal() {
  const {
    actualTrackedTrainingHours,
    approvedTrainingHours,
    approvedTrainingSessions,
    attendanceTrackingError,
    completedTrainingModules,
    currentUser,
    handleLogout,
    handleSaveProfile,
    lang,
    myTrainingSessions,
    pendingTrainingHours,
    pendingTrainingSessions,
    profEmpId,
    profName,
    profPhone,
    profPosition,
    profileModalOpen,
    setProfName,
    setProfPhone,
    setUsers,
    setProfileModalOpen,
    t,
    trackedTrainingSessions,
  } = useApp();

  return (
    <>
      {profileModalOpen && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setProfileModalOpen(false);
          }}
        >
          <div
            className="bg-white rounded-2xl max-w-3xl max-h-[90vh] overflow-y-auto w-full p-5 shadow-xl space-y-4"
          >
            <div className="flex items-center justify-between pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-full bg-[#DDF2D1] text-[#2D4A22] flex items-center justify-center font-bold text-sm">
                  {currentUser.fullName.charAt(0).toUpperCase()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-gray-900">{currentUser.fullName}</h3>
                  <p className="text-[11px] text-gray-500">{t.profileDesc}</p>
                </div>
              </div>
              <button type="button" onClick={() => setProfileModalOpen(false)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <section className="rounded-xl border border-blue-100 bg-blue-50/40 p-4 space-y-3">
              {attendanceTrackingError && (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
                  {attendanceTrackingError}
                </p>
              )}
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-gray-900">{t.trainingDashboard}</h4>
                <span className="text-[11px] text-gray-500">
                  {currentUser.position} · {currentUser.course || 'OC'}
                </span>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-3 gap-2">
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.approvedHours}</div>
                  <div className="mt-1 text-lg font-bold text-emerald-700">
                    {approvedTrainingHours.toFixed(1)}{' '}
                    <span className="text-xs font-medium">{t.hoursUnit}</span>
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-blue-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.actualTrackedHours}</div>
                  <div className="mt-1 text-lg font-bold text-blue-700">
                    {actualTrackedTrainingHours.toFixed(1)}{' '}
                    <span className="text-xs font-medium">{t.hoursUnit}</span>
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.pendingHours}</div>
                  <div className="mt-1 text-lg font-bold text-amber-700">
                    {pendingTrainingHours.toFixed(1)}{' '}
                    <span className="text-xs font-medium">{t.hoursUnit}</span>
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.approvedSessions}</div>
                  <div className="mt-1 text-lg font-bold text-gray-900">
                    {approvedTrainingSessions.length}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.pendingApproval}</div>
                  <div className="mt-1 text-lg font-bold text-amber-700">
                    {pendingTrainingSessions.length}
                  </div>
                </div>
                <div className="rounded-lg bg-white border border-gray-100 p-3">
                  <div className="text-[11px] text-gray-500">{t.completedModules}</div>
                  <div className="mt-1 text-lg font-bold text-[#4B89F3]">
                    {completedTrainingModules}
                  </div>
                </div>
              </div>
              <p className="text-[11px] leading-relaxed text-gray-500">
                {t.trainingHoursBasis}
              </p>
              <div>
                <h5 className="text-xs font-bold text-gray-800 mb-2">{t.trainingHistory}</h5>
                {myTrainingSessions.length === 0 ? (
                  <p className="rounded-lg bg-white px-3 py-4 text-center text-xs text-gray-400">
                    {t.trainingRecordEmpty}
                  </p>
                ) : (
                  <div className="max-h-52 overflow-y-auto space-y-2">
                    {myTrainingSessions.slice(0, 8).map((post) => {
                      const statusLabel =
                        post.approvalStatus === 'approved'
                          ? t.statusApproved
                          : post.approvalStatus === 'pending'
                          ? t.statusPending
                          : t.statusScheduled;
                      const statusClass =
                        post.approvalStatus === 'approved'
                          ? 'bg-emerald-50 text-emerald-700'
                          : post.approvalStatus === 'pending'
                          ? 'bg-amber-50 text-amber-700'
                          : 'bg-gray-100 text-gray-600';

                      return (
                        <div
                          key={post.id}
                          className="rounded-lg bg-white border border-gray-100 px-3 py-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-gray-900 break-words">
                                {post.subject || post.content || (lang === 'th' ? 'การอบรม' : 'Training')}
                              </div>
                              <div className="mt-1 text-[11px] text-gray-500">
                                {post.date || '-'} · {post.timeRange || '-'} · {post.course || 'OC'}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] text-gray-600">
                                {getTrainingDurationHours(post).toFixed(1)} {t.hoursUnit}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass}`}
                              >
                                {statusLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
              <div>
                <h5 className="text-xs font-bold text-gray-800 mb-2">
                  {t.actualSessionHistory}
                </h5>
                {trackedTrainingSessions.length === 0 ? (
                  <p className="rounded-lg bg-white px-3 py-4 text-center text-xs text-gray-400">
                    {t.noTrackedTrainingSessions}
                  </p>
                ) : (
                  <div className="max-h-52 overflow-y-auto space-y-2">
                    {trackedTrainingSessions.slice(0, 8).map((session) => {
                      const statusLabel =
                        session.status === 'completed'
                          ? t.sessionStatusCompleted
                          : session.status === 'paused'
                          ? t.sessionStatusPaused
                          : session.status === 'active'
                          ? t.sessionStatusActive
                          : t.sessionStatusIncomplete;
                      const statusClass =
                        session.status === 'completed'
                          ? 'bg-emerald-50 text-emerald-700'
                          : session.status === 'paused'
                          ? 'bg-amber-50 text-amber-700'
                          : session.status === 'active'
                          ? 'bg-blue-50 text-blue-700'
                          : 'bg-gray-100 text-gray-600';
                      const startedAt = new Date(session.startedAt * 1000).toLocaleString(
                        lang === 'th' ? 'th-TH' : 'en-US',
                        { dateStyle: 'short', timeStyle: 'short' }
                      );

                      return (
                        <div
                          key={session.id}
                          className="rounded-lg bg-white border border-gray-100 px-3 py-2.5"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="min-w-0">
                              <div className="text-xs font-semibold text-gray-900 break-words">
                                {session.meetingTitle}
                              </div>
                              <div className="mt-1 text-[11px] text-gray-500">
                                {startedAt} · {session.course}
                              </div>
                            </div>
                            <div className="flex items-center gap-2 shrink-0">
                              <span className="text-[11px] text-gray-600">
                                {(session.creditedSeconds / 3600).toFixed(2)} {t.hoursUnit}
                              </span>
                              <span
                                className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${statusClass}`}
                              >
                                {statusLabel}
                              </span>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            <details className="rounded-xl border border-gray-200 p-4">
              <summary className="cursor-pointer text-xs font-semibold text-gray-800">{t.profileDetails}</summary>
            <form onSubmit={handleSaveProfile} className="mt-3 space-y-3 text-xs">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t.empIdLabel}</label>
                <input
                  type="text"
                  disabled
                  value={profEmpId}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2 disabled:bg-gray-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">{t.fullName}</label>
                <input
                  type="text"
                  required
                  value={profName}
                  onChange={(e) => setProfName(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg px-3 py-2"
                />
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">{t.phone}</label>
                  <input
                    type="text"
                    value={profPhone}
                    onChange={(e) => setProfPhone(e.target.value)}
                    className="w-full border border-gray-200 rounded-lg px-3 py-2"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-gray-700 mb-1">{t.position}</label>
                  <input
                    type="text"
                    value={profPosition}
                    disabled
                    className="w-full border border-gray-200 rounded-lg px-3 py-2 disabled:bg-gray-100"
                  />
                </div>
              </div>

              <button type="submit" className="min-h-11 rounded-lg bg-[#4B89F3] px-4 font-semibold text-white hover:bg-blue-600">{t.saveChanges}</button>
            </form>
            </details>

            <PasswordChange currentUser={currentUser} setUsers={setUsers} t={t} />

            <div className="pt-3 flex items-center justify-between">
              <button
                type="button"
                onClick={handleLogout}
                className="text-xs text-rose-600 hover:bg-rose-50 px-3 py-2 rounded-lg font-semibold flex items-center gap-1.5"
              >
                <LogOut className="w-3.5 h-3.5" /> {t.logout}
              </button>

              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setProfileModalOpen(false)}
                  className="px-3 py-1.5 text-xs border border-[#D5D5D5] rounded-lg text-gray-600"
                >
                  {t.cancel}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

import { formatLessonTitle } from '../utils/trainingHelpers';
import { useApp } from '../context/AppContext';

export default function ManagerDashboard() {
  const {
    canViewTrainingDashboard,
    currentUser,
    managerCourseUsers,
    managerDashboardRows,
    railView,
    setTrainingDashboardReloadKey,
    t,
    trainingDashboardError,
    trainingDashboardLoading,
  } = useApp();

  return (
    <>
        {railView === 'training-dashboard' && canViewTrainingDashboard && (
          <main className="order-1 md:order-2 flex-1 p-3 sm:p-6 overflow-y-auto">
            <div className="mx-auto max-w-7xl space-y-4">
              <section className="rounded-2xl border border-gray-200/90 bg-white p-5 shadow-2xs">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <h1 className="text-lg font-bold text-gray-900">
                      {t.managerDashboardTitle}
                    </h1>
                    <p className="mt-1 text-xs text-gray-500">
                      {t.managerDashboardDesc}
                    </p>
                  </div>
                  <span className="rounded-lg bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-700">
                    {currentUser.course || 'OC'}
                  </span>
                </div>
                <div className="mt-4 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <div className="rounded-xl border border-gray-100 bg-gray-50/70 p-3">
                    <div className="text-[11px] text-gray-500">
                      {t.managerDashboardLearners}
                    </div>
                    <div className="mt-1 text-xl font-bold text-gray-900">
                      {managerCourseUsers.length}
                    </div>
                  </div>
                  <div className="rounded-xl border border-blue-100 bg-blue-50/50 p-3">
                    <div className="text-[11px] text-gray-500">
                      {t.managerDashboardTrackedHours}
                    </div>
                    <div className="mt-1 text-xl font-bold text-blue-700">
                      {trainingDashboardLoading || trainingDashboardError
                        ? '—'
                        : managerDashboardRows
                            .reduce((total, row) => total + row.attendanceHours, 0)
                            .toFixed(2)}{' '}
                      <span className="text-xs font-medium">{t.hoursUnit}</span>
                    </div>
                  </div>
                  <div className="rounded-xl border border-emerald-100 bg-emerald-50/50 p-3">
                    <div className="text-[11px] text-gray-500">
                      {t.managerDashboardLessonHours}
                    </div>
                    <div className="mt-1 text-xl font-bold text-emerald-700">
                      {managerDashboardRows
                        .reduce((total, row) => total + row.lessonHours, 0)
                        .toFixed(2)}{' '}
                      <span className="text-xs font-medium">{t.hoursUnit}</span>
                    </div>
                  </div>
                </div>
              </section>

              {trainingDashboardError && (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs text-amber-900">
                  <span>{trainingDashboardError}</span>
                  <button
                    type="button"
                    onClick={() =>
                      setTrainingDashboardReloadKey((current) => current + 1)
                    }
                    className="rounded-lg border border-amber-300 bg-white px-3 py-1.5 font-semibold hover:bg-amber-100"
                  >
                    {t.managerDashboardRetry}
                  </button>
                </div>
              )}
              {trainingDashboardLoading && (
                <p className="text-xs text-gray-500">
                  {t.managerDashboardLoading}
                </p>
              )}

              <section className="overflow-hidden rounded-2xl border border-gray-200/90 bg-white shadow-2xs">
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[900px] text-left text-xs">
                    <thead className="bg-gray-50 text-[11px] font-semibold text-gray-600">
                      <tr>
                        <th scope="col" className="px-4 py-3">
                          {t.fullName}
                        </th>
                        <th scope="col" className="px-4 py-3">
                          {t.managerDashboardTrackedHours}
                        </th>
                        <th scope="col" className="px-4 py-3">
                          {t.managerDashboardLessonHours}
                        </th>
                        <th scope="col" className="px-4 py-3">
                          {t.managerDashboardTotalHours}
                        </th>
                        <th scope="col" className="px-4 py-3">
                          {t.managerDashboardMissingLessons}
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {managerDashboardRows.map((row) => (
                        <tr key={row.user.id} className="align-top hover:bg-gray-50/70">
                          <td className="px-4 py-3">
                            <div className="font-semibold text-gray-900">
                              {row.user.fullName}
                            </div>
                            <div className="mt-0.5 text-[11px] text-gray-500">
                              {row.user.empId} · {row.user.position}
                            </div>
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-blue-700">
                            {trainingDashboardLoading || trainingDashboardError
                              ? '—'
                              : `${row.attendanceHours.toFixed(2)} ${t.hoursUnit}`}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-medium text-emerald-700">
                            {row.lessonHours.toFixed(2)} {t.hoursUnit}
                            {row.completedChaptersWithUnsetHours.length > 0 && (
                              <div className="mt-1 whitespace-normal text-[10px] font-normal text-amber-700">
                                {t.managerDashboardHoursNotSet}:{' '}
                                {row.completedChaptersWithUnsetHours
                                  .map((chapter) => formatLessonTitle(chapter.title))
                                  .join(', ')}
                              </div>
                            )}
                          </td>
                          <td className="whitespace-nowrap px-4 py-3 font-bold text-gray-900">
                            {trainingDashboardLoading || trainingDashboardError
                              ? '—'
                              : `${row.totalHours.toFixed(2)} ${t.hoursUnit}`}
                          </td>
                          <td className="max-w-md px-4 py-3">
                            {row.assignedChapters.length === 0 ? (
                              <span className="text-gray-500">
                                {t.managerDashboardNoLessons}
                              </span>
                            ) : row.missingChapters.length === 0 ? (
                              <span className="font-medium text-emerald-700">
                                {t.managerDashboardAllComplete}
                              </span>
                            ) : (
                              <ul className="list-inside list-disc space-y-1 text-amber-800">
                                {row.missingChapters.map((chapter) => (
                                  <li key={chapter.id}>
                                    {formatLessonTitle(chapter.title)}
                                  </li>
                                ))}
                              </ul>
                            )}
                          </td>
                        </tr>
                      ))}
                      {managerDashboardRows.length === 0 && (
                        <tr>
                          <td colSpan="5" className="px-4 py-10 text-center text-gray-400">
                            {t.managerDashboardNoUsers}
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>
          </main>
        )}
    </>
  );
}

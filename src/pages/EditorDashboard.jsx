import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, BarChart3, Edit3, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { resolveUserCourse } from '../utils/employeeId';
import { calculateCollectionMetrics, canUserSeeItem, eligibleCollectionUsers, getLessonIssues, hasStartedLesson, isCompletedLesson } from '../utils/editorMetrics';
import { formatLessonTitle } from '../utils/trainingHelpers';
import { scopeTrainingUsers } from '../utils/trainingPermissions';

const percentage = (number, denominator) => denominator ? Math.round(number * 100 / denominator) : null;
const displayPct = (value) => value == null ? '—' : `${value}%`;
const cellClass = 'px-4 py-3 align-top';
const buttonClass = 'inline-flex min-h-11 items-center justify-center gap-1.5 rounded-lg border border-gray-200 bg-white px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50';
const statusColor = { completed: 'bg-emerald-500', inProgress: 'bg-blue-500', notStarted: 'bg-gray-300' };

async function exportRows(rows, headers, filename, format) {
  const XLSX = await import('xlsx');
  // Spreadsheet applications can execute cells beginning with formula characters.
  const safe = (value) => typeof value === 'string' && /^[\s]*[=+\-@\t\r]/.test(value) ? `'${value}` : value;
  const worksheet = XLSX.utils.aoa_to_sheet([headers, ...rows].map((row) => row.map(safe)));
  if (format === 'csv') {
    const url = URL.createObjectURL(new Blob([`\uFEFF${XLSX.utils.sheet_to_csv(worksheet)}`], { type: 'text/csv;charset=utf-8;' }));
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.csv`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  } else {
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Results');
    XLSX.writeFile(workbook, `${filename}.xlsx`);
  }
}

function ResultsModal({ modal, onClose, labels }) {
  const [tab, setTab] = useState('completed');
  const [error, setError] = useState('');
  useEffect(() => {
    const handleKey = (event) => { if (event.key === 'Escape') onClose(); };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [onClose]);
  const rows = modal.type === 'collection' ? modal.rows.filter((row) => row.status === tab) : modal.rows;
  const headers = [labels.employeeId, labels.course, labels.name, labels.department, labels.lessonsCompleted, labels.averageScore, labels.result];
  const values = rows.map((row) => [row.user.empId || '', resolveUserCourse(row.user) || '', row.user.fullName || '', row.user.position || '', `${row.completed}/${row.total}`, row.score == null ? '' : row.score, labels[row.status]]);
  const doExport = async (format) => {
    setError('');
    try { await exportRows(values, headers, 'training-results', format); }
    catch { setError(labels.exportError); }
  };
  return <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 p-3" role="dialog" aria-modal="true" aria-labelledby="editor-results-title" onClick={(event) => { if (event.target === event.currentTarget) onClose(); }}>
    <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
      <div className="flex items-start justify-between gap-3 border-b border-gray-100 p-4">
        <div><h2 id="editor-results-title" className="text-sm font-bold text-gray-900">{modal.title}</h2><p className="mt-1 text-xs text-gray-500">{labels.resultsNote}</p></div>
        <button type="button" onClick={onClose} aria-label={labels.close} className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg hover:bg-gray-100"><X className="h-5 w-5" /></button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gray-100 p-4">
        {modal.type === 'collection' && <div className="flex flex-wrap gap-1" role="tablist" aria-label={labels.status}>{['completed', 'inProgress', 'notStarted'].map((key) => <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)} className={`min-h-11 rounded-lg px-3 text-xs font-semibold ${tab === key ? 'bg-blue-100 text-blue-800' : 'text-gray-600 hover:bg-gray-100'}`}>{labels[key]} ({modal.rows.filter((row) => row.status === key).length})</button>)}</div>}
        <div className="flex flex-wrap gap-2"><button type="button" className={buttonClass} onClick={() => doExport('xlsx')}>{labels.exportExcel}</button><button type="button" className={buttonClass} onClick={() => doExport('csv')}>{labels.exportCsv}</button></div>
      </div>
      {error && <p role="alert" className="px-4 pt-2 text-xs text-rose-700">{error}</p>}
      <div className="overflow-auto"><table className="w-full min-w-[760px] text-left text-xs"><thead className="sticky top-0 bg-gray-50 text-gray-600"><tr>{headers.map((head) => <th key={head} scope="col" className={cellClass}>{head}</th>)}</tr></thead><tbody className="divide-y divide-gray-100">{rows.map((row) => <tr key={row.user.id}><td className={cellClass}>{row.user.empId} <span className="ml-1 rounded bg-emerald-50 px-1.5 py-1 text-emerald-800">⛳ {resolveUserCourse(row.user) || '—'}</span></td><td className={cellClass}>{resolveUserCourse(row.user) || '—'}</td><td className={`${cellClass} font-semibold`}>{row.user.fullName}</td><td className={cellClass}>{row.user.position || '—'}</td><td className={cellClass}>{row.completed}/{row.total}</td><td className={cellClass}>{displayPct(row.score)}</td><td className={cellClass}>{labels[row.status]}</td></tr>)}{rows.length === 0 && <tr><td colSpan="7" className="p-8 text-center text-gray-500">{labels.empty}</td></tr>}</tbody></table></div>
    </div>
  </div>;
}

export default function EditorDashboard() {
  const { railView, canViewEditorDashboard, chapters, chapterCollections, users, currentUser, effectiveTrainingRole, caddieSettings, courses, openEditChapter, setRailView, t } = useApp();
  const labels = t.editorDashboard;
  const [golfCourse, setGolfCourse] = useState('all');
  const [collectionId, setCollectionId] = useState('all');
  const [status, setStatus] = useState('all');
  const [includeEditors, setIncludeEditors] = useState(false);
  const [modal, setModal] = useState(null);
  const editorOnly = effectiveTrainingRole === 'editor';
  const editorCourse = resolveUserCourse(currentUser);
  const scopedUsers = useMemo(() => scopeTrainingUsers(users, currentUser, effectiveTrainingRole), [users, currentUser, effectiveTrainingRole]);
  const courseOptions = useMemo(() => effectiveTrainingRole === 'editor' ? [resolveUserCourse(currentUser)].filter(Boolean) : Array.from(new Set(['OC', 'PL', 'WS', 'RH', ...courses])), [courses, currentUser, effectiveTrainingRole]);
  const selectedGolfCourse = editorOnly ? 'all' : golfCourse;
  const metrics = useMemo(() => chapterCollections.filter((collection) => collectionId === 'all' || collection.id === collectionId).map((collection) => calculateCollectionMetrics({ collection, chapters, users: selectedGolfCourse === 'all' ? scopedUsers : scopedUsers.filter((user) => resolveUserCourse(user) === selectedGolfCourse), settings: caddieSettings, courses: courseOptions, includeAdminsAndEditors: includeEditors })), [chapterCollections, chapters, scopedUsers, caddieSettings, selectedGolfCourse, collectionId, includeEditors, courseOptions]);
  const lessonRows = metrics.flatMap((metric) => metric.lessons.map((chapter) => {
    const eligible = metric.eligibleUsers.filter((user) => canUserSeeItem(user, chapter));
    const rows = eligible.map((user) => {
      const completed = isCompletedLesson(chapter, user.id);
      const score = chapter.quizScores?.[user.id];
      return { user, completed: completed ? 1 : 0, total: 1, score: typeof score === 'number' && Number.isFinite(score) ? score : null, status: completed ? 'completed' : typeof score === 'number' && (chapter.quizQuestions || []).length ? 'failed' : hasStartedLesson(chapter, user.id) ? 'inProgress' : 'notStarted' };
    });
    const started = rows.filter((row) => row.status !== 'notStarted').length;
    const completed = rows.filter((row) => row.completed).length;
    const scored = rows.filter((row) => row.score !== null && (chapter.quizQuestions || []).length);
    const passed = scored.filter((row) => row.score >= (Number(chapter.passingScore) || 70)).length;
    const allEligible = eligibleCollectionUsers(metric.collection, scopedUsers, caddieSettings, true);
    return { chapter, metric, rows, started, completed, scored, passed, issues: getLessonIssues(chapter, allEligible, metric.collection) };
  }));
  const filteredLessons = lessonRows.filter((row) => status === 'all' || (status === 'published' && row.chapter.status !== 'draft') || (status === 'draft' && row.chapter.status === 'draft') || (status === 'attention' && row.issues.length));
  const visibleMetrics = status === 'all' ? metrics : metrics.filter((metric) => filteredLessons.some((row) => row.metric.collection.id === metric.collection.id));
  const averageCompletion = visibleMetrics.filter((metric) => metric.published.length && metric.completedPct !== null).map((metric) => metric.completedPct);
  const quizRows = filteredLessons.filter((row) => row.chapter.status !== 'draft' && row.scored.length);
  const quizAttempts = quizRows.reduce((sum, row) => sum + row.scored.length, 0);
  const quizPasses = quizRows.reduce((sum, row) => sum + row.passed, 0);
  const urgent = lessonRows.filter((row) => row.issues.length);
  const editLesson = (chapter) => { setModal(null); setRailView('book'); openEditChapter(chapter); };
  if (railView !== 'editor-dashboard' || !canViewEditorDashboard) return null;
  const noData = (metric) => !metric.published.length || !metric.eligibleCount;
  const issueLabels = { draft: labels.issueDraft, hours: labels.issueHours, media: labels.issueMedia, quiz: labels.issueQuiz, access: labels.issueAccess };
  return <main className="order-1 flex-1 overflow-y-auto p-3 sm:p-6 md:order-2"><div className="mx-auto max-w-[1600px] space-y-4">
    <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-2xs"><div className="flex items-start gap-3"><BarChart3 className="mt-0.5 h-5 w-5 text-purple-600"/><div><h1 className="text-lg font-bold text-gray-900">{labels.title}</h1><p className="mt-1 text-xs text-gray-500">{labels.description}</p></div></div>
      <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <label className="text-xs font-semibold text-gray-600">{labels.course}<select value={editorOnly ? editorCourse || '' : golfCourse} disabled={editorOnly} onChange={(event) => setGolfCourse(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-gray-200 bg-white px-2 disabled:bg-gray-50">{!editorOnly && <option value="all">{labels.all}</option>}{editorOnly && !editorCourse && <option value="">{labels.missingCourse}</option>}{courseOptions.map((course) => <option key={course} value={course}>{course}</option>)}</select></label>
        <label className="text-xs font-semibold text-gray-600">{labels.collection}<select value={collectionId} onChange={(event) => setCollectionId(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-gray-200 bg-white px-2"><option value="all">{labels.all}</option>{chapterCollections.map((collection) => <option key={collection.id} value={collection.id}>{collection.title}</option>)}</select></label>
        <label className="text-xs font-semibold text-gray-600">{labels.status}<select value={status} onChange={(event) => setStatus(event.target.value)} className="mt-1 block min-h-11 w-full rounded-lg border border-gray-200 bg-white px-2">{['all', 'published', 'draft', 'attention'].map((key) => <option key={key} value={key}>{labels[key]}</option>)}</select></label>
        <label className="flex min-h-11 items-center gap-2 self-end rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700"><input type="checkbox" checked={includeEditors} onChange={(event) => setIncludeEditors(event.target.checked)} />{labels.includeEditors}</label>
      </div>
    </section>
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
      <div className="rounded-2xl border border-gray-200 bg-white p-4"><p className="text-xs text-gray-500">{labels.lessons}</p><p className="mt-2 text-lg font-bold">{filteredLessons.filter((row) => row.chapter.status !== 'draft').length} {labels.published} · {filteredLessons.filter((row) => row.chapter.status === 'draft').length} {labels.draft}</p></div>
      <div className="rounded-2xl border border-gray-200 bg-white p-4"><p className="text-xs text-gray-500">{labels.completionRate}</p><p className="mt-2 text-xl font-bold text-emerald-700">{displayPct(averageCompletion.length ? Math.round(averageCompletion.reduce((a,b) => a+b, 0) / averageCompletion.length) : null)}</p></div>
      <div className="rounded-2xl border border-gray-200 bg-white p-4"><p className="text-xs text-gray-500">{labels.passRate}</p><p className="mt-2 text-xl font-bold text-blue-700">{displayPct(percentage(quizPasses, quizAttempts))}</p></div>
      <button type="button" onClick={() => setStatus('attention')} className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-left hover:bg-amber-100"><p className="text-xs text-amber-800">{labels.urgent}</p><p className="mt-2 text-xl font-bold text-amber-800">{urgent.length}</p></button>
    </div>
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white"><h2 className="p-4 text-sm font-bold">{labels.enrollment}</h2><div className="overflow-x-auto"><table className="w-full min-w-[1060px] text-left text-xs"><thead className="bg-gray-50 text-gray-600"><tr>{[labels.courseName, labels.started, labels.progress, labels.byCourse, labels.actions].map((head) => <th key={head} scope="col" className={cellClass}>{head}</th>)}</tr></thead><tbody className="divide-y divide-gray-100">{visibleMetrics.map((metric) => <tr key={metric.collection.id}><td className={cellClass}><p className="font-bold">{metric.collection.title}</p><p className="mt-1 text-gray-500">{metric.published.length} {labels.published} · {metric.lessons.length - metric.published.length} {labels.draft}</p></td><td className={cellClass}>{noData(metric) ? <span className="text-amber-700">— <br/>{!metric.published.length ? labels.noPublished : labels.noLearners}</span> : <span className="font-semibold">{metric.startedCount} / {metric.eligibleCount} {labels.people} ({displayPct(metric.startedPct)})</span>}</td><td className={`${cellClass} min-w-[280px]`}>{noData(metric) ? '—' : <><div className="flex h-3 overflow-hidden rounded-full bg-gray-100" aria-label={labels.legend}>{['completed', 'inProgress', 'notStarted'].map((key) => <div key={key} className={statusColor[key]} style={{ width: `${metric[`${key}Pct`]}%` }} />)}</div><div className="mt-2 flex flex-wrap gap-x-3 gap-y-1">{['completed', 'inProgress', 'notStarted'].map((key) => <span key={key}>{labels[key]} {metric[`${key}Count`]} ({displayPct(metric[`${key}Pct`])})</span>)}</div></>}</td><td className={cellClass}><div className="flex max-w-[220px] flex-wrap gap-1">{courseOptions.map((course) => <span key={course} className="rounded-md bg-gray-100 px-2 py-1">{course}: {noData(metric) ? '—' : displayPct(metric.byCourse[course]?.startedPct)}</span>)}</div></td><td className={cellClass}><button type="button" className={buttonClass} onClick={() => setModal({ type: 'collection', title: metric.collection.title, rows: metric.learnerRows })}>{labels.viewExport}</button></td></tr>)}{!visibleMetrics.length && <tr><td colSpan="5" className="p-8 text-center text-gray-500">{labels.empty}</td></tr>}</tbody></table></div></section>
    <section className="rounded-2xl border border-amber-200 bg-white p-4"><h2 className="flex items-center gap-2 text-sm font-bold"><AlertTriangle className="h-4 w-4 text-amber-600"/>{labels.quality}</h2><div className="mt-3 grid gap-2 md:grid-cols-2">{filteredLessons.filter((row) => row.issues.length).map((row) => <button type="button" key={row.chapter.id} onClick={() => editLesson(row.chapter)} className="rounded-xl border border-amber-100 bg-amber-50 p-3 text-left hover:bg-amber-100"><span className="block text-xs font-bold">{formatLessonTitle(row.chapter.title)} · {row.metric.collection.title}</span><span className="mt-1 block text-xs text-amber-800">{row.issues.map((issue) => issueLabels[issue]).join(' · ')}</span></button>)}{!filteredLessons.some((row) => row.issues.length) && <p className="text-xs text-gray-500">{labels.empty}</p>}</div></section>
    <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white"><h2 className="p-4 text-sm font-bold">{labels.lessonResults}</h2><div className="overflow-x-auto"><table className="w-full min-w-[1050px] text-left text-xs"><thead className="bg-gray-50 text-gray-600"><tr>{[labels.lesson, labels.status, labels.audience, labels.started, labels.completePass, labels.averageScore, labels.actions].map((head) => <th key={head} scope="col" className={cellClass}>{head}</th>)}</tr></thead><tbody className="divide-y divide-gray-100">{filteredLessons.map((row) => { const total = row.rows.length; const draft = row.chapter.status === 'draft'; const avg = row.scored.length ? Math.round(row.scored.reduce((sum, item) => sum + item.score, 0) / row.scored.length) : null; return <tr key={row.chapter.id}><td className={cellClass}><span className="block font-bold">{formatLessonTitle(row.chapter.title)}</span><span className="text-gray-500">{row.metric.collection.title}</span></td><td className={cellClass}>{draft ? labels.draft : labels.published}</td><td className={cellClass}>{total} {labels.people}</td><td className={cellClass}>{draft || !total ? '—' : `${row.started}/${total} · ${displayPct(percentage(row.started, total))}`}</td><td className={cellClass}>{draft || !total ? '—' : `${row.completed}/${total} · ${displayPct(percentage(row.completed, total))}`}</td><td className={cellClass}>{displayPct(avg)}</td><td className={cellClass}><div className="flex gap-2"><button type="button" className={buttonClass} onClick={() => setModal({ type: 'lesson', title: formatLessonTitle(row.chapter.title), rows: row.rows })}>{labels.viewResults}</button><button type="button" className={buttonClass} onClick={() => editLesson(row.chapter)}><Edit3 className="h-4 w-4"/>{labels.edit}</button></div></td></tr>; })}{!filteredLessons.length && <tr><td colSpan="7" className="p-8 text-center text-gray-500">{labels.empty}</td></tr>}</tbody></table></div></section>
  </div>{modal && <ResultsModal key={`${modal.type}-${modal.title}`} modal={modal} onClose={() => setModal(null)} labels={labels} />}</main>;
}

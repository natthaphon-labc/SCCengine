import { useMemo, useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  ClipboardList,
  Clock,
  Edit3,
  FileSpreadsheet,
  FileText,
  Globe,
  Image as ImageIcon,
  ListFilter,
  Plus,
  Presentation,
  RotateCcw,
  Trash2,
  Upload,
  Video,
  X,
} from 'lucide-react';
import { ALL_DEPARTMENTS_OPTION, formatLessonTitle, getDepartmentAccessSelection } from '../utils/trainingHelpers';
import { resolveUserCourse } from '../utils/employeeId';
import { eligibleLessonUsers } from '../utils/editorMetrics';
import { deleteTrainingFile, detectDocumentKind, formatFileSize, normalizeChapterAttachments } from '../utils/trainingFileStore';
import MultiSelectDropdown from '../components/MultiSelectDropdown';
import TrainingCollectionCover from '../components/TrainingCollectionCover';
import TrainingDocumentViewer from '../components/TrainingDocumentViewer';
import { useApp } from '../context/AppContext';

function attachmentBadgeClass(attachment) {
  const kind = detectDocumentKind({ fileName: attachment.name, mimeType: attachment.mimeType, url: attachment.url });
  if (kind === 'video') return 'bg-rose-50 border-rose-200 text-rose-700';
  if (kind === 'image') return 'bg-indigo-50 border-indigo-200 text-indigo-700';
  if (kind === 'excel' || kind === 'google-sheet') return 'bg-emerald-50 border-emerald-200 text-emerald-700';
  if (kind === 'powerpoint' || kind === 'powerpoint-legacy' || kind === 'google-slide') return 'bg-orange-50 border-orange-200 text-orange-700';
  if (kind.startsWith('google-') || kind === 'link') return 'bg-sky-50 border-sky-200 text-sky-700';
  if (kind === 'pdf') return 'bg-rose-50 border-rose-200 text-rose-700';
  return 'bg-blue-50 border-blue-200 text-blue-700';
}

function AttachmentTypeIcon({ attachment, className = 'h-3.5 w-3.5' }) {
  const kind = detectDocumentKind({
    fileName: attachment.name,
    mimeType: attachment.mimeType,
    url: attachment.url,
  });
  const Icon =
    kind === 'video'
      ? Video
      : kind === 'image'
      ? ImageIcon
      : kind === 'excel' || kind === 'google-sheet'
      ? FileSpreadsheet
      : kind === 'powerpoint' || kind === 'powerpoint-legacy' || kind === 'google-slide'
      ? Presentation
      : kind.startsWith('google-') || kind === 'link'
      ? Globe
      : FileText;
  const color =
    kind === 'video'
      ? 'text-rose-600'
      : kind === 'image'
      ? 'text-indigo-600'
      : kind === 'excel' || kind === 'google-sheet'
      ? 'text-emerald-600'
      : kind === 'powerpoint' || kind === 'powerpoint-legacy' || kind === 'google-slide'
      ? 'text-orange-600'
      : kind.startsWith('google-') || kind === 'link'
      ? 'text-sky-600'
      : 'text-blue-600';
  return <Icon className={`${className} ${color} shrink-0`} />;
}

export default function ElearningView() {
  const {
    activeCollection,
    activeCollectionChapters,
    actualTrainingRole,
    canManageTraining,
    canDeleteTrainingCourse,
    canDeleteTrainingLesson,
    canDownloadTrainingMedia,
    canEditTrainingLesson,
    canReviewTrainingQuiz,
    chapAllowedDepartments,
    chapAllowDownload,
    chapAttachError,
    chapAttachTab,
    chapAttachments,
    chapDesc,
    chapHasQuiz,
    chapLinkInput,
    chapLinkTitle,
    chapPassingScore,
    chapQuestions,
    chapStatus,
    chapSummary,
    chapTitle,
    chapTrainingHours,
    chapUploadBusy,
    chapVisType,
    chapterModalOpen,
    chapterCollections,
    chapterStorageInvalid,
    caddieSettings,
    closeCollectionModal,
    closeStudyChapter,
    collectionAllowedIds,
    collectionDescription,
    collectionImageBusy,
    collectionImageError,
    collectionImageStorageId,
    collectionModalOpen,
    collectionTitle,
    collectionVisType,
    currentReadingChapter,
    currentUser,
    departments,
    editingChapter,
    editingCollection,
    handleAddChapterLink,
    handleDeleteCollection,
    handleDeleteChapter,
    handleExportQuizResults,
    handleMarkChapterComplete,
    handleMarkVideoWatched,
    handleRemoveChapterAttachment,
    handleSaveChapter,
    handleSaveCollection,
    handleSubmitChapterQuiz,
    handleUploadChapterFiles,
    handleUploadCollectionImage,
    lang,
    isTrainingPreview,
    lockedVideoIds,
    mayRecordLessonProgress,
    openCreateChapter,
    openCreateCollection,
    openEditChapter,
    openEditCollection,
    openStudyChapter,
    progressModalChapter,
    quizAnswers,
    quizExportError,
    quizResult,
    railView,
    readingChapter,
    setChapAllowedDepartments,
    setChapAllowDownload,
    setChapAttachError,
    setChapAttachTab,
    setChapAttachments,
    setChapDesc,
    setChapHasQuiz,
    setChapLinkInput,
    setChapLinkTitle,
    setChapPassingScore,
    setChapQuestions,
    setChapStatus,
    setChapSummary,
    setChapTitle,
    setChapTrainingHours,
    setChapVisType,
    setChapterModalOpen,
    setCollectionAllowedIds,
    setCollectionDescription,
    setCollectionImageStorageId,
    setCollectionTitle,
    setCollectionVisType,
    setOpenCollectionId,
    setProgressModalChapter,
    setQuizAnswers,
    setQuizExportError,
    setQuizResult,
    setStudyStep,
    studyStep,
    t,
    trainingRolePreview,
    setTrainingRolePreview,
    scopedTrainingUsers,
    visibleChapters,
    visibleCollections,
    watchedVideoIds,
  } = useApp();

  const [lessonStatusFilter, setLessonStatusFilter] = useState('all');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [quizPickerOpen, setQuizPickerOpen] = useState(false);
  const [lessonEditorTab, setLessonEditorTab] = useState('details');
  const [lessonTitleError, setLessonTitleError] = useState(false);
  const reviewUsers = (chapter) => eligibleLessonUsers(chapter, chapterCollections, scopedTrainingUsers, caddieSettings);
  const previewChapter = useMemo(() => ({ id: editingChapter?.id || 'lesson-preview', title: '', attachmentsVersion: 1, attachments: chapAttachments }), [editingChapter?.id, chapAttachments]);

  const learnerProgress = useMemo(() => {
    const total = visibleChapters.filter((chapter) => chapter.status !== 'draft').length;
    const completed = visibleChapters.filter((chapter) =>
      (chapter.completedByUserIds || []).includes(currentUser.id)
    ).length;
    return { total, completed };
  }, [currentUser.id, visibleChapters]);

  const filteredActiveCollectionChapters = activeCollectionChapters.filter((chapter) => {
    const completed = (chapter.completedByUserIds || []).includes(currentUser.id);
    return lessonStatusFilter === 'all' ||
      (lessonStatusFilter === 'completed' ? completed : !completed);
  });

  const questionLabel = (count) =>
    lang === 'th' ? `${count} ข้อ` : `${count} ${count === 1 ? 'question' : 'questions'}`;

  return (
    <>
        {railView === 'book' && (
          <main className="order-1 md:order-2 flex-1 p-3 sm:p-6 overflow-y-auto">
            <div className={`mx-auto grid max-w-[1600px] grid-cols-1 items-stretch gap-4 ${!canManageTraining ? 'xl:grid-cols-[260px_minmax(0,1fr)]' : ''}`}>

              {!canManageTraining && (
                <aside className="h-full rounded-2xl border border-gray-200/90 bg-white p-4">
                  <div className="flex items-center gap-2">
                    <ClipboardList className="h-4 w-4 text-[#4B89F3]" />
                    <h2 className="text-sm font-bold text-gray-900">
                      {lang === 'th' ? 'ความคืบหน้าของฉัน' : 'My Progress'}
                    </h2>
                  </div>
                  <p className="mt-2 text-2xl font-bold text-gray-900">
                    {learnerProgress.completed}<span className="text-base font-medium text-gray-400"> / {learnerProgress.total}</span>
                  </p>
                  <p className="mt-1 text-[11px] text-gray-500">
                    {lang === 'th' ? 'บทเรียนที่เรียนจบแล้ว' : 'Lessons completed'}
                  </p>
                  <div className="mt-5 border-t border-gray-100 pt-4">
                    <div className="mb-2 flex items-center gap-1.5 text-xs font-bold text-gray-800">
                      <ListFilter className="h-3.5 w-3.5" />
                      {lang === 'th' ? 'กรองสถานะ' : 'Filter status'}
                    </div>
                    <div className="grid gap-2">
                      {[
                        ['all', lang === 'th' ? 'ทั้งหมด' : 'All'],
                        ['not-completed', lang === 'th' ? 'ยังไม่จบ' : 'Not Completed'],
                        ['completed', lang === 'th' ? 'เรียนจบแล้ว' : 'Completed'],
                      ].map(([value, label]) => (
                        <button
                          key={value}
                          type="button"
                          onClick={() => setLessonStatusFilter(value)}
                          className={`min-h-11 rounded-xl border px-3 text-left text-xs font-semibold transition ${
                            lessonStatusFilter === value
                              ? 'border-blue-200 bg-blue-50 text-blue-700'
                              : 'border-gray-200 text-gray-600 hover:bg-gray-50'
                          }`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </div>
                </aside>
              )}

              <section className="min-w-0 space-y-5">
                {chapterStorageInvalid && (
                  <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
                    {lang === 'th' ? 'ไม่สามารถอ่านข้อมูลบทเรียนที่บันทึกไว้ได้ ระบบจึงหยุดการแก้ไขเพื่อป้องกันข้อมูลเดิม กรุณาตรวจสอบข้อมูลที่เก็บในเบราว์เซอร์' : 'Saved lesson data could not be read. Editing is disabled to protect the existing data. Please check the browser storage.'}
                  </div>
                )}
                {isTrainingPreview && (
                  <div role="status" className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-800">
                    {lang === 'th' ? 'กำลังดูตัวอย่างตามบทบาท ความคืบหน้าและผลแบบทดสอบจะไม่ถูกบันทึก' : 'Role preview is active. Progress and quiz results will not be saved.'}
                  </div>
                )}
                <div className="bg-white rounded-2xl border border-gray-200/90 p-5 shadow-2xs">
                  <nav aria-label={lang === 'th' ? 'เส้นทางการนำทาง' : 'Breadcrumb'} className="mb-2 flex items-center gap-1.5 text-[11px] font-medium text-gray-500">
                    <button type="button" onClick={() => setOpenCollectionId(null)} className="hover:text-[#4B89F3]">
                      {lang === 'th' ? 'ทุกหลักสูตร' : 'All Courses'}
                    </button>
                    {activeCollection && <><ChevronRight className="h-3 w-3" /><span className="max-w-48 truncate text-gray-800">{activeCollection.title}</span></>}
                  </nav>
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h1 className="text-lg sm:text-xl font-bold text-gray-900">
                        {activeCollection?.title || (lang === 'th' ? 'หลักสูตรออนไลน์' : 'E-learning Courses')}
                      </h1>
                      <p className="text-xs text-gray-500 mt-0.5">
                        {activeCollection?.description || t.caddiePageDesc}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                    {canReviewTrainingQuiz && (
                      <button type="button" onClick={() => setQuizPickerOpen(true)} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-purple-200 px-3 text-xs font-semibold text-purple-700 hover:bg-purple-50">
                        <Award className="h-4 w-4" /> {lang === 'th' ? 'ตรวจสอบแบบทดสอบ' : 'Quiz review'}
                      </button>
                    )}
                    {!activeCollection && canEditTrainingLesson && (
                      <button type="button" onClick={openCreateCollection} className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#4B89F3] px-3 text-xs font-semibold text-white hover:bg-[#3A78E2]">
                        <Plus className="h-4 w-4" /> {lang === 'th' ? 'สร้างหลักสูตร' : 'Create course'}
                      </button>
                    )}
                    {currentUser.role === 'admin' && (
                      <label className="inline-flex min-h-11 items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-2.5 text-[11px] font-semibold text-amber-900">
                        <span>{lang === 'th' ? 'ดูตัวอย่างเป็น:' : 'Preview as:'}</span>
                        <select
                          value={trainingRolePreview === 'actual' ? 'admin' : trainingRolePreview}
                          onChange={(event) => setTrainingRolePreview(event.target.value === 'admin' ? 'actual' : event.target.value)}
                          className="bg-transparent outline-none"
                        >
                          <option value="admin">{lang === 'th' ? 'ผู้ดูแลระบบ' : 'Admin'}</option>
                          <option value="editor">{lang === 'th' ? 'ผู้แก้ไขเนื้อหา' : 'Editor'}</option>
                          <option value="user">{lang === 'th' ? 'ผู้เรียน' : 'User'}</option>
                        </select>
                      </label>
                    )}
                    {actualTrainingRole === 'editor' && (
                      <button type="button" onClick={() => setTrainingRolePreview(isTrainingPreview ? 'actual' : 'user')} className="min-h-11 rounded-lg border border-amber-200 bg-amber-50 px-3 text-xs font-semibold text-amber-900 hover:bg-amber-100">
                        {isTrainingPreview
                          ? (lang === 'th' ? 'กลับสู่มุมมองผู้แก้ไข' : 'Return to editor view')
                          : (lang === 'th' ? 'ดูตัวอย่างเป็นผู้เรียน' : 'Preview as Learner')}
                      </button>
                    )}
                    {activeCollection && (
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setOpenCollectionId(null)}
                          className="inline-flex min-h-11 items-center gap-1 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                        >
                          <ChevronLeft className="h-4 w-4" />
                          {lang === 'th' ? 'กลับไปหน้าหมวดหมู่' : 'All courses'}
                        </button>
                        {canEditTrainingLesson && (
                          <button
                            type="button"
                            onClick={() => openCreateChapter(activeCollection.id)}
                            className="inline-flex min-h-11 items-center gap-1.5 rounded-lg bg-[#4B89F3] px-3 py-2 text-xs font-semibold text-white hover:bg-[#3A78E2]"
                          >
                            <Plus className="h-4 w-4" />
                            {lang === 'th' ? 'เพิ่มบทเรียน' : 'Add lesson'}
                          </button>
                        )}
                      </div>
                    )}
                    </div>
                  </div>
                </div>

                {!activeCollection ? (
                  visibleCollections.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-xs text-gray-400">
                      {lang === 'th'
                        ? 'ยังไม่มีหลักสูตรที่คุณมีสิทธิ์เข้าถึง'
                        : 'No courses are available to your account yet.'}
                    </div>
                  ) : (
                    <div className="grid gap-4 lg:grid-cols-2 xl:grid-cols-3">
                      {visibleCollections.map((collection) => {
                        const lessonCount = visibleChapters.filter(
                          (chapter) =>
                            (chapter.collectionId || 'collection-default') ===
                            collection.id
                        ).length;
                        return (
                          <article
                            key={collection.id}
                            className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md"
                          >
                            <button
                              type="button"
                              onClick={() => setOpenCollectionId(collection.id)}
                              className="block w-full text-left"
                            >
                              <div className="h-40 overflow-hidden">
                                <TrainingCollectionCover
                                  fileStorageId={collection.imageStorageId}
                                  title={collection.title}
                                />
                              </div>
                              <div className="p-4">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <h2 className="truncate text-sm font-bold text-gray-900">
                                      {collection.title}
                                    </h2>
                                    <p className="mt-1 line-clamp-2 min-h-8 text-xs text-gray-500">
                                      {collection.description ||
                                        (lang === 'th'
                                          ? 'ไม่มีคำอธิบาย'
                                          : 'No description')}
                                    </p>
                                  </div>
                                  <ChevronRight className="mt-0.5 h-4 w-4 shrink-0 text-gray-400" />
                                </div>
                                <span className="mt-3 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-[11px] font-semibold text-blue-700">
                                  {lessonCount}{' '}
                                  {lang === 'th' ? 'บทเรียน' : 'lessons'}
                                </span>
                              </div>
                            </button>
                            {canEditTrainingLesson && (
                              <div className="flex justify-end gap-2.5 border-t border-gray-100 px-4 py-2">
                                <button
                                  type="button"
                                  onClick={() => openEditCollection(collection)}
                                  className="rounded-lg border border-gray-200 p-2 text-gray-600 hover:bg-gray-50"
                                  aria-label={lang === 'th' ? 'แก้ไขหมวด' : 'Edit course'}
                                >
                                  <Edit3 className="h-3.5 w-3.5" />
                                </button>
                                {canDeleteTrainingCourse && (
                                  <button type="button" onClick={() => setDeleteTarget({ type: 'course', item: collection })} className="rounded-lg border border-rose-200 p-2 text-rose-600 hover:bg-rose-50" aria-label={lang === 'th' ? 'ลบหลักสูตร' : 'Delete course'}>
                                    <Trash2 className="h-3.5 w-3.5" />
                                  </button>
                                )}
                              </div>
                            )}
                          </article>
                        );
                      })}
                      {canEditTrainingLesson && (
                        <button
                          type="button"
                          onClick={openCreateCollection}
                          className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border-2 border-dashed border-blue-200 bg-blue-50/30 p-6 text-sm font-semibold text-blue-700 hover:border-[#4B89F3] hover:bg-blue-50"
                        >
                          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-white shadow-sm">
                            <Plus className="h-6 w-6" />
                          </span>
                          {lang === 'th' ? 'สร้างการ์ดหัวข้อใหม่' : 'Create a course card'}
                        </button>
                      )}
                    </div>
                  )
                ) : (
                  filteredActiveCollectionChapters.length === 0 ? (
                    <div className="rounded-2xl border border-gray-200 bg-white p-10 text-center text-xs text-gray-400">
                      {canEditTrainingLesson
                        ? lang === 'th'
                          ? 'ยังไม่มีบทเรียนในหมวดนี้ เพิ่มบทเรียนได้จากปุ่มด้านบน'
                          : 'This course has no lessons yet. Add one using the button above.'
                        : lang === 'th'
                        ? 'ยังไม่มีบทเรียนในหมวดนี้'
                        : 'No lessons are available in this course yet.'}
                    </div>
                  ) : (
                  <div className="grid gap-3 lg:grid-cols-2">
                    {filteredActiveCollectionChapters.map((chap) => {
                      const isCompletedByMe = (chap.completedByUserIds || []).includes(currentUser.id);
                      const myScore = chap.quizScores?.[currentUser.id];
                      const questionCount = chap.quizQuestions?.length || 0;
                      const canManage = canEditTrainingLesson;

                      return (
                        <article
                          key={chap.id}
                          className={`rounded-2xl border bg-white p-4 transition shadow-2xs ${
                            isCompletedByMe
                              ? 'border-emerald-300 bg-emerald-50/15'
                              : 'border-gray-200/90'
                          }`}
                        >
                          <div className="flex h-full flex-col justify-between gap-4">
                            <div className="min-w-0 space-y-2">
                              <div className="flex flex-wrap items-center gap-2">
                                {isCompletedByMe ? (
                                  <span className="inline-flex items-center gap-1 bg-emerald-100 text-emerald-700 text-xs font-bold px-2.5 py-0.5 rounded-full">
                                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                                    {t.completedBadge}
                                    {typeof myScore === 'number' ? ` (${myScore}%)` : ''}
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 bg-gray-100 text-gray-600 text-xs font-medium px-2.5 py-0.5 rounded-full">
                                    <Clock className="w-3.5 h-3.5" /> {t.pendingBadge}
                                  </span>
                                )}

                                {canManage && (
                                  <span className="text-[11px] bg-blue-50 text-[#4B89F3] px-2 py-0.5 rounded-md font-medium">
                                    {chap.status === 'draft'
                                      ? lang === 'th' ? 'ฉบับร่าง' : 'Draft'
                                      : chap.visibilityType === 'all'
                                      ? t.visibleAll
                                      : chap.visibilityType === 'departments'
                                      ? `${lang === 'th' ? 'แผนก' : 'Departments'}: ${(chap.allowedDepartments || []).join(', ') || '—'}`
                                      : `${t.visibleSpecific} (${scopedTrainingUsers.filter((user) => (chap.allowedUserIds || []).includes(user.id)).length})`}
                                  </span>
                                )}

                                {questionCount > 0 && (
                                  <span className="text-[11px] bg-purple-50 text-purple-700 px-2 py-0.5 rounded-md font-medium flex items-center gap-1">
                                    <Award className="w-3 h-3" /> {lang === 'th' ? 'แบบทดสอบ' : 'Quiz'}: {questionLabel(questionCount)} ({lang === 'th' ? 'ผ่าน' : 'Pass'} {chap.passingScore || 70}%)
                                  </span>
                                )}
                              </div>

                              <h3 className="pt-1 text-sm font-bold text-gray-900">
                                {formatLessonTitle(chap.title)}
                              </h3>
                              <p className="line-clamp-3 text-xs leading-relaxed text-gray-600">
                                {chap.description}
                              </p>

                              {(() => {
                                const chapAtts = normalizeChapterAttachments(chap);
                                if (chapAtts.length === 0) return null;
                                return (
                                  <div className="flex flex-wrap gap-1.5 mt-1.5">
                                    {chapAtts.map((att, attIdx) => (
                                      <span
                                        key={att.id || attIdx}
                                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-0.5 text-[11px] ${attachmentBadgeClass(att)}`}
                                      >
                                        <AttachmentTypeIcon attachment={att} className="h-3 w-3" />
                                        <span className="max-w-[180px] truncate">{att.displayTitle || att.name}</span>
                                      </span>
                                    ))}
                                  </div>
                                );
                              })()}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 border-t border-gray-100 pt-3">
                              <button
                                onClick={() => openStudyChapter(chap)}
                                className="min-h-11 bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                              >
                                <BookOpen className="w-3.5 h-3.5" />
                                {isCompletedByMe
                                  ? (lang === 'th' ? 'ทบทวนบทเรียน' : 'Review Lesson')
                                  : questionCount > 0
                                  ? (lang === 'th' ? 'เรียนและทำแบบทดสอบ' : 'Study & Quiz')
                                  : (lang === 'th' ? 'เริ่มเรียน' : 'Start Lesson')}
                              </button>

                              {canManage && (
                                <div className="flex items-center gap-2.5">
                                  <button
                                    onClick={() => openEditChapter(chap)}
                                    type="button"
                                    aria-label={lang === 'th' ? 'แก้ไขบทเรียน' : 'Edit lesson'}
                                    className="p-2 rounded-xl border border-gray-200 hover:bg-gray-50 text-gray-600"
                                  >
                                    <Edit3 className="w-3.5 h-3.5" />
                                  </button>
                                  {canDeleteTrainingLesson && (
                                    <button type="button" onClick={() => setDeleteTarget({ type: 'lesson', item: chap })} className="rounded-xl border border-rose-200 p-2 text-rose-600 hover:bg-rose-50" aria-label={lang === 'th' ? 'ลบบทเรียน' : 'Delete lesson'}>
                                      <Trash2 className="h-3.5 w-3.5" />
                                    </button>
                                  )}
                                </div>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
                  </div>
                  )
                )}
              </section>
            </div>
          </main>
        )}
      {deleteTarget && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/45 p-4" role="dialog" aria-modal="true" aria-labelledby="delete-dialog-title">
          <div className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="flex items-start gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-rose-50 text-rose-600"><Trash2 className="h-5 w-5" /></span>
              <div>
                <h2 id="delete-dialog-title" className="text-sm font-bold text-gray-900">
                  {deleteTarget.type === 'course'
                    ? (lang === 'th' ? 'ยืนยันการลบหลักสูตร' : 'Delete course?')
                    : (lang === 'th' ? 'ยืนยันการลบบทเรียน' : 'Delete lesson?')}
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-gray-600">
                  {deleteTarget.type === 'course'
                    ? (lang === 'th'
                      ? `การลบ “${deleteTarget.item.title}” จะลบบทเรียนและสื่อภายในหลักสูตรนี้ทั้งหมด การดำเนินการนี้ย้อนกลับไม่ได้`
                      : `Deleting “${deleteTarget.item.title}” also removes all lessons and media in it. This cannot be undone.`)
                    : (lang === 'th'
                      ? `การลบ “${formatLessonTitle(deleteTarget.item.title)}” จะลบสื่อที่อัปโหลดไว้ด้วย การดำเนินการนี้ย้อนกลับไม่ได้`
                      : `Deleting “${formatLessonTitle(deleteTarget.item.title)}” also removes its uploaded media. This cannot be undone.`)}
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setDeleteTarget(null)} className="min-h-11 rounded-xl border border-gray-200 px-4 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                {t.cancel}
              </button>
              <button
                type="button"
                onClick={() => {
                  if (deleteTarget.type === 'course') handleDeleteCollection(deleteTarget.item);
                  else handleDeleteChapter(deleteTarget.item);
                  setDeleteTarget(null);
                }}
                className="min-h-11 rounded-xl bg-rose-600 px-4 text-xs font-semibold text-white hover:bg-rose-700"
              >
                {lang === 'th' ? 'ลบถาวร' : 'Delete permanently'}
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ==================== MODAL: CREATE / EDIT E-LEARNING COURSE CARD ==================== */}
      {collectionModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) closeCollectionModal();
          }}
        >
          <form
            onSubmit={handleSaveCollection}
            className="max-h-[92vh] w-full max-w-xl space-y-4 overflow-y-auto rounded-2xl bg-white p-5 shadow-xl"
          >
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-gray-900">
                {editingCollection
                  ? lang === 'th'
                    ? 'แก้ไขการ์ดหัวข้อ'
                    : 'Edit course card'
                  : lang === 'th'
                  ? 'สร้างการ์ดหัวข้อ'
                  : 'Create course card'}
              </h3>
              <button type="button" onClick={closeCollectionModal}>
                <X className="h-4 w-4 text-gray-400" />
              </button>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-700">
                {lang === 'th' ? 'ชื่อหัวข้อ *' : 'Course title *'}
              </label>
              <input
                type="text"
                required
                value={collectionTitle}
                onChange={(event) => setCollectionTitle(event.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-xs focus:border-[#4B89F3] focus:outline-none"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-gray-700">
                {lang === 'th' ? 'คำอธิบาย' : 'Description'}
              </label>
              <textarea
                rows={2}
                value={collectionDescription}
                onChange={(event) => setCollectionDescription(event.target.value)}
                className="w-full rounded-lg border border-gray-200 px-3 py-2.5 text-xs focus:border-[#4B89F3] focus:outline-none"
              />
            </div>

            <div className="space-y-2">
              <label className="block text-xs font-semibold text-gray-700">
                {lang === 'th' ? 'ภาพประกอบบนการ์ด' : 'Card cover image'}
              </label>
              <div className="h-40 overflow-hidden rounded-xl border border-gray-200">
                <TrainingCollectionCover
                  fileStorageId={collectionImageStorageId}
                  title={collectionTitle}
                />
              </div>
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-gray-200 px-3 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                <ImageIcon className="h-4 w-4 text-[#4B89F3]" />
                {collectionImageBusy
                  ? lang === 'th'
                    ? 'กำลังอัปโหลด...'
                    : 'Uploading...'
                  : lang === 'th'
                  ? 'เลือกรูปภาพ'
                  : 'Choose image'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleUploadCollectionImage}
                  disabled={collectionImageBusy}
                  className="hidden"
                />
              </label>
              {collectionImageStorageId && (
                <button
                  type="button"
                  onClick={() => {
                    if (collectionImageStorageId !== editingCollection?.imageStorageId) {
                      deleteTrainingFile(collectionImageStorageId).catch((error) =>
                        console.error('Could not remove the e-learning card image:', error)
                      );
                    }
                    setCollectionImageStorageId('');
                  }}
                  className="ml-2 text-xs font-medium text-rose-600 hover:underline"
                >
                  {lang === 'th' ? 'นำรูปออก' : 'Remove image'}
                </button>
              )}
              {collectionImageError && (
                <p className="text-xs text-rose-600">{collectionImageError}</p>
              )}
            </div>

            <div className="space-y-2 rounded-xl border border-gray-200 bg-gray-50 p-3">
              <label className="block text-xs font-semibold text-gray-700">
                {lang === 'th' ? 'ผู้ที่เห็นการ์ดหัวข้อนี้' : 'Who can see this course?'}
              </label>
              <select
                value={collectionVisType}
                onChange={(event) => setCollectionVisType(event.target.value)}
                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-xs text-gray-700 focus:border-[#4B89F3] focus:outline-none"
              >
                <option value="all">{t.visEveryone}</option>
                <option value="specific">
                  {lang === 'th' ? 'เลือกพนักงาน' : 'Select employees'}
                </option>
              </select>
              {collectionVisType === 'specific' && (
                <MultiSelectDropdown
                  options={scopedTrainingUsers.map((user) => ({
                    value: user.id,
                    label: user.fullName,
                    description: `${lang === 'th' ? 'รหัสพนักงาน' : 'Employee ID'}: ${user.empId} • ${user.position || ''} • ⛳ ${resolveUserCourse(user) || '—'}`,
                  }))}
                  value={collectionAllowedIds}
                  onChange={setCollectionAllowedIds}
                  placeholder={
                    lang === 'th' ? 'เลือกผู้ที่มีสิทธิ์เห็น' : 'Choose who can view'
                  }
                  lang={lang}
                />
              )}
            </div>

            <div className="flex justify-end gap-2 border-t border-gray-100 pt-3">
              <button
                type="button"
                onClick={closeCollectionModal}
                className="rounded-lg border border-gray-200 px-3.5 py-2 text-xs text-gray-600 hover:bg-gray-50"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                disabled={collectionImageBusy}
                className="rounded-lg bg-[#4B89F3] px-4 py-2 text-xs font-semibold text-white hover:bg-[#3A78E2] disabled:cursor-not-allowed disabled:opacity-50"
              >
                {editingCollection
                  ? t.saveChanges
                  : lang === 'th'
                  ? 'สร้างการ์ด'
                  : t.create}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: CREATE / EDIT E-LEARNING LESSON + QUIZ BUILDER ==================== */}
      {chapterModalOpen && (
        <div
          className="fixed inset-0 z-[65] bg-white"
          role="dialog"
          aria-modal="true"
          aria-label={editingChapter ? t.editChapterBtn : t.createChapterBtn}
        >
          <form
            onSubmit={(event) => {
              if (!chapTitle.trim()) {
                event.preventDefault();
                setLessonEditorTab('details');
                setLessonTitleError(true);
                return;
              }
              setLessonTitleError(false);
              handleSaveChapter(event);
            }}
            className="flex h-full w-full flex-col overflow-hidden bg-white"
          >
            <div className="sticky top-0 z-10 flex shrink-0 justify-between items-center border-b border-gray-100 bg-white px-5 py-4">
              <h3 className="text-sm font-bold text-gray-900">
                {editingChapter ? t.editChapterBtn : t.createChapterBtn}
              </h3>
              <button type="button" onClick={() => setChapterModalOpen(false)} aria-label={lang === 'th' ? 'ปิด' : 'Close'} className="flex h-11 w-11 items-center justify-center rounded-lg hover:bg-gray-100">
                <X className="w-5 h-5 text-gray-500" />
              </button>
            </div>

            <div className="grid min-h-0 flex-1 overflow-y-auto lg:grid-cols-2 lg:overflow-hidden">
            <div className="flex min-h-[520px] min-w-0 flex-col border-r border-gray-200 lg:min-h-0">
            <div className="flex shrink-0 gap-1 overflow-x-auto border-b border-gray-100 bg-gray-50 px-4 py-2 text-xs font-semibold">
              {[
                ['details', lang === 'th' ? 'ข้อมูลบทเรียน' : 'Lesson details'],
                ['media', lang === 'th' ? 'สื่อการเรียน' : 'Learning media'],
                ['access', lang === 'th' ? 'สิทธิ์การเข้าถึง' : 'Access'],
                ['quiz', lang === 'th' ? 'แบบทดสอบ' : 'Quiz'],
              ].map(([tab, label]) => (
                <button key={tab} type="button" onClick={() => setLessonEditorTab(tab)} className={`min-h-10 shrink-0 rounded-lg px-3 ${lessonEditorTab === tab ? 'bg-white text-[#2563eb] shadow-sm' : 'text-gray-600 hover:bg-white/60'}`}>
                  {label}
                </button>
              ))}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto space-y-3.5 px-5 py-4 text-xs">
              {lessonEditorTab === 'details' && <>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  {lang === 'th' ? 'ชื่อบทเรียน *' : 'Lesson title *'}
                </label>
                <input
                  type="text"
                  placeholder={
                    lang === 'th' ? 'เช่น ความปลอดภัยในสนามกอล์ฟ' : 'e.g., Golf Course Safety Rules'
                  }
                  value={chapTitle}
                  onChange={(e) => { setChapTitle(e.target.value); setLessonTitleError(false); }}
                  className="w-full border border-gray-200 rounded-lg p-2.5"
                />
                {lessonTitleError && <p role="alert" className="mt-1 text-rose-600">{lang === 'th' ? 'กรุณากรอกชื่อบทเรียน' : 'Please enter a lesson title.'}</p>}
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  {t.chapterTrainingHours}
                </label>
                <select
                  value={chapTrainingHours}
                  onChange={(event) => setChapTrainingHours(event.target.value)}
                  className="w-full border border-gray-200 rounded-lg bg-white p-2.5"
                >
                  <option value="">{t.chapterNoTrainingHours}</option>
                  {[0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4].map((hours) => (
                    <option key={hours} value={hours}>
                      {hours} {t.hoursUnit}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">
                  {lang === 'th' ? 'คำอธิบายสั้น' : 'Short summary'}
                </label>
                <textarea
                  rows={2}
                  placeholder={lang === 'th' ? 'สรุปสิ่งที่ผู้เรียนจะได้จากบทเรียนนี้' : 'Briefly describe what learners will take away'}
                  value={chapSummary}
                  onChange={(e) => setChapSummary(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg p-2.5"
                />
              </div>

              <div>
                <label className="block font-semibold text-gray-700 mb-1">{lang === 'th' ? 'เนื้อหาบทเรียน' : 'Lesson content'}</label>
                <textarea
                  rows={3}
                  placeholder={lang === 'th' ? 'ใส่รายละเอียดหรือคำแนะนำสำหรับผู้เรียน' : 'Add lesson details or guidance for learners'}
                  value={chapDesc}
                  onChange={(e) => setChapDesc(e.target.value)}
                  className="w-full border border-gray-200 rounded-lg p-2.5"
                />
              </div>

              <div className="rounded-xl border border-gray-200 bg-gray-50 p-3">
                <span className="block font-semibold text-gray-700">{lang === 'th' ? 'สถานะบทเรียน' : 'Lesson status'}</span>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {[['draft', lang === 'th' ? 'ฉบับร่าง' : 'Draft'], ['published', lang === 'th' ? 'เผยแพร่แล้ว' : 'Published']].map(([value, label]) => (
                    <button key={value} type="button" onClick={() => setChapStatus(value)} className={`min-h-11 rounded-lg border px-3 text-left font-semibold ${chapStatus === value ? 'border-blue-300 bg-blue-50 text-blue-700' : 'border-gray-200 bg-white text-gray-600'}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              </>}

              {lessonEditorTab === 'media' && (
              <div className="p-3.5 rounded-xl border border-blue-200/80 bg-blue-50/30 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="block font-bold text-gray-800">
                    {lang === 'th'
                      ? 'วิดีโอและเอกสารประกอบการอบรม'
                      : 'Training Videos and Materials'}
                  </label>
                  <div className="inline-flex rounded-lg bg-white border border-gray-200 p-0.5 text-[11px] font-semibold">
                    <button
                      type="button"
                      onClick={() => {
                        setChapAttachTab('upload');
                        setChapAttachError('');
                      }}
                      className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition ${
                        chapAttachTab === 'upload'
                          ? 'bg-[#4B89F3] text-white'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Upload className="w-3 h-3" />
                      <span>{lang === 'th' ? 'อัปโหลดไฟล์' : 'Upload File'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setChapAttachTab('google');
                        setChapAttachError('');
                      }}
                      className={`px-2.5 py-1 rounded-md flex items-center gap-1 cursor-pointer transition ${
                        chapAttachTab === 'google'
                          ? 'bg-[#4B89F3] text-white'
                          : 'text-gray-600 hover:text-gray-900'
                      }`}
                    >
                      <Globe className="w-3 h-3" />
                      <span>{lang === 'th' ? 'ลิงก์ Google / เว็บ' : 'Google / Web Link'}</span>
                    </button>
                  </div>
                </div>

                {chapAttachTab === 'upload' ? (
                  <div className="space-y-1.5">
                    <label
                      onDragOver={(event) => event.preventDefault()}
                      onDrop={(event) => { event.preventDefault(); handleUploadChapterFiles(event); }}
                      className="flex flex-col items-center justify-center border-2 border-dashed border-blue-200 hover:border-[#4B89F3] bg-white rounded-xl p-4 cursor-pointer transition text-center"
                    >
                      <Upload className="w-5 h-5 text-[#4B89F3] mb-1" />
                      <span className="text-xs font-semibold text-gray-800">
                        {chapUploadBusy
                          ? lang === 'th'
                            ? 'กำลังบันทึกไฟล์...'
                            : 'Saving files...'
                          : lang === 'th'
                          ? 'ลากไฟล์มาวาง หรือคลิกเพื่อเลือกไฟล์'
                          : 'Drag and drop files, or click to select'}
                      </span>
                      <span className="text-[11px] text-gray-500 mt-0.5">
                        {lang === 'th'
                          ? 'รองรับไฟล์ PDF, เอกสารสำนักงาน, ข้อความ, รูปภาพ และวิดีโอ (.mp4, .webm, .mov) — ไม่เกิน 250 MB ต่อไฟล์'
                          : 'PDF, Office, Text, image, and video (.mp4, .webm, .mov) — max 250 MB per file'}
                      </span>
                      <input
                        type="file"
                        multiple
                        accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.md,.png,.jpg,.jpeg,.webp,.gif,.mp4,.m4v,.mov,.webm,.ogv,.ogg,video/*"
                        onChange={handleUploadChapterFiles}
                        disabled={chapUploadBusy}
                        className="hidden"
                      />
                    </label>
                  </div>
                ) : (
                  <div className="space-y-2 bg-white p-3 rounded-xl border border-gray-200">
                    <input
                      type="text"
                      placeholder={
                        lang === 'th'
                          ? 'ชื่อเอกสาร (ไม่บังคับ) เช่น คู่มือแคดดี้ Google Docs'
                          : 'Display title (optional), e.g. Training Sheet'
                      }
                      value={chapLinkTitle}
                      onChange={(e) => setChapLinkTitle(e.target.value)}
                      className="w-full text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                    />
                    <div className="flex gap-2">
                      <input
                        type="url"
                        placeholder={lang === 'th' ? 'https://docs.google.com/document/d/... หรือลิงก์อื่น' : 'https://docs.google.com/document/d/... or another link'}
                        value={chapLinkInput}
                        onChange={(e) => setChapLinkInput(e.target.value)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            handleAddChapterLink();
                          }
                        }}
                        className="flex-1 text-xs border border-gray-200 rounded-lg px-3 py-2 focus:outline-none focus:border-[#4B89F3]"
                      />
                      <button
                        type="button"
                        onClick={handleAddChapterLink}
                        className="px-3.5 py-2 rounded-lg bg-[#4B89F3] hover:bg-[#3A78E2] text-white text-xs font-semibold shrink-0 cursor-pointer"
                      >
                        + {lang === 'th' ? 'เพิ่มลิงก์' : 'Add Link'}
                      </button>
                    </div>
                    <p className="text-[11px] text-gray-500">
                      {lang === 'th'
                        ? 'รองรับ Google Docs, Google Sheets, Google Slides, Google Forms, Google Drive และลิงก์ PDF/YouTube (แนะนำให้ตั้งสิทธิ์แชร์ใน Google เป็น "ทุกคนที่มีลิงก์ดูได้")'
                        : 'Supports Google Docs, Sheets, Slides, Forms, Drive, PDF URLs, and YouTube. Set Google sharing to "Anyone with the link can view".'}
                    </p>
                  </div>
                )}

                {chapAttachError && (
                  <div className="text-[11px] text-rose-700 bg-rose-50 border border-rose-200 px-3 py-2 rounded-lg">
                    {chapAttachError}
                  </div>
                )}

                {chapAttachments.length > 0 && (
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-gray-600">
                      {lang === 'th' ? `ไฟล์และลิงก์ที่แนบไว้ (${chapAttachments.length})` : `Attached Materials (${chapAttachments.length})`}
                    </div>
                    {chapAttachments.map((att, index) => (
                      <div
                        key={att.id}
                        className="space-y-2 bg-white border border-gray-200 rounded-lg px-3 py-2 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                        <div className="flex min-w-0 flex-1 items-center gap-2">
                          <AttachmentTypeIcon attachment={att} />
                          <input
                            value={att.displayTitle || att.name}
                            onChange={(event) => setChapAttachments((current) => current.map((item) => item.id === att.id ? { ...item, displayTitle: event.target.value } : item))}
                            aria-label={lang === 'th' ? 'ชื่อแสดงผลของสื่อ' : 'Media display title'}
                            className="min-w-0 flex-1 rounded border border-gray-200 px-2 py-1 font-medium text-gray-800"
                          />
                          {att.size > 0 && (
                            <span className="text-[10px] text-gray-400 shrink-0">
                              ({formatFileSize(att.size)})
                            </span>
                          )}
                          {att.sourceType === 'placeholder' && (
                            <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 border border-amber-200 shrink-0">
                              {lang === 'th' ? 'ตัวอย่าง' : 'Sample'}
                            </span>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                        <button type="button" disabled={index === 0} onClick={() => setChapAttachments((current) => current.map((item, itemIndex) => itemIndex === index - 1 ? current[index] : itemIndex === index ? current[index - 1] : item))} className="rounded p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-30" title={lang === 'th' ? 'เลื่อนขึ้น' : 'Move up'}><ChevronUp className="h-3.5 w-3.5" /></button>
                        <button type="button" disabled={index === chapAttachments.length - 1} onClick={() => setChapAttachments((current) => current.map((item, itemIndex) => itemIndex === index + 1 ? current[index] : itemIndex === index ? current[index + 1] : item))} className="rounded p-1 text-gray-500 hover:bg-gray-100 disabled:opacity-30" title={lang === 'th' ? 'เลื่อนลง' : 'Move down'}><ChevronDown className="h-3.5 w-3.5" /></button>
                        <button
                          type="button"
                          onClick={() => handleRemoveChapterAttachment(att)}
                          className="p-1 text-gray-400 hover:text-rose-600 rounded cursor-pointer shrink-0"
                          title={lang === 'th' ? 'ลบรายการนี้' : 'Remove'}
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                        </div>
                        </div>
                        <label className="block text-[11px] font-semibold text-gray-600">
                          {lang === 'th' ? 'คำอธิบายสื่อนี้' : 'Description for this media'}
                          <textarea rows={2} value={att.description || ''} onChange={(event) => setChapAttachments((current) => current.map((item) => item.id === att.id ? { ...item, description: event.target.value } : item))} placeholder={lang === 'th' ? 'อธิบายเอกสาร วิดีโอ หรือลิงก์นี้' : 'Describe this document, video, or link'} className="mt-1 w-full rounded-lg border border-gray-200 px-2 py-2 font-normal text-gray-800" />
                        </label>
                      </div>
                    ))}
                  </div>
                )}
              </div>
              )}

              {/* Access Control */}
              {lessonEditorTab === 'access' && (
              <div className="p-3 bg-gray-50 rounded-xl border border-gray-200 space-y-2">
                <span className="block font-bold text-gray-800">{lang === 'th' ? 'แผนก' : 'Department'}</span>
                <MultiSelectDropdown
                  options={[
                    { value: ALL_DEPARTMENTS_OPTION, label: lang === 'th' ? 'ทุกแผนก' : 'All departments' },
                    ...Array.from(new Set([...departments, ...chapAllowedDepartments])).map((department) => ({ value: department, label: department })),
                  ]}
                  value={chapVisType === 'all' ? [ALL_DEPARTMENTS_OPTION] : chapVisType === 'departments' ? chapAllowedDepartments : []}
                  onChange={(selected) => {
                    const next = getDepartmentAccessSelection(chapVisType, selected);
                    setChapVisType(next.visibilityType);
                    setChapAllowedDepartments(next.departments);
                  }}
                  placeholder={chapVisType === 'specific' ? (lang === 'th' ? 'สิทธิ์รายบุคคลเดิม' : 'Existing individual access') : (lang === 'th' ? 'เลือกแผนก' : 'Choose departments')}
                  ariaLabel={lang === 'th' ? 'แผนก' : 'Department'}
                  showCheckboxes
                  lang={lang}
                />
                {chapVisType === 'specific' ? <p className="text-[11px] text-amber-800">{lang === 'th' ? 'บทเรียนนี้ยังใช้สิทธิ์รายบุคคลเดิม การเลือกแผนกจะเปลี่ยนสิทธิ์เมื่อบันทึก' : 'This lesson retains its existing individual access. Selecting departments changes access when saved.'}</p> : <p className="text-[11px] text-gray-500">{lang === 'th' ? 'เลือกได้หลายแผนก ผู้เรียนนอกแผนกที่เลือกจะไม่บันทึกความคืบหน้า' : 'Choose multiple departments. Progress is not recorded for learners outside the selection.'}</p>}
                {chapVisType === 'departments' && chapAllowedDepartments.length === 0 && <p role="status" className="text-[11px] font-semibold text-amber-700">{lang === 'th' ? 'ยังไม่ได้เลือกแผนก ผู้เรียนจะไม่เห็นบทเรียนนี้' : 'No departments are selected. Learners will not see this lesson.'}</p>}
                <label className="mt-3 flex min-h-11 cursor-pointer items-center justify-between gap-3 rounded-lg border border-gray-200 bg-white px-3 py-2">
                  <span><span className="block font-semibold text-gray-800">{lang === 'th' ? 'อนุญาตให้ผู้เรียนดาวน์โหลด' : 'Allow download for learners'}</span><span className="block text-[11px] text-gray-500">{lang === 'th' ? 'ผู้ดูแลระบบและผู้แก้ไขเนื้อหาดาวน์โหลดได้เสมอ' : 'Admins and editors can always download.'}</span></span>
                  <input type="checkbox" checked={chapAllowDownload} onChange={(event) => setChapAllowDownload(event.target.checked)} className="h-4 w-4 accent-[#4B89F3]" />
                </label>
              </div>
              )}

              {/* Post-Test Quiz Builder */}
              {lessonEditorTab === 'quiz' && (
              <div className="p-3.5 bg-purple-50/40 rounded-xl border border-purple-200 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <div className="font-bold text-purple-900 flex items-center gap-1.5">
                      <Award className="w-4 h-4 text-purple-600" />
                      {lang === 'th'
                        ? 'แบบทดสอบท้ายบทเรียน'
                        : 'Lesson Post-Test Quiz'}
                    </div>
                    <div className="text-[11px] text-purple-700">
                      {lang === 'th'
                        ? 'ผู้เรียนต้องสอบผ่านเพื่อบันทึกสถานะเรียนจบบทนี้'
                        : 'Learners must pass this quiz to complete the lesson.'}
                    </div>
                  </div>

                  <select
                    value={chapHasQuiz ? 'yes' : 'no'}
                    onChange={(event) => {
                      const enabled = event.target.value === 'yes';
                      setChapHasQuiz(enabled);
                      if (enabled && chapQuestions.length === 0) {
                        setChapQuestions([
                          {
                            id: `q-${Date.now()}`,
                            question: '',
                            options: ['', '', '', ''],
                            correctIndex: 0,
                          },
                        ]);
                      }
                    }}
                    className="rounded-lg border border-purple-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700"
                  >
                    <option value="yes">{t.chapterHasQuiz}</option>
                    <option value="no">{t.chapterNoQuiz}</option>
                  </select>
                </div>

                {chapHasQuiz && (
                  <>
                    <div className="flex items-center gap-2">
                      <span className="text-[11px] font-semibold text-gray-700">
                        {lang === 'th' ? 'คะแนนผ่าน (%):' : 'Passing score (%):'}
                      </span>
                      <input
                        type="number"
                        min="1"
                        max="100"
                        value={chapPassingScore}
                        onChange={(e) => setChapPassingScore(e.target.value)}
                        className="w-16 border border-gray-300 rounded px-2 py-1 text-center bg-white"
                      />
                    </div>
                    {chapQuestions.map((q, qIdx) => (
                      <div
                        key={q.id}
                        className="bg-white p-3 rounded-xl border border-purple-100 space-y-2"
                      >
                        <div className="flex items-center justify-between">
                          <span className="font-bold text-purple-800">
                            {lang === 'th' ? `คำถามข้อที่ ${qIdx + 1}` : `Question ${qIdx + 1}`}
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              setChapQuestions(chapQuestions.filter((item) => item.id !== q.id))
                            }
                            className="text-rose-500 hover:underline text-[11px]"
                          >
                            {lang === 'th' ? 'ลบ' : 'Remove'}
                          </button>
                        </div>
                        <input
                          type="text"
                          placeholder={lang === 'th' ? 'พิมพ์คำถามแบบทดสอบ...' : 'Enter quiz question...'}
                          value={q.question}
                          onChange={(e) =>
                            setChapQuestions(
                              chapQuestions.map((item) =>
                                item.id === q.id ? { ...item, question: e.target.value } : item
                              )
                            )
                          }
                          className="w-full border border-gray-200 rounded-lg p-2"
                        />
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                          {q.options.map((opt, optIdx) => (
                            <div key={optIdx} className="flex items-center gap-1.5">
                              <input
                                type="radio"
                                name={`correct-${q.id}`}
                                checked={q.correctIndex === optIdx}
                                onChange={() =>
                                  setChapQuestions(
                                    chapQuestions.map((item) =>
                                      item.id === q.id
                                        ? { ...item, correctIndex: optIdx }
                                        : item
                                    )
                                  )
                                }
                                title={lang === 'th' ? 'กำหนดเป็นคำตอบที่ถูกต้อง' : 'Mark as correct answer'}
                              />
                              <input
                                type="text"
                                placeholder={`${lang === 'th' ? 'ตัวเลือก' : 'Choice'} ${String.fromCharCode(65 + optIdx)}`}
                                value={opt}
                                onChange={(e) => {
                                  const updatedOpts = [...q.options];
                                  updatedOpts[optIdx] = e.target.value;
                                  setChapQuestions(
                                    chapQuestions.map((item) =>
                                      item.id === q.id
                                        ? { ...item, options: updatedOpts }
                                        : item
                                    )
                                  );
                                }}
                                className="flex-1 border border-gray-200 rounded-lg px-2.5 py-1.5"
                              />
                            </div>
                          ))}
                        </div>
                      </div>
                    ))}

                    <button
                      type="button"
                      onClick={() =>
                        setChapQuestions([
                          ...chapQuestions,
                          {
                            id: `q-${Date.now()}`,
                            question: '',
                            options: ['', '', '', ''],
                            correctIndex: 0,
                          },
                        ])
                      }
                      className="bg-purple-600 hover:bg-purple-700 text-white text-[11px] font-semibold px-3 py-1.5 rounded-lg inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" /> {lang === 'th' ? 'เพิ่มคำถาม' : 'Add Quiz Question'}
                    </button>
                  </>
                )}
              </div>
              )}
            </div>

            </div>
            <aside className="min-w-0 bg-gray-50 p-4 sm:p-6 lg:min-h-0 lg:overflow-y-auto" aria-label={lang === 'th' ? 'ตัวอย่างบทเรียน' : 'Lesson preview'}>
              <div className="mx-auto max-w-3xl space-y-4">
                <div><h2 className="text-sm font-bold text-gray-700">{lang === 'th' ? 'ตัวอย่างบทเรียน' : 'Lesson preview'}</h2><p className="mt-1 text-xs text-gray-500">{lang === 'th' ? 'แสดงตัวอย่างจากข้อมูลที่กำลังแก้ไข' : 'Preview the current, unsaved changes.'}</p></div>
                <div className="rounded-xl border border-gray-200 bg-white p-4"><h3 className="text-lg font-bold text-gray-900">{chapTitle || (lang === 'th' ? 'ชื่อบทเรียน' : 'Lesson title')}</h3>{chapSummary && <p className="mt-2 whitespace-pre-line text-sm text-gray-600">{chapSummary}</p>}{chapDesc && chapDesc !== chapSummary && <p className="mt-2 whitespace-pre-line text-sm text-gray-600">{chapDesc}</p>}</div>
                {chapAttachments.length ? <TrainingDocumentViewer chapter={previewChapter} lang={lang} canDownload={false} /> : <div className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-500">{lang === 'th' ? 'เพิ่มสื่อเพื่อดูตัวอย่างเอกสารหรือวิดีโอ' : 'Add media to preview a document or video.'}</div>}
                {chapHasQuiz && <div className="rounded-xl border border-purple-100 bg-white p-4"><h3 className="font-semibold text-purple-900">{lang === 'th' ? 'ตัวอย่างแบบทดสอบ' : 'Quiz preview'}</h3>{chapQuestions.filter((question) => question.question.trim()).map((question, index) => <div key={question.id} className="mt-3 text-xs text-gray-700"><p className="font-semibold">{index + 1}. {question.question}</p><ul className="mt-1 space-y-1">{question.options.filter((option) => option.trim()).map((option, optionIndex) => <li key={optionIndex}>○ {option}</li>)}</ul></div>)}</div>}
              </div>
            </aside>
            </div>

            <div className="sticky bottom-0 flex shrink-0 justify-end gap-2 border-t border-gray-100 bg-white px-5 py-3">
              <button
                type="button"
                onClick={() => setChapterModalOpen(false)}
                className="px-3 py-1.5 text-xs border border-[#D5D5D5] rounded-lg"
              >
                {t.cancel}
              </button>
              <button
                type="submit"
                className="px-4 py-1.5 text-xs bg-[#4B89F3] text-white rounded-lg font-semibold"
              >
                {t.save}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ==================== MODAL: STUDY CHAPTER & TAKE QUIZ ==================== */}
      {readingChapter && (
        <div className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-[#f6f7fa]">
          <header className="flex shrink-0 items-center justify-between gap-4 border-b border-gray-200 bg-white px-5 py-4 sm:px-8">
            <div className="flex min-w-0 items-center gap-3">
              <span className="shrink-0 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-600">
                {lang === 'th' ? 'บทเรียนออนไลน์' : 'E-learning'}
              </span>
              <div className="min-w-0">
                <p className="text-[11px] font-medium text-gray-500">
                  {studyStep === 'lesson'
                    ? lang === 'th' ? 'บทเรียน' : 'Lesson'
                    : studyStep === 'quiz'
                    ? lang === 'th' ? 'แบบทดสอบท้ายบท' : 'Post-Test Quiz'
                    : lang === 'th' ? 'ผลแบบทดสอบ' : 'Quiz Result'}
                </p>
                <h1 className="truncate text-base font-bold text-gray-900 sm:text-lg">
                  {formatLessonTitle(readingChapter.title)}
                </h1>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
            {isTrainingPreview && (
              <span className="hidden rounded-lg bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-800 sm:inline">
                {lang === 'th' ? 'ดูตัวอย่าง: ไม่บันทึกผล' : 'Preview: progress is not saved'}
              </span>
            )}
            {canEditTrainingLesson && (
              <button type="button" onClick={() => { setLessonEditorTab('details'); setLessonTitleError(false); openEditChapter(currentReadingChapter); }} className="inline-flex h-11 items-center gap-1.5 rounded-lg border border-gray-200 px-3 text-xs font-semibold text-gray-700 hover:bg-gray-50">
                <Edit3 className="h-4 w-4" /> {t.editChapterBtn}
              </button>
            )}
            <button
              type="button"
              onClick={closeStudyChapter}
              aria-label={lang === 'th' ? 'ปิดบทเรียน' : 'Close lesson'}
              className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:bg-gray-50"
            >
              <X className="h-4 w-4" />
            </button>
            </div>
          </header>
          {!isTrainingPreview && currentReadingChapter && !mayRecordLessonProgress(currentReadingChapter) && <p role="status" className="shrink-0 border-b border-amber-200 bg-amber-50 px-5 py-2 text-xs text-amber-900">{lang === 'th' ? 'บัญชีนี้อยู่นอกกลุ่มเป้าหมาย จึงไม่บันทึกความคืบหน้าหรือผลแบบทดสอบ' : 'This account is outside the target audience, so progress and quiz results are not recorded.'}</p>}

          <div className="flex min-h-0 flex-1 flex-col overflow-hidden">
            {/* STEP 1: LESSON CONTENT */}
            {studyStep === 'lesson' && (
              <>
                {(currentReadingChapter.summary || currentReadingChapter.description) && (
                  <details className="shrink-0 border-b border-gray-200 bg-white px-5 py-2 text-xs text-gray-600 sm:px-8">
                    <summary className="cursor-pointer font-semibold text-gray-700">{lang === 'th' ? 'รายละเอียดบทเรียน' : 'Lesson details'}</summary>
                    {currentReadingChapter.summary && <p className="mt-2 whitespace-pre-line">{currentReadingChapter.summary}</p>}
                    {currentReadingChapter.description && currentReadingChapter.description !== currentReadingChapter.summary && <p className="mt-2 whitespace-pre-line">{currentReadingChapter.description}</p>}
                  </details>
                )}
                <TrainingDocumentViewer
                  key={readingChapter.id}
                  chapter={currentReadingChapter}
                  lang={lang}
                  lockedVideoIds={lockedVideoIds}
                  watchedVideoIds={watchedVideoIds}
                  studyLayout
                  canDownload={canDownloadTrainingMedia}
                  onMarkLessonComplete={() => readingChapter.quizQuestions?.length > 0 ? setStudyStep('quiz') : handleMarkChapterComplete(readingChapter.id, 100)}
                  onVideoWatched={(videoId) =>
                    handleMarkVideoWatched(readingChapter.id, videoId)
                  }
                />

                <div className="flex shrink-0 flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-white px-5 py-3.5 sm:px-8">
                  <span className="text-xs text-gray-500">
                    {readingChapter.quizQuestions?.length > 0
                      ? lang === 'th'
                        ? `แบบทดสอบ ${readingChapter.quizQuestions.length} ข้อ (ผ่าน ${readingChapter.passingScore || 70}%)`
                        : `${questionLabel(readingChapter.quizQuestions.length)} (Pass: ${readingChapter.passingScore || 70}%)`
                      : t.chapterNoQuiz}
                  </span>

                  {readingChapter.quizQuestions?.length > 0 ? (
                    <button
                      onClick={() => setStudyStep('quiz')}
                      className="bg-purple-600 hover:bg-purple-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Award className="w-4 h-4" /> {t.takeQuizBtn} →
                    </button>
                  ) : (
                    <button
                      onClick={() => handleMarkChapterComplete(readingChapter.id, 100)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-4 py-2 rounded-xl flex items-center gap-1.5 transition cursor-pointer"
                    >
                      <Check className="w-4 h-4" /> {t.markCompleteBtn}
                    </button>
                  )}
                </div>
              </>
            )}

            {/* STEP 2: TAKE QUIZ */}
            {studyStep === 'quiz' && (
              <>
                <div className="p-6 overflow-y-auto flex-1 space-y-5">
                  {readingChapter.quizQuestions.map((q, idx) => (
                    <div
                      key={q.id}
                      className="p-4 rounded-xl border border-gray-200 bg-gray-50/40 space-y-2.5"
                    >
                      <div className="text-xs font-bold text-gray-900">
                        {idx + 1}. {q.question}
                      </div>
                      <div className="space-y-1.5">
                        {q.options.map((opt, oIdx) => {
                          if (!opt.trim()) return null;
                          const selected = quizAnswers[q.id] === oIdx;
                          return (
                            <label
                              key={oIdx}
                              onClick={() => setQuizAnswers({ ...quizAnswers, [q.id]: oIdx })}
                              className={`flex items-center gap-2.5 p-2.5 rounded-lg border text-xs cursor-pointer transition ${
                                selected
                                  ? 'border-[#4B89F3] bg-blue-50/60 font-semibold text-gray-900'
                                  : 'border-gray-200 bg-white hover:bg-gray-50 text-gray-700'
                              }`}
                            >
                              <input
                                type="radio"
                                checked={selected}
                                onChange={() => setQuizAnswers({ ...quizAnswers, [q.id]: oIdx })}
                              />
                              <span>
                                {String.fromCharCode(65 + oIdx)}. {opt}
                              </span>
                            </label>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>

                <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                  <button
                    onClick={() => setStudyStep('lesson')}
                    className="text-xs text-gray-600 hover:underline"
                  >
                    ← {lang === 'th' ? 'กลับไปยังบทเรียน' : 'Back to Lesson'}
                  </button>
                  <button
                    onClick={handleSubmitChapterQuiz}
                    className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold px-5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <CheckCircle2 className="w-4 h-4" /> {t.submitQuizBtn}
                  </button>
                </div>
              </>
            )}

            {/* STEP 3: QUIZ RESULT */}
            {studyStep === 'result' && quizResult && (
              <>
                <div className="p-6 overflow-y-auto flex-1 space-y-4">
                  <div
                    className={`p-5 rounded-2xl border text-center space-y-1.5 ${
                      quizResult.passed
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        : 'bg-rose-50 border-rose-200 text-rose-900'
                    }`}
                  >
                    <div className="text-2xl font-extrabold">
                      {quizResult.pct}% ({quizResult.correctCount} / {quizResult.total})
                    </div>
                    <div className="text-xs font-bold">
                      {quizResult.passed ? `✓ ${t.quizPassed}` : t.quizFailed}
                    </div>
                  </div>

                  {/* Answer Review */}
                  <div className="space-y-2.5">
                    {readingChapter.quizQuestions.map((q, idx) => {
                      const userChoice = quizAnswers[q.id];
                      const isCorrect = userChoice === q.correctIndex;
                      return (
                        <div
                          key={q.id}
                          className={`p-3 rounded-xl border text-xs ${
                            isCorrect
                              ? 'border-emerald-200 bg-emerald-50/30'
                              : 'border-rose-200 bg-rose-50/30'
                          }`}
                        >
                          <div className="font-bold text-gray-900">
                            {idx + 1}. {q.question}
                          </div>
                          <div className="mt-1 text-[11px]">
                            {lang === 'th' ? 'คำตอบของคุณ:' : 'Your answer:'}{' '}
                            <span className={isCorrect ? 'text-emerald-700 font-bold' : 'text-rose-600 font-bold'}>
                              {typeof userChoice === 'number' ? q.options[userChoice] : (lang === 'th' ? 'ไม่ได้ตอบ' : 'Not answered')}
                            </span>
                          </div>
                          {!isCorrect && (
                            <div className="text-[11px] text-emerald-700 font-medium">
                              {lang === 'th' ? 'คำตอบที่ถูกต้อง:' : 'Correct answer:'} {q.options[q.correctIndex]}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="px-5 py-3.5 bg-gray-50 border-t border-gray-200 flex items-center justify-between">
                  <button
                    onClick={() => {
                      setQuizAnswers({});
                      setQuizResult(null);
                      setStudyStep('lesson');
                    }}
                    className="text-xs text-gray-700 border border-gray-300 bg-white px-3.5 py-2 rounded-xl flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" /> {t.retakeQuizBtn}
                  </button>
                  <button
                    onClick={closeStudyChapter}
                    className="bg-[#4B89F3] text-white text-xs font-semibold px-5 py-2 rounded-xl cursor-pointer"
                  >
                    {lang === 'th' ? 'เสร็จสิ้น' : 'Done'}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      )}

      {quizPickerOpen && canReviewTrainingQuiz && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4" role="dialog" aria-modal="true" aria-labelledby="quiz-picker-title" onClick={(event) => { if (event.target === event.currentTarget) setQuizPickerOpen(false); }}>
          <div className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 id="quiz-picker-title" className="text-sm font-bold text-gray-900">{lang === 'th' ? 'ตรวจสอบแบบทดสอบ' : 'Quiz review'}</h2>
              <button type="button" onClick={() => setQuizPickerOpen(false)} aria-label={lang === 'th' ? 'ปิด' : 'Close'}><X className="h-5 w-5 text-gray-500" /></button>
            </div>
            <p className="mt-1 text-xs text-gray-500">{lang === 'th' ? 'เลือกบทเรียนเพื่อดูและส่งออกผลสอบ' : 'Select a lesson to view and export results.'}</p>
            <div className="mt-4 max-h-[60vh] space-y-2 overflow-y-auto">
              {visibleChapters.filter((chapter) => (chapter.quizQuestions || []).length > 0).map((chapter) => (
                <button key={chapter.id} type="button" onClick={() => { setQuizPickerOpen(false); setProgressModalChapter(chapter); setQuizExportError(''); }} className="w-full rounded-xl border border-gray-200 p-3 text-left hover:border-blue-300 hover:bg-blue-50">
                  <span className="block text-xs font-semibold text-gray-800">{formatLessonTitle(chapter.title)}</span>
                  <span className="mt-1 block text-[11px] text-gray-500">{reviewUsers(chapter).filter((user) => (chapter.completedByUserIds || []).includes(user.id)).length} {lang === 'th' ? 'คนผ่าน' : 'passed'}</span>
                </button>
              ))}
              {visibleChapters.every((chapter) => !(chapter.quizQuestions || []).length) && <p className="py-4 text-center text-xs text-gray-500">{lang === 'th' ? 'ยังไม่มีบทเรียนที่มีแบบทดสอบ' : 'No lessons with quizzes yet.'}</p>}
            </div>
          </div>
        </div>
      )}
      {/* ==================== MODAL: VIEW CADDIE COMPLETION & QUIZ SCORES ==================== */}
      {progressModalChapter && canManageTraining && (
        <div
          className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
          onClick={(event) => {
            if (event.target === event.currentTarget) setProgressModalChapter(null);
          }}
        >
          <div className="bg-white rounded-2xl max-w-2xl w-full p-5 shadow-xl space-y-4">
            <div className="flex justify-between items-center pb-2.5">
              <h3 className="text-sm font-bold text-gray-900">
                {lang === 'th' ? 'ผลแบบทดสอบ: ' : 'Quiz results: '}
                {formatLessonTitle(progressModalChapter.title)}
              </h3>
              <button type="button" onClick={() => setProgressModalChapter(null)}>
                <X className="w-4 h-4 text-gray-400" />
              </button>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-xs text-gray-500">
                {reviewUsers(progressModalChapter).filter((user) => (progressModalChapter.completedByUserIds || []).includes(user.id)).length}{' '}
                {lang === 'th' ? 'คนผ่านแบบทดสอบ' : 'learners passed'}
              </p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => handleExportQuizResults(progressModalChapter, 'xlsx')}
                  className="px-3 py-2 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold"
                >
                  {lang === 'th' ? 'ส่งออก Excel' : 'Export Excel'}
                </button>
                <button
                  type="button"
                  onClick={() => handleExportQuizResults(progressModalChapter, 'csv')}
                  className="px-3 py-2 rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700 text-xs font-semibold"
                >
                  {lang === 'th' ? 'ส่งออก Google Sheets (CSV)' : 'Export for Google Sheets (CSV)'}
                </button>
              </div>
            </div>

            {quizExportError && (
              <p role="alert" className="text-xs text-rose-600">
                {quizExportError}
              </p>
            )}

            <div className="max-h-72 overflow-y-auto border border-gray-100 rounded-xl">
              <table className="w-full text-xs text-left">
                <thead className="bg-gray-50 text-gray-500 sticky top-0">
                  <tr>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'รหัส' : 'Employee ID'}</th>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'ชื่อ' : 'Name'}</th>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'แผนก' : 'Department'}</th>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'สนาม' : 'Course'}</th>
                    <th className="p-2.5 font-semibold">{lang === 'th' ? 'คะแนน' : 'Score'}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {reviewUsers(progressModalChapter)
                    .filter((user) =>
                      (progressModalChapter.completedByUserIds || []).includes(user.id)
                    )
                    .map((user) => {
                      const score = progressModalChapter.quizScores?.[user.id];
                      return (
                        <tr key={user.id}>
                          <td className="p-2.5">{user.empId}</td>
                          <td className="p-2.5 font-medium text-gray-800">{user.fullName}</td>
                          <td className="p-2.5">{user.position}</td>
                          <td className="p-2.5">{resolveUserCourse(user) || '—'}</td>
                          <td className="p-2.5 font-semibold text-emerald-700">
                            {typeof score === 'number'
                              ? `${score}%`
                              : lang === 'th'
                              ? 'ผ่าน'
                              : 'Passed'}
                          </td>
                        </tr>
                      );
                    })}
                  {!reviewUsers(progressModalChapter).some((user) => (progressModalChapter.completedByUserIds || []).includes(user.id)) && (
                    <tr>
                      <td colSpan="5" className="p-6 text-center text-gray-400">
                        {lang === 'th' ? 'ยังไม่มีผู้ผ่านแบบทดสอบ' : 'No passed results yet.'}
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </>
  );
}

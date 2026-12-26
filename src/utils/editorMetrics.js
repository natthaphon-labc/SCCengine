import { getTrainingRole } from './trainingPermissions.js';
import { resolveUserCourse } from './employeeId.js';
import { normalizeChapterAttachments } from './trainingFileStore.js';

export const hasStartedLesson = (chapter, userId) =>
  (chapter.startedByUserIds || []).includes(userId) || isCompletedLesson(chapter, userId) ||
  Object.prototype.hasOwnProperty.call(chapter.quizScores || {}, userId);

export const isCompletedLesson = (chapter, userId) => (chapter.completedByUserIds || []).includes(userId);

export function canUserSeeTraining(user, settings = {}) {
  return getTrainingRole(user, settings) !== 'user' || user.role === 'caddie' ||
    String(user.position || '').toLowerCase() === 'caddie' ||
    (settings.visibleDepartments || []).some((dept) => String(dept).toLowerCase() === String(user.position || '').toLowerCase()) ||
    (settings.visibleUserIds || []).includes(user.id);
}

export function canUserSeeItem(user, item) {
  if (item.visibilityType === 'departments') return (item.allowedDepartments || []).some((department) => String(department).trim().toLowerCase() === String(user.position || '').trim().toLowerCase());
  return item.visibilityType === 'all' || (!item.visibilityType) || (item.allowedUserIds || []).includes(user.id);
}

export function canRecordLessonProgress(user, chapter, collection) {
  return Boolean(user?.id && chapter && canUserSeeItem(user, chapter) && (!collection || canUserSeeItem(user, collection)));
}

export function eligibleCollectionUsers(collection, users, settings, includeAdminsAndEditors = false) {
  return users.filter((user) => (includeAdminsAndEditors || getTrainingRole(user, settings) === 'user') &&
    canUserSeeTraining(user, settings) && canUserSeeItem(user, collection));
}

export function eligibleLessonUsers(chapter, collections, users, settings) {
  const collection = collections.find((item) => item.id === (chapter.collectionId || 'collection-default'));
  return users.filter((user) => canUserSeeTraining(user, settings) && canUserSeeItem(user, chapter) && (!collection || canUserSeeItem(user, collection)));
}

export function getLessonIssues(chapter, eligibleUsers, collection = null) {
  const issues = [];
  if (chapter.status === 'draft') issues.push('draft');
  if (!(Number(chapter.trainingHours) > 0)) issues.push('hours');
  if (!normalizeChapterAttachments(chapter).some((item) => item.sourceType !== 'placeholder')) issues.push('media');
  const questions = chapter.quizQuestions || [];
  if ((chapter.hasQuiz || questions.length > 0) && (!questions.length || questions.some((q) => !String(q.question || '').trim() || !Array.isArray(q.options) || q.options.length < 2 || q.options.some((option) => !String(option || '').trim())))) issues.push('quiz');
  if (((chapter.visibilityType && chapter.visibilityType !== 'all') || (collection?.visibilityType && collection.visibilityType !== 'all')) && !eligibleUsers.some((user) => canUserSeeItem(user, chapter))) issues.push('access');
  return issues;
}

const pct = (value, total) => total ? Math.round(value / total * 100) : null;
export function calculateCollectionMetrics({ collection, chapters, users, settings = {}, courses = [], includeAdminsAndEditors = false }) {
  const lessons = chapters.filter((chapter) => (chapter.collectionId || 'collection-default') === collection.id);
  const published = lessons.filter((chapter) => chapter.status !== 'draft');
  const eligible = eligibleCollectionUsers(collection, users, settings, includeAdminsAndEditors)
    .filter((user) => !published.length || published.some((chapter) => canUserSeeItem(user, chapter)));
  const learnerRows = eligible.map((user) => {
    const assigned = published.filter((chapter) => canUserSeeItem(user, chapter));
    const completed = assigned.filter((chapter) => isCompletedLesson(chapter, user.id)).length;
    const started = assigned.some((chapter) => hasStartedLesson(chapter, user.id));
    const scores = assigned.filter((chapter) => (chapter.quizQuestions || []).length > 0).map((chapter) => chapter.quizScores?.[user.id]).filter((score) => typeof score === 'number' && Number.isFinite(score));
    return { user, completed, total: assigned.length, score: scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null,
      status: assigned.length && completed === assigned.length ? 'completed' : started ? 'inProgress' : 'notStarted' };
  });
  const count = (status, rows = learnerRows) => rows.filter((row) => row.status === status).length;
  const eligibleCount = learnerRows.length;
  const completedCount = count('completed');
  const inProgressCount = count('inProgress');
  const startedCount = completedCount + inProgressCount;
  const completedPct = pct(completedCount, eligibleCount);
  const inProgressPct = pct(inProgressCount, eligibleCount);
  const byCourse = Object.fromEntries(courses.map((course) => {
    const rows = learnerRows.filter(({ user }) => resolveUserCourse(user) === course);
    return [course, { eligibleCount: rows.length, startedCount: count('completed', rows) + count('inProgress', rows), startedPct: pct(count('completed', rows) + count('inProgress', rows), rows.length) }];
  }));
  return { collection, lessons, published, eligibleUsers: eligible, learnerRows, eligibleCount, completedCount, inProgressCount,
    notStartedCount: count('notStarted'), startedCount, startedPct: pct(startedCount, eligibleCount), completedPct, inProgressPct,
    notStartedPct: eligibleCount ? Math.max(0, 100 - completedPct - inProgressPct) : null, byCourse };
}

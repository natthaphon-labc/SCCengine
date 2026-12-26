import { resolveUserCourse } from './employeeId.js';

const EDITOR_ROLES = new Set(['editor', 'content_updater', 'content-updater', 'content updater']);

export function getTrainingRole(user, settings = {}) {
  if (!user) return 'user';
  const role = String(user.role || '').trim().toLowerCase();
  if (role === 'admin' || user.isAdmin) return 'admin';
  if (typeof user.isTrainingEditor === 'boolean') return user.isTrainingEditor ? 'editor' : 'user';
  if (EDITOR_ROLES.has(role)) return 'editor';

  const position = String(user.position || '').trim().toLowerCase();
  const departmentHasEditorAccess = (settings.editorDepartments || []).some(
    (department) => String(department).trim().toLowerCase() === position
  );
  const userHasEditorAccess = (settings.editorUserIds || []).includes(user.id);
  return departmentHasEditorAccess || userHasEditorAccess ? 'editor' : 'user';
}

export function canManageCourses(user, settings) {
  return getTrainingRole(user, settings) !== 'user';
}

// Editor reports must never fall back to all courses when the editor has no course.
export function scopeTrainingUsers(users, viewer, role) {
  if (role !== 'editor') return users || [];
  const course = resolveUserCourse(viewer);
  return course ? (users || []).filter((user) => resolveUserCourse(user) === course) : [];
}

export function canEditLesson(user, settings) {
  return canManageCourses(user, settings);
}

export function canDeleteLesson(user, settings) {
  return getTrainingRole(user, settings) === 'admin';
}

export function canDeleteCourse(user, settings) {
  return getTrainingRole(user, settings) === 'admin';
}

export function canManageAccess(user, settings) {
  return getTrainingRole(user, settings) === 'admin';
}

export function canViewQuizReview(user, settings) {
  return canEditLesson(user, settings);
}

export function canDownloadLessonMedia(user, settings, lesson) {
  return getTrainingRole(user, settings) !== 'user' || lesson?.allowDownload === true;
}

// Older channels have no creator; only editors or admins can manage them.
export function canManageAnnouncementItem(user, settings, item) {
  if (!user || !item) return false;
  if (getTrainingRole(user, settings) !== 'user') return true;
  const ownerId = item.authorId || item.createdByUserId;
  return Boolean(user.id && ownerId && user.id === ownerId);
}

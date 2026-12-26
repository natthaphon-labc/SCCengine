import test from 'node:test';
import assert from 'node:assert/strict';
import { canDeleteCourse, canDownloadLessonMedia, canEditLesson, canManageAccess, canManageAnnouncementItem, getTrainingRole } from '../src/utils/trainingPermissions.js';
import { detectDocumentKind, normalizeChapterAttachments } from '../src/utils/trainingFileStore.js';

const settings = { editorDepartments: ['HR'], editorUserIds: ['appointed'] };

test('training roles retain department and individual editor permissions', () => {
  const admin = { role: 'admin' };
  const editor = { role: 'staff', position: 'hr' };
  const learner = { role: 'caddie' };
  assert.equal(getTrainingRole(admin, settings), 'admin');
  assert.equal(getTrainingRole(editor, settings), 'editor');
  assert.equal(getTrainingRole({ id: 'appointed' }, settings), 'editor');
  assert.equal(getTrainingRole({ role: 'content_updater' }, settings), 'editor');
  assert.equal(getTrainingRole({ id: 'appointed', role: 'staff', isTrainingEditor: false }, settings), 'user');
  assert.equal(getTrainingRole({ role: 'staff', position: 'HR', isTrainingEditor: false }, settings), 'user');
  assert.equal(getTrainingRole({ role: 'staff', isTrainingEditor: true }, settings), 'editor');
  assert.equal(getTrainingRole({ role: 'admin', isTrainingEditor: false }, settings), 'admin');
  assert.equal(getTrainingRole(learner, settings), 'user');
  assert.equal(canManageAccess(admin, settings), true);
  assert.equal(canManageAccess(editor, settings), false);
  assert.equal(canEditLesson(editor, settings), true);
  assert.equal(canDeleteCourse(editor, settings), false);
  assert.equal(canEditLesson(learner, settings), false);
  assert.equal(canDownloadLessonMedia(learner, settings, {}), false);
  assert.equal(canDownloadLessonMedia(learner, settings, { allowDownload: true }), true);
  assert.equal(canDownloadLessonMedia(editor, settings, {}), true);
});

test('legacy attachments remain readable and removing the last attachment stays removed', () => {
  assert.equal(normalizeChapterAttachments({ fileName: 'old.pdf', fileStorageId: 'legacy' })[0].fileStorageId, 'legacy');
  assert.deepEqual(normalizeChapterAttachments({ attachmentsVersion: 1, attachments: [], fileName: 'old.pdf' }), []);
  assert.deepEqual(normalizeChapterAttachments({ attachments: [{ name: 'second', sortOrder: 1 }, { name: 'first', sortOrder: 0 }] }).map((item) => item.displayTitle), ['first', 'second']);
  assert.equal(detectDocumentKind({ fileName: 'movie.mp4' }), 'video');
  assert.equal(detectDocumentKind({ url: 'https://example.com/movie.webm?token=1' }), 'video');
});

test('announcement management is limited to owners, editors and admins', () => {
  const user = { id: 'user-1', role: 'staff' };
  const editor = { id: 'editor-1', role: 'staff', position: 'HR' };
  const admin = { id: 'admin-1', role: 'admin' };
  const otherPost = { authorId: 'user-2' };
  const otherChannel = { createdByUserId: 'user-2' };
  assert.equal(canManageAnnouncementItem(user, settings, { authorId: user.id }), true);
  assert.equal(canManageAnnouncementItem(user, settings, { createdByUserId: user.id }), true);
  assert.equal(canManageAnnouncementItem(user, settings, otherPost), false);
  assert.equal(canManageAnnouncementItem(user, settings, otherChannel), false);
  assert.equal(canManageAnnouncementItem(user, settings, {}), false);
  assert.equal(canManageAnnouncementItem(editor, settings, otherPost), true);
  assert.equal(canManageAnnouncementItem(editor, settings, {}), true);
  assert.equal(canManageAnnouncementItem(admin, settings, otherChannel), true);
  assert.equal(canManageAnnouncementItem(null, settings, otherPost), false);
});

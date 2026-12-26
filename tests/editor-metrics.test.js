import test from 'node:test';
import assert from 'node:assert/strict';
import { calculateCollectionMetrics, canRecordLessonProgress, canUserSeeItem, eligibleLessonUsers, getLessonIssues, hasStartedLesson } from '../src/utils/editorMetrics.js';
import { scopeTrainingUsers } from '../src/utils/trainingPermissions.js';

const users = [
  { id: 'one', empId: '105', role: 'caddie', position: 'Caddie', course: 'OC' },
  { id: 'two', empId: '105', role: 'caddie', position: 'Caddie', course: 'PL' },
  { id: 'three', empId: '3200001', role: 'staff', position: 'HR' },
  { id: 'four', empId: '42', role: 'staff', position: 'Other', course: 'RH' },
  { id: 'editor', role: 'editor', position: 'IT', course: 'OC' },
  { id: 'admin', role: 'admin', position: 'IT', course: 'OC' },
];
const settings = { visibleDepartments: ['HR'], visibleUserIds: [], editorUserIds: [], editorDepartments: [] };
const collection = { id: 'collection-default', visibilityType: 'all' };
const lessons = [
  { id: 'a', status: 'published', completedByUserIds: ['one'], startedByUserIds: ['two'], quizScores: {} },
  { id: 'b', completedByUserIds: ['one'], quizScores: { three: 30 } },
  { id: 'c', status: 'draft', completedByUserIds: [] },
];
const calculate = (overrides = {}) => calculateCollectionMetrics({ collection, chapters: lessons, users, settings, courses: ['OC', 'PL', 'WS', 'RH'], ...overrides });

test('collection progress uses user IDs, published lessons, access and legacy progress', () => {
  const result = calculate();
  assert.equal(result.eligibleCount, 3);
  assert.equal(result.completedCount, 1);
  assert.equal(result.inProgressCount, 2);
  assert.equal(result.startedCount, 3);
  assert.equal(result.startedPct, 100);
  assert.equal(result.completedPct, 33);
  assert.equal(result.inProgressPct, 67);
  assert.equal(result.notStartedPct, 0);
  assert.equal(result.byCourse.OC.startedCount, 1);
  assert.equal(result.byCourse.PL.startedCount, 1);
  assert.equal(result.byCourse.WS.startedCount, 1);
  assert.equal(result.byCourse.RH.startedPct, null);
  assert.equal(hasStartedLesson(lessons[1], 'three'), true);
  assert.equal(hasStartedLesson(lessons[1], 'one'), true);
  assert.equal(calculate({ includeAdminsAndEditors: true }).eligibleCount, 5);
});

test('restricted collections and missing denominators are handled safely', () => {
  const restricted = calculate({ collection: { ...collection, visibilityType: 'specific', allowedUserIds: ['two'] } });
  assert.deepEqual(restricted.eligibleUsers.map((user) => user.id), ['two']);
  const none = calculate({ users: [] });
  assert.equal(none.startedPct, null);
  assert.equal(none.completedPct, null);
  assert.equal(none.notStartedPct, null);
  const draftOnly = calculate({ chapters: [lessons[2]] });
  assert.equal(draftOnly.completedCount, 0);
  assert.equal(draftOnly.startedCount, 0);
});

test('quality warnings support legacy and incomplete lesson data', () => {
  const issues = getLessonIssues({ status: 'draft', hasQuiz: true, quizQuestions: [], visibilityType: 'specific', allowedUserIds: [] }, users);
  assert.deepEqual(issues, ['draft', 'hours', 'media', 'quiz', 'access']);
  const incompleteOptions = getLessonIssues({ trainingHours: 1, attachments: [{ sourceType: 'link', url: 'https://example.com' }], quizQuestions: [{ question: 'Q', options: ['yes', ''] }] }, users);
  assert.deepEqual(incompleteOptions, ['quiz']);
  assert.ok(getLessonIssues({ visibilityType: 'all' }, [], { visibilityType: 'specific' }).includes('access'));
});

test('department visibility preserves legacy individual access and scopes course progress', () => {
  const restrictedLesson = { id: 'dept', status: 'published', visibilityType: 'departments', allowedDepartments: ['HR'], startedByUserIds: ['one', 'three'], completedByUserIds: ['one', 'three'] };
  assert.equal(canUserSeeItem(users[2], restrictedLesson), true);
  assert.equal(canUserSeeItem(users[0], restrictedLesson), false);
  assert.equal(canRecordLessonProgress(users[0], restrictedLesson, collection), false);
  assert.equal(canRecordLessonProgress(users[2], restrictedLesson, collection), true);
  assert.deepEqual(eligibleLessonUsers(restrictedLesson, [collection], users, settings).map((user) => user.id), ['three']);
  assert.equal(canUserSeeItem(users[0], { visibilityType: 'specific', allowedUserIds: ['one'] }), true);
  assert.equal(canUserSeeItem(users[1], { visibilityType: 'specific', allowedUserIds: ['one'] }), false);
  const result = calculate({ chapters: [restrictedLesson] });
  assert.deepEqual(result.eligibleUsers.map((user) => user.id), ['three']);
  assert.equal(result.completedCount, 1);
  assert.equal(result.learnerRows[0].total, 1);
});

test('editors only see learners at their own golf course and fail closed without a course', () => {
  assert.deepEqual(scopeTrainingUsers(users, { course: 'OC' }, 'editor').map((user) => user.id), ['one', 'editor', 'admin']);
  assert.deepEqual(scopeTrainingUsers(users, {}, 'editor'), []);
  assert.equal(scopeTrainingUsers(users, {}, 'admin').length, users.length);
});

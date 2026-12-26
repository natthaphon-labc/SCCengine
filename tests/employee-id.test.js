import test from 'node:test';
import assert from 'node:assert/strict';
import { findLoginUser, getCourseFromEmpId, hasDuplicateUserIdentity, isCaddieEmpId, isStaffEmpId, resolveUserCourse, validateEmpIdFormat } from '../src/utils/employeeId.js';
import { buildMentionNotifications } from '../src/utils/notifications.js';

test('employee IDs validate and derive the correct course', () => {
  for (const [prefix, course] of [['12', 'OC'], ['22', 'PL'], ['32', 'WS'], ['42', 'RH']]) {
    assert.equal(getCourseFromEmpId(`${prefix}00001`), course);
    assert.equal(isStaffEmpId(`${prefix}00001`), true);
    assert.equal(validateEmpIdFormat(`${prefix}00001`).isValid, true);
  }
  assert.equal(isCaddieEmpId(' 105 '), true);
  assert.equal(validateEmpIdFormat('5200001').errorKey, 'invalidStaffPrefix');
  assert.equal(validateEmpIdFormat('1001').isValid, false);
  assert.equal(validateEmpIdFormat('1001', { allowLegacy: true }).isValid, true);
  assert.equal(resolveUserCourse({ empId: '2200001', course: 'RH' }), 'RH');
  assert.equal(resolveUserCourse({ empId: '2200001' }), 'PL');
});

test('duplicate caddie numbers do not generate ambiguous mention notifications', () => {
  const sender = { id: 'sender', fullName: 'Sender' };
  const users = [sender,
    { id: 'one', empId: '105', course: 'OC', fullName: 'Alice One' },
    { id: 'two', empId: '105', course: 'PL', fullName: 'Bella Two' },
  ];
  const notifications = (textToScan, list = users) => buildMentionNotifications({ textToScan, currentUser: sender, users: list, departments: [], sourceLabel: 'Post' });
  assert.deepEqual(notifications('@105'), []);
  assert.deepEqual(notifications('@Alice One').map((item) => item.targetUserId), ['one']);
  assert.deepEqual(notifications('@1050', [sender, users[1]]), []);
});

test('caddie identity is scoped by course while staff and legacy IDs are global', () => {
  const users = [
    { id: 'one', empId: '105', course: 'OC', password: 'a' },
    { id: 'two', empId: '105', course: 'PL', password: 'b' },
    { id: 'three', empId: '1200001', password: 'c' },
    { id: 'four', empId: '1001', course: 'OC', password: 'd' },
  ];
  assert.equal(hasDuplicateUserIdentity(users, { empId: '105', course: 'OC' }), true);
  assert.equal(hasDuplicateUserIdentity(users, { empId: '105', course: 'WS' }), false);
  assert.equal(hasDuplicateUserIdentity(users, { empId: '105', course: 'OC', excludeUserId: 'one' }), false);
  assert.equal(hasDuplicateUserIdentity(users, { empId: '1200001', course: 'PL' }), true);
  assert.equal(hasDuplicateUserIdentity(users, { empId: '1001', course: 'PL' }), true);
  assert.equal(findLoginUser(users, { empId: '105', password: 'a', course: 'OC' }).id, 'one');
  assert.equal(findLoginUser(users, { empId: '105', password: 'a', course: 'PL' }), null);
  assert.equal(findLoginUser(users, { empId: '105', password: 'a' }), null);
  assert.equal(findLoginUser(users, { empId: '1001', password: 'd' }).id, 'four');
  assert.equal(findLoginUser([...users, { ...users[0], id: 'another' }], { empId: '105', password: 'a', course: 'OC' }), null);
});

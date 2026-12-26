import test from 'node:test';
import assert from 'node:assert/strict';
import { ALL_DEPARTMENTS_OPTION as ALL, getDepartmentAccessSelection } from '../src/utils/trainingHelpers.js';

test('one department selector handles all, multiple departments and deselection', () => {
  assert.deepEqual(getDepartmentAccessSelection('all', [ALL, 'Caddie']), { visibilityType: 'departments', departments: ['Caddie'] });
  assert.deepEqual(getDepartmentAccessSelection('departments', ['Caddie', 'HR']), { visibilityType: 'departments', departments: ['Caddie', 'HR'] });
  assert.deepEqual(getDepartmentAccessSelection('departments', ['Caddie']), { visibilityType: 'departments', departments: ['Caddie'] });
  assert.deepEqual(getDepartmentAccessSelection('departments', ['Caddie', ALL]), { visibilityType: 'all', departments: [] });
  assert.deepEqual(getDepartmentAccessSelection('all', []), { visibilityType: 'departments', departments: [] });
});

test('legacy individual access changes only after choosing a department', () => {
  assert.deepEqual(getDepartmentAccessSelection('specific', ['HR']), { visibilityType: 'departments', departments: ['HR'] });
  assert.deepEqual(getDepartmentAccessSelection('specific', [ALL]), { visibilityType: 'all', departments: [] });
});

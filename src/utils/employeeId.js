export const STAFF_ID_PREFIX_TO_COURSE = Object.freeze({ '12': 'OC', '22': 'PL', '32': 'WS', '42': 'RH' });

const normalizeId = (value) => String(value ?? '').trim();
export const isCaddieEmpId = (empId) => /^\d{3}$/.test(normalizeId(empId));
export const isStaffEmpId = (empId) => /^\d{7}$/.test(normalizeId(empId));

export function getCourseFromEmpId(empId) {
  const id = normalizeId(empId);
  return isStaffEmpId(id) ? STAFF_ID_PREFIX_TO_COURSE[id.slice(0, 2)] || null : null;
}

export function resolveUserCourse(user) {
  return user?.course || getCourseFromEmpId(user?.empId) || null;
}

export function validateEmpIdFormat(empId, { allowLegacy = false } = {}) {
  const id = normalizeId(empId);
  if (isCaddieEmpId(id)) return { isValid: true, errorKey: null };
  if (isStaffEmpId(id)) return getCourseFromEmpId(id)
    ? { isValid: true, errorKey: null }
    : { isValid: false, errorKey: 'invalidStaffPrefix' };
  if (allowLegacy && id) return { isValid: true, errorKey: null };
  return { isValid: false, errorKey: 'invalidEmpIdFormat' };
}

export function hasDuplicateUserIdentity(users, { empId, course, excludeUserId = null }) {
  const id = normalizeId(empId);
  return (users || []).some((user) => {
    if (user.id === excludeUserId || normalizeId(user.empId) !== id) return false;
    if (isCaddieEmpId(id)) return isCaddieEmpId(user.empId) && resolveUserCourse(user) === course;
    return true;
  });
}

export function findLoginUser(users, { empId, password, course }) {
  const id = normalizeId(empId);
  if (isCaddieEmpId(id) && !course) return null;
  const matches = (users || []).filter((user) =>
    normalizeId(user.empId) === id && user.password === password &&
    (!isCaddieEmpId(id) || resolveUserCourse(user) === course)
  );
  return matches.length === 1 ? matches[0] : null;
}

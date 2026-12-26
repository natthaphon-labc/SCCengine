export function formatLessonTitle(title) {
  return String(title || '')
    .replace(/^chapter\s*\d*\s*:\s*/i, '')
    .trim();
}

export const ALL_DEPARTMENTS_OPTION = '__all_departments__';

export function getDepartmentAccessSelection(previousType, selected) {
  const hasAll = selected.includes(ALL_DEPARTMENTS_OPTION);
  const departments = selected.filter((value) => value !== ALL_DEPARTMENTS_OPTION);
  if (hasAll && (previousType !== 'all' || departments.length === 0)) {
    return { visibilityType: 'all', departments: [] };
  }
  return { visibilityType: 'departments', departments };
}

export function getTrainingEndTimestamp(post) {
  const date = String(post.date || '').match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  const timeRange = String(post.timeRange || '').match(
    /^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\s*$/
  );
  if (!date || !timeRange) return null;

  const [, day, month, year] = date;
  const [, , , endHour, endMinute] = timeRange;
  const timestamp = new Date(
    Number(year),
    Number(month) - 1,
    Number(day),
    Number(endHour),
    Number(endMinute)
  ).getTime();
  return Number.isFinite(timestamp) ? timestamp : null;
}

export function getTrainingDurationHours(post) {
  const timeRange = String(post.timeRange || '').match(
    /^\s*(\d{1,2}):(\d{2})\s*-\s*(\d{1,2}):(\d{2})\s*$/
  );
  if (!timeRange) return 0;

  const [, startHour, startMinute, endHour, endMinute] = timeRange;
  const start = Number(startHour) * 60 + Number(startMinute);
  let end = Number(endHour) * 60 + Number(endMinute);
  if (end < start) end += 24 * 60;
  return (end - start) / 60;
}

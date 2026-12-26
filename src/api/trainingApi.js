export const TRAINING_API_BASE_URL = (import.meta.env.VITE_TRAINING_API_URL || '').replace(/\/+$/, '');

export function normalizeMeetingUrl(rawUrl) {
  const trimmed = String(rawUrl || '').trim();
  if (!trimmed) return null;
  const hasScheme = /^[a-zA-Z][a-zA-Z\d+\-.]*:/.test(trimmed);
  const candidate = hasScheme ? trimmed : `https://${trimmed}`;
  try {
    const parsed = new URL(candidate);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return null;
    }
    return parsed.href;
  } catch {
    return null;
  }
}

export async function requestTrainingApi(path, options = {}) {
  let response;
  try {
    response = await fetch(`${TRAINING_API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Attendance server is unreachable.');
  }

  const result = await response.json();
  if (!response.ok) {
    throw new Error(result.error || 'Attendance request failed.');
  }
  return result;
}

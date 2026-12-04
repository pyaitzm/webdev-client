// Only UI identifiers and display preferences belong in browser storage.
export function readPreference<T>(key: string | null, fallback: T): T {
  try {
    const value = key && localStorage.getItem(key);
    return value ? (JSON.parse(value) ?? fallback) : fallback;
  } catch {
    return fallback;
  }
}

export function savePreference(key: string | null, value: unknown) {
  try {
    if (key) localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // The board still works when storage is blocked or full.
  }
}

export function selectionKey(courseId: string, userId?: string) {
  return userId ? "pazza:" + JSON.stringify([courseId, userId]) : null;
}

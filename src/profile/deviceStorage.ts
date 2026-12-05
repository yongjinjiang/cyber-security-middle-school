// Keep the current tab usable when browser storage is blocked or full.
// Keys remain learner-specific even when persistence is unavailable.
const unsaved = new Set<string>();
const memory = new Map<string, string>();
export function readDevice(key: string): string | null {
  if (unsaved.has(key)) return memory.get(key) ?? null;
  try {
    return localStorage.getItem(key);
  } catch {
    return memory.get(key) ?? null;
  }
}
export function writeDevice(key: string, value: string): boolean {
  memory.set(key, value);
  try {
    localStorage.setItem(key, value);
    unsaved.delete(key);
    return true;
  } catch {
    unsaved.add(key);
    return false;
  }
}
export function readJSON(key: string): unknown {
  try {
    return JSON.parse(readDevice(key) || "null");
  } catch {
    return null;
  }
}
export const learnerStateKey = (username: string): string =>
  `cyberlab.student.${username}.state`;
export const learnerShortcutsKey = (username: string): string =>
  `cyberlab.student.${username}.shortcuts`;
export const learnerFinalTestKey = (username: string): string =>
  `cyberlab.student.${username}.final-test`;
export const learnerHardeningKey = (username: string): string =>
  `cyberlab.student.${username}.hardening`;

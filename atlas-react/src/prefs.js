// Харагдах байдлын тохиргоо (зөвхөн энэ browser дээр хадгална)
const KEY = "atlas-prefs";
const DEFAULTS = { theme: "light", compact: false };

export function loadPrefs() {
  try { return { ...DEFAULTS, ...(JSON.parse(localStorage.getItem(KEY)) || {}) }; } catch { return { ...DEFAULTS }; }
}
export function applyPrefs(p) {
  document.documentElement.dataset.theme = p.theme;
  document.documentElement.dataset.compact = p.compact ? "1" : "0";
}
export function savePrefs(p) {
  try { localStorage.setItem(KEY, JSON.stringify(p)); } catch {}
  applyPrefs(p);
}
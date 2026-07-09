/**
 * Inlined into <head> before first paint.
 *
 * Without this, a visitor who chose dark mode sees a white flash while React
 * hydrates and only then applies the class. The script reads localStorage,
 * falls back to the OS preference, and stamps `.dark` on <html> synchronously.
 *
 * Kept as a string because it must run *before* the framework, not as part of it.
 */
export const THEME_STORAGE_KEY = 'homeos-theme';

export const themeInitScript = `
(function () {
  try {
    var stored = localStorage.getItem('${THEME_STORAGE_KEY}');
    var prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
    var isDark = stored === 'dark' || (stored === null && prefersDark);
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.style.colorScheme = isDark ? 'dark' : 'light';
  } catch (_) {
    /* Private browsing can throw on localStorage access. Light mode is a fine default. */
  }
})();
`.trim();

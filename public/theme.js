// Theme: runs in <head> before the page paints, so there is no flash of the wrong theme.
// Default is dark; the header button switches and remembers the choice
// in this browser only (localStorage, nothing is sent anywhere).
(() => {
  const KEY = 'untrack-theme';
  const root = document.documentElement;
  const saved = () => {
    try {
      const v = localStorage.getItem(KEY);
      return v === 'light' || v === 'dark' ? v : null;
    } catch {
      return null;
    }
  };
  const apply = (theme) => {
    root.dataset.theme = theme;
    const bg = theme === 'light' ? '#f6f6f4' : '#0a0a0b';
    for (const m of document.querySelectorAll('meta[name="theme-color"]')) m.content = bg;
    for (const b of document.querySelectorAll('.theme-toggle')) {
      const next = theme === 'light' ? 'dark' : 'light';
      b.setAttribute('aria-label', `Switch to ${next} theme`);
      b.title = `Switch to ${next} theme`;
    }
  };
  apply(saved() || 'dark');
  document.addEventListener('DOMContentLoaded', () => {
    apply(root.dataset.theme);
    for (const b of document.querySelectorAll('.theme-toggle')) {
      b.addEventListener('click', () => {
        const next = root.dataset.theme === 'light' ? 'dark' : 'light';
        try {
          localStorage.setItem(KEY, next);
        } catch {}
        apply(next);
      });
    }
  });
})();

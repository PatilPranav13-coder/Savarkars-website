(() => {
  const key = 'savarkar-reading-theme';
  const system = window.matchMedia('(prefers-color-scheme: dark)');
  let preference;
  let toggle;

  try {
    preference = window.localStorage.getItem(key);
  } catch {
    // The switch still works when the browser blocks local storage.
  }

  function applyTheme() {
    const theme = preference === 'light' || preference === 'dark'
      ? preference
      : (system.matches ? 'dark' : 'light');
    document.documentElement.dataset.theme = theme;
    toggle?.setAttribute('aria-checked', String(theme === 'dark'));
  }

  applyTheme();
  system.addEventListener('change', applyTheme);
  window.addEventListener('storage', event => {
    if (event.key === key || event.key === null) {
      preference = event.newValue;
      applyTheme();
    }
  });

  document.addEventListener('DOMContentLoaded', () => {
    toggle = document.getElementById('theme-toggle');
    applyTheme();
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      preference = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      applyTheme();
      try {
        window.localStorage.setItem(key, preference);
      } catch {
        // Keep the selection for the current page.
      }
    });
  });
})();

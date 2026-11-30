const themeStorageKey = 'llvkagami-icons-theme';

function applyDarkTheme(dark: boolean): void {
  const root = document.documentElement;
  root.classList.add('theme-switching');
  root.classList.toggle('dark', dark);
  void root.offsetHeight;
  root.classList.remove('theme-switching');
}

export function initThemeToggle(): void {
  const colorScheme = matchMedia('(prefers-color-scheme: dark)');
  const toggle = document.getElementById('theme-toggle');

  toggle?.addEventListener('click', () => {
    const nextDark = !document.documentElement.classList.contains('dark');
    applyDarkTheme(nextDark);
    try {
      if (nextDark === colorScheme.matches) localStorage.removeItem(themeStorageKey);
      else localStorage.setItem(themeStorageKey, nextDark ? 'dark' : 'light');
    } catch {}
  });

  colorScheme.addEventListener('change', event => {
    try {
      const saved = localStorage.getItem(themeStorageKey);
      if (!saved) {
        applyDarkTheme(event.matches);
      } else if ((saved === 'dark') === event.matches) {
        localStorage.removeItem(themeStorageKey);
      }
    } catch {
      applyDarkTheme(event.matches);
    }
  });
}

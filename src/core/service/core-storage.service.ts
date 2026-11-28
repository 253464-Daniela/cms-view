import type { ThemeMode } from '@core/model/app.model';

const THEME_STORAGE_KEY = 'inkstack_theme_mode_v1';

export const coreStorageService = {
  loadTheme(): ThemeMode {
    try {
      const saved = window.localStorage.getItem(THEME_STORAGE_KEY);
      return saved === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  },

  saveTheme(theme: ThemeMode): void {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage quota errors
    }
  },

  applyTheme(theme: ThemeMode): void {
    document.documentElement.dataset.theme = theme;
  },
};

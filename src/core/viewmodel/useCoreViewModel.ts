import { useCallback, useEffect, useState } from 'react';
import type { ThemeMode, ToastMessage } from '@core/model/app.model';
import { coreStorageService } from '@core/service/core-storage.service';

export function useCoreViewModel() {
  const [theme, setTheme] = useState<ThemeMode>(() => coreStorageService.loadTheme());
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [navCollapsed, setNavCollapsed] = useState<boolean>(false);

  useEffect(() => {
    coreStorageService.applyTheme(theme);
    coreStorageService.saveTheme(theme);
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const toggleNavCollapsed = useCallback(() => {
    setNavCollapsed((prev) => !prev);
  }, []);

  const notify = useCallback((text: string) => {
    const id = `toast_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setToasts((prev) => [...prev, { id, text }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3000);
  }, []);

  return {
    theme,
    toasts,
    navCollapsed,
    toggleTheme,
    toggleNavCollapsed,
    notify,
  };
}

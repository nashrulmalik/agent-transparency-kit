import { useEffect, type ReactNode } from 'react';

export type Theme = 'light' | 'dark';

export function ThemeRoot({ theme, children }: { theme: Theme; children: ReactNode }) {
  useEffect(() => {
    document.documentElement.dataset.theme = theme;
  }, [theme]);
  return children;
}

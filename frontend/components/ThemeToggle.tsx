'use client';

import React, { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

type Theme = 'dark' | 'light';
const KEY = 'circuit-oracle:theme';

// Toggling theme is a DOM-class flip + localStorage persist. The actual
// pre-hydration init lives in app/layout.tsx so first paint matches the
// saved preference.
const apply = (t: Theme) => {
  document.documentElement.classList.toggle('dark', t === 'dark');
  document.documentElement.dataset.theme = t;
  try {
    localStorage.setItem(KEY, t);
  } catch {
    /* ignore */
  }
};

const readInitial = (): Theme => {
  if (typeof document === 'undefined') return 'dark';
  return document.documentElement.classList.contains('dark') ? 'dark' : 'light';
};

const ThemeToggle: React.FC<{ className?: string }> = ({ className }) => {
  const [theme, setTheme] = useState<Theme>('dark');
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setTheme(readInitial());
    setMounted(true);
  }, []);

  const toggle = () => {
    const next: Theme = theme === 'dark' ? 'light' : 'dark';
    setTheme(next);
    apply(next);
  };

  // Render a stable shell before mount to avoid SSR/CSR mismatch on the
  // icon. The wrapper is still clickable but icon swaps in after mount.
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      title={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
      className={`p-1.5 rounded-md text-fg-muted hover:text-fg hover:bg-surface-hover transition-colors ${
        className ?? ''
      }`}
    >
      {mounted ? (
        theme === 'dark' ? (
          <Sun size={15} />
        ) : (
          <Moon size={15} />
        )
      ) : (
        <Sun size={15} />
      )}
    </button>
  );
};

export default ThemeToggle;

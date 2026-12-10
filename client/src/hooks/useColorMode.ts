import { useEffect, useState } from 'react';
import {
  COLOR_MODE_CHANGED_EVENT,
  getColorMode,
  setColorMode,
  type ColorMode,
} from '@/lib/colorMode';

/** The saved light/dark choice, kept in sync across components. */
export const useColorMode = () => {
  const [mode, setMode] = useState<ColorMode>(getColorMode);

  useEffect(() => {
    const onChange = (event: Event) => setMode((event as CustomEvent<ColorMode>).detail);
    window.addEventListener(COLOR_MODE_CHANGED_EVENT, onChange);
    return () => window.removeEventListener(COLOR_MODE_CHANGED_EVENT, onChange);
  }, []);

  return { mode, setMode: setColorMode };
};

/**
 * Applies dark mode to the page while the calling layout is mounted. Only the owner
 * and customer apps call this, so the landing and sign-in pages always stay light.
 */
export const useApplyColorMode = () => {
  const { mode } = useColorMode();

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', mode === 'dark');
    return () => root.classList.remove('dark');
  }, [mode]);

  return mode;
};

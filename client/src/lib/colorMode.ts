export type ColorMode = 'light' | 'dark';

const STORAGE_KEY = 'eddy_color_mode';
export const COLOR_MODE_CHANGED_EVENT = 'eddy-color-mode-changed';

export const getColorMode = (): ColorMode => {
  try {
    return localStorage.getItem(STORAGE_KEY) === 'dark' ? 'dark' : 'light';
  } catch {
    return 'light';
  }
};

export const setColorMode = (mode: ColorMode) => {
  try {
    localStorage.setItem(STORAGE_KEY, mode);
  } catch {
    // Storage may be unavailable; the choice then lasts only for this page view.
  }
  window.dispatchEvent(new CustomEvent<ColorMode>(COLOR_MODE_CHANGED_EVENT, { detail: mode }));
};

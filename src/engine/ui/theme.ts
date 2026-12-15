/**
 * Visual constants for UI chrome: change them per game. System fonts only: no font download
 * (faster load, no licensing questions).
 */
export const FONT_FAMILY =
  '"Trebuchet MS", "Segoe UI", system-ui, -apple-system, Roboto, "Helvetica Neue", Arial, sans-serif';

export const UI_COLORS = {
  text: '#fffaf0',
  textDim: '#c9d6ea',
  outline: '#0b1630',
  accent: '#ffc83d',
  danger: '#ff6b5b',
  good: '#7ee07e',
} as const;

/** Numeric (0xRRGGBB) colours for Graphics fills. */
export const UI_FILLS = {
  panel: 0x0b1630,
  panelBorder: 0x2c4a7a,
  button: 0xffb020,
  buttonDark: 0xb86e00,
  buttonAlt: 0x3d8bfd,
  buttonAltDark: 0x1d4fa8,
  affordable: 0xffc83d,
  disabled: 0x5a6478,
  icon: 0x3b5b8f,
  iconShade: 0x22385e,
  newBadge: 0xe5383b,
} as const;

/** Minimum on-screen size for anything tappable, in CSS pixels (WCAG / platform guidance). */
export const MIN_TAP_TARGET_CSS_PX = 44;

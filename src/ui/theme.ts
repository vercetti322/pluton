export const THEME = {
  colors: {
    background: '#111216',
    surface: '#1B1D23',
    primary: '#3D63F5', // blue: selected row, gradient start
    secondary: '#3FD0FF', // cyan: gradient end, headings
    accent: '#5CF2C0', // mint: chevrons, cursor
    violet: '#9B7BFF', // model names, tool calls
    pink: '#FF6FCF', // spinner, highlights
    yellow: '#F5D76E', // warnings, pending
    text: '#E3E5EA',
    muted: '#747986',
    border: '#2E313A',
    success: '#7EDC8A',
    error: '#FF5F73',
  },
} as const;

export const PLUTON_GRADIENT_COLORS: string[] = [
  THEME.colors.primary,
  THEME.colors.violet,
  THEME.colors.pink,
];

export const PROVIDER_GRADIENT_COLORS: string[] = [
  THEME.colors.secondary, // blue
  THEME.colors.accent, // cyan
];

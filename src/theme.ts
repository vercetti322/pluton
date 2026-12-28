import { RGBA, SyntaxStyle, type CliRenderer } from '@opentui/core';

export const THEME = {
  colors: {
    background: '#111216',
    surface: '#1B1D23',
    primary: '#4d8eff',
    selectedBackground: '#2559B7',
    accent: '#5CF2C0',
    foreground: '#E3E5EA',
    mutedForeground: '#747986',
    error: '#F87171',
  },
} as const;

const color = (name: keyof typeof THEME.colors) =>
  RGBA.fromHex(THEME.colors[name]);

export const markdownStyles = {
  default: { fg: color('foreground') },

  // markdown
  'markup.heading': { fg: color('primary'), bold: true },
  'markup.strong': { fg: color('foreground'), bold: true },
  'markup.italic': { fg: color('foreground'), italic: true },
  'markup.list': { fg: color('accent') },
  'markup.quote': { fg: color('mutedForeground'), italic: true },
  'markup.raw': { fg: color('accent') },
  'markup.raw.inline': { fg: color('accent'), bg: color('surface') },
  'markup.link': { fg: color('primary'), underline: true },

  // code blocks
  keyword: { fg: color('primary'), bold: true },
  string: { fg: color('accent') },
  comment: { fg: color('mutedForeground'), italic: true },
  function: { fg: color('primary') },
  number: { fg: color('error') },
};

const cache = new WeakMap<CliRenderer, SyntaxStyle>();

export function getSyntaxStyle(renderer: CliRenderer) {
  let style = cache.get(renderer);
  if (!style) {
    style = SyntaxStyle.fromStyles(markdownStyles, renderer.nativeScene);
    cache.set(renderer, style);
  }
  return style;
}

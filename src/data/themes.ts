import type { ThemeDefinition } from '../types/slideforge.ts';

export const BUILT_IN_THEMES: ThemeDefinition[] = [
  {
    id: 'obsidian-violet',
    name: 'Obsidian Violet',
    description: 'Deep graphite dark cover paired with warm alabaster content slides and royal violet accents.',
    palette: {
      background: '#faf9f7',
      surface: '#ffffff',
      accent: '#6d28d9',
      accentSoft: '#ede9fe',
      text: '#1c1921',
      muted: '#6f667d',
      border: '#e4dee9',
      chartColors: ['#6d28d9', '#9333ea', '#c4b5fd', '#3b1d5e'],
    },
    fonts: {
      heading: 'Bricolage Grotesque',
      body: 'Plus Jakarta Sans',
    },
    slideBg: {
      type: 'solid',
      color: '#faf9f7',
    },
  },
  {
    id: 'lavender-studio',
    name: 'Lavender Studio',
    description: 'Airy lavender-mist canvas crafted for product stories, creative proposals, and brand decks.',
    palette: {
      background: '#f5f2fa',
      surface: '#ffffff',
      accent: '#7e22ce',
      accentSoft: '#e9d5ff',
      text: '#231c2e',
      muted: '#665b78',
      border: '#dfd5eb',
      chartColors: ['#7e22ce', '#a855f7', '#5b21b6', '#d8b4fe'],
    },
    fonts: {
      heading: 'Bricolage Grotesque',
      body: 'Plus Jakarta Sans',
    },
    slideBg: {
      type: 'gradient',
      color: '#f5f2fa',
      gradientType: 'linear',
      gradientStart: '#f8f5fc',
      gradientEnd: '#ece4f7',
      gradientAngle: 135,
    },
  },
  {
    id: 'graphite-monograph',
    name: 'Graphite Monograph',
    description: 'High-contrast dark graphite surfaces with crisp warm-white typography and soft lilac accents.',
    palette: {
      background: '#1c1921',
      surface: '#26222d',
      accent: '#a78bfa',
      accentSoft: '#352b47',
      text: '#faf9f7',
      muted: '#a9a1b5',
      border: '#383242',
      chartColors: ['#a78bfa', '#c084fc', '#e9d5ff', '#7c3aed'],
    },
    fonts: {
      heading: 'Bricolage Grotesque',
      body: 'Plus Jakarta Sans',
    },
    slideBg: {
      type: 'solid',
      color: '#1c1921',
    },
  },
  {
    id: 'warm-editorial',
    name: 'Warm Editorial',
    description: 'Gallery-inspired alabaster stone and espresso-plum typography suited for portfolios and lectures.',
    palette: {
      background: '#f7f4ef',
      surface: '#ffffff',
      accent: '#581c87',
      accentSoft: '#f1eaf7',
      text: '#231f20',
      muted: '#696260',
      border: '#e5dfd6',
      chartColors: ['#581c87', '#86198f', '#6b7280', '#c4b5fd'],
    },
    fonts: {
      heading: 'Bricolage Grotesque',
      body: 'Plus Jakarta Sans',
    },
    slideBg: {
      type: 'solid',
      color: '#f7f4ef',
    },
  },
  {
    id: 'plum-executive',
    name: 'Plum Executive',
    description: 'Composed deep plum and warm parchment palette for investor pitch decks and board reports.',
    palette: {
      background: '#2b183d',
      surface: '#3a2252',
      accent: '#d8b4fe',
      accentSoft: '#4e2f6b',
      text: '#fcfbfe',
      muted: '#cbb8de',
      border: '#563973',
      chartColors: ['#d8b4fe', '#a78bfa', '#f5d0fe', '#9333ea'],
    },
    fonts: {
      heading: 'Bricolage Grotesque',
      body: 'Plus Jakarta Sans',
    },
    slideBg: {
      type: 'gradient',
      color: '#2b183d',
      gradientType: 'linear',
      gradientStart: '#231333',
      gradientEnd: '#3f2259',
      gradientAngle: 135,
    },
  },
  {
    id: 'sage-charcoal',
    name: 'Sage Charcoal',
    description: 'Balanced neutral stone with understated muted moss-slate and charcoal accents for research decks.',
    palette: {
      background: '#f6f7f5',
      surface: '#ffffff',
      accent: '#3f5a4a',
      accentSoft: '#e4ebe6',
      text: '#1f2421',
      muted: '#5f6963',
      border: '#dce2de',
      chartColors: ['#3f5a4a', '#6d28d9', '#7f9486', '#9ca3af'],
    },
    fonts: {
      heading: 'Bricolage Grotesque',
      body: 'Plus Jakarta Sans',
    },
    slideBg: {
      type: 'solid',
      color: '#f6f7f5',
    },
  },
];

export function resolveTheme(themeId: string, customThemes: ThemeDefinition[] = []): ThemeDefinition {
  return (
    customThemes.find((t) => t.id === themeId) ||
    BUILT_IN_THEMES.find((t) => t.id === themeId) ||
    BUILT_IN_THEMES[0]
  );
}

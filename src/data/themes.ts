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

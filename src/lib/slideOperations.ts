import type { CSSProperties } from 'react';
import type {
  ChartElement,
  IconElement,
  ImageElement,
  LineElement,
  ShapeElement,
  ShapeKind,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
  ThemeDefinition,
} from '../types/slideforge.ts';

export function makeId(prefix = 'id'): string {
  return `${prefix}_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36).slice(-4)}`;
}

export function createBlankSlide(theme: ThemeDefinition, title = 'Untitled Slide'): Slide {
  return {
    id: makeId('sld'),
    title,
    background: { ...theme.slideBg },
    notes: '',
    elements: [
      {
        id: makeId('el'),
        type: 'text',
        x: 84,
        y: 80,
        width: 720,
        height: 64,
        rotation: 0,
        opacity: 1,
        content: title === 'Untitled Slide' ? 'Add slide headline' : title,
        fontFamily: theme.fonts.heading,
        fontSize: 42,
        fontWeight: 700,
        fontStyle: 'normal',
        textDecoration: 'none',
        textAlign: 'left',
        verticalAlign: 'middle',
        lineHeight: 1.15,
        letterSpacing: -0.5,
        color: theme.palette.text,
      },
      {
        id: makeId('el'),
        type: 'text',
        x: 84,
        y: 168,
        width: 760,
        height: 120,
        rotation: 0,
        opacity: 1,
        content: 'Double-click to edit this text box or insert shapes, charts, tables, and images from the toolbar.',
        fontFamily: theme.fonts.body,
        fontSize: 22,
        fontWeight: 400,
        fontStyle: 'normal',
        textDecoration: 'none',
        textAlign: 'left',
        verticalAlign: 'top',
        lineHeight: 1.45,
        letterSpacing: 0,
        color: theme.palette.muted,
      },
    ],
  };
}

export function createTextElement(theme: ThemeDefinition, preset: 'heading' | 'body' = 'body'): TextElement {

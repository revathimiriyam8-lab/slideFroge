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
  return {
    id: makeId('el'),
    type: 'text',
    x: 120,
    y: 180,
    width: preset === 'heading' ? 620 : 480,
    height: preset === 'heading' ? 76 : 96,
    rotation: 0,
    opacity: 1,
    content: preset === 'heading' ? 'Section Headline' : 'Double-click to edit text',
    fontFamily: preset === 'heading' ? theme.fonts.heading : theme.fonts.body,
    fontSize: preset === 'heading' ? 42 : 22,
    fontWeight: preset === 'heading' ? 700 : 400,
    fontStyle: 'normal',
    textDecoration: 'none',
    textAlign: 'left',
    verticalAlign: 'top',
    lineHeight: preset === 'heading' ? 1.12 : 1.4,
    letterSpacing: preset === 'heading' ? -0.5 : 0,
    color: theme.palette.text,
    padding: 4,
  };
}

export function createShapeElement(shape: ShapeKind, theme: ThemeDefinition): ShapeElement {
  const isRound = shape === 'circle' || shape === 'diamond' || shape === 'star';
  return {
    id: makeId('el'),
    type: 'shape',
    shape,
    x: 200,
    y: 200,
    width: isRound ? 180 : 260,
    height: shape === 'circle' || shape === 'diamond' || shape === 'star' ? 180 : 150,
    rotation: 0,
    opacity: 1,
    fill: shape === 'callout' ? theme.palette.accentSoft : theme.palette.accent,
    stroke: shape === 'callout' ? theme.palette.accent : 'transparent',
    strokeWidth: shape === 'callout' ? 2 : 0,
    borderRadius: shape === 'roundedRect' ? 16 : shape === 'callout' ? 14 : shape === 'circle' ? 999 : 0,
    text: shape === 'callout' ? 'Callout note' : '',
    textColor: shape === 'callout' ? theme.palette.text : '#ffffff',
    fontSize: 18,
    fontWeight: 500,
    textAlign: 'center',
  };
}

export function createLineElement(theme: ThemeDefinition, arrow = false): LineElement {
  return {
    id: makeId('el'),
    type: 'line',
    x: 220,
    y: 340,
    width: 320,
    height: 24,
    rotation: 0,
    opacity: 1,
    stroke: theme.palette.accent,
    strokeWidth: 4,
    dashStyle: 'solid',
    arrowStart: false,
    arrowEnd: arrow,
    direction: 'horizontal',
  };
}

export function createIconElement(iconName: string, theme: ThemeDefinition): IconElement {
  return {
    id: makeId('el'),
    type: 'icon',
    iconName,
    x: 240,

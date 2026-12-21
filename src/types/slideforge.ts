export type DimensionPreset = 'widescreen' | 'standard' | 'custom';

export interface SlideDimensions {
  width: number;
  height: number;
  preset: DimensionPreset;
}

export type GradientType = 'none' | 'linear' | 'radial';

export interface SlideBackground {
  type: 'solid' | 'gradient' | 'image';
  color: string;
  gradientType?: Exclude<GradientType, 'none'>;
  gradientStart?: string;
  gradientEnd?: string;
  gradientAngle?: number;
  imageUrl?: string;
  imageOpacity?: number;
}

export type TextAlign = 'left' | 'center' | 'right' | 'justify';
export type VerticalAlign = 'top' | 'middle' | 'bottom';

export type ShapeKind =
  | 'rectangle'
  | 'roundedRect'
  | 'circle'
  | 'ellipse'
  | 'triangle'
  | 'diamond'
  | 'star'
  | 'callout';

export type ChartKind = 'bar' | 'horizontalBar' | 'line' | 'area' | 'pie' | 'donut';

export interface BaseElement {
  id: string;
  type: 'text' | 'shape' | 'line' | 'icon' | 'image' | 'chart' | 'table';
  x: number;
  y: number;
  width: number;
  height: number;
  rotation: number;
  opacity: number;
  locked?: boolean;
  label?: string;
}

export interface TextElement extends BaseElement {
  type: 'text';
  content: string;
  fontFamily: string;
  fontSize: number;
  fontWeight: 400 | 500 | 600 | 700;
  fontStyle: 'normal' | 'italic';
  textDecoration: 'none' | 'underline';
  textAlign: TextAlign;
  verticalAlign: VerticalAlign;
  lineHeight: number;
  letterSpacing: number;
  color: string;
  backgroundColor?: string;
  borderRadius?: number;
  padding?: number;
}

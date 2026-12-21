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

export interface ShapeElement extends BaseElement {
  type: 'shape';
  shape: ShapeKind;
  fill: string;
  stroke: string;
  strokeWidth: number;
  borderRadius: number;
  text?: string;
  textColor?: string;
  fontSize?: number;
  fontWeight?: 400 | 500 | 600 | 700;
  textAlign?: TextAlign;
  shadow?: boolean;
}

export interface LineElement extends BaseElement {
  type: 'line';
  stroke: string;
  strokeWidth: number;
  dashStyle: 'solid' | 'dashed' | 'dotted';
  arrowStart: boolean;
  arrowEnd: boolean;
  direction: 'horizontal' | 'diagonalDown' | 'diagonalUp' | 'vertical';
}

export interface IconElement extends BaseElement {
  type: 'icon';
  iconName: string;
  color: string;
  strokeWidth: number;
  backgroundColor?: string;
  borderRadius?: number;
  padding?: number;
}

export interface ImageElement extends BaseElement {
  type: 'image';
  src: string;
  alt: string;
  objectFit: 'cover' | 'contain';
  borderRadius: number;
  borderColor?: string;
  borderWidth?: number;
  assetId?: string;
}

export interface ChartSeries {
  name: string;
  color: string;
  values: number[];
}

export interface ChartElement extends BaseElement {
  type: 'chart';
  title: string;
  chartType: ChartKind;
  labels: string[];
  series: ChartSeries[];
  backgroundColor: string;
  textColor: string;
  showGrid: boolean;
  showLegend: boolean;
  showValues: boolean;
  borderRadius: number;
}

export interface TableElement extends BaseElement {
  type: 'table';
  rows: string[][];
  headerRow: boolean;
  headerBg: string;
  headerColor: string;
  cellBg: string;
  altRowBg: string;
  cellColor: string;
  borderColor: string;
  fontSize: number;
}

export type SlideElement =
  | TextElement
  | ShapeElement
  | LineElement
  | IconElement
  | ImageElement
  | ChartElement
  | TableElement;

export interface Slide {
  id: string;
  title: string;
  background: SlideBackground;
  elements: SlideElement[];
  notes: string;
}

export interface ThemeDefinition {
  id: string;
  name: string;
  description: string;
  isCustom?: boolean;
  ownerId?: string;
  createdAt?: string;
  palette: {
    background: string;
    surface: string;
    accent: string;
    accentSoft: string;
    text: string;
    muted: string;
    border: string;
    chartColors: string[];
  };
  fonts: {
    heading: string;
    body: string;
  };
  slideBg: SlideBackground;
}

export interface Presentation {
  id: string;
  ownerId: string;
  title: string;
  description: string;
  category: string;
  themeId: string;
  themeSnapshot?: ThemeDefinition;
  dimensions: SlideDimensions;
  slides: Slide[];
  createdAt: string;
  updatedAt: string;
}

export type TemplateCategory =
  | 'Business'
  | 'Education'
  | 'Project Proposal'
  | 'Portfolio'
  | 'Marketing'
  | 'Research'
  | 'Pitch Deck'
  | 'Personal';

export interface PresentationTemplate {
  id: string;
  title: string;
  category: TemplateCategory;
  description: string;
  themeId: string;
  dimensions: SlideDimensions;
  slides: Slide[];
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  roleTitle: string;
  bio: string;
  createdAt: string;
}

export interface UserPreferences {
  userId: string;
  defaultDimensionPreset: DimensionPreset;
  defaultCustomWidth: number;
  defaultCustomHeight: number;
  defaultThemeId: string;
  snapToGrid: boolean;
  gridSize: number;
  showSmartGuides: boolean;
  autoSaveSeconds: number;
  defaultZoom: number;
}

export interface AssetRecord {
  id: string;
  ownerId: string;
  originalName: string;
  filename: string;
  mimeType: string;
  size: number;
  width?: number;
  height?: number;
  url: string;
  createdAt: string;
}

export interface WorkspaceBackup {
  format: 'slideforge-backup';
  version: 1;
  exportedAt: string;
  preferences?: Partial<UserPreferences>;
  themes: ThemeDefinition[];
  presentations: Presentation[];
}

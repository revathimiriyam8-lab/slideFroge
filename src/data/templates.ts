import type {
  PresentationTemplate,
  Slide,
  SlideElement,
  TemplateCategory,
  ThemeDefinition,
} from '../types/slideforge.ts';

export const STUDIO_IMAGES = {
  heroDesk: '/src/assets/images/hero_studio_showcase_1797833875063.jpg',
  portfolioArch: '/src/assets/images/template_portfolio_editorial_1797833875331.jpg',
  productForms: '/src/assets/images/template_product_launch_1797833876995.jpg',
  researchPaper: '/src/assets/images/template_research_abstract_1797833878376.jpg',
};

export const TEMPLATE_CATEGORIES: TemplateCategory[] = [
  'Business',
  'Education',
  'Project Proposal',
  'Portfolio',
  'Marketing',
  'Research',
  'Pitch Deck',
  'Personal',
];

export const ICON_CATALOG = [
  'Target',
  'TrendingUp',
  'Users',
  'Layers',
  'ShieldCheck',
  'Globe',
  'Lightbulb',
  'Compass',
  'Clock',
  'CheckCircle2',
  'BarChart3',
  'Award',
  'Briefcase',
  'BookOpen',
  'Calendar',
  'Camera',
  'Code2',
  'FileText',
  'Flag',
  'Heart',
  'Home',
  'Key',
  'LayoutGrid',
  'Lock',
  'Mail',
  'MapPin',
  'MessageSquare',
  'Palette',
  'PieChart',
  'Rocket',
  'Settings',
  'Star',
  'TrendingDown',
  'Zap',
] as const;

export const FONT_FAMILIES = [
  { label: 'Bricolage Grotesque', value: 'Bricolage Grotesque' },
  { label: 'Plus Jakarta Sans', value: 'Plus Jakarta Sans' },
  { label: 'IBM Plex Mono', value: 'IBM Plex Mono' },
  { label: 'Georgia Serif', value: 'Georgia, serif' },
  { label: 'System Sans', value: 'system-ui, sans-serif' },
];

const mkText = (
  id: string,
  content: string,
  x: number,
  y: number,
  width: number,
  height: number,
  overrides: Partial<Extract<SlideElement, { type: 'text' }>> = {}
): Extract<SlideElement, { type: 'text' }> => ({
  id,
  type: 'text',
  x,
  y,
  width,
  height,
  rotation: 0,
  opacity: 1,
  content,
  fontFamily: 'Plus Jakarta Sans',
  fontSize: 20,
  fontWeight: 400,
  fontStyle: 'normal',
  textDecoration: 'none',
  textAlign: 'left',
  verticalAlign: 'top',
  lineHeight: 1.35,
  letterSpacing: 0,
  color: '#1c1921',
  ...overrides,
});

const mkShape = (
  id: string,
  shape: Extract<SlideElement, { type: 'shape' }>['shape'],
  x: number,
  y: number,
  width: number,
  height: number,
  overrides: Partial<Extract<SlideElement, { type: 'shape' }>> = {}
): Extract<SlideElement, { type: 'shape' }> => ({
  id,
  type: 'shape',
  shape,
  x,
  y,
  width,
  height,
  rotation: 0,
  opacity: 1,
  fill: '#f4f1f8',
  stroke: 'transparent',
  strokeWidth: 0,
  borderRadius: shape === 'roundedRect' ? 14 : shape === 'circle' ? 999 : 0,
  ...overrides,
});

const mkLine = (
  id: string,
  x: number,
  y: number,
  width: number,
  overrides: Partial<Extract<SlideElement, { type: 'line' }>> = {}
): Extract<SlideElement, { type: 'line' }> => ({
  id,
  type: 'line',
  x,
  y,
  width,
  height: 12,
  rotation: 0,
  opacity: 1,
  stroke: '#6d28d9',
  strokeWidth: 3,
  dashStyle: 'solid',
  arrowStart: false,
  arrowEnd: false,
  direction: 'horizontal',
  ...overrides,
});

const mkIcon = (
  id: string,
  iconName: string,
  x: number,
  y: number,
  size: number,
  color: string,
  backgroundColor?: string
): Extract<SlideElement, { type: 'icon' }> => ({
  id,
  type: 'icon',
  iconName,
  x,
  y,
  width: size,
  height: size,
  rotation: 0,
  opacity: 1,
  color,
  strokeWidth: 1.8,
  backgroundColor,
  borderRadius: 12,
  padding: backgroundColor ? 14 : 4,
});

export const BUILT_IN_TEMPLATES: PresentationTemplate[] = [
  // 1. Business Presentation
  {
    id: 'tpl-business',
    title: 'Quarterly Strategy Review',
    category: 'Business',
    description: 'Executive deck with KPI summary, quarterly bar chart, and initiative milestone table.',
    themeId: 'obsidian-violet',
    dimensions: { width: 1280, height: 720, preset: 'widescreen' },
    slides: [
      {
        id: 'tb-1',
        title: 'Cover',
        background: {
          type: 'gradient',
          color: '#1c1921',
          gradientType: 'linear',
          gradientStart: '#1c1921',
          gradientEnd: '#3b1d5e',
          gradientAngle: 135,
        },
        notes: 'Frame the quarter focus and key executive decisions requested today.',

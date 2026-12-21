import fs from 'fs';
import path from 'path';
import PDFDocument from 'pdfkit';
import type {
  AssetRecord,
  ChartElement,
  LineElement,
  Presentation,
  ShapeElement,
  Slide,
  SlideElement,
  TableElement,
  TextElement,
} from '../src/types/slideforge.ts';
import {
  STATIC_IMAGES_DIR,
  UPLOADS_DIR,
  resolveSafeChildPath,
} from './storage.ts';

function isValidHex(color: string | undefined): string {
  if (!color || typeof color !== 'string') return '#1c1921';
  const c = color.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(c)) return c;
  if (/^#[0-9a-fA-F]{3}$/.test(c)) {
    return `#${c[1]}${c[1]}${c[2]}${c[2]}${c[3]}${c[3]}`;
  }
  return '#1c1921';
}

function isTransparent(color: string | undefined): boolean {
  if (!color) return true;
  const c = color.trim().toLowerCase();
  return c === 'transparent' || c === 'none' || c === 'rgba(0,0,0,0)' || c === 'rgba(0, 0, 0, 0)';
}

function pickPdfFont(fontFamily: string | undefined, weight: number, italic: boolean): string {
  const family = (fontFamily || '').toLowerCase();
  const isMono = family.includes('mono') || family.includes('courier');
  const isSerif =
    family.includes('serif') ||
    family.includes('georgia') ||
    family.includes('playfair') ||
    family.includes('lora');
  const bold = weight >= 600;

  if (isMono) {
    if (bold && italic) return 'Courier-BoldOblique';
    if (bold) return 'Courier-Bold';
    if (italic) return 'Courier-Oblique';
    return 'Courier';
  }
  if (isSerif) {
    if (bold && italic) return 'Times-BoldItalic';
    if (bold) return 'Times-Bold';
    if (italic) return 'Times-Italic';
    return 'Times-Roman';
  }
  if (bold && italic) return 'Helvetica-BoldOblique';
  if (bold) return 'Helvetica-Bold';
  if (italic) return 'Helvetica-Oblique';
  return 'Helvetica';
}

function resolveLocalImagePath(
  src: string,
  ownerId: string,
  assets: AssetRecord[]
): string | null {
  if (!src) return null;
  if (src.startsWith('/api/assets/')) {
    const match = src.match(/^\/api\/assets\/([^/?#]+)\/file/);
    if (!match) return null;
    const asset = assets.find((a) => a.id === match[1] && a.ownerId === ownerId);
    if (!asset) return null;
    const safePath = resolveSafeChildPath(UPLOADS_DIR, ownerId, asset.filename);
    if (safePath && fs.existsSync(safePath)) return safePath;
    return null;
  }
  if (src.startsWith('/src/assets/images/')) {
    const relName = path.basename(src);
    const safePath = resolveSafeChildPath(STATIC_IMAGES_DIR, relName);
    if (safePath && fs.existsSync(safePath)) return safePath;
    return null;
  }
  return null;

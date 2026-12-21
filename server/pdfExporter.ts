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
}

function drawGradientBackground(
  doc: PDFKit.PDFDocument,
  w: number,
  h: number,
  startHex: string,
  endHex: string,
  angleDeg = 135
): void {
  const start = isValidHex(startHex);
  const end = isValidHex(endHex);
  const r1 = parseInt(start.slice(1, 3), 16);
  const g1 = parseInt(start.slice(3, 5), 16);
  const b1 = parseInt(start.slice(5, 7), 16);
  const r2 = parseInt(end.slice(1, 3), 16);
  const g2 = parseInt(end.slice(3, 5), 16);
  const b2 = parseInt(end.slice(5, 7), 16);

  const steps = 40;
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  const verticalBias = Math.abs(Math.sin(rad)) >= Math.abs(Math.cos(rad));

  for (let i = 0; i < steps; i++) {
    const t = i / (steps - 1);
    const r = Math.round(r1 + (r2 - r1) * t);
    const g = Math.round(g1 + (g2 - g1) * t);
    const b = Math.round(b1 + (b2 - b1) * t);
    const hex = `#${r.toString(16).padStart(2, '0')}${g.toString(16).padStart(2, '0')}${b.toString(16).padStart(2, '0')}`;
    if (verticalBias) {
      const stripH = h / steps + 1;
      doc.rect(0, (i * h) / steps, w, stripH).fill(hex);
    } else {
      const stripW = w / steps + 1;
      doc.rect((i * w) / steps, 0, stripW, h).fill(hex);
    }
  }
}

function drawSlideBackground(
  doc: PDFKit.PDFDocument,
  slide: Slide,
  w: number,
  h: number,
  ownerId: string,
  assets: AssetRecord[]
): void {
  const bg = slide.background;
  if (bg.type === 'gradient' && bg.gradientStart && bg.gradientEnd) {
    drawGradientBackground(doc, w, h, bg.gradientStart, bg.gradientEnd, bg.gradientAngle ?? 135);
    return;
  }
  doc.rect(0, 0, w, h).fill(isValidHex(bg.color || '#ffffff'));
  if (bg.type === 'image' && bg.imageUrl) {
    const imgPath = resolveLocalImagePath(bg.imageUrl, ownerId, assets);
    if (imgPath) {
      try {
        doc.save();
        doc.opacity(Math.max(0.05, Math.min(1, bg.imageOpacity ?? 1)));
        doc.image(imgPath, 0, 0, { cover: [w, h], align: 'center', valign: 'center' });
        doc.restore();
      } catch {
        // Skip unsupported image encoding gracefully
      }
    }
  }
}

function drawShape(doc: PDFKit.PDFDocument, el: ShapeElement): void {
  const { x, y, width, height, shape } = el;
  const hasFill = !isTransparent(el.fill);
  const hasStroke = !isTransparent(el.stroke) && el.strokeWidth > 0;

  doc.save();
  if (shape === 'circle' || shape === 'ellipse') {
    doc.ellipse(x + width / 2, y + height / 2, width / 2, height / 2);
  } else if (shape === 'triangle') {
    doc
      .moveTo(x + width / 2, y)
      .lineTo(x + width, y + height)
      .lineTo(x, y + height)
      .closePath();
  } else if (shape === 'diamond') {
    doc
      .moveTo(x + width / 2, y)
      .lineTo(x + width, y + height / 2)

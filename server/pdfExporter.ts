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
      .lineTo(x + width / 2, y + height)
      .lineTo(x, y + height / 2)
      .closePath();
  } else if (shape === 'roundedRect' || shape === 'callout' || el.borderRadius > 0) {
    const r = Math.min(el.borderRadius || (shape === 'roundedRect' ? 14 : 10), width / 2, height / 2);
    doc.roundedRect(x, y, width, height, r);
  } else {
    doc.rect(x, y, width, height);
  }

  if (hasFill && hasStroke) {
    doc.lineWidth(el.strokeWidth).fillAndStroke(isValidHex(el.fill), isValidHex(el.stroke));
  } else if (hasFill) {
    doc.fill(isValidHex(el.fill));
  } else if (hasStroke) {
    doc.lineWidth(el.strokeWidth).stroke(isValidHex(el.stroke));
  }
  doc.restore();

  if (el.text && el.text.trim()) {
    doc.save();
    const fontSize = Math.max(8, el.fontSize || 16);
    doc.font(pickPdfFont(undefined, el.fontWeight || 500, false)).fontSize(fontSize);
    doc.fillColor(isValidHex(el.textColor || '#1c1921'));
    const align = el.textAlign === 'justify' ? 'justify' : el.textAlign || 'center';
    const textY = y + Math.max(6, (height - fontSize * 1.3) / 2);
    doc.text(el.text, x + 8, textY, {
      width: Math.max(10, width - 16),
      height: Math.max(10, height - 12),
      align,
    });
    doc.restore();
  }
}

function drawLine(doc: PDFKit.PDFDocument, el: LineElement): void {
  let x1 = el.x;
  let y1 = el.y + el.height / 2;
  let x2 = el.x + el.width;
  let y2 = el.y + el.height / 2;

  if (el.direction === 'vertical') {
    x1 = el.x + el.width / 2;
    y1 = el.y;
    x2 = el.x + el.width / 2;
    y2 = el.y + el.height;
  } else if (el.direction === 'diagonalDown') {
    x1 = el.x;
    y1 = el.y;
    x2 = el.x + el.width;
    y2 = el.y + el.height;
  } else if (el.direction === 'diagonalUp') {
    x1 = el.x;
    y1 = el.y + el.height;
    x2 = el.x + el.width;
    y2 = el.y;
  }

  doc.save();
  doc.strokeColor(isValidHex(el.stroke)).lineWidth(Math.max(1, el.strokeWidth || 2));
  if (el.dashStyle === 'dashed') {
    doc.dash(8, { space: 5 });
  } else if (el.dashStyle === 'dotted') {
    doc.dash(2, { space: 4 });
  }
  doc.moveTo(x1, y1).lineTo(x2, y2).stroke();
  doc.undash();

  const drawHead = (ax: number, ay: number, fromX: number, fromY: number) => {
    const angle = Math.atan2(ay - fromY, ax - fromX);
    const len = Math.max(8, el.strokeWidth * 4);
    doc
      .moveTo(ax, ay)
      .lineTo(ax - len * Math.cos(angle - Math.PI / 6), ay - len * Math.sin(angle - Math.PI / 6))
      .lineTo(ax - len * Math.cos(angle + Math.PI / 6), ay - len * Math.sin(angle + Math.PI / 6))
      .closePath()
      .fill(isValidHex(el.stroke));
  };

  if (el.arrowEnd) drawHead(x2, y2, x1, y1);
  if (el.arrowStart) drawHead(x1, y1, x2, y2);
  doc.restore();
}

function drawTextElement(doc: PDFKit.PDFDocument, el: TextElement): void {
  const pad = el.padding ?? 0;
  if (el.backgroundColor && !isTransparent(el.backgroundColor)) {
    doc.save();
    doc
      .roundedRect(el.x, el.y, el.width, el.height, Math.min(el.borderRadius || 0, 24))
      .fill(isValidHex(el.backgroundColor));
    doc.restore();
  }
  doc.save();
  const font = pickPdfFont(el.fontFamily, el.fontWeight, el.fontStyle === 'italic');
  doc.font(font).fontSize(Math.max(8, el.fontSize));
  doc.fillColor(isValidHex(el.color));
  const lineGap = Math.max(0, el.fontSize * ((el.lineHeight || 1.25) - 1.15));
  const align = el.textAlign === 'justify' ? 'justify' : el.textAlign || 'left';
  doc.text(el.content || '', el.x + pad, el.y + pad, {
    width: Math.max(10, el.width - pad * 2),
    height: Math.max(10, el.height - pad * 2),
    align,
    lineGap,
    underline: el.textDecoration === 'underline',
  });
  doc.restore();
}

function drawChart(doc: PDFKit.PDFDocument, el: ChartElement): void {
  const { x, y, width, height, labels, series, chartType } = el;
  if (!isTransparent(el.backgroundColor)) {
    doc.roundedRect(x, y, width, height, el.borderRadius || 12).fill(isValidHex(el.backgroundColor));
  }
  doc.save();
  doc.font('Helvetica-Bold').fontSize(14).fillColor(isValidHex(el.textColor));
  doc.text(el.title || 'Chart', x + 18, y + 14, { width: width - 36 });

  const chartX = x + 44;
  const chartY = y + 48;
  const chartW = Math.max(40, width - 66);
  const chartH = Math.max(40, height - (el.showLegend ? 96 : 74));

  const primarySeries = series[0] || { name: 'Series 1', color: '#6d28d9', values: [] };
  const allVals = series.flatMap((s) => s.values);
  const maxVal = Math.max(1, ...allVals);

  if (chartType === 'pie' || chartType === 'donut') {
    const total = Math.max(
      1,
      primarySeries.values.reduce((acc, v) => acc + Math.max(0, v), 0)
    );
    const cx = x + width * 0.36;
    const cy = chartY + chartH * 0.5;
    const radius = Math.min(chartW * 0.35, chartH * 0.45);
    const palette = ['#6d28d9', '#9333ea', '#c084fc', '#4a4354', '#a78bfa', '#7e22ce'];
    let startAngle = -Math.PI / 2;

    primarySeries.values.forEach((v, i) => {
      const slice = (Math.max(0, v) / total) * Math.PI * 2;
      const steps = Math.max(6, Math.ceil((slice / (Math.PI * 2)) * 48));
      doc.moveTo(cx, cy);
      for (let s = 0; s <= steps; s++) {
        const a = startAngle + (slice * s) / steps;
        doc.lineTo(cx + Math.cos(a) * radius, cy + Math.sin(a) * radius);
      }
      doc.closePath().fill(palette[i % palette.length]);
      startAngle += slice;
    });

    if (chartType === 'donut') {
      doc.circle(cx, cy, radius * 0.54).fill(isValidHex(el.backgroundColor || '#ffffff'));
    }

    // Legend next to pie
    labels.forEach((lbl, i) => {
      const ly = chartY + 12 + i * 22;
      if (ly < y + height - 20) {
        doc.rect(x + width * 0.63, ly + 2, 10, 10).fill(palette[i % palette.length]);
        doc
          .font('Helvetica')
          .fontSize(10)
          .fillColor(isValidHex(el.textColor))
          .text(`${lbl} (${primarySeries.values[i] ?? 0})`, x + width * 0.63 + 16, ly, {
            width: width * 0.32,
          });
      }
    });
  } else if (chartType === 'horizontalBar') {
    const count = Math.max(1, labels.length);
    const rowH = chartH / count;
    labels.forEach((lbl, i) => {
      const val = primarySeries.values[i] ?? 0;
      const barW = Math.max(2, (Math.max(0, val) / maxVal) * (chartW - 60));
      const ry = chartY + i * rowH + rowH * 0.2;
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(isValidHex(el.textColor))
        .text(lbl, x + 16, ry + 2, { width: 68, align: 'right' });
      doc
        .roundedRect(x + 92, ry, barW, Math.max(8, rowH * 0.56), 3)
        .fill(isValidHex(primarySeries.color || '#6d28d9'));
      if (el.showValues) {
        doc.text(String(val), x + 98 + barW, ry + 2, { width: 40 });
      }
    });
  } else if (chartType === 'line' || chartType === 'area') {
    if (el.showGrid) {
      doc.strokeColor('#e4dee9').lineWidth(0.7);
      for (let g = 0; g <= 4; g++) {
        const gy = chartY + (chartH * g) / 4;
        doc.moveTo(chartX, gy).lineTo(chartX + chartW, gy).stroke();
      }
    }
    series.forEach((s) => {
      const pts = s.values.map((v, i) => ({
        px: chartX + (s.values.length > 1 ? (i * chartW) / (s.values.length - 1) : chartW / 2),
        py: chartY + chartH - (Math.max(0, v) / maxVal) * chartH,
      }));
      if (pts.length >= 2) {
        doc.save();
        if (chartType === 'area') {
          doc.opacity(0.18).moveTo(pts[0].px, chartY + chartH);
          pts.forEach((p) => doc.lineTo(p.px, p.py));
          doc.lineTo(pts[pts.length - 1].px, chartY + chartH).closePath().fill(isValidHex(s.color));
        }
        doc.restore();
        doc.strokeColor(isValidHex(s.color)).lineWidth(2.4);
        doc.moveTo(pts[0].px, pts[0].py);
        pts.slice(1).forEach((p) => doc.lineTo(p.px, p.py));
        doc.stroke();
        pts.forEach((p) => {
          doc.circle(p.px, p.py, 3.5).fill(isValidHex(s.color));
        });
      }
    });
    labels.forEach((lbl, i) => {
      const lx = chartX + (labels.length > 1 ? (i * chartW) / (labels.length - 1) : chartW / 2) - 24;
      doc.font('Helvetica').fontSize(9).fillColor(isValidHex(el.textColor)).text(lbl, lx, chartY + chartH + 6, {
        width: 48,
        align: 'center',
      });
    });
  } else {
    // Vertical Bar Chart
    if (el.showGrid) {
      doc.strokeColor('#e4dee9').lineWidth(0.7);
      for (let g = 0; g <= 4; g++) {
        const gy = chartY + (chartH * g) / 4;
        doc.moveTo(chartX, gy).lineTo(chartX + chartW, gy).stroke();
      }
    }
    const groupW = chartW / Math.max(1, labels.length);
    const barGap = 4;
    const seriesCount = Math.max(1, series.length);
    const barW = Math.max(6, (groupW * 0.68 - barGap * (seriesCount - 1)) / seriesCount);

    labels.forEach((lbl, i) => {
      const groupStart = chartX + i * groupW + groupW * 0.16;
      series.forEach((s, si) => {
        const val = s.values[i] ?? 0;
        const bh = Math.max(2, (Math.max(0, val) / maxVal) * chartH);
        const bx = groupStart + si * (barW + barGap);
        const by = chartY + chartH - bh;
        doc.roundedRect(bx, by, barW, bh, 3).fill(isValidHex(s.color || '#6d28d9'));
        if (el.showValues && seriesCount <= 2) {
          doc
            .font('Helvetica')
            .fontSize(8)
            .fillColor(isValidHex(el.textColor))
            .text(String(val), bx - 6, by - 12, { width: barW + 12, align: 'center' });
        }
      });
      doc
        .font('Helvetica')
        .fontSize(9)
        .fillColor(isValidHex(el.textColor))
        .text(lbl, chartX + i * groupW, chartY + chartH + 6, { width: groupW, align: 'center' });
    });
  }

  if (el.showLegend && chartType !== 'pie' && chartType !== 'donut') {
    let lx = x + 18;
    const ly = y + height - 20;
    series.forEach((s) => {
      doc.rect(lx, ly + 2, 8, 8).fill(isValidHex(s.color));
      doc.font('Helvetica').fontSize(9).fillColor(isValidHex(el.textColor)).text(s.name, lx + 12, ly, {
        width: 100,
      });
      lx += 96;
    });
  }

  doc.restore();
}

function drawTable(doc: PDFKit.PDFDocument, el: TableElement): void {
  const rows = el.rows || [];
  if (rows.length === 0) return;
  const cols = Math.max(1, ...rows.map((r) => r.length));
  const cellW = el.width / cols;
  const cellH = el.height / rows.length;
  const fontSize = Math.max(8, el.fontSize || 12);

  doc.save();
  rows.forEach((row, rIdx) => {
    const isHeader = el.headerRow && rIdx === 0;
    const bg = isHeader ? el.headerBg : rIdx % 2 === 0 ? el.cellBg : el.altRowBg;
    const fg = isHeader ? el.headerColor : el.cellColor;

    for (let cIdx = 0; cIdx < cols; cIdx++) {
      const cx = el.x + cIdx * cellW;
      const cy = el.y + rIdx * cellH;
      doc.rect(cx, cy, cellW, cellH).fill(isValidHex(bg));
      doc
        .rect(cx, cy, cellW, cellH)
        .lineWidth(0.75)
        .strokeColor(isValidHex(el.borderColor || '#e4dee9'))
        .stroke();
      doc
        .font(isHeader ? 'Helvetica-Bold' : 'Helvetica')
        .fontSize(fontSize)
        .fillColor(isValidHex(fg))
        .text(row[cIdx] ?? '', cx + 8, cy + Math.max(4, (cellH - fontSize * 1.2) / 2), {
          width: Math.max(8, cellW - 16),
          height: Math.max(8, cellH - 8),
          ellipsis: true,
        });
    }
  });
  doc.restore();
}

function drawElement(
  doc: PDFKit.PDFDocument,
  el: SlideElement,
  ownerId: string,
  assets: AssetRecord[]
): void {
  doc.save();
  const opacity = typeof el.opacity === 'number' ? Math.max(0, Math.min(1, el.opacity)) : 1;
  doc.opacity(opacity);

  if (el.rotation) {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    doc.rotate(el.rotation, { origin: [cx, cy] });
  }

  if (el.type === 'shape') {
    drawShape(doc, el);
  } else if (el.type === 'line') {
    drawLine(doc, el);
  } else if (el.type === 'text') {
    drawTextElement(doc, el);
  } else if (el.type === 'chart') {
    drawChart(doc, el);
  } else if (el.type === 'table') {
    drawTable(doc, el);
  } else if (el.type === 'image') {
    const imgPath = resolveLocalImagePath(el.src, ownerId, assets);
    if (imgPath) {
      try {
        if (el.borderRadius > 0) {
          doc.roundedRect(el.x, el.y, el.width, el.height, el.borderRadius).clip();
        }
        if (el.objectFit === 'contain') {
          doc.image(imgPath, el.x, el.y, { fit: [el.width, el.height], align: 'center', valign: 'center' });
        } else {
          doc.image(imgPath, el.x, el.y, { cover: [el.width, el.height], align: 'center', valign: 'center' });
        }
      } catch {
        doc.rect(el.x, el.y, el.width, el.height).stroke('#d1c7dd');
      }
    } else {
      doc.roundedRect(el.x, el.y, el.width, el.height, 8).fill('#f4f1f8');
      doc.font('Helvetica').fontSize(10).fillColor('#6f667d').text(el.alt || 'Image', el.x + 8, el.y + el.height / 2 - 5, {
        width: el.width - 16,
        align: 'center',
      });
    }
  } else if (el.type === 'icon') {
    if (el.backgroundColor && !isTransparent(el.backgroundColor)) {
      doc
        .roundedRect(el.x, el.y, el.width, el.height, el.borderRadius ?? 12)
        .fill(isValidHex(el.backgroundColor));
    }
    doc
      .circle(el.x + el.width / 2, el.y + el.height / 2, Math.min(el.width, el.height) * 0.24)
      .lineWidth(2)
      .strokeColor(isValidHex(el.color))
      .stroke();
    doc
      .font('Helvetica')
      .fontSize(8)
      .fillColor(isValidHex(el.color))
      .text(el.iconName.slice(0, 2).toUpperCase(), el.x, el.y + el.height / 2 - 4, {
        width: el.width,
        align: 'center',
      });
  }

  doc.restore();
}

export function generatePresentationPdf(
  presentation: Presentation,
  ownerId: string,
  assets: AssetRecord[]
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const w = Math.max(320, Math.min(2400, presentation.dimensions?.width || 1280));
    const h = Math.max(240, Math.min(1800, presentation.dimensions?.height || 720));

    const doc = new PDFDocument({
      autoFirstPage: false,
      info: {
        Title: presentation.title,
        Author: 'SlideForge',
        Subject: presentation.description || 'SlideForge Presentation',
      },
      compress: true,
    });

    const chunks: Buffer[] = [];
    doc.on('data', (chunk: Buffer) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const slides = presentation.slides && presentation.slides.length > 0 ? presentation.slides : [];
    if (slides.length === 0) {
      doc.addPage({ size: [w, h], margin: 0 });
      doc.rect(0, 0, w, h).fill('#faf9f7');
      doc.font('Helvetica-Bold').fontSize(28).fillColor('#1c1921').text(presentation.title, 80, h / 2 - 20);
    } else {
      for (const slide of slides) {
        doc.addPage({ size: [w, h], margin: 0 });
        drawSlideBackground(doc, slide, w, h, ownerId, assets);
        for (const el of slide.elements || []) {
          drawElement(doc, el, ownerId, assets);
        }
      }
    }

    doc.end();
  });
}

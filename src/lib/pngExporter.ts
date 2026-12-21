import type {
  ChartElement,
  LineElement,
  ShapeElement,
  Slide,
  SlideDimensions,
  SlideElement,
  TableElement,
  TextElement,
} from '../types/slideforge.ts';

function loadImage(src: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2));
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapLines(ctx: CanvasRenderingContext2D, text: string, maxWidth: number): string[] {
  const paragraphs = (text || '').split('\n');
  const lines: string[] = [];
  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    const words = para.split(' ');
    let current = words[0] || '';
    for (let i = 1; i < words.length; i++) {
      const candidate = `${current} ${words[i]}`;
      if (ctx.measureText(candidate).width <= maxWidth) {
        current = candidate;
      } else {
        lines.push(current);
        current = words[i];
      }
    }
    lines.push(current);
  }
  return lines;
}

function drawText(ctx: CanvasRenderingContext2D, el: TextElement): void {
  const pad = el.padding ?? 0;
  if (el.backgroundColor && el.backgroundColor !== 'transparent') {
    ctx.fillStyle = el.backgroundColor;
    drawRoundedRect(ctx, el.x, el.y, el.width, el.height, el.borderRadius ?? 0);
    ctx.fill();
  }
  ctx.font = `${el.fontStyle === 'italic' ? 'italic ' : ''}${el.fontWeight} ${el.fontSize}px "${el.fontFamily}", sans-serif`;
  ctx.fillStyle = el.color;
  ctx.textBaseline = 'top';

  const maxWidth = Math.max(20, el.width - pad * 2);
  const lines = wrapLines(ctx, el.content, maxWidth);
  const lineH = el.fontSize * (el.lineHeight || 1.3);
  const totalH = lines.length * lineH;

  let startY = el.y + pad;
  if (el.verticalAlign === 'middle') {
    startY = el.y + Math.max(pad, (el.height - totalH) / 2);
  } else if (el.verticalAlign === 'bottom') {
    startY = el.y + Math.max(pad, el.height - pad - totalH);
  }

  lines.forEach((line, idx) => {
    let tx = el.x + pad;
    if (el.textAlign === 'center') {
      ctx.textAlign = 'center';
      tx = el.x + el.width / 2;
    } else if (el.textAlign === 'right') {
      ctx.textAlign = 'right';
      tx = el.x + el.width - pad;
    } else {
      ctx.textAlign = 'left';
    }
    const ty = startY + idx * lineH;
    ctx.fillText(line, tx, ty, maxWidth);
    if (el.textDecoration === 'underline') {
      const m = ctx.measureText(line).width;
      const ux = el.textAlign === 'center' ? tx - m / 2 : el.textAlign === 'right' ? tx - m : tx;
      ctx.fillRect(ux, ty + el.fontSize + 2, m, Math.max(1, el.fontSize / 16));
    }
  });
}

function drawShape(ctx: CanvasRenderingContext2D, el: ShapeElement): void {
  const { x, y, width, height, shape } = el;
  ctx.beginPath();
  if (shape === 'circle' || shape === 'ellipse') {
    ctx.ellipse(x + width / 2, y + height / 2, width / 2, height / 2, 0, 0, Math.PI * 2);
  } else if (shape === 'triangle') {
    ctx.moveTo(x + width / 2, y);
    ctx.lineTo(x + width, y + height);
    ctx.lineTo(x, y + height);
    ctx.closePath();
  } else if (shape === 'diamond') {
    ctx.moveTo(x + width / 2, y);
    ctx.lineTo(x + width, y + height / 2);
    ctx.lineTo(x + width / 2, y + height);
    ctx.lineTo(x, y + height / 2);
    ctx.closePath();
  } else if (shape === 'star') {
    const cx = x + width / 2;
    const cy = y + height / 2;
    const outerR = Math.min(width, height) / 2;
    const innerR = outerR * 0.45;
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? outerR : innerR;
      const a = (Math.PI / 5) * i - Math.PI / 2;
      if (i === 0) ctx.moveTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
      else ctx.lineTo(cx + Math.cos(a) * r, cy + Math.sin(a) * r);
    }
    ctx.closePath();
  } else {
    drawRoundedRect(ctx, x, y, width, height, el.borderRadius ?? (shape === 'roundedRect' ? 14 : 0));
  }

  if (el.fill && el.fill !== 'transparent') {
    ctx.fillStyle = el.fill;
    ctx.fill();
  }
  if (el.stroke && el.stroke !== 'transparent' && el.strokeWidth > 0) {
    ctx.strokeStyle = el.stroke;
    ctx.lineWidth = el.strokeWidth;
    ctx.stroke();
  }
  if (el.text && el.text.trim()) {
    ctx.font = `${el.fontWeight ?? 500} ${el.fontSize ?? 18}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillStyle = el.textColor || '#1c1921';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(el.text, x + width / 2, y + height / 2, Math.max(20, width - 16));
  }
}

function drawLine(ctx: CanvasRenderingContext2D, el: LineElement): void {
  let x1 = el.x;
  let y1 = el.y + el.height / 2;
  let x2 = el.x + el.width;
  let y2 = el.y + el.height / 2;
  if (el.direction === 'vertical') {
    x1 = el.x + el.width / 2;
    y1 = el.y;
    x2 = x1;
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

  ctx.beginPath();
  ctx.strokeStyle = el.stroke;
  ctx.lineWidth = el.strokeWidth;
  if (el.dashStyle === 'dashed') ctx.setLineDash([10, 6]);
  else if (el.dashStyle === 'dotted') ctx.setLineDash([3, 5]);
  else ctx.setLineDash([]);
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  const drawHead = (ax: number, ay: number, fx: number, fy: number) => {
    const angle = Math.atan2(ay - fy, ax - fx);
    const len = Math.max(10, el.strokeWidth * 4);
    ctx.beginPath();
    ctx.moveTo(ax, ay);
    ctx.lineTo(ax - len * Math.cos(angle - Math.PI / 6), ay - len * Math.sin(angle - Math.PI / 6));
    ctx.lineTo(ax - len * Math.cos(angle + Math.PI / 6), ay - len * Math.sin(angle + Math.PI / 6));
    ctx.closePath();
    ctx.fillStyle = el.stroke;
    ctx.fill();
  };
  if (el.arrowEnd) drawHead(x2, y2, x1, y1);
  if (el.arrowStart) drawHead(x1, y1, x2, y2);
}

function drawChart(ctx: CanvasRenderingContext2D, el: ChartElement): void {
  if (el.backgroundColor && el.backgroundColor !== 'transparent') {
    ctx.fillStyle = el.backgroundColor;
    drawRoundedRect(ctx, el.x, el.y, el.width, el.height, el.borderRadius ?? 14);
    ctx.fill();
  }
  ctx.font = '700 18px "Bricolage Grotesque", sans-serif';
  ctx.fillStyle = el.textColor;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'top';
  ctx.fillText(el.title, el.x + 22, el.y + 18, el.width - 44);

  const cx = el.x + 48;
  const cy = el.y + 62;
  const cw = Math.max(40, el.width - 78);
  const ch = Math.max(40, el.height - (el.showLegend ? 114 : 90));
  const maxVal = Math.max(1, ...el.series.flatMap((s) => s.values));

  if (el.chartType === 'pie' || el.chartType === 'donut') {
    const primary = el.series[0];
    if (!primary) return;
    const total = Math.max(1, primary.values.reduce((a, b) => a + Math.max(0, b), 0));
    const px = el.x + el.width * 0.35;
    const py = cy + ch * 0.5;
    const radius = Math.min(cw * 0.34, ch * 0.44);
    const palette = ['#6d28d9', '#9333ea', '#c4b5fd', '#4a4354', '#a78bfa', '#7e22ce'];
    let angle = -Math.PI / 2;
    primary.values.forEach((v, i) => {
      const slice = (Math.max(0, v) / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.arc(px, py, radius, angle, angle + slice);
      ctx.closePath();
      ctx.fillStyle = palette[i % palette.length];
      ctx.fill();
      angle += slice;
    });
    if (el.chartType === 'donut') {
      ctx.beginPath();
      ctx.arc(px, py, radius * 0.55, 0, Math.PI * 2);
      ctx.fillStyle = el.backgroundColor || '#ffffff';
      ctx.fill();
    }
    el.labels.forEach((lbl, i) => {
      const ly = cy + 16 + i * 28;
      ctx.fillStyle = palette[i % palette.length];
      ctx.fillRect(el.x + el.width * 0.62, ly + 3, 12, 12);
      ctx.font = '500 13px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = el.textColor;
      ctx.fillText(`${lbl} (${primary.values[i] ?? 0})`, el.x + el.width * 0.62 + 20, ly);
    });
    return;
  }

  if (el.showGrid) {
    ctx.strokeStyle = 'rgba(128,120,145,0.22)';
    ctx.lineWidth = 1;
    for (let g = 0; g <= 4; g++) {
      const gy = cy + (ch * g) / 4;
      ctx.beginPath();
      ctx.moveTo(cx, gy);
      ctx.lineTo(cx + cw, gy);
      ctx.stroke();
    }
  }

  if (el.chartType === 'line' || el.chartType === 'area') {
    el.series.forEach((s) => {
      const pts = s.values.map((v, i) => ({
        x: cx + (s.values.length > 1 ? (i * cw) / (s.values.length - 1) : cw / 2),
        y: cy + ch - (Math.max(0, v) / maxVal) * ch,
      }));
      if (pts.length < 2) return;
      if (el.chartType === 'area') {
        ctx.save();
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.moveTo(pts[0].x, cy + ch);
        pts.forEach((p) => ctx.lineTo(p.x, p.y));
        ctx.lineTo(pts[pts.length - 1].x, cy + ch);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      ctx.strokeStyle = s.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(pts[0].x, pts[0].y);
      pts.slice(1).forEach((p) => ctx.lineTo(p.x, p.y));
      ctx.stroke();
      pts.forEach((p) => {
        ctx.beginPath();
        ctx.arc(p.x, p.y, 4.5, 0, Math.PI * 2);
        ctx.fillStyle = s.color;
        ctx.fill();
      });
    });
    ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = el.textColor;
    ctx.textAlign = 'center';
    el.labels.forEach((lbl, i) => {
      const lx = cx + (el.labels.length > 1 ? (i * cw) / (el.labels.length - 1) : cw / 2);
      ctx.fillText(lbl, lx, cy + ch + 10);
    });
  } else {
    const groupW = cw / Math.max(1, el.labels.length);
    const barW = Math.max(8, (groupW * 0.66) / Math.max(1, el.series.length) - 4);
    el.labels.forEach((lbl, i) => {
      const gx = cx + i * groupW + groupW * 0.17;
      el.series.forEach((s, si) => {
        const val = s.values[i] ?? 0;
        const bh = Math.max(2, (Math.max(0, val) / maxVal) * ch);
        const bx = gx + si * (barW + 4);
        ctx.fillStyle = s.color;
        drawRoundedRect(ctx, bx, cy + ch - bh, barW, bh, 4);
        ctx.fill();
        if (el.showValues) {
          ctx.font = '500 11px "IBM Plex Mono", monospace';
          ctx.fillStyle = el.textColor;
          ctx.textAlign = 'center';
          ctx.fillText(String(val), bx + barW / 2, cy + ch - bh - 16);
        }
      });
      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = el.textColor;
      ctx.textAlign = 'center';
      ctx.fillText(lbl, cx + i * groupW + groupW / 2, cy + ch + 10);
    });
  }

  if (el.showLegend) {
    let lx = el.x + 22;
    const ly = el.y + el.height - 26;
    ctx.textAlign = 'left';
    el.series.forEach((s) => {
      ctx.fillStyle = s.color;
      ctx.fillRect(lx, ly + 2, 10, 10);
      ctx.font = '500 12px "Plus Jakarta Sans", sans-serif';
      ctx.fillStyle = el.textColor;
      ctx.fillText(s.name, lx + 16, ly);
      lx += 110;
    });
  }
}

function drawTable(ctx: CanvasRenderingContext2D, el: TableElement): void {
  const rows = el.rows;
  if (!rows.length) return;
  const cols = Math.max(1, ...rows.map((r) => r.length));
  const cellW = el.width / cols;
  const cellH = el.height / rows.length;

  rows.forEach((row, r) => {
    const isHead = el.headerRow && r === 0;
    const bg = isHead ? el.headerBg : r % 2 === 0 ? el.cellBg : el.altRowBg;
    const fg = isHead ? el.headerColor : el.cellColor;
    for (let c = 0; c < cols; c++) {
      const cx = el.x + c * cellW;
      const cy = el.y + r * cellH;
      ctx.fillStyle = bg;
      ctx.fillRect(cx, cy, cellW, cellH);
      ctx.strokeStyle = el.borderColor;
      ctx.lineWidth = 1;
      ctx.strokeRect(cx, cy, cellW, cellH);
      ctx.font = `${isHead ? 600 : 400} ${el.fontSize}px "Plus Jakarta Sans", sans-serif`;
      ctx.fillStyle = fg;
      ctx.textAlign = 'left';
      ctx.textBaseline = 'middle';
      ctx.fillText(row[c] ?? '', cx + 12, cy + cellH / 2, Math.max(10, cellW - 24));
    }
  });
}

async function drawElement(ctx: CanvasRenderingContext2D, el: SlideElement): Promise<void> {
  ctx.save();
  ctx.globalAlpha = Math.max(0, Math.min(1, el.opacity ?? 1));
  if (el.rotation) {
    const cx = el.x + el.width / 2;
    const cy = el.y + el.height / 2;
    ctx.translate(cx, cy);
    ctx.rotate((el.rotation * Math.PI) / 180);
    ctx.translate(-cx, -cy);
  }
  if (el.type === 'shape') drawShape(ctx, el);
  else if (el.type === 'line') drawLine(ctx, el);
  else if (el.type === 'text') drawText(ctx, el);
  else if (el.type === 'chart') drawChart(ctx, el);
  else if (el.type === 'table') drawTable(ctx, el);
  else if (el.type === 'icon') {
    if (el.backgroundColor && el.backgroundColor !== 'transparent') {
      ctx.fillStyle = el.backgroundColor;
      drawRoundedRect(ctx, el.x, el.y, el.width, el.height, el.borderRadius ?? 12);
      ctx.fill();
    }
    ctx.strokeStyle = el.color;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(el.x + el.width / 2, el.y + el.height / 2, Math.min(el.width, el.height) * 0.25, 0, Math.PI * 2);
    ctx.stroke();
    ctx.font = '700 13px "IBM Plex Mono", monospace';
    ctx.fillStyle = el.color;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(el.iconName.slice(0, 2).toUpperCase(), el.x + el.width / 2, el.y + el.height / 2);
  } else if (el.type === 'image') {
    const img = await loadImage(el.src);
    if (img) {
      ctx.save();
      drawRoundedRect(ctx, el.x, el.y, el.width, el.height, el.borderRadius ?? 0);
      ctx.clip();
      if (el.objectFit === 'contain') {
        const scale = Math.min(el.width / img.width, el.height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, el.x + (el.width - w) / 2, el.y + (el.height - h) / 2, w, h);
      } else {
        const scale = Math.max(el.width / img.width, el.height / img.height);
        const w = img.width * scale;
        const h = img.height * scale;
        ctx.drawImage(img, el.x + (el.width - w) / 2, el.y + (el.height - h) / 2, w, h);
      }
      ctx.restore();
    }
  }
  ctx.restore();
}

export async function renderSlideToPngBlob(
  slide: Slide,
  dimensions: SlideDimensions,
  scale = 2
): Promise<Blob> {
  const canvas = document.createElement('canvas');
  canvas.width = dimensions.width * scale;
  canvas.height = dimensions.height * scale;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D context unavailable.');
  ctx.scale(scale, scale);

  const bg = slide.background;
  if (bg.type === 'gradient' && bg.gradientStart && bg.gradientEnd) {
    if (bg.gradientType === 'radial') {
      const grad = ctx.createRadialGradient(
        dimensions.width / 2,
        dimensions.height / 2,
        10,
        dimensions.width / 2,
        dimensions.height / 2,
        Math.max(dimensions.width, dimensions.height) * 0.7
      );
      grad.addColorStop(0, bg.gradientStart);
      grad.addColorStop(1, bg.gradientEnd);
      ctx.fillStyle = grad;
    } else {
      const rad = (((bg.gradientAngle ?? 135) - 90) * Math.PI) / 180;
      const cx = dimensions.width / 2;
      const cy = dimensions.height / 2;
      const len = Math.hypot(dimensions.width, dimensions.height) / 2;
      const grad = ctx.createLinearGradient(
        cx - Math.cos(rad) * len,
        cy - Math.sin(rad) * len,
        cx + Math.cos(rad) * len,
        cy + Math.sin(rad) * len
      );
      grad.addColorStop(0, bg.gradientStart);
      grad.addColorStop(1, bg.gradientEnd);
      ctx.fillStyle = grad;
    }
    ctx.fillRect(0, 0, dimensions.width, dimensions.height);
  } else {
    ctx.fillStyle = bg.color || '#ffffff';
    ctx.fillRect(0, 0, dimensions.width, dimensions.height);
    if (bg.type === 'image' && bg.imageUrl) {
      const img = await loadImage(bg.imageUrl);
      if (img) {
        ctx.save();
        ctx.globalAlpha = bg.imageOpacity ?? 1;
        const s = Math.max(dimensions.width / img.width, dimensions.height / img.height);
        const w = img.width * s;
        const h = img.height * s;
        ctx.drawImage(img, (dimensions.width - w) / 2, (dimensions.height - h) / 2, w, h);
        ctx.restore();
      }
    }
  }

  for (const el of slide.elements) {
    await drawElement(ctx, el);
  }

  return new Promise((resolve, reject) => {
    canvas.toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG image.'));
    }, 'image/png');
  });
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

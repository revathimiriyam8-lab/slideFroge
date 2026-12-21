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

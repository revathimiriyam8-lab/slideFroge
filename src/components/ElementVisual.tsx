import React, { useState } from 'react';
import {
  Award,
  BarChart3,
  BookOpen,
  Briefcase,
  Calendar,
  Camera,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  FileText,
  Flag,
  Globe,
  Heart,
  Home,
  Image as ImageIcon,
  Key,
  Layers,
  LayoutGrid,
  Lightbulb,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Palette,
  PieChart,
  Rocket,
  Settings,
  ShieldCheck,
  Star,
  Target,
  TrendingDown,
  TrendingUp,
  Users,
  Zap,
  type LucideIcon,
} from 'lucide-react';
import type { ChartElement, SlideElement } from '../types/slideforge.ts';

export const LUCIDE_ICON_MAP: Record<string, LucideIcon> = {
  Target,
  TrendingUp,
  Users,
  Layers,
  ShieldCheck,
  Globe,
  Lightbulb,
  Compass,
  Clock,
  CheckCircle2,
  BarChart3,
  Award,
  Briefcase,
  BookOpen,
  Calendar,
  Camera,
  Code2,
  FileText,
  Flag,
  Heart,
  Home,
  Key,
  LayoutGrid,
  Lock,
  Mail,
  MapPin,
  MessageSquare,
  Palette,
  PieChart,
  Rocket,
  Settings,
  Star,
  TrendingDown,
  Zap,
};

const ChartVisual: React.FC<{ el: ChartElement }> = ({ el }) => {
  const { width, height, labels, series, chartType, backgroundColor, textColor, showGrid, showLegend, showValues } = el;
  const padX = 44;
  const padTop = 58;
  const padBottom = showLegend ? 54 : 36;
  const cw = Math.max(40, width - padX - 28);
  const ch = Math.max(40, height - padTop - padBottom);
  const maxVal = Math.max(1, ...series.flatMap((s) => s.values));

  const piePalette = ['#6d28d9', '#9333ea', '#c084fc', '#4a4354', '#a78bfa', '#7e22ce'];

  return (
    <div
      className="w-full h-full overflow-hidden flex flex-col"
      style={{
        backgroundColor: backgroundColor || '#ffffff',
        borderRadius: el.borderRadius ?? 14,
        color: textColor || '#1c1921',
      }}
    >
      <div
        className="px-5 pt-4 text-[17px] font-bold truncate"
        style={{ fontFamily: 'Bricolage Grotesque, sans-serif' }}
      >
        {el.title}
      </div>
      <svg
        width={width}
        height={Math.max(40, height - 42)}
        viewBox={`0 0 ${width} ${Math.max(40, height - 42)}`}
        className="flex-1 w-full h-full"
      >
        {chartType === 'pie' || chartType === 'donut' ? (() => {
          const primary = series[0];
          const vals = primary?.values || [];
          const total = Math.max(1, vals.reduce((a, b) => a + Math.max(0, b), 0));
          const cx = width * 0.34;
          const cy = (height - 46) * 0.5;
          const radius = Math.min(cw * 0.32, (height - 86) * 0.44);
          let startAngle = -Math.PI / 2;

          return (
            <g>
              {vals.map((v, i) => {
                const slice = (Math.max(0, v) / total) * Math.PI * 2;
                const endAngle = startAngle + slice;
                const x1 = cx + Math.cos(startAngle) * radius;
                const y1 = cy + Math.sin(startAngle) * radius;
                const x2 = cx + Math.cos(endAngle) * radius;
                const y2 = cy + Math.sin(endAngle) * radius;
                const largeArc = slice > Math.PI ? 1 : 0;
                const d =
                  slice >= Math.PI * 1.999
                    ? `M ${cx - radius} ${cy} A ${radius} ${radius} 0 1 0 ${cx + radius} ${cy} A ${radius} ${radius} 0 1 0 ${cx - radius} ${cy}`
                    : `M ${cx} ${cy} L ${x1} ${y1} A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2} Z`;
                startAngle = endAngle;
                return (
                  <path
                    key={`${labels[i]}-${i}`}
                    d={d}
                    fill={piePalette[i % piePalette.length]}
                  />
                );
              })}
              {chartType === 'donut' && (
                <circle
                  cx={cx}
                  cy={cy}
                  r={radius * 0.54}
                  fill={backgroundColor || '#ffffff'}
                />
              )}
              {labels.map((lbl, i) => {
                const ly = 34 + i * 28;
                return (
                  <g key={`leg-${i}`} transform={`translate(${width * 0.6}, ${ly})`}>
                    <rect width="12" height="12" rx="3" fill={piePalette[i % piePalette.length]} />
                    <text
                      x="20"
                      y="10.5"
                      fontSize="13"
                      fill={textColor || '#1c1921'}
                      style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                    >
                      {lbl} ({vals[i] ?? 0})
                    </text>
                  </g>
                );
              })}
            </g>
          );
        })() : chartType === 'horizontalBar' ? (() => {
          const primary = series[0] || { name: 'Series', color: '#6d28d9', values: [] };
          const rowH = ch / Math.max(1, labels.length);
          const barAreaX = 112;
          const barAreaW = Math.max(40, width - barAreaX - 58);
          return (
            <g transform="translate(0, 12)">
              {labels.map((lbl, i) => {
                const val = primary.values[i] ?? 0;
                const bw = Math.max(4, (Math.max(0, val) / maxVal) * barAreaW);
                const y = i * rowH + rowH * 0.22;
                const bh = Math.max(10, rowH * 0.52);
                return (
                  <g key={`hbar-${i}`}>
                    <text
                      x={barAreaX - 12}
                      y={y + bh / 2 + 4}
                      fontSize="12"
                      textAnchor="end"
                      fill={textColor || '#1c1921'}
                    >
                      {lbl}
                    </text>
                    <rect
                      x={barAreaX}
                      y={y}
                      width={bw}
                      height={bh}
                      rx="4"
                      fill={primary.color || '#6d28d9'}
                    />
                    {showValues && (
                      <text
                        x={barAreaX + bw + 8}
                        y={y + bh / 2 + 4}
                        fontSize="12"
                        fontWeight="600"
                        fill={textColor || '#1c1921'}
                        style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                      >
                        {val}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          );
        })() : (
          <g transform={`translate(${padX}, 14)`}>
            {showGrid &&
              [0, 0.25, 0.5, 0.75, 1].map((t) => {
                const gy = ch * t;
                const gv = Math.round(maxVal * (1 - t));
                return (
                  <g key={`grid-${t}`}>
                    <line
                      x1="0"
                      y1={gy}
                      x2={cw}
                      y2={gy}
                      stroke="rgba(128,120,145,0.22)"
                      strokeWidth="1"
                    />
                    <text
                      x="-8"
                      y={gy + 4}
                      fontSize="11"
                      textAnchor="end"
                      fill={textColor || '#6f667d'}
                      opacity="0.7"
                      style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                    >
                      {gv}
                    </text>
                  </g>
                );
              })}

            {chartType === 'line' || chartType === 'area' ? (
              series.map((s, si) => {
                const pts = s.values.map((v, i) => ({
                  x: s.values.length > 1 ? (i * cw) / (s.values.length - 1) : cw / 2,
                  y: ch - (Math.max(0, v) / maxVal) * ch,
                  v,
                }));
                if (pts.length < 1) return null;
                const linePath = pts
                  .map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`)
                  .join(' ');
                const areaPath =
                  pts.length > 1
                    ? `${linePath} L ${pts[pts.length - 1].x} ${ch} L ${pts[0].x} ${ch} Z`
                    : '';
                return (
                  <g key={`ser-${si}`}>
                    {chartType === 'area' && areaPath && (
                      <path d={areaPath} fill={s.color} fillOpacity="0.18" />
                    )}
                    <path
                      d={linePath}
                      fill="none"
                      stroke={s.color}
                      strokeWidth="3"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {pts.map((p, pi) => (
                      <g key={`pt-${pi}`}>
                        <circle cx={p.x} cy={p.y} r="4.5" fill={s.color} />
                        {showValues && (
                          <text
                            x={p.x}
                            y={p.y - 10}
                            fontSize="11"
                            textAnchor="middle"
                            fill={textColor || '#1c1921'}
                            style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                          >
                            {p.v}
                          </text>
                        )}
                      </g>
                    ))}
                  </g>
                );
              })
            ) : (
              labels.map((lbl, i) => {
                const groupW = cw / Math.max(1, labels.length);
                const gap = 5;
                const sc = Math.max(1, series.length);
                const bw = Math.max(8, (groupW * 0.66 - gap * (sc - 1)) / sc);
                const startX = i * groupW + groupW * 0.17;
                return (
                  <g key={`bar-${lbl}-${i}`}>
                    {series.map((s, si) => {
                      const val = s.values[i] ?? 0;
                      const bh = Math.max(2, (Math.max(0, val) / maxVal) * ch);
                      const bx = startX + si * (bw + gap);
                      const by = ch - bh;
                      return (
                        <g key={`b-${si}`}>
                          <rect x={bx} y={by} width={bw} height={bh} rx="4" fill={s.color} />
                          {showValues && sc <= 2 && (
                            <text
                              x={bx + bw / 2}
                              y={by - 6}
                              fontSize="11"
                              textAnchor="middle"
                              fill={textColor || '#1c1921'}
                              style={{ fontFamily: 'IBM Plex Mono, monospace' }}
                            >
                              {val}
                            </text>
                          )}
                        </g>
                      );
                    })}
                  </g>
                );
              })
            )}

            {labels.map((lbl, i) => {
              const lx =
                chartType === 'line' || chartType === 'area'
                  ? labels.length > 1
                    ? (i * cw) / (labels.length - 1)
                    : cw / 2
                  : (i + 0.5) * (cw / Math.max(1, labels.length));
              return (
                <text
                  key={`xl-${i}`}
                  x={lx}
                  y={ch + 20}
                  fontSize="12"
                  textAnchor="middle"
                  fill={textColor || '#1c1921'}
                  style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                >
                  {lbl}
                </text>
              );
            })}

            {showLegend && (
              <g transform={`translate(0, ${ch + 34})`}>
                {series.map((s, si) => (
                  <g key={`lg-${si}`} transform={`translate(${si * 116}, 0)`}>
                    <rect width="10" height="10" rx="2" fill={s.color} y="2" />
                    <text
                      x="16"
                      y="11"
                      fontSize="12"
                      fill={textColor || '#1c1921'}
                      style={{ fontFamily: 'Plus Jakarta Sans, sans-serif' }}
                    >
                      {s.name}
                    </text>
                  </g>
                ))}
              </g>
            )}
          </g>
        )}
      </svg>
    </div>
  );
};

interface ElementVisualProps {
  element: SlideElement;
  editing?: boolean;
  onTextChange?: (nextContent: string) => void;
  onTextBlur?: () => void;
}

export const ElementVisual: React.FC<ElementVisualProps> = ({
  element,
  editing = false,
  onTextChange,
  onTextBlur,
}) => {
  const [imgError, setImgError] = useState(false);

  if (element.type === 'text') {
    const alignItems =
      element.verticalAlign === 'middle'
        ? 'center'
        : element.verticalAlign === 'bottom'
          ? 'flex-end'
          : 'flex-start';

    if (editing) {
      return (
        <textarea
          autoFocus
          value={element.content}
          onChange={(e) => onTextChange?.(e.target.value)}
          onBlur={() => onTextBlur?.()}
          onMouseDown={(e) => e.stopPropagation()}
          onClick={(e) => e.stopPropagation()}
          className="w-full h-full resize-none outline-none bg-transparent border-none overflow-hidden"
          style={{
            fontFamily: element.fontFamily,
            fontSize: `${element.fontSize}px`,
            fontWeight: element.fontWeight,
            fontStyle: element.fontStyle,
            textDecoration: element.textDecoration,
            textAlign: element.textAlign,
            lineHeight: element.lineHeight,
            letterSpacing: `${element.letterSpacing}px`,
            color: element.color,
            backgroundColor: element.backgroundColor || 'transparent',
            borderRadius: element.borderRadius ?? 0,
            padding: element.padding ?? 0,
          }}
        />
      );
    }

    return (
      <div
        className="w-full h-full flex overflow-hidden whitespace-pre-wrap break-words"
        style={{
          alignItems,
          backgroundColor: element.backgroundColor || 'transparent',
          borderRadius: element.borderRadius ?? 0,
          padding: element.padding ?? 0,
        }}
      >
        <div
          className="w-full"
          style={{
            fontFamily: element.fontFamily,
            fontSize: `${element.fontSize}px`,
            fontWeight: element.fontWeight,
            fontStyle: element.fontStyle,
            textDecoration: element.textDecoration,
            textAlign: element.textAlign,
            lineHeight: element.lineHeight,
            letterSpacing: `${element.letterSpacing}px`,
            color: element.color,
          }}
        >
          {element.content}
        </div>
      </div>
    );
  }

  if (element.type === 'shape') {
    const { width, height, shape, fill, stroke, strokeWidth, borderRadius } = element;
    const isSvgPoly = shape === 'triangle' || shape === 'diamond' || shape === 'star';

    return (
      <div
        className="relative w-full h-full flex items-center justify-center"
        style={{
          boxShadow: element.shadow ? '0 10px 26px rgba(28, 25, 33, 0.12)' : undefined,
        }}
      >
        {isSvgPoly ? (
          <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
            {shape === 'triangle' && (
              <polygon
                points="50,3 97,97 3,97"
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
                vectorEffect="non-scaling-stroke"
              />
            )}
            {shape === 'diamond' && (
              <polygon
                points="50,2 98,50 50,98 2,50"
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
                vectorEffect="non-scaling-stroke"
              />
            )}
            {shape === 'star' && (
              <polygon
                points="50,3 63,36 98,38 71,61 79,95 50,77 21,95 29,61 2,38 37,36"
                fill={fill}
                stroke={stroke}
                strokeWidth={strokeWidth}
                vectorEffect="non-scaling-stroke"
              />
            )}
          </svg>
        ) : (
          <div
            className="w-full h-full"
            style={{
              backgroundColor: fill,
              border: strokeWidth > 0 && stroke !== 'transparent' ? `${strokeWidth}px solid ${stroke}` : 'none',
              borderRadius:
                shape === 'circle' || shape === 'ellipse'
                  ? '9999px'
                  : shape === 'roundedRect' || shape === 'callout'
                    ? `${Math.min(borderRadius || 14, width / 2, height / 2)}px`
                    : `${borderRadius || 0}px`,
            }}
          />
        )}
        {element.text && (
          <div
            className="absolute inset-0 flex items-center justify-center px-3 text-center pointer-events-none whitespace-pre-wrap break-words"
            style={{
              color: element.textColor || '#1c1921',
              fontSize: `${element.fontSize ?? 18}px`,
              fontWeight: element.fontWeight ?? 500,
              textAlign: element.textAlign || 'center',
            }}
          >
            {element.text}
          </div>
        )}
      </div>
    );
  }

  if (element.type === 'line') {
    const { width, height, stroke, strokeWidth, dashStyle, arrowStart, arrowEnd, direction } = element;
    let x1 = 4;
    let y1 = height / 2;
    let x2 = Math.max(8, width - 4);
    let y2 = height / 2;

    if (direction === 'vertical') {
      x1 = width / 2;
      y1 = 4;
      x2 = width / 2;
      y2 = Math.max(8, height - 4);
    } else if (direction === 'diagonalDown') {
      x1 = 4;
      y1 = 4;
      x2 = Math.max(8, width - 4);
      y2 = Math.max(8, height - 4);
    } else if (direction === 'diagonalUp') {
      x1 = 4;
      y1 = Math.max(8, height - 4);
      x2 = Math.max(8, width - 4);
      y2 = 4;
    }

    const dashArray =
      dashStyle === 'dashed' ? '10 6' : dashStyle === 'dotted' ? '2 6' : undefined;
    const markerId = `m_${element.id}`;

    return (
      <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="w-full h-full overflow-visible">
        <defs>
          {(arrowStart || arrowEnd) && (
            <marker
              id={markerId}
              markerWidth="8"
              markerHeight="8"
              refX="6"
              refY="4"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 8 4 L 0 8 z" fill={stroke} />
            </marker>
          )}
        </defs>
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={stroke}
          strokeWidth={strokeWidth}
          strokeDasharray={dashArray}
          strokeLinecap="round"
          markerStart={arrowStart ? `url(#${markerId})` : undefined}
          markerEnd={arrowEnd ? `url(#${markerId})` : undefined}
        />
      </svg>
    );
  }

  if (element.type === 'icon') {
    const IconComp = LUCIDE_ICON_MAP[element.iconName] || Star;
    return (
      <div
        className="w-full h-full flex items-center justify-center"
        style={{
          backgroundColor: element.backgroundColor || 'transparent',
          borderRadius: `${element.borderRadius ?? 12}px`,
          padding: `${element.padding ?? 8}px`,
        }}
      >
        <IconComp
          className="w-full h-full"
          color={element.color}
          strokeWidth={element.strokeWidth ?? 1.9}
        />
      </div>
    );
  }

  if (element.type === 'image') {
    const showFallback = !element.src || imgError;
    return (
      <div
        className="w-full h-full overflow-hidden flex items-center justify-center"
        style={{
          borderRadius: `${element.borderRadius ?? 0}px`,
          border:
            element.borderWidth && element.borderWidth > 0
              ? `${element.borderWidth}px solid ${element.borderColor || '#e4dee9'}`
              : 'none',
          backgroundColor: showFallback ? '#f4f1f8' : 'transparent',
        }}
      >
        {showFallback ? (
          <div className="flex flex-col items-center justify-center gap-2 text-[#6f667d] px-4 text-center">
            <ImageIcon className="w-8 h-8 opacity-60" />
            <span className="text-xs font-medium">{element.alt || 'Image unavailable'}</span>
          </div>
        ) : (
          <img
            src={element.src}
            alt={element.alt}
            referrerPolicy="no-referrer"
            draggable={false}
            onError={() => setImgError(true)}
            className="w-full h-full select-none pointer-events-none"
            style={{ objectFit: element.objectFit || 'cover' }}
          />
        )}
      </div>
    );
  }

  if (element.type === 'chart') {
    return <ChartVisual el={element} />;
  }

  if (element.type === 'table') {
    const rows = element.rows || [];
    const colCount = Math.max(1, ...rows.map((r) => r.length));
    return (
      <div
        className="w-full h-full overflow-hidden rounded-lg"
        style={{ border: `1px solid ${element.borderColor || '#e4dee9'}` }}
      >
        <table className="w-full h-full border-collapse table-fixed">
          <tbody>
            {rows.map((row, rIdx) => {
              const isHeader = element.headerRow && rIdx === 0;
              return (
                <tr
                  key={`row-${rIdx}`}
                  style={{
                    backgroundColor: isHeader
                      ? element.headerBg
                      : rIdx % 2 === 0
                        ? element.cellBg
                        : element.altRowBg,
                    color: isHeader ? element.headerColor : element.cellColor,
                    fontWeight: isHeader ? 600 : 400,
                    fontSize: `${element.fontSize || 15}px`,
                  }}
                >
                  {Array.from({ length: colCount }).map((_, cIdx) => (
                    <td
                      key={`cell-${rIdx}-${cIdx}`}
                      className="px-3.5 py-2 align-middle truncate tabular-nums"
                      style={{
                        border: `1px solid ${element.borderColor || '#e4dee9'}`,
                      }}
                    >
                      {row[cIdx] ?? ''}
                    </td>
                  ))}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return null;
};

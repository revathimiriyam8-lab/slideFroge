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

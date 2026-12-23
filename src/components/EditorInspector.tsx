import React from 'react';
import {
  AlignCenter,
  AlignCenterHorizontal,
  AlignCenterVertical,
  AlignEndHorizontal,
  AlignEndVertical,
  AlignJustify,
  AlignLeft,
  AlignRight,
  AlignStartHorizontal,
  AlignStartVertical,
  ArrowDownToLine,
  ArrowUpToLine,
  Bold,
  ChevronDown,
  ChevronUp,
  Copy,
  Italic,
  Lock,
  Plus,
  Trash2,
  Underline,
  Unlock,
} from 'lucide-react';
import { FONT_FAMILIES } from '../data/templates.ts';
import type { AlignMode } from '../lib/slideOperations.ts';
import type {
  ChartElement,
  ChartKind,
  Slide,
  SlideBackground,
  SlideElement,
  TableElement,
  TextElement,
} from '../types/slideforge.ts';

interface EditorInspectorProps {
  activeTab: 'design' | 'slide' | 'notes';
  onTabChange: (tab: 'design' | 'slide' | 'notes') => void;
  slide: Slide;
  selectedElements: SlideElement[];
  onUpdateElement: (id: string, patch: Partial<SlideElement>, commitHistory?: boolean) => void;
  onUpdateSlide: (patch: Partial<Slide>, commitHistory?: boolean) => void;
  onApplyBgToAll: (bg: SlideBackground) => void;
  onLayerAction: (action: 'front' | 'forward' | 'backward' | 'back') => void;
  onAlign: (mode: AlignMode) => void;
  onDistribute: (axis: 'horizontal' | 'vertical') => void;
  onDuplicateSelected: () => void;
  onDeleteSelected: () => void;
  onOpenAssetPicker: (target: 'imageReplace' | 'slideBg') => void;
  onSaveAsCustomTheme: () => void;
}

const SectionTitle: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <h4 className="text-[11px] font-semibold uppercase tracking-wider text-[#6f667d] mb-2">
    {children}
  </h4>
);

const NumberField: React.FC<{
  label: string;
  value: number;
  min?: number;
  max?: number;
  step?: number;
  onChange: (val: number) => void;
}> = ({ label, value, min, max, step = 1, onChange }) => (
  <label className="flex items-center gap-1.5 bg-[#faf9f7] border border-[#e4dee9] rounded-md px-2 py-1">
    <span className="text-[10px] font-semibold text-[#6f667d] uppercase w-4 shrink-0">{label}</span>
    <input
      type="number"
      min={min}
      max={max}
      step={step}
      value={Number.isFinite(value) ? Math.round(value * 100) / 100 : 0}
      onChange={(e) => onChange(Number(e.target.value))}
      className="w-full min-w-0 bg-transparent text-xs font-mono tabular-nums text-[#1c1921] focus:outline-none"
    />
  </label>
);

const ColorField: React.FC<{
  label: string;
  value: string;
  onChange: (hex: string) => void;
}> = ({ label, value, onChange }) => {
  const safeHex = /^#[0-9a-fA-F]{6}$/.test(value || '') ? value : '#6d28d9';
  return (
    <label className="block">
      <span className="block text-[11px] text-[#6f667d] mb-1">{label}</span>
      <div className="flex items-center gap-2 bg-[#faf9f7] border border-[#e4dee9] rounded-md px-2 py-1">
        <input
          type="color"
          value={safeHex}
          onChange={(e) => onChange(e.target.value)}
          className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer shrink-0"
        />
        <input
          type="text"
          value={value || ''}
          onChange={(e) => onChange(e.target.value)}
          className="w-full min-w-0 bg-transparent text-[11px] font-mono text-[#1c1921] focus:outline-none"
        />
      </div>
    </label>
  );
};

export const EditorInspector: React.FC<EditorInspectorProps> = ({
  activeTab,
  onTabChange,
  slide,
  selectedElements,
  onUpdateElement,
  onUpdateSlide,
  onApplyBgToAll,

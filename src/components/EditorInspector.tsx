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
  onLayerAction,
  onAlign,
  onDistribute,
  onDuplicateSelected,
  onDeleteSelected,
  onOpenAssetPicker,
  onSaveAsCustomTheme,
}) => {
  const selected = selectedElements.length === 1 ? selectedElements[0] : null;
  const multi = selectedElements.length > 1;

  const updateChart = (el: ChartElement, patch: Partial<ChartElement>) => {
    onUpdateElement(el.id, patch, true);
  };

  const updateTable = (el: TableElement, patch: Partial<TableElement>) => {
    onUpdateElement(el.id, patch, true);
  };

  return (
    <aside className="w-[300px] shrink-0 bg-white border-l border-[#e4dee9] flex flex-col min-h-0">
      {/* Inspector Tabs */}
      <div className="p-2 border-b border-[#e4dee9] shrink-0">
        <div className="grid grid-cols-3 gap-1 p-1 bg-[#f4f1f8] rounded-lg">
          {(['design', 'slide', 'notes'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => onTabChange(tab)}
              className={`py-1.5 text-xs font-semibold rounded-md capitalize transition-colors cursor-pointer ${
                activeTab === tab
                  ? 'bg-white text-[#1c1921] shadow-sm'
                  : 'text-[#6f667d] hover:text-[#1c1921]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Inspector Body */}
      <div className="flex-1 overflow-y-auto p-4 space-y-5">
        {activeTab === 'notes' && (
          <div className="space-y-3">
            <SectionTitle>Speaker notes</SectionTitle>
            <p className="text-xs text-[#6f667d] leading-relaxed">
              Visible only to you during presentation mode (press N) and included on print handouts.
            </p>
            <textarea
              value={slide.notes || ''}
              onChange={(e) => onUpdateSlide({ notes: e.target.value }, false)}
              rows={14}
              placeholder="Write talking points, timing cues, or Q&A reminders for this slide..."
              className="w-full p-3 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg leading-relaxed text-[#1c1921] focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/30 focus:border-[#6d28d9] resize-y"
            />
          </div>
        )}

        {activeTab === 'slide' && (
          <div className="space-y-5">
            <div>
              <SectionTitle>Slide title</SectionTitle>
              <input
                type="text"
                value={slide.title}
                onChange={(e) => onUpdateSlide({ title: e.target.value }, false)}
                className="w-full px-3 py-2 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg focus:outline-none focus:border-[#6d28d9]"
              />
            </div>

            <div>
              <SectionTitle>Background style</SectionTitle>
              <div className="grid grid-cols-3 gap-1 p-1 bg-[#f4f1f8] rounded-lg mb-3">
                {(['solid', 'gradient', 'image'] as const).map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => {
                      const next: SlideBackground = { ...slide.background, type: t };
                      if (t === 'gradient') {
                        next.gradientType = next.gradientType || 'linear';
                        next.gradientStart = next.gradientStart || slide.background.color || '#faf9f7';
                        next.gradientEnd = next.gradientEnd || '#ede9fe';
                        next.gradientAngle = next.gradientAngle ?? 135;
                      }
                      onUpdateSlide({ background: next }, true);
                    }}
                    className={`py-1.5 text-xs font-medium rounded-md capitalize cursor-pointer ${
                      slide.background.type === t
                        ? 'bg-white text-[#1c1921] shadow-sm'
                        : 'text-[#6f667d] hover:text-[#1c1921]'
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>

              {slide.background.type === 'solid' && (
                <ColorField
                  label="Solid color"
                  value={slide.background.color}
                  onChange={(c) => onUpdateSlide({ background: { ...slide.background, color: c } }, true)}
                />
              )}

              {slide.background.type === 'gradient' && (
                <div className="space-y-3">
                  <div className="grid grid-cols-2 gap-2">
                    <ColorField
                      label="Start color"
                      value={slide.background.gradientStart || '#1c1921'}
                      onChange={(c) =>
                        onUpdateSlide({ background: { ...slide.background, gradientStart: c } }, true)
                      }
                    />

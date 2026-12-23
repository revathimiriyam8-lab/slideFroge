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
                    <ColorField
                      label="End color"
                      value={slide.background.gradientEnd || '#3b1d5e'}
                      onChange={(c) =>
                        onUpdateSlide({ background: { ...slide.background, gradientEnd: c } }, true)
                      }
                    />
                  </div>
                  <div className="flex items-center gap-2">
                    <select
                      value={slide.background.gradientType || 'linear'}
                      onChange={(e) =>
                        onUpdateSlide(
                          {
                            background: {
                              ...slide.background,
                              gradientType: e.target.value as 'linear' | 'radial',
                            },
                          },
                          true
                        )
                      }
                      className="flex-1 px-2.5 py-1.5 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                    >
                      <option value="linear">Linear</option>
                      <option value="radial">Radial</option>
                    </select>
                    {slide.background.gradientType !== 'radial' && (
                      <div className="w-24">
                        <NumberField
                          label="°"
                          value={slide.background.gradientAngle ?? 135}
                          min={0}
                          max={360}
                          onChange={(val) =>
                            onUpdateSlide(
                              { background: { ...slide.background, gradientAngle: val } },
                              true
                            )
                          }
                        />
                      </div>
                    )}
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ['#1c1921', '#3b1d5e'],
                      ['#faf9f7', '#ede9fe'],
                      ['#2b183d', '#581c87'],
                      ['#f5f2fa', '#dfd5eb'],
                    ].map(([s, e]) => (
                      <button
                        key={`${s}-${e}`}
                        type="button"
                        onClick={() =>
                          onUpdateSlide(
                            {
                              background: {
                                ...slide.background,
                                type: 'gradient',
                                gradientType: 'linear',
                                gradientStart: s,
                                gradientEnd: e,
                                gradientAngle: 135,
                              },
                            },
                            true
                          )
                        }
                        className="w-9 h-6 rounded border border-[#d1c7dd] cursor-pointer"
                        style={{ background: `linear-gradient(135deg, ${s}, ${e})` }}
                        title="Apply gradient preset"
                      />
                    ))}
                  </div>
                </div>
              )}

              {slide.background.type === 'image' && (
                <div className="space-y-3">
                  <button
                    type="button"
                    onClick={() => onOpenAssetPicker('slideBg')}
                    className="w-full py-2 px-3 text-xs font-semibold text-[#1c1921] bg-[#f4f1f8] hover:bg-[#ede9fe] rounded-lg cursor-pointer"
                  >
                    Choose background image
                  </button>
                  <label className="block">
                    <span className="text-[11px] text-[#6f667d]">
                      Image opacity ({Math.round((slide.background.imageOpacity ?? 1) * 100)}%)
                    </span>
                    <input
                      type="range"
                      min={0.1}
                      max={1}
                      step={0.05}
                      value={slide.background.imageOpacity ?? 1}
                      onChange={(e) =>
                        onUpdateSlide(
                          { background: { ...slide.background, imageOpacity: Number(e.target.value) } },
                          false
                        )
                      }
                      className="w-full accent-[#6d28d9]"
                    />
                  </label>
                  <ColorField
                    label="Base tint behind image"
                    value={slide.background.color}
                    onChange={(c) => onUpdateSlide({ background: { ...slide.background, color: c } }, true)}
                  />
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[#e4dee9] space-y-2">
              <button
                type="button"
                onClick={() => onApplyBgToAll(slide.background)}
                className="w-full py-2 px-3 text-xs font-semibold text-[#1c1921] border border-[#e4dee9] hover:bg-[#faf9f7] rounded-lg cursor-pointer"
              >
                Apply background to all slides
              </button>
              <button
                type="button"
                onClick={onSaveAsCustomTheme}
                className="w-full py-2 px-3 text-xs font-semibold text-[#4c1d95] bg-[#ede9fe] hover:bg-[#ddd6fe] rounded-lg cursor-pointer"
              >
                Save palette as custom theme
              </button>
            </div>
          </div>
        )}

        {activeTab === 'design' && !selected && !multi && (
          <div className="py-10 text-center space-y-2">
            <p className="text-sm font-medium text-[#1c1921]">No object selected</p>
            <p className="text-xs text-[#6f667d] leading-relaxed">
              Click any text, shape, image, chart, or table on the canvas to edit its properties. Hold Shift to select multiple objects.
            </p>
          </div>
        )}

        {activeTab === 'design' && multi && (
          <div className="space-y-4">
            <div className="text-xs font-semibold text-[#4c1d95] bg-[#ede9fe] px-3 py-2 rounded-lg tabular-nums">
              {selectedElements.length} objects selected
            </div>
            <div>
              <SectionTitle>Align selection</SectionTitle>
              <div className="grid grid-cols-6 gap-1">
                {[
                  { mode: 'left' as const, Icon: AlignStartHorizontal, title: 'Align left' },
                  { mode: 'centerH' as const, Icon: AlignCenterHorizontal, title: 'Align center' },
                  { mode: 'right' as const, Icon: AlignEndHorizontal, title: 'Align right' },
                  { mode: 'top' as const, Icon: AlignStartVertical, title: 'Align top' },
                  { mode: 'centerV' as const, Icon: AlignCenterVertical, title: 'Align middle' },
                  { mode: 'bottom' as const, Icon: AlignEndVertical, title: 'Align bottom' },
                ].map(({ mode, Icon, title }) => (
                  <button
                    key={mode}
                    type="button"
                    title={title}
                    onClick={() => onAlign(mode)}
                    className="p-2 rounded border border-[#e4dee9] hover:bg-[#f4f1f8] flex items-center justify-center cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#1c1921]" />
                  </button>
                ))}
              </div>
            </div>
            {selectedElements.length >= 3 && (
              <div>
                <SectionTitle>Distribute spacing</SectionTitle>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => onDistribute('horizontal')}
                    className="py-1.5 text-xs font-medium border border-[#e4dee9] hover:bg-[#f4f1f8] rounded-md cursor-pointer"
                  >
                    Horizontal
                  </button>
                  <button
                    type="button"
                    onClick={() => onDistribute('vertical')}
                    className="py-1.5 text-xs font-medium border border-[#e4dee9] hover:bg-[#f4f1f8] rounded-md cursor-pointer"
                  >
                    Vertical
                  </button>
                </div>
              </div>
            )}
            <div className="pt-3 border-t border-[#e4dee9] flex items-center gap-2">
              <button
                type="button"
                onClick={onDuplicateSelected}
                className="flex-1 py-2 text-xs font-semibold border border-[#e4dee9] hover:bg-[#f4f1f8] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" /> Duplicate
              </button>
              <button
                type="button"
                onClick={onDeleteSelected}
                className="flex-1 py-2 text-xs font-semibold text-[#991b1b] bg-[#fef2f2] hover:bg-[#fee2e2] rounded-lg inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" /> Delete
              </button>
            </div>
          </div>
        )}

        {activeTab === 'design' && selected && (
          <div className="space-y-5">
            {/* Common Actions Row */}
            <div className="flex items-center justify-between gap-2 pb-3 border-b border-[#e4dee9]">
              <span className="text-xs font-semibold capitalize text-[#1c1921]">{selected.type}</span>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  title={selected.locked ? 'Unlock object' : 'Lock object'}
                  onClick={() => onUpdateElement(selected.id, { locked: !selected.locked }, true)}
                  className="p-1.5 rounded hover:bg-[#f4f1f8] text-[#4a4354] cursor-pointer"
                >
                  {selected.locked ? <Lock className="w-3.5 h-3.5 text-[#6d28d9]" /> : <Unlock className="w-3.5 h-3.5" />}
                </button>
                <button
                  type="button"
                  title="Duplicate (Ctrl+D)"
                  onClick={onDuplicateSelected}
                  className="p-1.5 rounded hover:bg-[#f4f1f8] text-[#4a4354] cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="Delete (Del)"
                  onClick={onDeleteSelected}
                  className="p-1.5 rounded hover:bg-[#fef2f2] text-[#991b1b] cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Position & Size */}
            <div>
              <SectionTitle>Position &amp; size</SectionTitle>
              <div className="grid grid-cols-2 gap-2">
                <NumberField label="X" value={selected.x} onChange={(v) => onUpdateElement(selected.id, { x: v }, true)} />
                <NumberField label="Y" value={selected.y} onChange={(v) => onUpdateElement(selected.id, { y: v }, true)} />
                <NumberField label="W" value={selected.width} min={12} onChange={(v) => onUpdateElement(selected.id, { width: Math.max(12, v) }, true)} />
                <NumberField label="H" value={selected.height} min={12} onChange={(v) => onUpdateElement(selected.id, { height: Math.max(12, v) }, true)} />
                <NumberField label="°" value={selected.rotation} min={-360} max={360} onChange={(v) => onUpdateElement(selected.id, { rotation: v }, true)} />
                <NumberField
                  label="%"
                  value={Math.round((selected.opacity ?? 1) * 100)}
                  min={0}
                  max={100}
                  onChange={(v) => onUpdateElement(selected.id, { opacity: Math.max(0, Math.min(1, v / 100)) }, true)}
                />
              </div>
            </div>

            {/* Align & Layering */}
            <div>
              <SectionTitle>Align &amp; layer order</SectionTitle>
              <div className="grid grid-cols-6 gap-1 mb-2">
                {[
                  { mode: 'left' as const, Icon: AlignStartHorizontal, title: 'Align left' },
                  { mode: 'centerH' as const, Icon: AlignCenterHorizontal, title: 'Center horizontally' },
                  { mode: 'right' as const, Icon: AlignEndHorizontal, title: 'Align right' },
                  { mode: 'top' as const, Icon: AlignStartVertical, title: 'Align top' },
                  { mode: 'centerV' as const, Icon: AlignCenterVertical, title: 'Center vertically' },
                  { mode: 'bottom' as const, Icon: AlignEndVertical, title: 'Align bottom' },
                ].map(({ mode, Icon, title }) => (
                  <button
                    key={mode}
                    type="button"
                    title={title}
                    onClick={() => onAlign(mode)}
                    className="p-1.5 rounded border border-[#e4dee9] hover:bg-[#f4f1f8] flex items-center justify-center cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#1c1921]" />
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-4 gap-1">
                {[
                  { act: 'front' as const, Icon: ArrowUpToLine, title: 'Bring to front' },
                  { act: 'forward' as const, Icon: ChevronUp, title: 'Bring forward' },
                  { act: 'backward' as const, Icon: ChevronDown, title: 'Send backward' },
                  { act: 'back' as const, Icon: ArrowDownToLine, title: 'Send to back' },
                ].map(({ act, Icon, title }) => (
                  <button
                    key={act}
                    type="button"
                    title={title}
                    onClick={() => onLayerAction(act)}
                    className="py-1.5 rounded border border-[#e4dee9] hover:bg-[#f4f1f8] flex items-center justify-center cursor-pointer"
                  >
                    <Icon className="w-3.5 h-3.5 text-[#1c1921]" />
                  </button>
                ))}
              </div>
            </div>

            {/* TEXT PROPERTIES */}
            {selected.type === 'text' && (
              <div className="space-y-3 pt-3 border-t border-[#e4dee9]">
                <SectionTitle>Typography</SectionTitle>
                <select
                  value={selected.fontFamily}
                  onChange={(e) => onUpdateElement(selected.id, { fontFamily: e.target.value }, true)}
                  className="w-full px-2.5 py-2 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                >
                  {FONT_FAMILIES.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    label="Sz"
                    value={selected.fontSize}
                    min={8}
                    max={180}
                    onChange={(v) => onUpdateElement(selected.id, { fontSize: Math.max(8, v) }, true)}
                  />
                  <select
                    value={selected.fontWeight}
                    onChange={(e) =>
                      onUpdateElement(
                        selected.id,
                        { fontWeight: Number(e.target.value) as TextElement['fontWeight'] },
                        true
                      )
                    }
                    className="px-2 py-1 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                  >
                    <option value={400}>Regular</option>
                    <option value={500}>Medium</option>
                    <option value={600}>SemiBold</option>
                    <option value={700}>Bold</option>
                  </select>
                </div>

                <div className="flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(
                        selected.id,
                        { fontWeight: selected.fontWeight >= 600 ? 400 : 700 },
                        true
                      )
                    }
                    className={`p-2 rounded border cursor-pointer ${
                      selected.fontWeight >= 600
                        ? 'border-[#6d28d9] bg-[#ede9fe] text-[#4c1d95]'
                        : 'border-[#e4dee9] hover:bg-[#f4f1f8]'
                    }`}
                  >
                    <Bold className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(
                        selected.id,
                        { fontStyle: selected.fontStyle === 'italic' ? 'normal' : 'italic' },
                        true
                      )
                    }
                    className={`p-2 rounded border cursor-pointer ${
                      selected.fontStyle === 'italic'
                        ? 'border-[#6d28d9] bg-[#ede9fe] text-[#4c1d95]'
                        : 'border-[#e4dee9] hover:bg-[#f4f1f8]'
                    }`}
                  >
                    <Italic className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateElement(
                        selected.id,
                        { textDecoration: selected.textDecoration === 'underline' ? 'none' : 'underline' },
                        true
                      )
                    }
                    className={`p-2 rounded border cursor-pointer ${
                      selected.textDecoration === 'underline'
                        ? 'border-[#6d28d9] bg-[#ede9fe] text-[#4c1d95]'
                        : 'border-[#e4dee9] hover:bg-[#f4f1f8]'
                    }`}
                  >
                    <Underline className="w-3.5 h-3.5" />
                  </button>
                  <div className="w-px h-5 bg-[#e4dee9] mx-0.5" />
                  {[
                    { val: 'left' as const, Icon: AlignLeft },
                    { val: 'center' as const, Icon: AlignCenter },
                    { val: 'right' as const, Icon: AlignRight },
                    { val: 'justify' as const, Icon: AlignJustify },
                  ].map(({ val, Icon }) => (
                    <button
                      key={val}
                      type="button"
                      onClick={() => onUpdateElement(selected.id, { textAlign: val }, true)}
                      className={`p-2 rounded border cursor-pointer ${
                        selected.textAlign === val
                          ? 'border-[#6d28d9] bg-[#ede9fe] text-[#4c1d95]'
                          : 'border-[#e4dee9] hover:bg-[#f4f1f8]'
                      }`}
                    >
                      <Icon className="w-3.5 h-3.5" />
                    </button>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    label="LH"
                    value={selected.lineHeight}
                    min={0.8}
                    max={3}
                    step={0.05}
                    onChange={(v) => onUpdateElement(selected.id, { lineHeight: v }, true)}
                  />
                  <NumberField
                    label="LS"
                    value={selected.letterSpacing}
                    min={-4}
                    max={20}
                    step={0.2}
                    onChange={(v) => onUpdateElement(selected.id, { letterSpacing: v }, true)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <ColorField
                    label="Text color"
                    value={selected.color}
                    onChange={(c) => onUpdateElement(selected.id, { color: c }, true)}
                  />
                  <ColorField
                    label="Fill"
                    value={selected.backgroundColor || 'transparent'}
                    onChange={(c) => onUpdateElement(selected.id, { backgroundColor: c }, true)}
                  />
                </div>
              </div>
            )}

            {/* SHAPE PROPERTIES */}
            {selected.type === 'shape' && (
              <div className="space-y-3 pt-3 border-t border-[#e4dee9]">
                <SectionTitle>Shape style</SectionTitle>
                <div className="grid grid-cols-2 gap-2">
                  <ColorField
                    label="Fill"
                    value={selected.fill}
                    onChange={(c) => onUpdateElement(selected.id, { fill: c }, true)}
                  />
                  <ColorField
                    label="Stroke"
                    value={selected.stroke}
                    onChange={(c) => onUpdateElement(selected.id, { stroke: c }, true)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    label="SW"
                    value={selected.strokeWidth}
                    min={0}
                    max={24}
                    onChange={(v) => onUpdateElement(selected.id, { strokeWidth: v }, true)}
                  />
                  <NumberField
                    label="R"
                    value={selected.borderRadius}
                    min={0}
                    max={999}
                    onChange={(v) => onUpdateElement(selected.id, { borderRadius: v }, true)}
                  />
                </div>
                <label className="block">
                  <span className="text-[11px] text-[#6f667d] block mb-1">Inner label text</span>
                  <input
                    type="text"
                    value={selected.text || ''}
                    onChange={(e) => onUpdateElement(selected.id, { text: e.target.value }, false)}
                    className="w-full px-2.5 py-1.5 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                  />
                </label>
                <ColorField
                  label="Label color"
                  value={selected.textColor || '#ffffff'}
                  onChange={(c) => onUpdateElement(selected.id, { textColor: c }, true)}
                />
                <label className="inline-flex items-center gap-2 text-xs text-[#1c1921] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(selected.shadow)}
                    onChange={(e) => onUpdateElement(selected.id, { shadow: e.target.checked }, true)}
                    className="accent-[#6d28d9]"
                  />
                  Soft drop shadow
                </label>
              </div>
            )}

            {/* LINE PROPERTIES */}
            {selected.type === 'line' && (
              <div className="space-y-3 pt-3 border-t border-[#e4dee9]">
                <SectionTitle>Line &amp; arrow</SectionTitle>
                <div className="grid grid-cols-2 gap-2">
                  <ColorField
                    label="Stroke"
                    value={selected.stroke}
                    onChange={(c) => onUpdateElement(selected.id, { stroke: c }, true)}
                  />
                  <NumberField
                    label="SW"
                    value={selected.strokeWidth}
                    min={1}
                    max={20}
                    onChange={(v) => onUpdateElement(selected.id, { strokeWidth: v }, true)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={selected.dashStyle}
                    onChange={(e) =>
                      onUpdateElement(
                        selected.id,
                        { dashStyle: e.target.value as 'solid' | 'dashed' | 'dotted' },
                        true
                      )
                    }
                    className="px-2 py-1.5 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                  >
                    <option value="solid">Solid</option>
                    <option value="dashed">Dashed</option>
                    <option value="dotted">Dotted</option>
                  </select>
                  <select
                    value={selected.direction}
                    onChange={(e) =>
                      onUpdateElement(
                        selected.id,
                        {
                          direction: e.target.value as
                            | 'horizontal'
                            | 'vertical'
                            | 'diagonalDown'
                            | 'diagonalUp',
                        },
                        true
                      )
                    }
                    className="px-2 py-1.5 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                  >
                    <option value="horizontal">Horizontal</option>
                    <option value="vertical">Vertical</option>
                    <option value="diagonalDown">Diagonal ↘</option>
                    <option value="diagonalUp">Diagonal ↗</option>
                  </select>
                </div>
                <div className="flex items-center gap-4 text-xs">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.arrowStart}
                      onChange={(e) => onUpdateElement(selected.id, { arrowStart: e.target.checked }, true)}
                      className="accent-[#6d28d9]"
                    />
                    Start arrow
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.arrowEnd}
                      onChange={(e) => onUpdateElement(selected.id, { arrowEnd: e.target.checked }, true)}
                      className="accent-[#6d28d9]"
                    />
                    End arrow
                  </label>
                </div>
              </div>
            )}

            {/* ICON PROPERTIES */}
            {selected.type === 'icon' && (
              <div className="space-y-3 pt-3 border-t border-[#e4dee9]">
                <SectionTitle>Icon style</SectionTitle>
                <div className="grid grid-cols-2 gap-2">
                  <ColorField
                    label="Icon color"
                    value={selected.color}
                    onChange={(c) => onUpdateElement(selected.id, { color: c }, true)}
                  />
                  <ColorField
                    label="Tile fill"
                    value={selected.backgroundColor || 'transparent'}
                    onChange={(c) => onUpdateElement(selected.id, { backgroundColor: c }, true)}
                  />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <NumberField
                    label="SW"
                    value={selected.strokeWidth}
                    min={1}
                    max={4}
                    step={0.2}
                    onChange={(v) => onUpdateElement(selected.id, { strokeWidth: v }, true)}
                  />
                  <NumberField
                    label="P"
                    value={selected.padding ?? 8}
                    min={0}
                    max={40}
                    onChange={(v) => onUpdateElement(selected.id, { padding: v }, true)}
                  />
                </div>
              </div>
            )}

            {/* IMAGE PROPERTIES */}
            {selected.type === 'image' && (
              <div className="space-y-3 pt-3 border-t border-[#e4dee9]">
                <SectionTitle>Image</SectionTitle>
                <button
                  type="button"
                  onClick={() => onOpenAssetPicker('imageReplace')}
                  className="w-full py-2 px-3 text-xs font-semibold text-[#1c1921] bg-[#f4f1f8] hover:bg-[#ede9fe] rounded-lg cursor-pointer"
                >
                  Replace image from library
                </button>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={selected.objectFit}
                    onChange={(e) =>
                      onUpdateElement(
                        selected.id,
                        { objectFit: e.target.value as 'cover' | 'contain' },
                        true
                      )
                    }
                    className="px-2 py-1.5 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                  >
                    <option value="cover">Cover crop</option>
                    <option value="contain">Fit inside</option>
                  </select>
                  <NumberField
                    label="R"
                    value={selected.borderRadius}
                    min={0}
                    max={200}
                    onChange={(v) => onUpdateElement(selected.id, { borderRadius: v }, true)}
                  />
                </div>
                <label className="block">
                  <span className="text-[11px] text-[#6f667d] block mb-1">Alt description</span>
                  <input
                    type="text"
                    value={selected.alt}
                    onChange={(e) => onUpdateElement(selected.id, { alt: e.target.value }, false)}
                    className="w-full px-2.5 py-1.5 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                  />
                </label>
              </div>
            )}

            {/* CHART PROPERTIES */}
            {selected.type === 'chart' && (
              <div className="space-y-3 pt-3 border-t border-[#e4dee9]">
                <SectionTitle>Chart data &amp; style</SectionTitle>
                <input
                  type="text"
                  value={selected.title}
                  onChange={(e) => updateChart(selected, { title: e.target.value })}
                  placeholder="Chart title"
                  className="w-full px-2.5 py-1.5 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                />
                <select
                  value={selected.chartType}
                  onChange={(e) => updateChart(selected, { chartType: e.target.value as ChartKind })}
                  className="w-full px-2.5 py-1.5 text-xs bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                >
                  <option value="bar">Column Bar</option>
                  <option value="horizontalBar">Horizontal Bar</option>
                  <option value="line">Line Chart</option>
                  <option value="area">Area Chart</option>
                  <option value="pie">Pie Chart</option>
                  <option value="donut">Donut Chart</option>
                </select>
                <label className="block">
                  <span className="text-[11px] text-[#6f667d] block mb-1">Labels (comma-separated)</span>
                  <input
                    type="text"
                    value={selected.labels.join(', ')}
                    onChange={(e) =>
                      updateChart(selected, {
                        labels: e.target.value.split(',').map((s) => s.trim()),
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs font-mono bg-[#faf9f7] border border-[#e4dee9] rounded-md"
                  />
                </label>

                <div className="space-y-2">
                  {selected.series.map((ser, si) => (
                    <div key={`ser-${si}`} className="p-2.5 bg-[#faf9f7] border border-[#e4dee9] rounded-lg space-y-2">
                      <div className="flex items-center gap-2">
                        <input
                          type="color"
                          value={ser.color}
                          onChange={(e) => {
                            const next = [...selected.series];
                            next[si] = { ...ser, color: e.target.value };
                            updateChart(selected, { series: next });
                          }}
                          className="w-5 h-5 rounded border-0 bg-transparent p-0 cursor-pointer shrink-0"
                        />
                        <input
                          type="text"
                          value={ser.name}
                          onChange={(e) => {
                            const next = [...selected.series];
                            next[si] = { ...ser, name: e.target.value };
                            updateChart(selected, { series: next });
                          }}
                          className="flex-1 min-w-0 text-xs font-medium bg-white border border-[#e4dee9] rounded px-2 py-1"
                        />
                        {selected.series.length > 1 && (
                          <button
                            type="button"
                            onClick={() => {
                              updateChart(selected, {
                                series: selected.series.filter((_, idx) => idx !== si),
                              });
                            }}
                            className="p-1 text-[#991b1b] hover:bg-[#fef2f2] rounded cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                          </button>
                        )}
                      </div>
                      <input
                        type="text"
                        value={ser.values.join(', ')}
                        onChange={(e) => {
                          const nums = e.target.value
                            .split(',')
                            .map((s) => Number(s.trim()))
                            .map((n) => (Number.isFinite(n) ? n : 0));
                          const next = [...selected.series];
                          next[si] = { ...ser, values: nums };
                          updateChart(selected, { series: next });
                        }}
                        placeholder="e.g. 40, 65, 90, 120"
                        className="w-full px-2 py-1 text-xs font-mono tabular-nums bg-white border border-[#e4dee9] rounded"
                      />
                    </div>
                  ))}
                  <button
                    type="button"
                    onClick={() =>
                      updateChart(selected, {
                        series: [
                          ...selected.series,
                          {
                            name: `Series ${selected.series.length + 1}`,
                            color: '#9333ea',
                            values: selected.labels.map(() => 50),
                          },
                        ],
                      })
                    }
                    className="w-full py-1.5 text-xs font-semibold text-[#4c1d95] bg-[#ede9fe] hover:bg-[#ddd6fe] rounded-md inline-flex items-center justify-center gap-1 cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" /> Add series
                  </button>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <ColorField
                    label="Card fill"
                    value={selected.backgroundColor}
                    onChange={(c) => updateChart(selected, { backgroundColor: c })}
                  />
                  <ColorField
                    label="Text color"
                    value={selected.textColor}
                    onChange={(c) => updateChart(selected, { textColor: c })}
                  />
                </div>
                <div className="flex flex-wrap gap-3 text-xs">
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.showGrid}
                      onChange={(e) => updateChart(selected, { showGrid: e.target.checked })}
                      className="accent-[#6d28d9]"
                    />
                    Grid
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.showLegend}
                      onChange={(e) => updateChart(selected, { showLegend: e.target.checked })}
                      className="accent-[#6d28d9]"
                    />
                    Legend
                  </label>
                  <label className="inline-flex items-center gap-1 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={selected.showValues}
                      onChange={(e) => updateChart(selected, { showValues: e.target.checked })}
                      className="accent-[#6d28d9]"
                    />
                    Values
                  </label>
                </div>
              </div>
            )}

            {/* TABLE PROPERTIES */}
            {selected.type === 'table' && (
              <div className="space-y-3 pt-3 border-t border-[#e4dee9]">
                <SectionTitle>Table data</SectionTitle>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      const cols = selected.rows[0]?.length || 3;
                      updateTable(selected, {
                        rows: [...selected.rows, Array.from({ length: cols }, () => 'New cell')],
                      });
                    }}
                    className="py-1.5 text-xs font-semibold bg-[#f4f1f8] hover:bg-[#ede9fe] rounded-md cursor-pointer"
                  >
                    + Row
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      updateTable(selected, {
                        rows: selected.rows.map((r, ri) => [...r, ri === 0 ? `Col ${r.length + 1}` : 'Value']),
                      });
                    }}
                    className="py-1.5 text-xs font-semibold bg-[#f4f1f8] hover:bg-[#ede9fe] rounded-md cursor-pointer"
                  >
                    + Column
                  </button>
                  {selected.rows.length > 1 && (
                    <button
                      type="button"
                      onClick={() => updateTable(selected, { rows: selected.rows.slice(0, -1) })}
                      className="py-1 text-[11px] font-medium text-[#991b1b] hover:bg-[#fef2f2] rounded cursor-pointer"
                    >
                      − Remove last row
                    </button>
                  )}
                  {(selected.rows[0]?.length || 0) > 1 && (
                    <button
                      type="button"
                      onClick={() => updateTable(selected, { rows: selected.rows.map((r) => r.slice(0, -1)) })}
                      className="py-1 text-[11px] font-medium text-[#991b1b] hover:bg-[#fef2f2] rounded cursor-pointer"
                    >
                      − Remove last col
                    </button>
                  )}
                </div>

                <div className="max-h-52 overflow-auto border border-[#e4dee9] rounded-lg divide-y divide-[#e4dee9]">
                  {selected.rows.map((row, ri) => (
                    <div key={`t-edit-${ri}`} className="flex">
                      {row.map((cell, ci) => (
                        <input
                          key={`tc-${ri}-${ci}`}
                          type="text"
                          value={cell}
                          onChange={(e) => {
                            const nextRows = selected.rows.map((r, rIndex) =>
                              rIndex === ri
                                ? r.map((c, cIndex) => (cIndex === ci ? e.target.value : c))
                                : r
                            );
                            updateTable(selected, { rows: nextRows });
                          }}
                          className={`min-w-[68px] flex-1 px-1.5 py-1 text-[11px] border-r last:border-r-0 border-[#e4dee9] focus:outline-none focus:bg-[#ede9fe]/40 ${
                            ri === 0 && selected.headerRow ? 'font-semibold bg-[#f4f1f8]' : 'bg-white'
                          }`}
                        />
                      ))}
                    </div>
                  ))}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <ColorField
                    label="Header bg"
                    value={selected.headerBg}
                    onChange={(c) => updateTable(selected, { headerBg: c })}
                  />
                  <ColorField
                    label="Stripe bg"
                    value={selected.altRowBg}
                    onChange={(c) => updateTable(selected, { altRowBg: c })}
                  />
                </div>
                <label className="inline-flex items-center gap-2 text-xs cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selected.headerRow}
                    onChange={(e) => updateTable(selected, { headerRow: e.target.checked })}
                    className="accent-[#6d28d9]"
                  />
                  Style first row as header
                </label>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
};

import React, { useState } from 'react';
import { Plus, Trash2 } from 'lucide-react';
import { BUILT_IN_TEMPLATES, TEMPLATE_CATEGORIES } from '../data/templates.ts';
import { BUILT_IN_THEMES } from '../data/themes.ts';
import { api } from '../lib/api.ts';
import type { PresentationTemplate, ThemeDefinition } from '../types/slideforge.ts';
import { ScaledSlideFrame } from './ScaledSlideFrame.tsx';

interface TemplatesViewProps {
  customThemes: ThemeDefinition[];
  onUseTemplate: (tpl: PresentationTemplate) => void;
  onThemesChanged: () => Promise<void>;
}

export const TemplatesView: React.FC<TemplatesViewProps> = ({
  customThemes,
  onUseTemplate,
  onThemesChanged,
}) => {
  const [selectedCategory, setSelectedCategory] = useState<string>('All');
  const [showThemeForm, setShowThemeForm] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [bgColor, setBgColor] = useState('#faf9f7');
  const [accentColor, setAccentColor] = useState('#6d28d9');
  const [textColor, setTextColor] = useState('#1c1921');
  const [surfaceColor, setSurfaceColor] = useState('#ffffff');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const filteredTemplates =
    selectedCategory === 'All'
      ? BUILT_IN_TEMPLATES
      : BUILT_IN_TEMPLATES.filter((t) => t.category === selectedCategory);

  const handleSaveTheme = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    setError(null);
    setSaving(true);
    try {
      await api.themes.create({
        name: name.trim(),
        description: description.trim() || 'Custom user presentation theme',
        palette: {
          background: bgColor,
          surface: surfaceColor,
          accent: accentColor,
          accentSoft: '#ede9fe',
          text: textColor,
          muted: '#6f667d',
          border: '#e4dee9',
          chartColors: [accentColor, '#9333ea', '#c4b5fd', textColor],
        },
        fonts: {
          heading: 'Bricolage Grotesque',
          body: 'Plus Jakarta Sans',
        },
        slideBg: { type: 'solid', color: bgColor },
      });
      setName('');
      setDescription('');
      setShowThemeForm(false);
      await onThemesChanged();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save theme.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteTheme = async (id: string) => {
    await api.themes.delete(id);
    await onThemesChanged();
  };

  return (
    <div className="space-y-10">
      <section className="space-y-5">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-[#1c1921]">
            Templates &amp; themes
          </h1>
          <p className="mt-1 text-sm text-[#6f667d]">
            Choose a multi-slide template or manage custom palettes saved to your workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {['All', ...TEMPLATE_CATEGORIES].map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setSelectedCategory(cat)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                selectedCategory === cat
                  ? 'bg-[#6d28d9] text-white'
                  : 'bg-white border border-[#e4dee9] text-[#4a4354] hover:bg-[#f4f1f8]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredTemplates.map((tpl) => (
            <div
              key={tpl.id}
              className="bg-white border border-[#e4dee9] rounded-xl overflow-hidden flex flex-col hover:border-[#b5a6c7] transition-colors"
            >
              <div className="aspect-[16/9] bg-[#f4f1f8] border-b border-[#e4dee9] overflow-hidden relative">
                <ScaledSlideFrame
                  slide={tpl.slides[0]}
                  dimensions={tpl.dimensions}
                />
              </div>
              <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                <div>
                  <div className="text-xs font-medium text-[#6d28d9]">
                    {tpl.category} · {tpl.slides.length} slides
                  </div>
                  <h3 className="mt-1 font-display text-base font-semibold text-[#1c1921]">
                    {tpl.title}
                  </h3>
                  <p className="mt-1 text-xs text-[#6f667d] leading-relaxed">{tpl.description}</p>
                </div>
                <button
                  type="button"
                  onClick={() => onUseTemplate(tpl)}
                  className="w-full py-2 px-3 text-xs font-semibold text-[#1c1921] bg-[#f4f1f8] hover:bg-[#ede9fe] hover:text-[#4c1d95] rounded-lg transition-colors cursor-pointer"
                >
                  Use template
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="space-y-5 pt-6 border-t border-[#e4dee9]">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-2xl font-bold text-[#1c1921]">Visual themes</h2>
            <p className="text-sm text-[#6f667d]">Built-in palettes and custom themes saved to your account.</p>
          </div>
          <button
            type="button"
            onClick={() => setShowThemeForm((v) => !v)}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] rounded-lg transition-colors self-start cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New custom theme
          </button>
        </div>

        {showThemeForm && (
          <form
            onSubmit={handleSaveTheme}
            className="bg-white border border-[#e4dee9] rounded-xl p-5 space-y-4 max-w-2xl"
          >
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-[#4a4354] mb-1">Theme name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Mulberry Studio"
                  className="w-full px-3 py-2 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-[#4a4354] mb-1">Description</label>
                <input

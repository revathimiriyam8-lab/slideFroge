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


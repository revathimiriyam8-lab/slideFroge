import React, { useState } from 'react';
import { Loader2, X } from 'lucide-react';
import { BUILT_IN_TEMPLATES, cloneTemplateSlides } from '../data/templates.ts';
import { BUILT_IN_THEMES } from '../data/themes.ts';
import { createBlankSlide, makeId } from '../lib/slideOperations.ts';
import type {
  DimensionPreset,
  PresentationTemplate,
  SlideDimensions,
  ThemeDefinition,
  UserPreferences,
} from '../types/slideforge.ts';
import { ScaledSlideFrame } from './ScaledSlideFrame.tsx';

interface CreatePresentationModalProps {
  customThemes: ThemeDefinition[];
  preferences: UserPreferences;
  initialTemplate?: PresentationTemplate | null;
  onClose: () => void;
  onCreate: (payload: {
    title: string;
    description: string;
    category: string;
    themeId: string;
    themeSnapshot: ThemeDefinition;
    dimensions: SlideDimensions;
    slides: ReturnType<typeof cloneTemplateSlides>;
  }) => Promise<void>;
}

export const CreatePresentationModal: React.FC<CreatePresentationModalProps> = ({
  customThemes,
  preferences,
  initialTemplate = null,
  onClose,
  onCreate,
}) => {
  const allThemes = [...BUILT_IN_THEMES, ...customThemes];
  const [selectedTemplateId, setSelectedTemplateId] = useState<string>(initialTemplate?.id || 'blank');
  const [title, setTitle] = useState(initialTemplate?.title || 'Untitled Presentation');
  const [description, setDescription] = useState(initialTemplate?.description || '');
  const [preset, setPreset] = useState<DimensionPreset>(
    initialTemplate?.dimensions.preset || preferences.defaultDimensionPreset || 'widescreen'
  );
  const [customW, setCustomW] = useState<number>(preferences.defaultCustomWidth || 1280);
  const [customH, setCustomH] = useState<number>(preferences.defaultCustomHeight || 720);
  const [themeId, setThemeId] = useState<string>(
    initialTemplate?.themeId || preferences.defaultThemeId || BUILT_IN_THEMES[0].id
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const getDimensions = (): SlideDimensions => {
    if (preset === 'standard') return { width: 960, height: 720, preset: 'standard' };
    if (preset === 'custom') {
      return {
        width: Math.max(480, Math.min(2400, Number(customW) || 1280)),
        height: Math.max(320, Math.min(1800, Number(customH) || 720)),
        preset: 'custom',
      };
    }
    return { width: 1280, height: 720, preset: 'widescreen' };
  };

  const handleSelectTemplate = (tplId: string) => {
    setSelectedTemplateId(tplId);
    if (tplId === 'blank') {
      setTitle('Untitled Presentation');
      setDescription('');
      return;
    }
    const tpl = BUILT_IN_TEMPLATES.find((t) => t.id === tplId);
    if (tpl) {
      setTitle(tpl.title);
      setDescription(tpl.description);
      setThemeId(tpl.themeId);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      setError('Enter a presentation title.');
      return;
    }
    setError(null);
    setSubmitting(true);
    try {
      const theme = allThemes.find((t) => t.id === themeId) || BUILT_IN_THEMES[0];
      const dimensions = getDimensions();
      const tpl = BUILT_IN_TEMPLATES.find((t) => t.id === selectedTemplateId);
      const slides = tpl
        ? cloneTemplateSlides(tpl.slides, () => makeId('el'))
        : [
            createBlankSlide(theme, title.trim()),
            createBlankSlide(theme, 'Key Points'),
          ];
      await onCreate({
        title: title.trim(),
        description: description.trim(),
        category: tpl?.category || 'Business',
        themeId: theme.id,
        themeSnapshot: theme,
        dimensions,
        slides,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create presentation.');
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#1c1921]/50 backdrop-blur-[2px] p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-deck-title"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-3xl max-h-[90vh] overflow-y-auto bg-white border border-[#e4dee9] rounded-xl p-6 sm:p-8 shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Close create dialog"
          className="absolute top-5 right-5 p-2 rounded-lg text-[#6f667d] hover:text-[#1c1921] hover:bg-[#f4f1f8] cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>

        <h2 id="create-deck-title" className="font-display text-2xl font-bold text-[#1c1921]">
          Create presentation
        </h2>
        <p className="mt-1 text-sm text-[#6f667d]">
          Start from a blank canvas or one of SlideForge’s eight editable templates.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#4a4354] mb-1.5">
                Presentation title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/30 focus:border-[#6d28d9]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-[#4a4354] mb-1.5">
                Short description
              </label>
              <input
                type="text"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Optional summary or audience note"
                className="w-full px-3.5 py-2.5 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/30 focus:border-[#6d28d9]"
              />
            </div>
          </div>

          {/* Slide Dimensions */}
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-2">
              Slide dimensions
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                { id: 'widescreen' as const, label: 'Widescreen (16:9)', meta: '1280 × 720 px' },
                { id: 'standard' as const, label: 'Standard (4:3)', meta: '960 × 720 px' },
                { id: 'custom' as const, label: 'Custom size', meta: 'Set width & height' },
              ].map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setPreset(opt.id)}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    preset === opt.id
                      ? 'border-[#6d28d9] bg-[#f4f1f8]'
                      : 'border-[#e4dee9] bg-white hover:bg-[#faf9f7]'
                  }`}
                >
                  <div className="text-sm font-semibold text-[#1c1921]">{opt.label}</div>
                  <div className="text-xs text-[#6f667d] tabular-nums mt-0.5">{opt.meta}</div>
                </button>
              ))}
            </div>
            {preset === 'custom' && (
              <div className="mt-3 flex items-center gap-3">
                <label className="text-xs text-[#4a4354] flex items-center gap-2">
                  Width
                  <input
                    type="number"
                    min={480}
                    max={2400}
                    value={customW}
                    onChange={(e) => setCustomW(Number(e.target.value))}
                    className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-[#e4dee9] rounded-md"
                  />
                </label>
                <span className="text-[#6f667d]">×</span>
                <label className="text-xs text-[#4a4354] flex items-center gap-2">
                  Height
                  <input
                    type="number"
                    min={320}
                    max={1800}
                    value={customH}
                    onChange={(e) => setCustomH(Number(e.target.value))}
                    className="w-24 px-2.5 py-1.5 text-sm font-mono tabular-nums border border-[#e4dee9] rounded-md"
                  />
                </label>
                <span className="text-xs text-[#6f667d]">px</span>
              </div>
            )}
          </div>

          {/* Theme Picker */}
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-2">
              Visual theme
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
              {allThemes.map((theme) => (
                <button
                  key={theme.id}
                  type="button"
                  onClick={() => setThemeId(theme.id)}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    themeId === theme.id
                      ? 'border-[#6d28d9] bg-[#f4f1f8]'
                      : 'border-[#e4dee9] bg-white hover:bg-[#faf9f7]'
                  }`}
                >
                  <div className="flex items-center gap-1.5 mb-2">
                    <span
                      className="w-4 h-4 rounded-sm border border-black/10"
                      style={{ backgroundColor: theme.palette.background }}
                    />
                    <span
                      className="w-4 h-4 rounded-sm border border-black/10"
                      style={{ backgroundColor: theme.palette.accent }}
                    />
                    <span
                      className="w-4 h-4 rounded-sm border border-black/10"
                      style={{ backgroundColor: theme.palette.text }}
                    />
                  </div>
                  <div className="text-xs font-semibold text-[#1c1921] truncate">{theme.name}</div>
                </button>
              ))}
            </div>
          </div>

          {/* Template Picker */}
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-2">
              Starting structure
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-h-60 overflow-y-auto pr-1">
              <button
                type="button"
                onClick={() => handleSelectTemplate('blank')}
                className={`p-3 rounded-lg border text-left flex flex-col justify-between transition-colors cursor-pointer ${
                  selectedTemplateId === 'blank'
                    ? 'border-[#6d28d9] bg-[#f4f1f8]'
                    : 'border-[#e4dee9] bg-white hover:bg-[#faf9f7]'
                }`}
              >
                <div className="aspect-[16/9] rounded border border-dashed border-[#d1c7dd] bg-[#faf9f7] flex items-center justify-center text-xs text-[#6f667d]">
                  Blank 2 slides
                </div>
                <div className="mt-2 text-xs font-semibold text-[#1c1921]">Blank presentation</div>
              </button>

              {BUILT_IN_TEMPLATES.map((tpl) => (
                <button
                  key={tpl.id}
                  type="button"
                  onClick={() => handleSelectTemplate(tpl.id)}
                  className={`p-2 rounded-lg border text-left transition-colors cursor-pointer ${
                    selectedTemplateId === tpl.id
                      ? 'border-[#6d28d9] bg-[#f4f1f8]'
                      : 'border-[#e4dee9] bg-white hover:bg-[#faf9f7]'
                  }`}
                >
                  <div className="aspect-[16/9] rounded overflow-hidden border border-[#e4dee9] bg-[#f4f1f8] relative">
                    <ScaledSlideFrame
                      slide={tpl.slides[0]}
                      dimensions={tpl.dimensions}
                    />
                  </div>
                  <div className="mt-1.5 text-xs font-semibold text-[#1c1921] truncate">
                    {tpl.category}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {error && (
            <div className="px-3.5 py-2.5 text-xs font-medium text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-lg">
              {error}
            </div>
          )}

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-[#e4dee9]">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-sm font-medium text-[#4a4354] hover:bg-[#f4f1f8] rounded-lg cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 px-5 py-2 text-sm font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
            >
              {submitting && <Loader2 className="w-4 h-4 animate-spin" />}
              Create &amp; open editor
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

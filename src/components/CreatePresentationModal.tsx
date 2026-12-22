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


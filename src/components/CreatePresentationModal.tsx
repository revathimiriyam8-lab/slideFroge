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

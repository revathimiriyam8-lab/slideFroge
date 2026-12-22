import React, { useRef, useState } from 'react';
import {
  Copy,
  Edit3,
  FolderOpen,
  Image as ImageIcon,
  LayoutTemplate,
  LogOut,
  Play,
  Plus,
  Search,
  Settings,
  Trash2,
  Upload,
} from 'lucide-react';
import { BUILT_IN_TEMPLATES } from '../data/templates.ts';
import { api, ApiError, type EnrichedAsset } from '../lib/api.ts';
import type {
  Presentation,
  PresentationTemplate,
  PublicUser,
  ThemeDefinition,
  UserPreferences,
} from '../types/slideforge.ts';
import { AssetLibraryView } from './AssetLibraryView.tsx';
import { BrandLogo } from './BrandLogo.tsx';
import { SettingsView } from './SettingsView.tsx';
import { ScaledSlideFrame } from './ScaledSlideFrame.tsx';
import { TemplatesView } from './TemplatesView.tsx';

export type WorkspaceSection = 'projects' | 'templates' | 'assets' | 'settings';

interface DashboardViewProps {
  user: PublicUser;
  section: WorkspaceSection;
  onSectionChange: (section: WorkspaceSection) => void;
  presentations: Presentation[];
  customThemes: ThemeDefinition[];
  assets: EnrichedAsset[];
  preferences: UserPreferences;
  onOpenCreate: (tpl?: PresentationTemplate | null) => void;
  onOpenEditor: (deck: Presentation) => void;
  onPreviewDeck: (deck: Presentation) => void;
  onRefreshAll: () => Promise<void>;
  onRefreshAssets: () => Promise<void>;
  onRefreshThemes: () => Promise<void>;
  onUserUpdated: (user: PublicUser) => void;
  onPreferencesUpdated: (prefs: UserPreferences) => void;
  onLogout: () => Promise<void>;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  user,
  section,
  onSectionChange,
  presentations,
  customThemes,
  assets,
  preferences,
  onOpenCreate,
  onOpenEditor,
  onPreviewDeck,
  onRefreshAll,
  onRefreshAssets,
  onRefreshThemes,
  onUserUpdated,
  onPreferencesUpdated,
  onLogout,
}) => {
  const [search, setSearch] = useState('');
  const [sortBy, setSortBy] = useState<'updated' | 'title' | 'slides' | 'created'>('updated');
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameDraft, setRenameDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{ kind: 'info' | 'error'; text: string } | null>(null);
  const importInputRef = useRef<HTMLInputElement>(null);

  const totalSlides = presentations.reduce((acc, p) => acc + p.slides.length, 0);

  const filteredDecks = presentations
    .filter((p) => {
      const q = search.trim().toLowerCase();
      if (!q) return true;
      return (
        p.title.toLowerCase().includes(q) ||
        p.description.toLowerCase().includes(q) ||
        p.category.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'slides') return b.slides.length - a.slides.length;
      if (sortBy === 'created') return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });


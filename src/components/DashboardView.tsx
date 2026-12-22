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

  const handleDuplicate = async (deck: Presentation) => {
    try {
      await api.presentations.duplicate(deck.id);
      await onRefreshAll();
      setNotice({ kind: 'info', text: `Duplicated “${deck.title}”.` });
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof ApiError ? err.message : 'Duplicate failed.' });
    }
  };

  const handleRenameSubmit = async (id: string) => {
    const trimmed = renameDraft.trim();
    if (!trimmed) {
      setRenamingId(null);
      return;
    }
    try {
      await api.presentations.update(id, { title: trimmed });
      setRenamingId(null);
      await onRefreshAll();
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof ApiError ? err.message : 'Rename failed.' });
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await api.presentations.delete(id);
      setConfirmDeleteId(null);
      await onRefreshAll();
      setNotice({ kind: 'info', text: 'Presentation deleted.' });
    } catch (err) {
      setNotice({ kind: 'error', text: err instanceof ApiError ? err.message : 'Delete failed.' });
    }
  };

  const handleImportJson = async (file: File | undefined) => {
    if (!file) return;
    setNotice(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await api.presentations.importJson(parsed);
      await onRefreshAll();
      setNotice({ kind: 'info', text: `Imported “${res.presentation.title}”.` });
    } catch (err) {
      setNotice({
        kind: 'error',
        text: err instanceof ApiError ? err.message : 'Invalid JSON presentation file.',
      });
    } finally {
      if (importInputRef.current) importInputRef.current.value = '';
    }
  };

  const navItems: { id: WorkspaceSection; label: string; Icon: React.FC<{ className?: string }> }[] = [
    { id: 'projects', label: 'Projects', Icon: FolderOpen },
    { id: 'templates', label: 'Templates', Icon: LayoutTemplate },
    { id: 'assets', label: 'Asset library', Icon: ImageIcon },
    { id: 'settings', label: 'Settings', Icon: Settings },
  ];

  return (
    <div className="min-h-screen flex bg-[#faf9f7] text-[#1c1921]">
      {/* Sidebar */}
      <aside className="w-[244px] shrink-0 bg-white border-r border-[#e4dee9] hidden md:flex flex-col">
        <div className="h-[68px] px-5 flex items-center border-b border-[#e4dee9]">
          <BrandLogo />
        </div>

        <div className="p-4">
          <button
            type="button"
            onClick={() => onOpenCreate(null)}
            className="w-full py-2.5 px-4 bg-[#6d28d9] hover:bg-[#5b21b6] text-white text-sm font-semibold rounded-lg inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            New presentation
          </button>
        </div>

        <nav className="flex-1 px-3 space-y-1">
          {navItems.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSectionChange(id)}
              className={`w-full px-3 py-2.5 text-sm font-medium rounded-lg flex items-center gap-2.5 transition-colors cursor-pointer whitespace-nowrap ${
                section === id
                  ? 'bg-[#f4f1f8] text-[#4c1d95] font-semibold'
                  : 'text-[#4a4354] hover:bg-[#faf9f7] hover:text-[#1c1921]'
              }`}
            >
              <Icon className="w-4 h-4 shrink-0" />
              {label}
            </button>

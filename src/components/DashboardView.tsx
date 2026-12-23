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
          ))}
        </nav>

        <div className="p-4 border-t border-[#e4dee9]">
          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <div className="text-sm font-semibold text-[#1c1921] truncate">{user.name}</div>
              <div className="text-xs text-[#6f667d] truncate">{user.email}</div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              title="Sign out"
              className="p-2 rounded-lg text-[#6f667d] hover:text-[#1c1921] hover:bg-[#f4f1f8] shrink-0 cursor-pointer"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Mobile Header */}
        <header className="md:hidden h-14 px-4 bg-white border-b border-[#e4dee9] flex items-center justify-between gap-3">
          <BrandLogo />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => onOpenCreate(null)}
              className="px-3 py-1.5 bg-[#6d28d9] text-white text-xs font-semibold rounded-lg"
            >
              New
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="p-2 text-[#4a4354]"
              aria-label="Sign out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </header>

        {/* Mobile Tabs */}
        <div className="md:hidden px-4 py-2 bg-white border-b border-[#e4dee9] flex items-center gap-1 overflow-x-auto">
          {navItems.map(({ id, label }) => (
            <button
              key={id}
              type="button"
              onClick={() => onSectionChange(id)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-md whitespace-nowrap ${
                section === id ? 'bg-[#f4f1f8] text-[#4c1d95]' : 'text-[#6f667d]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <main className="flex-1 p-6 lg:p-10 max-w-[1280px] w-full mx-auto">
          {section === 'projects' && (
            <div className="space-y-8">
              <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
                <div>
                  <h1 className="font-display text-3xl font-bold tracking-tight text-[#1c1921]">
                    Welcome back, {user.name.split(' ')[0]}
                  </h1>
                  <p className="mt-1 text-sm text-[#6f667d]">
                    Organize, edit, preview, and export your private presentations.
                  </p>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => importInputRef.current?.click()}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#1c1921] bg-white hover:bg-[#f4f1f8] border border-[#e4dee9] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Upload className="w-4 h-4" />
                    Import JSON
                  </button>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={(e) => handleImportJson(e.target.files?.[0])}
                  />
                  <button
                    type="button"
                    onClick={() => onOpenCreate(null)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Plus className="w-4 h-4" />
                    Create deck
                  </button>
                </div>
              </div>

              {/* Quiet Flat Summary Strip */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 border-y border-[#e4dee9] py-5">
                <div>
                  <div className="text-xs text-[#6f667d]">Total projects</div>
                  <div className="mt-1 font-display text-2xl font-bold text-[#1c1921] tabular-nums">
                    {presentations.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6f667d]">Total slides</div>
                  <div className="mt-1 font-display text-2xl font-bold text-[#1c1921] tabular-nums">
                    {totalSlides}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6f667d]">Uploaded assets</div>
                  <div className="mt-1 font-display text-2xl font-bold text-[#1c1921] tabular-nums">
                    {assets.length}
                  </div>
                </div>
                <div>
                  <div className="text-xs text-[#6f667d]">Saved custom themes</div>
                  <div className="mt-1 font-display text-2xl font-bold text-[#1c1921] tabular-nums">
                    {customThemes.length}
                  </div>
                </div>
              </div>

              {notice && (
                <div
                  className={`px-4 py-2.5 text-sm font-medium rounded-lg flex items-center justify-between ${
                    notice.kind === 'error'
                      ? 'bg-[#fef2f2] border border-[#fecaca] text-[#991b1b]'
                      : 'bg-[#ede9fe] text-[#4c1d95]'
                  }`}
                >
                  <span>{notice.text}</span>
                  <button
                    type="button"
                    onClick={() => setNotice(null)}
                    className="text-xs underline ml-4 cursor-pointer"
                  >
                    Dismiss
                  </button>
                </div>
              )}

              {/* Search & Sort Bar */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="relative flex-1 max-w-sm">
                  <Search className="w-4 h-4 text-[#6f667d] absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search presentations..."
                    className="w-full pl-9 pr-3 py-2 text-sm bg-white border border-[#e4dee9] rounded-lg focus:outline-none focus:ring-2 focus:ring-[#6d28d9]/30 focus:border-[#6d28d9]"
                  />
                </div>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as typeof sortBy)}
                  aria-label="Sort presentations"
                  className="px-3 py-2 text-sm bg-white border border-[#e4dee9] rounded-lg text-[#1c1921] self-start"
                >
                  <option value="updated">Sort: Recently edited</option>
                  <option value="created">Sort: Date created</option>
                  <option value="title">Sort: Name (A–Z)</option>
                  <option value="slides">Sort: Slide count</option>
                </select>
              </div>

              {/* Presentations Grid */}
              {filteredDecks.length === 0 ? (
                <div className="bg-white border border-[#e4dee9] rounded-xl py-16 px-6 text-center">
                  <FolderOpen className="w-8 h-8 mx-auto text-[#b5a6c7] mb-3" />
                  <h3 className="text-sm font-semibold text-[#1c1921]">
                    {presentations.length === 0
                      ? 'No presentations yet'
                      : 'No decks match your search'}
                  </h3>
                  <p className="mt-1 text-xs text-[#6f667d]">
                    {presentations.length === 0
                      ? 'Create a blank deck or choose a built-in template below.'
                      : 'Try clearing your search query.'}
                  </p>
                  {presentations.length === 0 && (
                    <button
                      type="button"
                      onClick={() => onOpenCreate(null)}
                      className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] rounded-lg cursor-pointer"
                    >
                      Create your first deck
                    </button>
                  )}
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredDecks.map((deck) => (
                    <div
                      key={deck.id}
                      className="group bg-white border border-[#e4dee9] rounded-xl overflow-hidden hover:border-[#b5a6c7] transition-colors flex flex-col"
                    >
                      <button
                        type="button"
                        onClick={() => onOpenEditor(deck)}
                        className="aspect-[16/9] bg-[#f4f1f8] border-b border-[#e4dee9] overflow-hidden relative block w-full text-left cursor-pointer"
                      >
                        <ScaledSlideFrame
                          slide={deck.slides[0]}
                          dimensions={deck.dimensions}
                        />
                      </button>

                      <div className="p-4 flex-1 flex flex-col justify-between gap-3">
                        <div>
                          {renamingId === deck.id ? (
                            <form
                              onSubmit={(e) => {
                                e.preventDefault();
                                handleRenameSubmit(deck.id);
                              }}
                              className="flex items-center gap-1.5"
                            >
                              <input
                                autoFocus
                                type="text"
                                value={renameDraft}
                                onChange={(e) => setRenameDraft(e.target.value)}
                                onBlur={() => handleRenameSubmit(deck.id)}
                                className="flex-1 min-w-0 px-2 py-1 text-sm font-semibold border border-[#6d28d9] rounded"
                              />
                            </form>
                          ) : (
                            <button
                              type="button"
                              onClick={() => onOpenEditor(deck)}
                              className="font-display text-base font-bold text-[#1c1921] hover:text-[#6d28d9] text-left truncate block w-full cursor-pointer"
                            >
                              {deck.title}
                            </button>
                          )}
                          <div className="mt-1 text-xs text-[#6f667d] tabular-nums">
                            {deck.category} · {deck.slides.length} slide{deck.slides.length === 1 ? '' : 's'} · Updated {new Date(deck.updatedAt).toLocaleDateString()}
                          </div>
                        </div>

                        {confirmDeleteId === deck.id ? (
                          <div className="flex items-center justify-between pt-2 border-t border-[#f0ebf5] text-xs">
                            <span className="text-[#991b1b] font-medium">Delete permanently?</span>
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="text-[#6f667d] hover:underline cursor-pointer"
                              >
                                Cancel
                              </button>
                              <button
                                type="button"
                                onClick={() => handleDelete(deck.id)}
                                className="px-2 py-1 bg-[#dc2626] text-white rounded font-semibold cursor-pointer"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="flex items-center justify-between pt-2 border-t border-[#f0ebf5]">
                            <button
                              type="button"
                              onClick={() => onPreviewDeck(deck)}
                              className="inline-flex items-center gap-1 text-xs font-semibold text-[#6d28d9] hover:text-[#5b21b6] cursor-pointer"
                            >
                              <Play className="w-3.5 h-3.5" />
                              Present
                            </button>
                            <div className="flex items-center gap-0.5">
                              <button
                                type="button"
                                title="Rename"
                                onClick={() => {
                                  setRenamingId(deck.id);
                                  setRenameDraft(deck.title);
                                }}
                                className="p-1.5 rounded hover:bg-[#f4f1f8] text-[#6f667d] hover:text-[#1c1921] cursor-pointer"
                              >
                                <Edit3 className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Duplicate"
                                onClick={() => handleDuplicate(deck)}
                                className="p-1.5 rounded hover:bg-[#f4f1f8] text-[#6f667d] hover:text-[#1c1921] cursor-pointer"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                              <button
                                type="button"
                                title="Delete"
                                onClick={() => setConfirmDeleteId(deck.id)}
                                className="p-1.5 rounded hover:bg-[#fef2f2] text-[#6f667d] hover:text-[#991b1b] cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Quick Template Start Row */}
              <div className="pt-6 border-t border-[#e4dee9]">
                <div className="flex items-center justify-between mb-4">
                  <h2 className="font-display text-xl font-bold text-[#1c1921]">
                    Start from a template
                  </h2>
                  <button
                    type="button"
                    onClick={() => onSectionChange('templates')}
                    className="text-xs font-semibold text-[#6d28d9] hover:text-[#5b21b6] cursor-pointer"
                  >
                    Browse all {BUILT_IN_TEMPLATES.length} templates
                  </button>
                </div>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {BUILT_IN_TEMPLATES.slice(0, 4).map((tpl) => (
                    <button
                      key={tpl.id}
                      type="button"
                      onClick={() => onOpenCreate(tpl)}
                      className="bg-white border border-[#e4dee9] hover:border-[#6d28d9] rounded-xl overflow-hidden text-left transition-colors cursor-pointer"
                    >
                      <div className="aspect-[16/9] bg-[#f4f1f8] border-b border-[#e4dee9] overflow-hidden relative">
                        <ScaledSlideFrame
                          slide={tpl.slides[0]}
                          dimensions={tpl.dimensions}
                        />
                      </div>
                      <div className="p-3">
                        <div className="text-[11px] font-medium text-[#6d28d9]">{tpl.category}</div>
                        <div className="text-xs font-semibold text-[#1c1921] truncate mt-0.5">
                          {tpl.title}
                        </div>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {section === 'templates' && (
            <TemplatesView
              customThemes={customThemes}
              onUseTemplate={(tpl) => onOpenCreate(tpl)}
              onThemesChanged={onRefreshThemes}
            />
          )}

          {section === 'assets' && (
            <AssetLibraryView assets={assets} onRefresh={onRefreshAssets} />
          )}

          {section === 'settings' && (
            <SettingsView
              user={user}
              preferences={preferences}
              customThemes={customThemes}
              onUserUpdated={onUserUpdated}
              onPreferencesUpdated={onPreferencesUpdated}
              onWorkspaceRestored={onRefreshAll}
            />
          )}
        </main>
      </div>
    </div>
  );
};

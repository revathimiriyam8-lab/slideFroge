import React, { useCallback, useEffect, useState } from 'react';
import { Loader2 } from 'lucide-react';
import { AuthModal } from './components/AuthModal.tsx';
import { CreatePresentationModal } from './components/CreatePresentationModal.tsx';
import { DashboardView, type WorkspaceSection } from './components/DashboardView.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { PresentationPreview } from './components/PresentationPreview.tsx';
import { SlideEditor } from './components/SlideEditor.tsx';
import { api, setMemoryAuthToken, type EnrichedAsset } from './lib/api.ts';
import type {
  Presentation,
  PresentationTemplate,
  PublicUser,
  ThemeDefinition,
  UserPreferences,
} from './types/slideforge.ts';

const FALLBACK_PREFS: UserPreferences = {
  userId: '',
  defaultDimensionPreset: 'widescreen',
  defaultCustomWidth: 1280,
  defaultCustomHeight: 720,
  defaultThemeId: 'obsidian-violet',
  snapToGrid: true,
  gridSize: 10,
  showSmartGuides: true,
  autoSaveSeconds: 3,
  defaultZoom: 0.75,
};

export default function App() {
  const [booting, setBooting] = useState(true);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [authModalMode, setAuthModalMode] = useState<'login' | 'register' | null>(null);

  const [section, setSection] = useState<WorkspaceSection>('projects');
  const [presentations, setPresentations] = useState<Presentation[]>([]);
  const [customThemes, setCustomThemes] = useState<ThemeDefinition[]>([]);
  const [assets, setAssets] = useState<EnrichedAsset[]>([]);
  const [preferences, setPreferences] = useState<UserPreferences>(FALLBACK_PREFS);

  const [activeDeck, setActiveDeck] = useState<Presentation | null>(null);
  const [previewDeck, setPreviewDeck] = useState<Presentation | null>(null);
  const [createModalTemplate, setCreateModalTemplate] = useState<PresentationTemplate | null | undefined>(undefined);

  const loadWorkspaceData = useCallback(async () => {
    const [decksRes, themesRes, assetsRes, prefsRes] = await Promise.all([
      api.presentations.list(),
      api.themes.list(),
      api.assets.list(),
      api.preferences.get(),
    ]);
    setPresentations(decksRes.presentations);
    setCustomThemes(themesRes.themes);
    setAssets(assetsRes.assets);
    setPreferences(prefsRes.preferences);
  }, []);

  useEffect(() => {
    let mounted = true;
    (async () => {
      try {
        const { user: currentUser } = await api.auth.me();
        if (!mounted) return;
        setUser(currentUser);
        await loadWorkspaceData();
      } catch {
        if (mounted) setUser(null);
      } finally {
        if (mounted) setBooting(false);
      }
    })();
    return () => {
      mounted = false;
    };
  }, [loadWorkspaceData]);

  const handleAuthSuccess = async (authedUser: PublicUser) => {
    setAuthModalMode(null);
    setUser(authedUser);
    setSection('projects');
    await loadWorkspaceData();
  };

  const handleLogout = async () => {
    try {
      await api.auth.logout();
    } catch {
      // Clear local state regardless
    }
    setMemoryAuthToken(null);
    setUser(null);
    setActiveDeck(null);
    setPreviewDeck(null);
    setPresentations([]);
    setCustomThemes([]);
    setAssets([]);
    setPreferences(FALLBACK_PREFS);
  };

  const handleCreateDeck = async (payload: Parameters<typeof api.presentations.create>[0]) => {
    const res = await api.presentations.create(payload);
    setCreateModalTemplate(undefined);
    await loadWorkspaceData();
    setActiveDeck(res.presentation);
  };

  const handleRefreshAssets = useCallback(async () => {
    const res = await api.assets.list();
    setAssets(res.assets);
  }, []);

  const handleRefreshThemes = useCallback(async () => {
    const res = await api.themes.list();
    setCustomThemes(res.themes);
  }, []);

  if (booting) {
    return (
      <div className="min-h-screen bg-[#faf9f7] flex items-center justify-center text-[#4a4354] gap-2.5 text-sm">
        <Loader2 className="w-4 h-4 animate-spin text-[#6d28d9]" />
        Loading SlideForge...
      </div>
    );
  }

  if (!user) {
    return (
      <>
        <LandingPage onOpenAuth={(mode) => setAuthModalMode(mode)} />
        {authModalMode && (
          <AuthModal
            mode={authModalMode}
            onModeChange={(next) => setAuthModalMode(next)}
            onClose={() => setAuthModalMode(null)}
            onSuccess={handleAuthSuccess}
          />
        )}
      </>
    );
  }

  if (activeDeck) {
    return (
      <SlideEditor
        initialPresentation={activeDeck}
        customThemes={customThemes}
        preferences={preferences}
        assets={assets}
        onRefreshAssets={handleRefreshAssets}
        onThemesChanged={handleRefreshThemes}
        onSaved={(updated) => {
          setPresentations((prev) => prev.map((p) => (p.id === updated.id ? updated : p)));
        }}
        onBack={() => {
          setActiveDeck(null);
          loadWorkspaceData().catch(() => {});
        }}
      />
    );
  }

  return (
    <>
      <DashboardView
        user={user}
        section={section}
        onSectionChange={setSection}
        presentations={presentations}
        customThemes={customThemes}
        assets={assets}
        preferences={preferences}
        onOpenCreate={(tpl) => setCreateModalTemplate(tpl ?? null)}
        onOpenEditor={(deck) => setActiveDeck(deck)}
        onPreviewDeck={(deck) => setPreviewDeck(deck)}
        onRefreshAll={loadWorkspaceData}
        onRefreshAssets={handleRefreshAssets}
        onRefreshThemes={handleRefreshThemes}
        onUserUpdated={setUser}
        onPreferencesUpdated={setPreferences}
        onLogout={handleLogout}
      />

      {createModalTemplate !== undefined && (
        <CreatePresentationModal
          customThemes={customThemes}
          preferences={preferences}
          initialTemplate={createModalTemplate}
          onClose={() => setCreateModalTemplate(undefined)}
          onCreate={handleCreateDeck}
        />
      )}

      {previewDeck && (
        <PresentationPreview
          presentation={previewDeck}
          initialSlideIndex={0}
          onExit={() => setPreviewDeck(null)}
        />
      )}
    </>
  );
}

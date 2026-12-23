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

import React, { useRef, useState } from 'react';
import { Download, Loader2, Upload } from 'lucide-react';
import { BUILT_IN_THEMES } from '../data/themes.ts';
import { api, ApiError } from '../lib/api.ts';
import type { PublicUser, ThemeDefinition, UserPreferences, WorkspaceBackup } from '../types/slideforge.ts';

interface SettingsViewProps {
  user: PublicUser;
  preferences: UserPreferences;
  customThemes: ThemeDefinition[];
  onUserUpdated: (user: PublicUser) => void;
  onPreferencesUpdated: (prefs: UserPreferences) => void;
  onWorkspaceRestored: () => Promise<void>;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  user,
  preferences,
  customThemes,
  onUserUpdated,
  onPreferencesUpdated,
  onWorkspaceRestored,
}) => {
  const [name, setName] = useState(user.name);
  const [roleTitle, setRoleTitle] = useState(user.roleTitle || '');
  const [bio, setBio] = useState(user.bio || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileMessage, setProfileMessage] = useState<string | null>(null);

  const [prefs, setPrefs] = useState<Omit<UserPreferences, 'userId'>>({
    defaultDimensionPreset: preferences.defaultDimensionPreset,
    defaultCustomWidth: preferences.defaultCustomWidth,
    defaultCustomHeight: preferences.defaultCustomHeight,
    defaultThemeId: preferences.defaultThemeId,
    snapToGrid: preferences.snapToGrid,
    gridSize: preferences.gridSize,
    showSmartGuides: preferences.showSmartGuides,
    autoSaveSeconds: preferences.autoSaveSeconds,
    defaultZoom: preferences.defaultZoom,
  });
  const [prefsSaving, setPrefsSaving] = useState(false);
  const [prefsMessage, setPrefsMessage] = useState<string | null>(null);

  const [backupMessage, setBackupMessage] = useState<string | null>(null);
  const [backupError, setBackupError] = useState<string | null>(null);
  const restoreInputRef = useRef<HTMLInputElement>(null);

  const allThemes = [...BUILT_IN_THEMES, ...customThemes];

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setProfileSaving(true);
    setProfileMessage(null);
    try {
      const res = await api.auth.updateProfile({ name, roleTitle, bio });
      onUserUpdated(res.user);
      setProfileMessage('Profile saved.');
    } catch (err) {
      setProfileMessage(err instanceof ApiError ? err.message : 'Failed to save profile.');
    } finally {
      setProfileSaving(false);
    }
  };

  const handleSavePrefs = async (e: React.FormEvent) => {
    e.preventDefault();
    setPrefsSaving(true);
    setPrefsMessage(null);
    try {
      const res = await api.preferences.update(prefs);
      onPreferencesUpdated(res.preferences);
      setPrefsMessage('Editor preferences saved.');
    } catch (err) {
      setPrefsMessage(err instanceof ApiError ? err.message : 'Failed to save preferences.');
    } finally {
      setPrefsSaving(false);
    }
  };

  const handleExportBackup = async () => {
    setBackupError(null);
    setBackupMessage(null);
    try {
      await api.backup.exportAll();
      setBackupMessage('Workspace backup JSON downloaded.');
    } catch (err) {
      setBackupError(err instanceof Error ? err.message : 'Backup export failed.');
    }
  };

  const handleRestoreFile = async (file: File | undefined) => {
    if (!file) return;
    setBackupError(null);
    setBackupMessage(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as WorkspaceBackup;
      const res = await api.backup.restore(parsed);
      await onWorkspaceRestored();
      setBackupMessage(`Restored ${res.restoredDecks} presentation${res.restoredDecks === 1 ? '' : 's'} and ${res.restoredThemes} custom theme${res.restoredThemes === 1 ? '' : 's'}.`);
    } catch (err) {
      setBackupError(err instanceof ApiError ? err.message : 'Invalid backup JSON file.');
    } finally {
      if (restoreInputRef.current) restoreInputRef.current.value = '';
    }
  };

  return (
    <div className="max-w-3xl space-y-8">
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-[#1c1921]">
          Settings
        </h1>
        <p className="mt-1 text-sm text-[#6f667d]">
          Manage your profile, default slide dimensions, editor preferences, and local JSON backups.
        </p>
      </div>

      {/* User Profile */}
      <form
        onSubmit={handleSaveProfile}
        className="bg-white border border-[#e4dee9] rounded-xl p-6 space-y-4"
      >
        <h2 className="font-display text-lg font-bold text-[#1c1921]">User profile</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-1">Display name</label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-1">Email</label>
            <input
              type="email"
              disabled
              value={user.email}
              className="w-full px-3.5 py-2 text-sm bg-[#f4f1f8] border border-[#e4dee9] rounded-lg text-[#6f667d]"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-1">Role / title</label>
            <input
              type="text"
              value={roleTitle}
              onChange={(e) => setRoleTitle(e.target.value)}
              className="w-full px-3.5 py-2 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-1">Bio</label>
            <input
              type="text"
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Optional short bio"
              className="w-full px-3.5 py-2 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={profileSaving}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] rounded-lg cursor-pointer"
          >
            {profileSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save profile
          </button>
          {profileMessage && <span className="text-xs text-[#4c1d95] font-medium">{profileMessage}</span>}
        </div>
      </form>

      {/* Editor Preferences */}
      <form
        onSubmit={handleSavePrefs}
        className="bg-white border border-[#e4dee9] rounded-xl p-6 space-y-5"
      >
        <h2 className="font-display text-lg font-bold text-[#1c1921]">Editor &amp; defaults</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-1">Default slide dimensions</label>
            <select
              value={prefs.defaultDimensionPreset}
              onChange={(e) =>
                setPrefs((p) => ({
                  ...p,
                  defaultDimensionPreset: e.target.value as UserPreferences['defaultDimensionPreset'],
                }))
              }
              className="w-full px-3 py-2 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg"
            >
              <option value="widescreen">Widescreen 16:9 (1280 × 720)</option>
              <option value="standard">Standard 4:3 (960 × 720)</option>
              <option value="custom">Custom size</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-1">Default starter theme</label>
            <select
              value={prefs.defaultThemeId}
              onChange={(e) => setPrefs((p) => ({ ...p, defaultThemeId: e.target.value }))}
              className="w-full px-3 py-2 text-sm bg-[#faf9f7] border border-[#e4dee9] rounded-lg"
            >
              {allThemes.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-1">Auto-save delay (seconds)</label>
            <input
              type="number"
              min={1}
              max={60}
              value={prefs.autoSaveSeconds}
              onChange={(e) => setPrefs((p) => ({ ...p, autoSaveSeconds: Number(e.target.value) || 3 }))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#faf9f7] border border-[#e4dee9] rounded-lg"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-[#4a4354] mb-1">Snap grid size (px)</label>
            <input
              type="number"
              min={4}
              max={64}
              value={prefs.gridSize}
              onChange={(e) => setPrefs((p) => ({ ...p, gridSize: Number(e.target.value) || 10 }))}
              className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-[#faf9f7] border border-[#e4dee9] rounded-lg"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-1">
          <label className="inline-flex items-center gap-2 text-sm text-[#1c1921] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.snapToGrid}
              onChange={(e) => setPrefs((p) => ({ ...p, snapToGrid: e.target.checked }))}
              className="accent-[#6d28d9] w-4 h-4"
            />
            Snap objects to grid while dragging
          </label>
          <label className="inline-flex items-center gap-2 text-sm text-[#1c1921] cursor-pointer">
            <input
              type="checkbox"
              checked={prefs.showSmartGuides}
              onChange={(e) => setPrefs((p) => ({ ...p, showSmartGuides: e.target.checked }))}
              className="accent-[#6d28d9] w-4 h-4"
            />
            Show center alignment guides
          </label>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="submit"
            disabled={prefsSaving}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-[#6d28d9] hover:bg-[#5b21b6] rounded-lg cursor-pointer"
          >
            {prefsSaving && <Loader2 className="w-4 h-4 animate-spin" />}
            Save preferences
          </button>
          {prefsMessage && <span className="text-xs text-[#4c1d95] font-medium">{prefsMessage}</span>}
        </div>
      </form>

      {/* Local Data Backup & Restore */}
      <div className="bg-white border border-[#e4dee9] rounded-xl p-6 space-y-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#1c1921]">Local data backup &amp; restore</h2>
          <p className="mt-1 text-sm text-[#6f667d]">
            Export all your presentations, custom themes, and editor preferences into one portable JSON archive.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={handleExportBackup}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#1c1921] bg-[#f4f1f8] hover:bg-[#ede9fe] rounded-lg cursor-pointer"
          >
            <Download className="w-4 h-4" />
            Download backup JSON
          </button>
          <button
            type="button"
            onClick={() => restoreInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-[#1c1921] border border-[#e4dee9] hover:bg-[#faf9f7] rounded-lg cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            Restore from backup
          </button>
          <input
            ref={restoreInputRef}
            type="file"
            accept="application/json,.json"
            className="hidden"
            onChange={(e) => handleRestoreFile(e.target.files?.[0])}
          />
        </div>
        {backupMessage && (
          <div className="px-3.5 py-2.5 text-xs font-medium text-[#4c1d95] bg-[#ede9fe] rounded-lg">
            {backupMessage}
          </div>
        )}
        {backupError && (
          <div className="px-3.5 py-2.5 text-xs font-medium text-[#991b1b] bg-[#fef2f2] border border-[#fecaca] rounded-lg">
            {backupError}
          </div>
        )}
      </div>
    </div>
  );
};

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


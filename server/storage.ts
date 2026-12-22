import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type {
  AssetRecord,
  Presentation,
  ThemeDefinition,
  UserPreferences,
} from '../src/types/slideforge.ts';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  roleTitle: string;
  bio: string;
  createdAt: string;
}

export const DATA_DIR = path.resolve(process.cwd(), 'data');
export const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
export const STATIC_IMAGES_DIR = path.resolve(process.cwd(), 'src', 'assets', 'images');

export const FILES = {
  users: path.join(DATA_DIR, 'users.json'),
  presentations: path.join(DATA_DIR, 'presentations.json'),
  themes: path.join(DATA_DIR, 'themes.json'),
  assets: path.join(DATA_DIR, 'assets.json'),
  preferences: path.join(DATA_DIR, 'preferences.json'),
};

export function ensureDirectories(): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(UPLOADS_DIR)) {
    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
  }
  for (const file of Object.values(FILES)) {
    if (!fs.existsSync(file)) {
      fs.writeFileSync(file, '[]', 'utf8');
    }
  }
}

export function readJsonArray<T>(filePath: string): T[] {
  ensureDirectories();
  try {
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

export function writeJsonAtomic<T>(filePath: string, data: T[]): void {
  ensureDirectories();
  const dir = path.dirname(filePath);
  const tmpFile = path.join(dir, `.${path.basename(filePath)}.${crypto.randomBytes(6).toString('hex')}.tmp`);
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  fs.renameSync(tmpFile, filePath);
}

export function generateId(prefix = 'sf'): string {
  return `${prefix}_${crypto.randomBytes(8).toString('hex')}`;
}

export function resolveSafeChildPath(baseDir: string, ...segments: string[]): string | null {
  const resolvedBase = path.resolve(baseDir);
  const resolvedTarget = path.resolve(resolvedBase, ...segments);
  if (resolvedTarget === resolvedBase || !resolvedTarget.startsWith(resolvedBase + path.sep)) {
    return null;
  }
  return resolvedTarget;
}

export function getUsers(): StoredUser[] {
  return readJsonArray<StoredUser>(FILES.users);
}

export function saveUsers(users: StoredUser[]): void {
  writeJsonAtomic(FILES.users, users);
}

export function getPresentations(): Presentation[] {
  return readJsonArray<Presentation>(FILES.presentations);
}

export function savePresentations(presentations: Presentation[]): void {
  writeJsonAtomic(FILES.presentations, presentations);
}

export function getCustomThemes(): ThemeDefinition[] {
  return readJsonArray<ThemeDefinition>(FILES.themes);
}

export function saveCustomThemes(themes: ThemeDefinition[]): void {
  writeJsonAtomic(FILES.themes, themes);
}

export function getAssets(): AssetRecord[] {
  return readJsonArray<AssetRecord>(FILES.assets);
}

export function saveAssets(assets: AssetRecord[]): void {
  writeJsonAtomic(FILES.assets, assets);
}

export function getPreferencesList(): UserPreferences[] {
  return readJsonArray<UserPreferences>(FILES.preferences);
}

export function savePreferencesList(prefs: UserPreferences[]): void {
  writeJsonAtomic(FILES.preferences, prefs);
}

export function getDefaultPreferences(userId: string): UserPreferences {
  return {
    userId,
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
}

export function getUserPreferences(userId: string): UserPreferences {
  const list = getPreferencesList();
  const found = list.find((p) => p.userId === userId);
  return found ?? getDefaultPreferences(userId);
}

export function upsertUserPreferences(prefs: UserPreferences): UserPreferences {
  const list = getPreferencesList();
  const idx = list.findIndex((p) => p.userId === prefs.userId);
  if (idx >= 0) {
    list[idx] = prefs;
  } else {
    list.push(prefs);
  }
  savePreferencesList(list);
  return prefs;
}

export function validateImageMagicBytes(buffer: Buffer, mimeType: string): boolean {
  if (buffer.length < 12) return false;
  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (mimeType === 'image/png') {
    return (
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47
    );
  }
  // JPEG: FF D8 FF
  if (mimeType === 'image/jpeg' || mimeType === 'image/jpg') {
    return buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  }
  // GIF: GIF87a or GIF89a
  if (mimeType === 'image/gif') {
    const header = buffer.subarray(0, 6).toString('ascii');
    return header === 'GIF87a' || header === 'GIF89a';
  }
  // WEBP: RIFF....WEBP
  if (mimeType === 'image/webp') {
    return (
      buffer.subarray(0, 4).toString('ascii') === 'RIFF' &&
      buffer.subarray(8, 12).toString('ascii') === 'WEBP'
    );
  }
  return false;
}

export function sanitizeImageUrl(url: string | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/api/assets/') || trimmed.startsWith('/src/assets/images/')) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
      return trimmed;
    }
    return '';
  } catch {
    return '';
  }
}

export function collectAssetIdsFromPresentations(presentations: Presentation[]): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const deck of presentations) {
    for (const slide of deck.slides || []) {
      const bgUrl = slide.background?.imageUrl;
      if (bgUrl && bgUrl.startsWith('/api/assets/')) {
        const match = bgUrl.match(/^\/api\/assets\/([^/?#]+)\/file/);
        if (match) {
          counts[match[1]] = (counts[match[1]] || 0) + 1;
        }
      }
      for (const el of slide.elements || []) {
        if (el.type === 'image') {
          if (el.assetId) {
            counts[el.assetId] = (counts[el.assetId] || 0) + 1;
          } else if (el.src && el.src.startsWith('/api/assets/')) {
            const match = el.src.match(/^\/api\/assets\/([^/?#]+)\/file/);
            if (match) {
              counts[match[1]] = (counts[match[1]] || 0) + 1;
            }
          }
        }
      }
    }
  }
  return counts;
}

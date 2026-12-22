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


import express from 'express';
import fs from 'fs';
import multer from 'multer';
import path from 'path';
import { z } from 'zod';
import type {
  AssetRecord,
  Presentation,
  ThemeDefinition,
  UserPreferences,
} from '../src/types/slideforge.ts';
import {
  clearSessionCookie,
  createSessionToken,
  hashPassword,
  requireAuth,
  setSessionCookie,
  toPublicUser,
  verifyCsrfOnMutation,
  verifyPassword,
  type AuthedRequest,
} from './auth.ts';
import { generatePresentationPdf } from './pdfExporter.ts';
import {
  UPLOADS_DIR,
  collectAssetIdsFromPresentations,
  generateId,
  getAssets,
  getCustomThemes,
  getPresentations,
  getUserPreferences,
  getUsers,
  resolveSafeChildPath,
  sanitizeImageUrl,
  saveAssets,
  saveCustomThemes,
  savePresentations,
  saveUsers,
  upsertUserPreferences,
  validateImageMagicBytes,
} from './storage.ts';

const ALLOWED_MIME_EXT: Record<string, string> = {
  'image/png': '.png',
  'image/jpeg': '.jpg',
  'image/jpg': '.jpg',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_UPLOAD_BYTES, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (ALLOWED_MIME_EXT[file.mimetype]) {
      cb(null, true);
    } else {
      cb(new Error('Only PNG, JPG, WEBP, and GIF images are allowed.'));
    }
  },
});

const registerSchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters.').max(80),
  email: z.string().trim().email('Enter a valid email address.').max(140),
  password: z.string().min(6, 'Password must be at least 6 characters.').max(128),
});

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address.'),
  password: z.string().min(1, 'Password is required.'),
});

const profileSchema = z.object({
  name: z.string().trim().min(2).max(80),
  roleTitle: z.string().trim().max(80).default(''),
  bio: z.string().trim().max(300).default(''),
});

const preferencesSchema = z.object({
  defaultDimensionPreset: z.enum(['widescreen', 'standard', 'custom']),
  defaultCustomWidth: z.number().int().min(480).max(2400),
  defaultCustomHeight: z.number().int().min(320).max(1800),
  defaultThemeId: z.string().min(1).max(80),
  snapToGrid: z.boolean(),
  gridSize: z.number().int().min(4).max(64),
  showSmartGuides: z.boolean(),
  autoSaveSeconds: z.number().int().min(1).max(60),
  defaultZoom: z.number().min(0.35).max(1.5),
});

const dimensionsSchema = z.object({
  width: z.number().min(480).max(2400),
  height: z.number().min(320).max(1800),
  preset: z.enum(['widescreen', 'standard', 'custom']),
});

const slideBackgroundSchema = z.object({
  type: z.enum(['solid', 'gradient', 'image']),
  color: z.string().max(40),
  gradientType: z.enum(['linear', 'radial']).optional(),

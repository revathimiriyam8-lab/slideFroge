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
  gradientStart: z.string().max(40).optional(),
  gradientEnd: z.string().max(40).optional(),
  gradientAngle: z.number().min(0).max(360).optional(),
  imageUrl: z.string().max(500).optional(),
  imageOpacity: z.number().min(0).max(1).optional(),
});

const slideSchema = z.object({
  id: z.string().min(1).max(80),
  title: z.string().max(140),
  background: slideBackgroundSchema,
  elements: z.array(z.record(z.string(), z.unknown())).max(150),
  notes: z.string().max(8000).default(''),
});

const presentationCreateSchema = z.object({
  title: z.string().trim().min(1, 'Title is required.').max(140),
  description: z.string().max(400).default(''),
  category: z.string().max(60).default('Business'),
  themeId: z.string().max(80).default('obsidian-violet'),
  themeSnapshot: z.record(z.string(), z.unknown()).optional(),
  dimensions: dimensionsSchema.default({ width: 1280, height: 720, preset: 'widescreen' }),
  slides: z.array(slideSchema).min(1).max(100),
});

const presentationUpdateSchema = z.object({
  title: z.string().trim().min(1).max(140).optional(),
  description: z.string().max(400).optional(),
  category: z.string().max(60).optional(),
  themeId: z.string().max(80).optional(),
  themeSnapshot: z.record(z.string(), z.unknown()).optional(),
  dimensions: dimensionsSchema.optional(),
  slides: z.array(slideSchema).min(1).max(100).optional(),
});

const customThemeSchema = z.object({
  name: z.string().trim().min(2).max(60),
  description: z.string().max(180).default('Custom studio theme'),
  palette: z.object({
    background: z.string().max(30),
    surface: z.string().max(30),
    accent: z.string().max(30),
    accentSoft: z.string().max(30),
    text: z.string().max(30),
    muted: z.string().max(30),
    border: z.string().max(30),
    chartColors: z.array(z.string().max(30)).min(1).max(8),
  }),
  fonts: z.object({
    heading: z.string().max(80),
    body: z.string().max(80),
  }),
  slideBg: slideBackgroundSchema,
});

function sanitizeSlides(slides: z.infer<typeof slideSchema>[]): Presentation['slides'] {
  return slides.map((s) => {
    const cleanBg = {
      ...s.background,
      imageUrl: s.background.imageUrl ? sanitizeImageUrl(s.background.imageUrl) : undefined,
    };
    const cleanElements = s.elements.map((el) => {
      const copy = { ...el } as Record<string, unknown>;
      if (copy.type === 'image' && typeof copy.src === 'string') {
        copy.src = sanitizeImageUrl(copy.src);
      }
      return copy;
    });
    return {
      id: s.id || generateId('sld'),
      title: s.title || 'Untitled Slide',
      background: cleanBg,
      elements: cleanElements as unknown as Presentation['slides'][number]['elements'],
      notes: s.notes || '',
    };
  });
}

function createStarterDeckForUser(ownerId: string): Presentation {
  const now = new Date().toISOString();
  return {
    id: generateId('deck'),
    ownerId,
    title: 'Q1 Product Strategy Review',
    description: 'Editable sample presentation created with your SlideForge workspace.',
    category: 'Business',
    themeId: 'obsidian-violet',
    dimensions: { width: 1280, height: 720, preset: 'widescreen' },
    createdAt: now,
    updatedAt: now,
    slides: [
      {
        id: generateId('sld'),
        title: 'Title Slide',
        background: {
          type: 'gradient',
          color: '#1c1921',
          gradientType: 'linear',
          gradientStart: '#1c1921',
          gradientEnd: '#3b1d5e',
          gradientAngle: 135,
        },
        notes: 'Welcome everyone. Use this starter deck to test editing, resizing, charts, tables, and exports.',
        elements: [
          {
            id: generateId('el'),
            type: 'shape',
            shape: 'circle',
            x: 920,
            y: -80,
            width: 440,
            height: 440,
            rotation: 0,
            opacity: 0.16,
            fill: '#a78bfa',
            stroke: 'transparent',
            strokeWidth: 0,
            borderRadius: 999,
          },
          {
            id: generateId('el'),
            type: 'text',
            x: 92,
            y: 168,
            width: 520,
            height: 36,
            rotation: 0,
            opacity: 1,
            content: 'SlideForge Studio · Quarterly Briefing',
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 18,
            fontWeight: 500,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'middle',
            lineHeight: 1.3,
            letterSpacing: 0.4,
            color: '#c4b5fd',
          },
          {
            id: generateId('el'),
            type: 'text',
            x: 92,
            y: 224,
            width: 820,
            height: 170,
            rotation: 0,
            opacity: 1,
            content: 'Q1 Product Strategy\n& Roadmap Review',
            fontFamily: 'Bricolage Grotesque',
            fontSize: 64,
            fontWeight: 700,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'top',
            lineHeight: 1.08,
            letterSpacing: -1,
            color: '#faf9f7',
          },
          {
            id: generateId('el'),
            type: 'line',
            x: 92,
            y: 430,
            width: 140,
            height: 12,
            rotation: 0,
            opacity: 1,
            stroke: '#a78bfa',
            strokeWidth: 4,
            dashStyle: 'solid',
            arrowStart: false,
            arrowEnd: false,
            direction: 'horizontal',
          },
          {
            id: generateId('el'),
            type: 'text',
            x: 92,
            y: 468,
            width: 680,
            height: 70,
            rotation: 0,
            opacity: 0.9,
            content: 'Aligning design craft, delivery milestones, and customer adoption across three core initiatives.',
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 22,
            fontWeight: 400,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'top',
            lineHeight: 1.45,
            letterSpacing: 0,
            color: '#e4dee9',
          },
        ],
      },
      {
        id: generateId('sld'),
        title: 'Revenue Growth',
        background: { type: 'solid', color: '#faf9f7' },
        notes: 'Highlight the strong acceleration in Q3 and Q4 after the self-serve workflow launch.',
        elements: [
          {
            id: generateId('el'),
            type: 'text',
            x: 84,
            y: 62,
            width: 720,
            height: 60,
            rotation: 0,
            opacity: 1,
            content: 'Adoption Momentum by Quarter',
            fontFamily: 'Bricolage Grotesque',
            fontSize: 40,
            fontWeight: 700,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'middle',
            lineHeight: 1.15,
            letterSpacing: -0.5,
            color: '#1c1921',
          },
          {
            id: generateId('el'),
            type: 'text',
            x: 84,
            y: 124,
            width: 760,
            height: 36,
            rotation: 0,
            opacity: 1,
            content: 'Click the chart to edit series labels, colors, and values in the right inspector.',
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 18,
            fontWeight: 400,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'middle',
            lineHeight: 1.4,
            letterSpacing: 0,
            color: '#6f667d',
          },
          {
            id: generateId('el'),
            type: 'chart',
            x: 84,
            y: 186,
            width: 720,
            height: 440,
            rotation: 0,
            opacity: 1,
            title: 'Active Workspaces (Hundreds)',
            chartType: 'bar',
            labels: ['Q1', 'Q2', 'Q3', 'Q4'],
            series: [
              { name: 'Teams', color: '#6d28d9', values: [42, 68, 94, 128] },
              { name: 'Studios', color: '#c4b5fd', values: [28, 39, 58, 86] },
            ],
            backgroundColor: '#ffffff',
            textColor: '#1c1921',
            showGrid: true,
            showLegend: true,
            showValues: true,
            borderRadius: 14,
          },
          {
            id: generateId('el'),
            type: 'shape',
            shape: 'roundedRect',
            x: 840,
            y: 186,
            width: 356,
            height: 204,
            rotation: 0,
            opacity: 1,
            fill: '#f4f1f8',
            stroke: '#e4dee9',
            strokeWidth: 1,
            borderRadius: 14,
            shadow: false,
          },
          {
            id: generateId('el'),
            type: 'text',
            x: 872,
            y: 214,
            width: 280,
            height: 68,
            rotation: 0,
            opacity: 1,
            content: '+204%',
            fontFamily: 'Bricolage Grotesque',
            fontSize: 52,
            fontWeight: 700,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'middle',
            lineHeight: 1,
            letterSpacing: -1,
            color: '#6d28d9',
          },
          {
            id: generateId('el'),
            type: 'text',
            x: 872,
            y: 292,
            width: 290,
            height: 70,
            rotation: 0,
            opacity: 1,
            content: 'Year-over-year growth in collaborative decks published across active workspaces.',
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 16,
            fontWeight: 400,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'top',
            lineHeight: 1.45,
            letterSpacing: 0,
            color: '#4a4354',
          },
          {
            id: generateId('el'),
            type: 'shape',
            shape: 'roundedRect',
            x: 840,
            y: 416,
            width: 356,
            height: 210,
            rotation: 0,
            opacity: 1,
            fill: '#1c1921',
            stroke: 'transparent',
            strokeWidth: 0,
            borderRadius: 14,
            shadow: false,
          },
          {
            id: generateId('el'),
            type: 'text',
            x: 872,
            y: 446,
            width: 280,
            height: 68,
            rotation: 0,
            opacity: 1,
            content: '94.2%',
            fontFamily: 'Bricolage Grotesque',
            fontSize: 52,
            fontWeight: 700,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'middle',
            lineHeight: 1,
            letterSpacing: -1,
            color: '#faf9f7',
          },
          {
            id: generateId('el'),
            type: 'text',
            x: 872,
            y: 524,
            width: 290,
            height: 70,
            rotation: 0,
            opacity: 0.85,
            content: 'Retention across teams exporting PDF and JSON project backups monthly.',
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 16,
            fontWeight: 400,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'top',
            lineHeight: 1.45,
            letterSpacing: 0,
            color: '#e4dee9',
          },
        ],
      },
      {
        id: generateId('sld'),
        title: 'Delivery Plan',
        background: { type: 'solid', color: '#ffffff' },
        notes: 'Walk through the three milestones and confirm owners before Q2 kickoff.',
        elements: [
          {
            id: generateId('el'),
            type: 'text',
            x: 84,
            y: 62,
            width: 720,
            height: 58,
            rotation: 0,
            opacity: 1,
            content: 'Upcoming Milestones & Owners',
            fontFamily: 'Bricolage Grotesque',
            fontSize: 40,
            fontWeight: 700,
            fontStyle: 'normal',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'middle',
            lineHeight: 1.15,
            letterSpacing: -0.5,
            color: '#1c1921',
          },
          {
            id: generateId('el'),
            type: 'table',
            x: 84,
            y: 162,
            width: 1112,
            height: 360,
            rotation: 0,
            opacity: 1,
            headerRow: true,
            headerBg: '#25212c',
            headerColor: '#faf9f7',
            cellBg: '#ffffff',
            altRowBg: '#f4f1f8',
            cellColor: '#1c1921',
            borderColor: '#e4dee9',
            fontSize: 16,
            rows: [
              ['Workstream', 'Lead', 'Target Date', 'Key Deliverable'],
              ['Design Token Refresh', 'Hannah Brooks', 'Jan 24', 'Updated violet & warm white library'],
              ['Vector Chart Engine', 'David Park', 'Feb 14', 'Inline editable bar, line, and pie charts'],
              ['Export Suite', 'Priya Nair', 'Mar 08', 'High-DPI PNG, PDF, and JSON archives'],
              ['Template Showcase', 'Marco Silva', 'Mar 28', 'Eight domain-specific starter decks'],
            ],
          },
          {
            id: generateId('el'),
            type: 'text',
            x: 84,
            y: 562,
            width: 1112,
            height: 44,
            rotation: 0,
            opacity: 1,
            content: 'Tip: Double-click any text box or select the table to add rows, columns, and edit cell values directly.',
            fontFamily: 'Plus Jakarta Sans',
            fontSize: 16,
            fontWeight: 500,
            fontStyle: 'italic',
            textDecoration: 'none',
            textAlign: 'left',
            verticalAlign: 'middle',
            lineHeight: 1.4,
            letterSpacing: 0,
            color: '#6d28d9',
          },
        ],
      },
    ],
  };
}

export function createApiRouter(): express.Router {
  const router = express.Router();

  // CSRF check for cookie-authenticated mutating requests
  router.use(verifyCsrfOnMutation);

  // ---------------- AUTH ROUTES ----------------
  router.post('/auth/register', (req, res) => {
    const parsed = registerSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid registration data.' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const users = getUsers();
    if (users.some((u) => u.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'An account with this email already exists.' });
      return;
    }

    const newUser = {
      id: generateId('usr'),
      name: parsed.data.name,
      email,
      passwordHash: hashPassword(parsed.data.password),
      roleTitle: 'Presentation Designer',
      bio: '',
      createdAt: new Date().toISOString(),
    };
    users.push(newUser);
    saveUsers(users);

    // Seed one rich starter deck owned by this new user
    const decks = getPresentations();
    decks.push(createStarterDeckForUser(newUser.id));
    savePresentations(decks);

    const token = createSessionToken(newUser.id);
    setSessionCookie(req, res, token);
    res.status(201).json({ user: toPublicUser(newUser), token });
  });

  router.post('/auth/login', (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid login credentials.' });
      return;
    }

    const email = parsed.data.email.toLowerCase();
    const users = getUsers();
    const user = users.find((u) => u.email.toLowerCase() === email);
    if (!user || !verifyPassword(parsed.data.password, user.passwordHash)) {
      res.status(401).json({ error: 'Incorrect email or password.' });
      return;
    }

    const token = createSessionToken(user.id);
    setSessionCookie(req, res, token);
    res.json({ user: toPublicUser(user), token });
  });

  router.post('/auth/logout', (req, res) => {
    clearSessionCookie(req, res);
    res.json({ ok: true });
  });

  router.get('/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: toPublicUser(req.user!) });
  });

  router.put('/auth/profile', requireAuth, (req: AuthedRequest, res) => {
    const parsed = profileSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid profile data.' });
      return;
    }

    const users = getUsers();
    const idx = users.findIndex((u) => u.id === req.user!.id);
    if (idx < 0) {
      res.status(404).json({ error: 'Account not found.' });
      return;
    }
    users[idx] = {
      ...users[idx],
      name: parsed.data.name,
      roleTitle: parsed.data.roleTitle,
      bio: parsed.data.bio,
    };
    saveUsers(users);
    res.json({ user: toPublicUser(users[idx]) });
  });

  // ---------------- PREFERENCES ----------------
  router.get('/preferences', requireAuth, (req: AuthedRequest, res) => {
    res.json({ preferences: getUserPreferences(req.user!.id) });
  });

  router.put('/preferences', requireAuth, (req: AuthedRequest, res) => {
    const parsed = preferencesSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid preferences.' });
      return;
    }
    const nextPrefs: UserPreferences = {
      userId: req.user!.id,
      ...parsed.data,
    };
    res.json({ preferences: upsertUserPreferences(nextPrefs) });
  });

  // ---------------- PRESENTATIONS ----------------
  router.get('/presentations', requireAuth, (req: AuthedRequest, res) => {
    const mine = getPresentations()
      .filter((p) => p.ownerId === req.user!.id)
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
    res.json({ presentations: mine });
  });

  router.post('/presentations', requireAuth, (req: AuthedRequest, res) => {
    const parsed = presentationCreateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid presentation data.' });
      return;
    }

    const now = new Date().toISOString();
    const deck: Presentation = {
      id: generateId('deck'),
      ownerId: req.user!.id,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      themeId: parsed.data.themeId,
      themeSnapshot: parsed.data.themeSnapshot as unknown as ThemeDefinition | undefined,
      dimensions: parsed.data.dimensions,
      slides: sanitizeSlides(parsed.data.slides),
      createdAt: now,
      updatedAt: now,
    };

    const all = getPresentations();
    all.push(deck);
    savePresentations(all);
    res.status(201).json({ presentation: deck });
  });

  router.get('/presentations/:id', requireAuth, (req: AuthedRequest, res) => {
    const deck = getPresentations().find(
      (p) => p.id === req.params.id && p.ownerId === req.user!.id
    );
    if (!deck) {
      res.status(404).json({ error: 'Presentation not found.' });
      return;
    }
    res.json({ presentation: deck });
  });

  router.put('/presentations/:id', requireAuth, (req: AuthedRequest, res) => {
    const parsed = presentationUpdateSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid update payload.' });
      return;
    }

    const all = getPresentations();
    const idx = all.findIndex((p) => p.id === req.params.id && p.ownerId === req.user!.id);
    if (idx < 0) {
      res.status(404).json({ error: 'Presentation not found.' });
      return;
    }

    const existing = all[idx];
    const updated: Presentation = {
      ...existing,
      title: parsed.data.title ?? existing.title,
      description: parsed.data.description ?? existing.description,
      category: parsed.data.category ?? existing.category,
      themeId: parsed.data.themeId ?? existing.themeId,
      themeSnapshot:
        (parsed.data.themeSnapshot as unknown as ThemeDefinition | undefined) ??
        existing.themeSnapshot,
      dimensions: parsed.data.dimensions ?? existing.dimensions,
      slides: parsed.data.slides ? sanitizeSlides(parsed.data.slides) : existing.slides,
      updatedAt: new Date().toISOString(),
    };

    all[idx] = updated;
    savePresentations(all);
    res.json({ presentation: updated });
  });

  router.delete('/presentations/:id', requireAuth, (req: AuthedRequest, res) => {
    const all = getPresentations();
    const idx = all.findIndex((p) => p.id === req.params.id && p.ownerId === req.user!.id);
    if (idx < 0) {
      res.status(404).json({ error: 'Presentation not found.' });
      return;
    }
    all.splice(idx, 1);
    savePresentations(all);
    res.json({ ok: true });
  });

  router.post('/presentations/:id/duplicate', requireAuth, (req: AuthedRequest, res) => {
    const all = getPresentations();
    const source = all.find((p) => p.id === req.params.id && p.ownerId === req.user!.id);
    if (!source) {
      res.status(404).json({ error: 'Presentation not found.' });
      return;
    }
    const now = new Date().toISOString();
    const clone: Presentation = {
      ...JSON.parse(JSON.stringify(source)),
      id: generateId('deck'),
      ownerId: req.user!.id,
      title: `${source.title} (Copy)`,
      createdAt: now,
      updatedAt: now,
    };
    clone.slides = clone.slides.map((s) => ({
      ...s,
      id: generateId('sld'),
      elements: s.elements.map((el) => ({ ...el, id: generateId('el') })),
    }));
    all.push(clone);
    savePresentations(all);
    res.status(201).json({ presentation: clone });
  });

  router.post('/presentations/import', requireAuth, (req: AuthedRequest, res) => {
    const raw = req.body?.presentation ?? req.body;
    const parsed = presentationCreateSchema.safeParse(raw);
    if (!parsed.success) {
      res.status(400).json({
        error: `Invalid SlideForge JSON format: ${parsed.error.issues[0]?.message || 'Check schema.'}`,
      });
      return;
    }

    const now = new Date().toISOString();
    const imported: Presentation = {
      id: generateId('deck'),
      ownerId: req.user!.id,
      title: parsed.data.title,
      description: parsed.data.description,
      category: parsed.data.category,
      themeId: parsed.data.themeId,
      themeSnapshot: parsed.data.themeSnapshot as unknown as ThemeDefinition | undefined,
      dimensions: parsed.data.dimensions,
      slides: sanitizeSlides(parsed.data.slides).map((s) => ({
        ...s,
        id: generateId('sld'),
        elements: s.elements.map((el) => ({ ...el, id: generateId('el') })),
      })),
      createdAt: now,
      updatedAt: now,
    };

    const all = getPresentations();
    all.push(imported);
    savePresentations(all);
    res.status(201).json({ presentation: imported });
  });

  router.post('/presentations/:id/export/pdf', requireAuth, async (req: AuthedRequest, res) => {
    const deck = getPresentations().find(
      (p) => p.id === req.params.id && p.ownerId === req.user!.id
    );
    if (!deck) {
      res.status(404).json({ error: 'Presentation not found.' });
      return;
    }
    try {
      const assets = getAssets().filter((a) => a.ownerId === req.user!.id);
      const pdfBuffer = await generatePresentationPdf(deck, req.user!.id, assets);
      const safeFilename = deck.title
        .toLowerCase()
        .replace(/[^a-z0-9-_]+/g, '-')
        .replace(/^-+|-+$/g, '') || 'slideforge-deck';
      res.setHeader('Content-Type', 'application/pdf');
      res.setHeader('Content-Disposition', `attachment; filename="${safeFilename}.pdf"`);
      res.send(pdfBuffer);
    } catch {
      res.status(500).json({ error: 'Failed to generate PDF presentation.' });
    }
  });

  // ---------------- CUSTOM THEMES ----------------
  router.get('/themes', requireAuth, (req: AuthedRequest, res) => {
    const mine = getCustomThemes().filter((t) => t.ownerId === req.user!.id);
    res.json({ themes: mine });
  });

  router.post('/themes', requireAuth, (req: AuthedRequest, res) => {
    const parsed = customThemeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid theme definition.' });
      return;
    }

    const theme: ThemeDefinition = {
      id: generateId('thm'),
      name: parsed.data.name,
      description: parsed.data.description,
      isCustom: true,
      ownerId: req.user!.id,
      createdAt: new Date().toISOString(),
      palette: parsed.data.palette,
      fonts: parsed.data.fonts,
      slideBg: {
        ...parsed.data.slideBg,
        imageUrl: parsed.data.slideBg.imageUrl
          ? sanitizeImageUrl(parsed.data.slideBg.imageUrl)
          : undefined,
      },
    };
    const all = getCustomThemes();
    all.push(theme);
    saveCustomThemes(all);
    res.status(201).json({ theme });
  });

  router.delete('/themes/:id', requireAuth, (req: AuthedRequest, res) => {
    const all = getCustomThemes();
    const idx = all.findIndex((t) => t.id === req.params.id && t.ownerId === req.user!.id);
    if (idx < 0) {
      res.status(404).json({ error: 'Custom theme not found.' });
      return;
    }
    all.splice(idx, 1);
    saveCustomThemes(all);
    res.json({ ok: true });
  });

  // ---------------- ASSETS ----------------
  router.get('/assets', requireAuth, (req: AuthedRequest, res) => {
    const mineAssets = getAssets()
      .filter((a) => a.ownerId === req.user!.id)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    const mineDecks = getPresentations().filter((p) => p.ownerId === req.user!.id);
    const usageCounts = collectAssetIdsFromPresentations(mineDecks);
    const enriched = mineAssets.map((a) => ({
      ...a,
      usageCount: usageCounts[a.id] || 0,
    }));
    res.json({ assets: enriched });
  });

  router.post('/assets/upload', requireAuth, (req: AuthedRequest, res) => {
    upload.single('file')(req, res, (err: unknown) => {
      if (err) {
        const message =
          err instanceof multer.MulterError && err.code === 'LIMIT_FILE_SIZE'
            ? 'File exceeds the 5 MB upload limit.'
            : err instanceof Error
              ? err.message
              : 'Upload failed.';
        res.status(400).json({ error: message });
        return;
      }

      const file = req.file;
      if (!file) {
        res.status(400).json({ error: 'Select an image file to upload.' });
        return;
      }

      const ext = ALLOWED_MIME_EXT[file.mimetype];
      if (!ext || !validateImageMagicBytes(file.buffer, file.mimetype)) {
        res.status(400).json({ error: 'Invalid image file content or unsupported format.' });
        return;
      }

      const userDir = resolveSafeChildPath(UPLOADS_DIR, req.user!.id);
      if (!userDir) {
        res.status(400).json({ error: 'Invalid storage path.' });
        return;
      }
      if (!fs.existsSync(userDir)) {
        fs.mkdirSync(userDir, { recursive: true });
      }

      const assetId = generateId('ast');
      const storedFilename = `${assetId}${ext}`;
      const targetPath = resolveSafeChildPath(userDir, storedFilename);
      if (!targetPath) {
        res.status(400).json({ error: 'Invalid target filename.' });
        return;
      }

      fs.writeFileSync(targetPath, file.buffer);

      const safeOriginal = path.basename(file.originalname || storedFilename).slice(0, 120);
      const record: AssetRecord = {
        id: assetId,
        ownerId: req.user!.id,
        originalName: safeOriginal,
        filename: storedFilename,
        mimeType: file.mimetype,
        size: file.size,
        url: `/api/assets/${assetId}/file`,
        createdAt: new Date().toISOString(),
      };

      const all = getAssets();
      all.push(record);
      saveAssets(all);
      res.status(201).json({ asset: { ...record, usageCount: 0 } });
    });
  });

  router.get('/assets/:id/file', requireAuth, (req: AuthedRequest, res) => {
    const asset = getAssets().find(
      (a) => a.id === req.params.id && a.ownerId === req.user!.id
    );
    if (!asset) {
      res.status(404).json({ error: 'Asset not found.' });
      return;
    }
    const safePath = resolveSafeChildPath(UPLOADS_DIR, req.user!.id, asset.filename);
    if (!safePath || !fs.existsSync(safePath)) {
      res.status(404).json({ error: 'Asset file missing on disk.' });
      return;
    }
    res.setHeader('Content-Type', asset.mimeType);
    res.setHeader('Cache-Control', 'private, max-age=86400');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(safePath);
  });

  router.delete('/assets/:id', requireAuth, (req: AuthedRequest, res) => {
    const all = getAssets();
    const idx = all.findIndex((a) => a.id === req.params.id && a.ownerId === req.user!.id);
    if (idx < 0) {
      res.status(404).json({ error: 'Asset not found.' });
      return;
    }
    const asset = all[idx];
    const mineDecks = getPresentations().filter((p) => p.ownerId === req.user!.id);
    const usageCounts = collectAssetIdsFromPresentations(mineDecks);
    const count = usageCounts[asset.id] || 0;
    if (count > 0 && req.query.force !== 'true') {
      res.status(409).json({
        error: `This image is currently used in ${count} slide element${count === 1 ? '' : 's'}. Remove it from those slides first.`,
        usageCount: count,
      });
      return;
    }

    const safePath = resolveSafeChildPath(UPLOADS_DIR, req.user!.id, asset.filename);
    if (safePath && fs.existsSync(safePath)) {
      try {
        fs.unlinkSync(safePath);
      } catch {
        // Proceed with metadata removal
      }
    }
    all.splice(idx, 1);
    saveAssets(all);
    res.json({ ok: true });
  });

  // ---------------- WORKSPACE BACKUP & RESTORE ----------------
  router.get('/backup/export', requireAuth, (req: AuthedRequest, res) => {
    const backup = {
      format: 'slideforge-backup' as const,
      version: 1 as const,
      exportedAt: new Date().toISOString(),
      preferences: getUserPreferences(req.user!.id),
      themes: getCustomThemes().filter((t) => t.ownerId === req.user!.id),
      presentations: getPresentations().filter((p) => p.ownerId === req.user!.id),
    };
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Content-Disposition', 'attachment; filename="slideforge-workspace-backup.json"');
    res.send(JSON.stringify(backup, null, 2));
  });

  router.post('/backup/restore', requireAuth, (req: AuthedRequest, res) => {
    const body = req.body;
    if (!body || body.format !== 'slideforge-backup' || !Array.isArray(body.presentations)) {
      res.status(400).json({ error: 'Invalid SlideForge backup file.' });
      return;
    }

    const now = new Date().toISOString();
    let restoredDecks = 0;
    let restoredThemes = 0;

    if (Array.isArray(body.themes)) {
      const allThemes = getCustomThemes();
      for (const rawTheme of body.themes) {
        const parsedTheme = customThemeSchema.safeParse(rawTheme);
        if (parsedTheme.success) {
          allThemes.push({
            id: generateId('thm'),
            name: parsedTheme.data.name,
            description: parsedTheme.data.description,
            isCustom: true,
            ownerId: req.user!.id,
            createdAt: now,
            palette: parsedTheme.data.palette,
            fonts: parsedTheme.data.fonts,
            slideBg: {
              ...parsedTheme.data.slideBg,
              imageUrl: parsedTheme.data.slideBg.imageUrl
                ? sanitizeImageUrl(parsedTheme.data.slideBg.imageUrl)
                : undefined,
            },
          });
          restoredThemes++;
        }
      }
      saveCustomThemes(allThemes);
    }

    const allDecks = getPresentations();
    for (const rawDeck of body.presentations) {
      const parsedDeck = presentationCreateSchema.safeParse(rawDeck);
      if (parsedDeck.success) {
        allDecks.push({
          id: generateId('deck'),
          ownerId: req.user!.id,
          title: parsedDeck.data.title,
          description: parsedDeck.data.description,
          category: parsedDeck.data.category,
          themeId: parsedDeck.data.themeId,
          themeSnapshot: parsedDeck.data.themeSnapshot as unknown as ThemeDefinition | undefined,
          dimensions: parsedDeck.data.dimensions,
          slides: sanitizeSlides(parsedDeck.data.slides).map((s) => ({
            ...s,
            id: generateId('sld'),
            elements: s.elements.map((el) => ({ ...el, id: generateId('el') })),
          })),
          createdAt: now,
          updatedAt: now,
        });
        restoredDecks++;
      }
    }
    savePresentations(allDecks);

    if (body.preferences) {
      const parsedPrefs = preferencesSchema.safeParse(body.preferences);
      if (parsedPrefs.success) {
        upsertUserPreferences({ userId: req.user!.id, ...parsedPrefs.data });
      }
    }

    res.json({ ok: true, restoredDecks, restoredThemes });
  });

  return router;
}

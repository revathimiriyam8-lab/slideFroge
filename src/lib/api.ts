import type {
  AssetRecord,
  Presentation,
  PublicUser,
  ThemeDefinition,
  UserPreferences,
  WorkspaceBackup,
} from '../types/slideforge.ts';

let memoryToken: string | null = null;

export function setMemoryAuthToken(token: string | null): void {
  memoryToken = token;
}

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

async function apiFetch<T>(url: string, options: RequestInit = {}): Promise<T> {
  const headers = new Headers(options.headers || {});
  headers.set('X-Requested-With', 'SlideForge');
  if (memoryToken) {
    headers.set('Authorization', `Bearer ${memoryToken}`);
  }
  if (options.body && !(options.body instanceof FormData) && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json');
  }

  const res = await fetch(url, {
    ...options,
    headers,
    credentials: 'include',
  });

  if (!res.ok) {
    let message = `Request failed (${res.status})`;
    try {
      const data = await res.json();
      if (data && typeof data.error === 'string') {
        message = data.error;
      }
    } catch {
      // ignore non-JSON errors
    }
    throw new ApiError(message, res.status);
  }

  const contentType = res.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    return (await res.json()) as T;
  }
  return undefined as T;
}

export interface EnrichedAsset extends AssetRecord {
  usageCount: number;
}

export const api = {
  auth: {
    me: () => apiFetch<{ user: PublicUser }>('/api/auth/me'),
    register: (payload: { name: string; email: string; password: string }) =>
      apiFetch<{ user: PublicUser; token: string }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    login: (payload: { email: string; password: string }) =>
      apiFetch<{ user: PublicUser; token: string }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    logout: () => apiFetch<{ ok: boolean }>('/api/auth/logout', { method: 'POST' }),
    updateProfile: (payload: { name: string; roleTitle: string; bio: string }) =>
      apiFetch<{ user: PublicUser }>('/api/auth/profile', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },
  preferences: {
    get: () => apiFetch<{ preferences: UserPreferences }>('/api/preferences'),
    update: (payload: Omit<UserPreferences, 'userId'>) =>
      apiFetch<{ preferences: UserPreferences }>('/api/preferences', {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
  },
  presentations: {
    list: () => apiFetch<{ presentations: Presentation[] }>('/api/presentations'),
    get: (id: string) => apiFetch<{ presentation: Presentation }>(`/api/presentations/${encodeURIComponent(id)}`),
    create: (payload: {
      title: string;
      description: string;
      category: string;
      themeId: string;
      themeSnapshot?: ThemeDefinition;
      dimensions: Presentation['dimensions'];
      slides: Presentation['slides'];
    }) =>
      apiFetch<{ presentation: Presentation }>('/api/presentations', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    update: (
      id: string,
      payload: Partial<
        Pick<
          Presentation,
          'title' | 'description' | 'category' | 'themeId' | 'themeSnapshot' | 'dimensions' | 'slides'
        >
      >
    ) =>
      apiFetch<{ presentation: Presentation }>(`/api/presentations/${encodeURIComponent(id)}`, {
        method: 'PUT',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      apiFetch<{ ok: boolean }>(`/api/presentations/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
    duplicate: (id: string) =>
      apiFetch<{ presentation: Presentation }>(`/api/presentations/${encodeURIComponent(id)}/duplicate`, {
        method: 'POST',
      }),
    importJson: (payload: unknown) =>
      apiFetch<{ presentation: Presentation }>('/api/presentations/import', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    exportPdf: async (id: string, fallbackTitle: string): Promise<void> => {
      const headers = new Headers({ 'X-Requested-With': 'SlideForge' });
      if (memoryToken) headers.set('Authorization', `Bearer ${memoryToken}`);
      const res = await fetch(`/api/presentations/${encodeURIComponent(id)}/export/pdf`, {
        method: 'POST',
        headers,
        credentials: 'include',
      });
      if (!res.ok) {
        let message = 'PDF export failed.';
        try {
          const d = await res.json();
          if (d?.error) message = d.error;
        } catch {
          // ignore
        }
        throw new ApiError(message, res.status);
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const slug = fallbackTitle.toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '') || 'presentation';
      a.download = `${slug}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
  },
  themes: {
    list: () => apiFetch<{ themes: ThemeDefinition[] }>('/api/themes'),
    create: (payload: Omit<ThemeDefinition, 'id' | 'isCustom' | 'ownerId' | 'createdAt'>) =>
      apiFetch<{ theme: ThemeDefinition }>('/api/themes', {
        method: 'POST',
        body: JSON.stringify(payload),
      }),
    delete: (id: string) =>
      apiFetch<{ ok: boolean }>(`/api/themes/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
  },
  assets: {
    list: () => apiFetch<{ assets: EnrichedAsset[] }>('/api/assets'),
    upload: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);
      return apiFetch<{ asset: EnrichedAsset }>('/api/assets/upload', {
        method: 'POST',
        body: formData,
      });
    },
    delete: (id: string) =>
      apiFetch<{ ok: boolean }>(`/api/assets/${encodeURIComponent(id)}`, {
        method: 'DELETE',
      }),
  },
  backup: {
    exportAll: async (): Promise<void> => {
      const headers = new Headers({ 'X-Requested-With': 'SlideForge' });
      if (memoryToken) headers.set('Authorization', `Bearer ${memoryToken}`);
      const res = await fetch('/api/backup/export', {
        headers,
        credentials: 'include',
      });
      if (!res.ok) throw new ApiError('Failed to export backup.', res.status);
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `slideforge-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    },
    restore: (backup: WorkspaceBackup) =>
      apiFetch<{ ok: boolean; restoredDecks: number; restoredThemes: number }>('/api/backup/restore', {
        method: 'POST',
        body: JSON.stringify(backup),
      }),
  },
};

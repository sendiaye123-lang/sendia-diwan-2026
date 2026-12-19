import {
  BLUEPRINT_LIMITS,
  type Shelf,
  type ShelfDraft,
  type Work,
  type WorkDraft,
  type WorkType,
} from '../types/library';
import { resolveCloudLink } from './cloudResolver';

export type MediaFilter = 'all' | WorkType;
export type SortOption = 'featured' | 'newest' | 'title';

export interface LibraryFilterState {
  type: MediaFilter;
  shelfId: string;
  query: string;
  cloudOnly: boolean;
  sort: SortOption;
}

const ARABIC_DIACRITICS_RE = /[\u064B-\u065F\u0670\u06D6-\u06ED]/g;

/**
 * Normalizes Arabic text for forgiving search (alef variants, ta marbuta, diacritics).
 */
export function normalizeArabic(input: string): string {
  return input
    .toLowerCase()
    .replace(ARABIC_DIACRITICS_RE, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

export function filterAndSortWorks(works: Work[], filters: LibraryFilterState): Work[] {
  const normalizedQuery = normalizeArabic(filters.query);

  const filtered = works.filter((work) => {
    if (filters.type !== 'all' && work.type !== filters.type) return false;
    if (filters.shelfId !== 'all' && work.shelfId !== filters.shelfId) return false;
    if (filters.cloudOnly && !work.cloudUrl) return false;

    if (normalizedQuery) {
      const haystack = normalizeArabic(
        [work.title, work.subtitle, work.description, work.authorName, ...work.tags].join(' '),
      );
      const tokens = normalizedQuery.split(' ').filter(Boolean);
      if (!tokens.every((token) => haystack.includes(token))) return false;
    }

    return true;
  });

  return [...filtered].sort((a, b) => {
    if (filters.sort === 'title') {
      return a.title.localeCompare(b.title, 'ar');
    }
    if (filters.sort === 'newest') {
      return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
    }
    // Featured first, then newest
    if (a.featured !== b.featured) {
      return a.featured ? -1 : 1;
    }
    return (b.createdAt ?? '').localeCompare(a.createdAt ?? '');
  });
}

export interface SideBySideWorks {
  written: Work[];
  audio: Work[];
}

export function splitWorksByReadingAndListening(works: Work[]): SideBySideWorks {
  const written: Work[] = [];
  const audio: Work[] = [];
  for (const work of works) {
    if (work.type === 'audio') {
      audio.push(work);
    } else {
      written.push(work);
    }
  }
  return { written, audio };
}

export function getSectionStats(
  shelfId: string,
  works: Work[],
): { total: number; writtenCount: number; audioCount: number } {
  let writtenCount = 0;
  let audioCount = 0;
  for (const work of works) {
    if (work.shelfId !== shelfId) continue;
    if (work.type === 'audio') audioCount += 1;
    else writtenCount += 1;
  }
  return { total: writtenCount + audioCount, writtenCount, audioCount };
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '00:00';
  const clamped = Math.floor(totalSeconds);
  const hours = Math.floor(clamped / 3600);
  const minutes = Math.floor((clamped % 3600) / 60);
  const seconds = clamped % 60;
  const mm = String(minutes).padStart(2, '0');
  const ss = String(seconds).padStart(2, '0');
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${mm}:${ss}`;
}

export function estimateReadingMinutes(content: string, pageCount: number): number {
  const wordCount = content.trim() ? content.trim().split(/\s+/).length : 0;
  if (wordCount > 40) {
    return Math.max(1, Math.round(wordCount / 190));
  }
  if (pageCount > 0) {
    return Math.max(2, Math.round(pageCount * 1.4));
  }
  return 3;
}

export function getWorkTypeLabel(type: WorkType): string {
  switch (type) {
    case 'book':
      return 'كتاب';
    case 'article':
      return 'كتابة ومقال';
    case 'audio':
      return 'تسجيل صوتي';
  }
}

export function parseTagsInput(raw: string): string[] {
  const parts = raw
    .split(/[،,|]/)
    .map((t) => t.trim())
    .filter(Boolean)
    .map((t) => t.slice(0, BLUEPRINT_LIMITS.WORK_TAG_MAX_LEN));

  const unique: string[] = [];
  for (const tag of parts) {
    if (!unique.includes(tag)) {
      unique.push(tag);
    }
    if (unique.length >= BLUEPRINT_LIMITS.WORK_MAX_TAGS) break;
  }
  return unique;
}

export interface ValidationResult {
  valid: boolean;
  errors: Record<string, string>;
}

export function validateWorkDraft(draft: WorkDraft, availableShelves: Shelf[]): ValidationResult {
  const errors: Record<string, string> = {};

  const title = draft.title.trim();
  if (!title) {
    errors.title = 'يرجى كتابة عنوان العمل أو التسجيل الصوتي.';
  } else if (title.length > BLUEPRINT_LIMITS.WORK_TITLE_MAX) {
    errors.title = `العنوان يجب ألا يتجاوز ${BLUEPRINT_LIMITS.WORK_TITLE_MAX} حرفاً.`;
  }

  const authorName = draft.authorName.trim();
  if (!authorName) {
    errors.authorName = 'يرجى ذكر اسم المؤلف أو الملقي.';
  } else if (authorName.length > BLUEPRINT_LIMITS.WORK_AUTHOR_MAX) {
    errors.authorName = `اسم المؤلف يجب ألا يتجاوز ${BLUEPRINT_LIMITS.WORK_AUTHOR_MAX} حرفاً.`;
  }

  if (!draft.shelfId || !BLUEPRINT_LIMITS.ID_PATTERN.test(draft.shelfId)) {
    errors.shelfId = 'يرجى اختيار رف صالح لتنظيم هذا العمل.';
  } else if (availableShelves.length > 0 && !availableShelves.some((s) => s.id === draft.shelfId)) {
    errors.shelfId = 'الرف المحدد غير موجود في القائمة.';
  }

  if (draft.description.trim().length > BLUEPRINT_LIMITS.WORK_DESC_MAX) {
    errors.description = `الوصف يجب ألا يتجاوز ${BLUEPRINT_LIMITS.WORK_DESC_MAX} حرفاً.`;
  }

  const cloudTrimmed = draft.cloudUrl.trim();
  const contentTrimmed = draft.content.trim();

  if (cloudTrimmed) {
    if (cloudTrimmed.length > BLUEPRINT_LIMITS.WORK_CLOUD_URL_MAX) {
      errors.cloudUrl = 'الرابط السحابي طويل جداً.';
    } else {
      const resolved = resolveCloudLink(cloudTrimmed, draft.type);
      if (!resolved.valid) {
        errors.cloudUrl = resolved.error || 'الرابط السحابي غير صالح.';
      }
    }
  }

  if (draft.type === 'audio' && !cloudTrimmed && !contentTrimmed) {
    errors.cloudUrl = 'يرجى إضافة رابط الملف الصوتي السحابي (Google Drive / Dropbox / Archive.org / MP3) أو نص ملخص الحلقة.';
  }

  if (draft.type !== 'audio' && !cloudTrimmed && contentTrimmed.length < 20) {
    errors.content = 'أضف نص الكتابة (20 حرفاً على الأقل) أو الصق رابط الكتاب السحابي (PDF / Drive).';
  }

  if (contentTrimmed.length > BLUEPRINT_LIMITS.WORK_CONTENT_MAX) {
    errors.content = `النص يتجاوز الحد المسموح (${BLUEPRINT_LIMITS.WORK_CONTENT_MAX} حرف). للكتب الطويلة جداً، يُفضّل رفعها سحابياً ولصق الرابط.`;
  }

  if (draft.durationMinutes.trim()) {
    const mins = Number(draft.durationMinutes);
    if (!Number.isFinite(mins) || mins < 0 || mins * 60 > BLUEPRINT_LIMITS.WORK_MAX_DURATION_SEC) {
      errors.durationMinutes = 'مدة الصوت يجب أن تكون رقماً صحيحاً بين 0 و 1440 دقيقة.';
    }
  }

  if (draft.pageCount.trim()) {
    const pages = Number(draft.pageCount);
    if (!Number.isFinite(pages) || pages < 0 || pages > BLUEPRINT_LIMITS.WORK_MAX_PAGES) {
      errors.pageCount = `عدد الصفحات يجب أن يكون بين 0 و ${BLUEPRINT_LIMITS.WORK_MAX_PAGES}.`;
    }
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateShelfDraft(draft: ShelfDraft): ValidationResult {
  const errors: Record<string, string> = {};
  const title = draft.title.trim();
  if (!title) {
    errors.title = 'يرجى كتابة اسم الرف أو السلسلة.';
  } else if (title.length > BLUEPRINT_LIMITS.SHELF_TITLE_MAX) {
    errors.title = `اسم الرف يجب ألا يتجاوز ${BLUEPRINT_LIMITS.SHELF_TITLE_MAX} حرفاً.`;
  }

  if (draft.description.trim().length > BLUEPRINT_LIMITS.SHELF_DESC_MAX) {
    errors.description = `الوصف يجب ألا يتجاوز ${BLUEPRINT_LIMITS.SHELF_DESC_MAX} حرفاً.`;
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function generateSafeDocId(prefix: string): string {
  const cleanPrefix = prefix.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 24) || 'item';
  const rand = Math.random().toString(36).slice(2, 8);
  const ts = Date.now().toString(36);
  return `${cleanPrefix}-${ts}-${rand}`;
}

export function buildWorkFromDraft(
  draft: WorkDraft,
  ownerId: string,
  existingId?: string,
  source: 'cloud' | 'local' = 'local',
): Work {
  const resolved = resolveCloudLink(draft.cloudUrl, draft.type);
  const mins = Number(draft.durationMinutes);
  const pages = Number(draft.pageCount);
  const nowIso = new Date().toISOString();

  return {
    id: existingId ?? generateSafeDocId(draft.type),
    title: draft.title.trim().slice(0, BLUEPRINT_LIMITS.WORK_TITLE_MAX),
    subtitle: draft.subtitle.trim().slice(0, BLUEPRINT_LIMITS.WORK_SUBTITLE_MAX),
    description: draft.description.trim().slice(0, BLUEPRINT_LIMITS.WORK_DESC_MAX),
    type: draft.type,
    shelfId: draft.shelfId,
    authorName: draft.authorName.trim().slice(0, BLUEPRINT_LIMITS.WORK_AUTHOR_MAX),
    coverUrl: draft.coverUrl.trim().slice(0, BLUEPRINT_LIMITS.WORK_COVER_URL_MAX),
    cloudUrl: resolved.rawUrl.slice(0, BLUEPRINT_LIMITS.WORK_CLOUD_URL_MAX),
    cloudProvider: resolved.provider,
    content: draft.content.trim().slice(0, BLUEPRINT_LIMITS.WORK_CONTENT_MAX),
    durationSec:
      draft.type === 'audio' && Number.isFinite(mins) && mins > 0
        ? Math.min(BLUEPRINT_LIMITS.WORK_MAX_DURATION_SEC, Math.round(mins * 60))
        : 0,
    pageCount:
      draft.type !== 'audio' && Number.isFinite(pages) && pages > 0
        ? Math.min(BLUEPRINT_LIMITS.WORK_MAX_PAGES, Math.round(pages))
        : 0,
    tags: parseTagsInput(draft.tagsInput),
    visibility: draft.visibility,
    featured: draft.featured,
    ownerId,
    createdAt: nowIso,
    updatedAt: nowIso,
    source,
    demoAudioTone: draft.type === 'audio' ? 'lecture' : undefined,
  };
}

export type WorkType = 'book' | 'article' | 'audio';

export type ShelfCategory = 'books' | 'articles' | 'audio' | 'mixed';

export type Visibility = 'public' | 'private';

export type CloudProvider =
  | 'native'
  | 'google_drive'
  | 'dropbox'
  | 'onedrive'
  | 'archive_org'
  | 'soundcloud'
  | 'direct_link';

export interface Shelf {
  id: string;
  title: string;
  description: string;
  category: ShelfCategory;
  order: number;
  visibility: Visibility;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
  source?: 'cloud' | 'local' | 'seed';
}

export interface Work {
  id: string;
  title: string;
  subtitle: string;
  description: string;
  type: WorkType;
  shelfId: string;
  authorName: string;
  coverUrl: string;
  cloudUrl: string;
  cloudProvider: CloudProvider;
  content: string;
  durationSec: number;
  pageCount: number;
  tags: string[];
  visibility: Visibility;
  featured: boolean;
  ownerId: string;
  createdAt?: string;
  updatedAt?: string;
  source?: 'cloud' | 'local' | 'seed';
  demoAudioTone?: 'oud' | 'ambient' | 'lecture';
}

export interface LibraryProfile {
  libraryName: string;
  curatorName: string;
  curatorBio: string;
  welcomeNote: string;
  ownerId: string;
  updatedAt?: string;
}

export interface WorkDraft {
  title: string;
  subtitle: string;
  description: string;
  type: WorkType;
  shelfId: string;
  authorName: string;
  coverUrl: string;
  cloudUrl: string;
  content: string;
  durationMinutes: string;
  pageCount: string;
  tagsInput: string;
  visibility: Visibility;
  featured: boolean;
}

export interface ShelfDraft {
  title: string;
  description: string;
  category: ShelfCategory;
  visibility: Visibility;
}

/**
 * Verbatim volumetric limits synchronized with firebase-blueprint.json
 * and firestore.rules.
 */
export const BLUEPRINT_LIMITS = {
  ID_PATTERN: /^[a-zA-Z0-9_-]+$/,
  ID_MAX: 128,
  SHELF_TITLE_MAX: 100,
  SHELF_DESC_MAX: 400,
  WORK_TITLE_MAX: 160,
  WORK_SUBTITLE_MAX: 240,
  WORK_DESC_MAX: 1200,
  WORK_AUTHOR_MAX: 120,
  WORK_COVER_URL_MAX: 600,
  WORK_CLOUD_URL_MAX: 1000,
  WORK_CONTENT_MAX: 80000,
  WORK_MAX_DURATION_SEC: 86400,
  WORK_MAX_PAGES: 5000,
  WORK_MAX_TAGS: 8,
  WORK_TAG_MAX_LEN: 40,
  PROFILE_NAME_MAX: 100,
  PROFILE_BIO_MAX: 500,
  PROFILE_NOTE_MAX: 600,
} as const;

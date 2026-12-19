import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from '../firebase';
import {
  BLUEPRINT_LIMITS,
  type LibraryProfile,
  type Shelf,
  type ShelfDraft,
  type Work,
  type WorkDraft,
} from '../types/library';
import { buildWorkFromDraft, generateSafeDocId } from '../utils/libraryUtils';

function timestampToIso(value: unknown): string | undefined {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (typeof value === 'string') return value;
  return undefined;
}

export async function fetchPublicLibraryData(): Promise<{
  shelves: Shelf[];
  works: Work[];
  profile: LibraryProfile | null;
}> {
  let shelves: Shelf[] = [];
  let works: Work[] = [];
  let profile: LibraryProfile | null = null;

  // 1. Fetch public shelves (strictly matching allow list: visibility == 'public')
  try {
    const shelvesQuery = query(
      collection(db, 'shelves'),
      where('visibility', '==', 'public'),
      limit(40),
    );
    const snap = await getDocs(shelvesQuery);
    shelves = snap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          title: String(data.title ?? ''),
          description: String(data.description ?? ''),
          category: data.category ?? 'mixed',
          order: Number(data.order ?? 0),
          visibility: data.visibility ?? 'public',
          ownerId: String(data.ownerId ?? ''),
          createdAt: timestampToIso(data.createdAt),
          updatedAt: timestampToIso(data.updatedAt),
          source: 'cloud' as const,
        };
      })
      .sort((a, b) => a.order - b.order);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'shelves');
  }

  // 2. Fetch public works (strictly matching allow list: visibility == 'public')
  try {
    const worksQuery = query(
      collection(db, 'works'),
      where('visibility', '==', 'public'),
      limit(80),
    );
    const snap = await getDocs(worksQuery);
    works = snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ''),
        subtitle: String(data.subtitle ?? ''),
        description: String(data.description ?? ''),
        type: data.type ?? 'article',
        shelfId: String(data.shelfId ?? ''),
        authorName: String(data.authorName ?? ''),
        coverUrl: String(data.coverUrl ?? ''),
        cloudUrl: String(data.cloudUrl ?? ''),
        cloudProvider: data.cloudProvider ?? 'native',
        content: String(data.content ?? ''),
        durationSec: Number(data.durationSec ?? 0),
        pageCount: Number(data.pageCount ?? 0),
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        visibility: data.visibility ?? 'public',
        featured: Boolean(data.featured),
        ownerId: String(data.ownerId ?? ''),
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
        source: 'cloud' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'works');
  }

  // 3. Fetch public library profile
  try {
    const profileSnap = await getDoc(doc(db, 'libraryProfile', 'main'));
    if (profileSnap.exists()) {
      const data = profileSnap.data();
      profile = {
        libraryName: String(data.libraryName ?? ''),
        curatorName: String(data.curatorName ?? ''),
        curatorBio: String(data.curatorBio ?? ''),
        welcomeNote: String(data.welcomeNote ?? ''),
        ownerId: String(data.ownerId ?? ''),
        updatedAt: timestampToIso(data.updatedAt),
      };
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, 'libraryProfile/main');
  }

  return { shelves, works, profile };
}

export async function fetchOwnerPrivateWorks(ownerId: string): Promise<Work[]> {
  try {
    const q = query(
      collection(db, 'works'),
      where('ownerId', '==', ownerId),
      limit(80),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        title: String(data.title ?? ''),
        subtitle: String(data.subtitle ?? ''),
        description: String(data.description ?? ''),
        type: data.type ?? 'article',
        shelfId: String(data.shelfId ?? ''),
        authorName: String(data.authorName ?? ''),
        coverUrl: String(data.coverUrl ?? ''),
        cloudUrl: String(data.cloudUrl ?? ''),
        cloudProvider: data.cloudProvider ?? 'native',
        content: String(data.content ?? ''),
        durationSec: Number(data.durationSec ?? 0),
        pageCount: Number(data.pageCount ?? 0),
        tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
        visibility: data.visibility ?? 'public',
        featured: Boolean(data.featured),
        ownerId: String(data.ownerId ?? ''),
        createdAt: timestampToIso(data.createdAt),
        updatedAt: timestampToIso(data.updatedAt),
        source: 'cloud' as const,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'works');
  }
}

export async function createCloudShelf(
  draft: ShelfDraft,
  ownerId: string,
  order: number,
  explicitId?: string,
): Promise<Shelf> {
  const shelfId = explicitId ?? generateSafeDocId('shelf');
  const shelfRef = doc(db, 'shelves', shelfId);
  const payload = {
    title: draft.title.trim().slice(0, BLUEPRINT_LIMITS.SHELF_TITLE_MAX),
    description: draft.description.trim().slice(0, BLUEPRINT_LIMITS.SHELF_DESC_MAX),
    category: draft.category,
    order: Math.max(0, Math.min(1000, order)),
    visibility: draft.visibility,
    ownerId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(shelfRef, payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `shelves/${shelfId}`);
  }

  const nowIso = new Date().toISOString();
  return {
    id: shelfId,
    title: payload.title,
    description: payload.description,
    category: payload.category,
    order: payload.order,
    visibility: payload.visibility,
    ownerId,
    createdAt: nowIso,
    updatedAt: nowIso,
    source: 'cloud',
  };
}

export async function ensureShelfInCloud(shelf: Shelf, ownerId: string): Promise<void> {
  const shelfRef = doc(db, 'shelves', shelf.id);
  try {
    const existing = await getDoc(shelfRef);
    if (!existing.exists()) {
      await setDoc(shelfRef, {
        title: shelf.title.slice(0, BLUEPRINT_LIMITS.SHELF_TITLE_MAX),
        description: shelf.description.slice(0, BLUEPRINT_LIMITS.SHELF_DESC_MAX),
        category: shelf.category,
        order: Math.max(0, Math.min(1000, shelf.order)),
        visibility: shelf.visibility,
        ownerId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `shelves/${shelf.id}`);
  }
}

export async function publishWorkToCloud(
  draft: WorkDraft,
  ownerId: string,
  shelfForParentCheck: Shelf,
  editingWorkId?: string,
): Promise<Work> {
  // Pillar 11: Ensure parent shelf exists in Firestore before creating/updating work
  await ensureShelfInCloud(shelfForParentCheck, ownerId);

  const built = buildWorkFromDraft(draft, ownerId, editingWorkId, 'cloud');
  const workRef = doc(db, 'works', built.id);

  if (editingWorkId) {
    const updatePayload = {
      title: built.title,
      subtitle: built.subtitle,
      description: built.description,
      type: built.type,
      shelfId: built.shelfId,
      authorName: built.authorName,
      coverUrl: built.coverUrl,
      cloudUrl: built.cloudUrl,
      cloudProvider: built.cloudProvider,
      content: built.content,
      durationSec: built.durationSec,
      pageCount: built.pageCount,
      tags: built.tags,
      visibility: built.visibility,
      featured: built.featured,
      updatedAt: serverTimestamp(),
    };
    try {
      await updateDoc(workRef, updatePayload);
    } catch (error) {
      handleFirestoreError(error, OperationType.UPDATE, `works/${built.id}`);
    }
    return built;
  }

  const createPayload = {
    title: built.title,
    subtitle: built.subtitle,
    description: built.description,
    type: built.type,
    shelfId: built.shelfId,
    authorName: built.authorName,
    coverUrl: built.coverUrl,
    cloudUrl: built.cloudUrl,
    cloudProvider: built.cloudProvider,
    content: built.content,
    durationSec: built.durationSec,
    pageCount: built.pageCount,
    tags: built.tags,
    visibility: built.visibility,
    featured: built.featured,
    ownerId,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(workRef, createPayload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `works/${built.id}`);
  }

  return built;
}

export async function deleteCloudWork(workId: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'works', workId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `works/${workId}`);
  }
}

export async function saveCloudLibraryProfile(
  profile: Omit<LibraryProfile, 'ownerId' | 'updatedAt'>,
  ownerId: string,
): Promise<LibraryProfile> {
  const ref = doc(db, 'libraryProfile', 'main');
  const sanitized = {
    libraryName: profile.libraryName.trim().slice(0, BLUEPRINT_LIMITS.PROFILE_NAME_MAX),
    curatorName: profile.curatorName.trim().slice(0, BLUEPRINT_LIMITS.PROFILE_NAME_MAX),
    curatorBio: profile.curatorBio.trim().slice(0, BLUEPRINT_LIMITS.PROFILE_BIO_MAX),
    welcomeNote: profile.welcomeNote.trim().slice(0, BLUEPRINT_LIMITS.PROFILE_NOTE_MAX),
    updatedAt: serverTimestamp(),
  };

  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      await updateDoc(ref, sanitized);
    } else {
      await setDoc(ref, { ...sanitized, ownerId });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'libraryProfile/main');
  }

  return {
    libraryName: sanitized.libraryName,
    curatorName: sanitized.curatorName,
    curatorBio: sanitized.curatorBio,
    welcomeNote: sanitized.welcomeNote,
    ownerId,
    updatedAt: new Date().toISOString(),
  };
}

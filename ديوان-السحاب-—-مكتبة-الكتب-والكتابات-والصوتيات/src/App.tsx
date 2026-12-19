import { onAuthStateChanged, type User } from 'firebase/auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AudioPlayerBar } from './components/AudioPlayerBar';
import { CatalogSection } from './components/CatalogSection';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Header } from './components/Header';
import { OfflineIndicator } from './components/OfflineIndicator';
import { PublishStudioModal } from './components/PublishStudioModal';
import { ReaderModal } from './components/ReaderModal';
import { ShelvesSection } from './components/ShelvesSection';
import { DEFAULT_PROFILE, SEED_SHELVES, SEED_WORKS } from './data/seedLibrary';
import { auth, signInWithGoogle, signOutUser } from './firebase';
import {
  createCloudShelf,
  deleteCloudWork,
  fetchOwnerPrivateWorks,
  fetchPublicLibraryData,
  publishWorkToCloud,
  saveCloudLibraryProfile,
} from './services/libraryService';
import type {
  LibraryProfile,
  Shelf,
  ShelfDraft,
  Work,
  WorkDraft,
  WorkType,
} from './types/library';
import {
  buildWorkFromDraft,
  filterAndSortWorks,
  generateSafeDocId,
  type LibraryFilterState,
} from './utils/libraryUtils';

const BOOKMARKS_KEY = 'diwan_sahab_bookmarks_v1';
const LOCAL_WORKS_KEY = 'diwan_sahab_local_works_v1';
const LOCAL_SHELVES_KEY = 'diwan_sahab_local_shelves_v1';

function loadJsonStorage<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function LibraryApp() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);

  const [cloudShelves, setCloudShelves] = useState<Shelf[]>([]);
  const [cloudWorks, setCloudWorks] = useState<Work[]>([]);
  const [privateWorks, setPrivateWorks] = useState<Work[]>([]);
  const [profile, setProfile] = useState<LibraryProfile>(DEFAULT_PROFILE);

  const [localShelves, setLocalShelves] = useState<Shelf[]>(() =>
    loadJsonStorage<Shelf[]>(LOCAL_SHELVES_KEY, []),
  );
  const [localWorks, setLocalWorks] = useState<Work[]>(() =>
    loadJsonStorage<Work[]>(LOCAL_WORKS_KEY, []),
  );
  const [deletedSeedIds, setDeletedSeedIds] = useState<string[]>([]);

  const [bookmarkedIds, setBookmarkedIds] = useState<string[]>(() =>
    loadJsonStorage<string[]>(BOOKMARKS_KEY, []),
  );

  const [loadingCloud, setLoadingCloud] = useState(true);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Navigation & Filters
  const [activeSection, setActiveSection] = useState<'shelves' | 'catalog' | 'audio'>('shelves');
  const [filters, setFilters] = useState<LibraryFilterState>({
    type: 'all',
    shelfId: SEED_SHELVES[0]?.id ?? 'all',
    query: '',
    cloudOnly: false,
    sort: 'newest',
  });
  const [showSavedOnly, setShowSavedOnly] = useState(false);

  // Active modals & audio playback
  const [readingWork, setReadingWork] = useState<Work | null>(null);
  const [activeAudio, setActiveAudio] = useState<Work | null>(null);
  const [isAudioPlaying, setIsAudioPlaying] = useState(false);
  const [studioOpen, setStudioOpen] = useState(false);
  const [editingWork, setEditingWork] = useState<Work | null>(null);
  const [studioInitialShelfId, setStudioInitialShelfId] = useState<string | undefined>(undefined);
  const [studioInitialWorkType, setStudioInitialWorkType] = useState<WorkType | undefined>(undefined);
  const [studioInitialTab, setStudioInitialTab] = useState<'publish' | 'manage' | 'settings'>('publish');

  const showToast = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => {
      setToast((curr) => (curr === msg ? null : curr));
    }, 3200);
  }, []);

  // Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
      setAuthReady(true);
    });
    return unsub;
  }, []);

  // Load public Firestore data once on boot
  const loadPublicLibrary = useCallback(async () => {
    setLoadingCloud(true);
    try {
      const data = await fetchPublicLibraryData();
      setCloudShelves(data.shelves);
      setCloudWorks(data.works);
      if (data.profile) {
        setProfile(data.profile);
      }
    } catch {
      // Keep starter anthology available if Firestore has not been populated or offline
    } finally {
      setLoadingCloud(false);
    }
  }, []);

  useEffect(() => {
    void loadPublicLibrary();
  }, [loadPublicLibrary]);

  // Load owner private drafts once auth is ready & user signed in
  useEffect(() => {
    if (!authReady || !user) {
      setPrivateWorks([]);
      return;
    }
    let cancelled = false;
    fetchOwnerPrivateWorks(user.uid)
      .then((ownerDocs) => {
        if (!cancelled) {
          setPrivateWorks(ownerDocs.filter((d) => d.visibility === 'private'));
        }
      })
      .catch(() => {
        if (!cancelled) setPrivateWorks([]);
      });
    return () => {
      cancelled = true;
    };
  }, [authReady, user]);

  // Persist local bookmarks & local preview items
  useEffect(() => {
    try {
      window.localStorage.setItem(BOOKMARKS_KEY, JSON.stringify(bookmarkedIds));
    } catch {
      // ignore quota
    }
  }, [bookmarkedIds]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_WORKS_KEY, JSON.stringify(localWorks));
    } catch {
      // ignore quota
    }
  }, [localWorks]);

  useEffect(() => {
    try {
      window.localStorage.setItem(LOCAL_SHELVES_KEY, JSON.stringify(localShelves));
    } catch {
      // ignore quota
    }
  }, [localShelves]);

  // Merge cloud + local + seed anthology (if cloud is empty, show curated starter anthology seamlessly)
  const hasCloudData = cloudWorks.length > 0 || cloudShelves.length > 0;

  const allShelves = useMemo(() => {
    const map = new Map<string, Shelf>();
    for (const s of SEED_SHELVES) map.set(s.id, s);
    for (const s of cloudShelves) map.set(s.id, s);
    for (const s of localShelves) map.set(s.id, s);
    return Array.from(map.values()).sort((a, b) => a.order - b.order);
  }, [cloudShelves, localShelves]);

  const allWorks = useMemo(() => {
    const base = hasCloudData
      ? [...cloudWorks, ...privateWorks]
      : SEED_WORKS.filter((w) => !deletedSeedIds.includes(w.id));
    const map = new Map<string, Work>();
    for (const w of base) map.set(w.id, w);
    for (const w of localWorks) map.set(w.id, w);
    return Array.from(map.values());
  }, [hasCloudData, cloudWorks, privateWorks, localWorks, deletedSeedIds]);

  // Handle deep-link URL query parameters (?item=<id> or ?shelf=<id>)
  useEffect(() => {
    if (loadingCloud) return;
    const params = new URLSearchParams(window.location.search);
    const itemId = params.get('item');
    const shelfId = params.get('shelf');

    if (shelfId && allShelves.some((s) => s.id === shelfId)) {
      setFilters((f) => ({ ...f, shelfId }));
    }

    if (itemId) {
      const found = allWorks.find((w) => w.id === itemId);
      if (found) {
        setReadingWork(found);
      }
    }
  }, [loadingCloud, allShelves, allWorks]);

  const filteredWorks = useMemo(
    () => filterAndSortWorks(allWorks, filters),
    [allWorks, filters],
  );

  const copyToClipboard = useCallback(
    (url: string, label: string) => {
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(url).catch(() => {});
      }
      showToast(label);
    },
    [showToast],
  );

  const handleShareWork = useCallback(
    (work: Work) => {
      const shareUrl = `${window.location.origin}${window.location.pathname}?item=${encodeURIComponent(work.id)}`;
      copyToClipboard(shareUrl, `تم نسخ رابط مشاركة "${work.title}"`);
    },
    [copyToClipboard],
  );

  const handleShareShelf = useCallback(
    (shelfId: string) => {
      const shareUrl = `${window.location.origin}${window.location.pathname}?shelf=${encodeURIComponent(shelfId)}`;
      copyToClipboard(shareUrl, 'تم نسخ رابط القسم لمشاركته مع أصدقائك');
    },
    [copyToClipboard],
  );

  const handleCopyLibraryLink = useCallback(
    (explicitUrl?: string) => {
      const url = explicitUrl || `${window.location.origin}${window.location.pathname}`;
      copyToClipboard(url, 'تم نسخ رابط المكتبة للمشاركة');
    },
    [copyToClipboard],
  );

  const handleNavigate = (section: 'shelves' | 'catalog' | 'audio') => {
    setActiveSection(section);
    if (section === 'audio') {
      setShowSavedOnly(false);
      setFilters((f) => ({ ...f, type: 'audio', shelfId: 'all' }));
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    if (section === 'catalog') {
      setShowSavedOnly(false);
      setFilters((f) => ({ ...f, type: 'all', shelfId: 'all' }));
      document.getElementById('catalog')?.scrollIntoView({ behavior: 'smooth' });
      return;
    }
    setShowSavedOnly(false);
    setFilters((f) => ({
      ...f,
      type: 'all',
      shelfId: f.shelfId === 'all' ? (allShelves[0]?.id ?? 'all') : f.shelfId,
    }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePlayAudio = (work: Work) => {
    if (activeAudio?.id === work.id) {
      setIsAudioPlaying((p) => !p);
    } else {
      setActiveAudio(work);
      setIsAudioPlaying(true);
    }
  };

  const handleToggleBookmark = (workId: string) => {
    setBookmarkedIds((prev) =>
      prev.includes(workId) ? prev.filter((id) => id !== workId) : [...prev, workId],
    );
  };

  const handleSignIn = async () => {
    setBusy(true);
    try {
      await signInWithGoogle();
      showToast('تم تسجيل الدخول بنجاح — يمكنك النشر السحابي الآن');
    } catch {
      showToast('لم يكتمل تسجيل الدخول عبر Google');
    } finally {
      setBusy(false);
    }
  };

  const handleSignOut = async () => {
    setBusy(true);
    try {
      await signOutUser();
      showToast('تم تسجيل الخروج من الحساب السحابي');
    } finally {
      setBusy(false);
    }
  };

  const handleSubmitWork = async (
    draft: WorkDraft,
    mode: 'cloud' | 'local',
    editingId?: string,
  ) => {
    setBusy(true);
    try {
      const parentShelf = allShelves.find((s) => s.id === draft.shelfId) ?? allShelves[0];

      if (mode === 'cloud' && user && parentShelf) {
        const saved = await publishWorkToCloud(draft, user.uid, parentShelf, editingId);
        if (saved.visibility === 'private') {
          setPrivateWorks((prev) => [saved, ...prev.filter((w) => w.id !== saved.id)]);
          setCloudWorks((prev) => prev.filter((w) => w.id !== saved.id));
        } else {
          setCloudWorks((prev) => [saved, ...prev.filter((w) => w.id !== saved.id)]);
          setPrivateWorks((prev) => prev.filter((w) => w.id !== saved.id));
        }
        if (!cloudShelves.some((s) => s.id === parentShelf.id)) {
          setCloudShelves((prev) => [...prev, { ...parentShelf, source: 'cloud' }]);
        }
        showToast(editingId ? 'تم تحديث الإصدار في السحابة بنجاح' : 'تم نشر الإصدار في السحابة بنجاح');
        setStudioOpen(false);
      } else {
        const built = buildWorkFromDraft(draft, 'local-preview', editingId, 'local');
        setLocalWorks((prev) => [built, ...prev.filter((w) => w.id !== built.id)]);
        showToast(
          editingId
            ? 'تم حفظ التعديل محلياً'
            : 'تمت إضافة الإصدار إلى المكتبة — سجّل الدخول لحفظه سحابياً',
        );
        setStudioOpen(false);
      }
    } catch {
      showToast('تعذّر حفظ الإصدار، يرجى التحقق من الاتصال والصلاحيات');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateShelf = async (draft: ShelfDraft, mode: 'cloud' | 'local') => {
    setBusy(true);
    try {
      const nextOrder = allShelves.length + 1;
      if (mode === 'cloud' && user) {
        const created = await createCloudShelf(draft, user.uid, nextOrder);
        setCloudShelves((prev) => [...prev, created]);
        showToast(`تم إنشاء رف "${created.title}" في السحابة`);
      } else {
        const created: Shelf = {
          id: generateSafeDocId('shelf'),
          title: draft.title.trim(),
          description: draft.description.trim(),
          category: draft.category,
          order: nextOrder,
          visibility: draft.visibility,
          ownerId: 'local-preview',
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          source: 'local',
        };
        setLocalShelves((prev) => [...prev, created]);
        showToast(`تم إضافة رف "${created.title}" محلياً`);
      }
    } catch {
      showToast('تعذّر إنشاء الرف الجديد');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteWork = async (work: Work) => {
    setBusy(true);
    try {
      if (work.source === 'cloud' && user) {
        await deleteCloudWork(work.id);
        setCloudWorks((prev) => prev.filter((w) => w.id !== work.id));
        setPrivateWorks((prev) => prev.filter((w) => w.id !== work.id));
        showToast(`تم حذف "${work.title}" من السحابة`);
      } else if (work.source === 'local') {
        setLocalWorks((prev) => prev.filter((w) => w.id !== work.id));
        showToast(`تم حذف "${work.title}"`);
      } else {
        setDeletedSeedIds((prev) => [...prev, work.id]);
        showToast(`تم إخفاء "${work.title}" من العرض`);
      }
      if (readingWork?.id === work.id) setReadingWork(null);
      if (activeAudio?.id === work.id) {
        setActiveAudio(null);
        setIsAudioPlaying(false);
      }
    } catch {
      showToast('تعذّر حذف هذا الإصدار');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveProfile = async (
    next: Omit<LibraryProfile, 'ownerId' | 'updatedAt'>,
    mode: 'cloud' | 'local',
  ) => {
    setBusy(true);
    try {
      if (mode === 'cloud' && user) {
        const saved = await saveCloudLibraryProfile(next, user.uid);
        setProfile(saved);
        showToast('تم حفظ إعدادات المكتبة في السحابة');
      } else {
        setProfile((prev) => ({ ...prev, ...next }));
        showToast('تم تحديث إعدادات المكتبة محلياً');
      }
    } catch {
      showToast('تعذّر حفظ إعدادات المكتبة');
    } finally {
      setBusy(false);
    }
  };

  const handleImportStarterToCloud = async () => {
    if (!user) return;
    setBusy(true);
    try {
      for (const shelf of SEED_SHELVES) {
        await createCloudShelf(
          {
            title: shelf.title,
            description: shelf.description,
            category: shelf.category,
            visibility: 'public',
          },
          user.uid,
          shelf.order,
          shelf.id,
        );
      }
      await loadPublicLibrary();
      showToast('تم حفظ الأقسام السبعة في السحابة بنجاح');
    } catch {
      showToast('تعذّر حفظ الأقسام في السحابة');
    } finally {
      setBusy(false);
    }
  };

  const activeShelfForReader = readingWork
    ? allShelves.find((s) => s.id === readingWork.shelfId)
    : undefined;

  return (
    <div
      dir="rtl"
      className={`min-h-screen bg-[#F9F9F7] text-[#111315] flex flex-col ${
        activeAudio ? 'pb-20' : ''
      }`}
    >
      <Header
        libraryName={profile.libraryName}
        activeSection={activeSection}
        onNavigate={handleNavigate}
        onOpenStudio={() => {
          setEditingWork(null);
          setStudioInitialShelfId(filters.shelfId !== 'all' ? filters.shelfId : allShelves[0]?.id);
          setStudioInitialWorkType(undefined);
          setStudioInitialTab('publish');
          setStudioOpen(true);
        }}
      />

      <main className="flex-1">
        <ShelvesSection
          shelves={allShelves}
          works={allWorks}
          selectedShelfId={filters.shelfId}
          onSelectShelf={(shelfId) => {
            setShowSavedOnly(false);
            setFilters((prev) => ({ ...prev, shelfId, type: 'all' }));
            setActiveSection(shelfId === 'all' ? 'catalog' : 'shelves');
          }}
          onShareShelf={handleShareShelf}
          onShareLibrary={() => handleCopyLibraryLink()}
          onOpenNewSection={() => {
            setEditingWork(null);
            setStudioInitialTab('manage');
            setStudioOpen(true);
          }}
        />

        <CatalogSection
          works={filteredWorks}
          shelves={allShelves}
          filters={filters}
          bookmarkedIds={bookmarkedIds}
          activeAudioId={activeAudio?.id ?? null}
          isAudioPlaying={isAudioPlaying}
          showSavedOnly={showSavedOnly}
          onChangeFilters={(patch) => setFilters((prev) => ({ ...prev, ...patch }))}
          onToggleSavedOnly={() => setShowSavedOnly((prev) => !prev)}
          onResetFilters={() => {
            setShowSavedOnly(false);
            setFilters({
              type: 'all',
              shelfId: allShelves[0]?.id ?? 'all',
              query: '',
              cloudOnly: false,
              sort: 'newest',
            });
          }}
          onOpenWork={(work) => setReadingWork(work)}
          onPlayAudio={handlePlayAudio}
          onToggleBookmark={handleToggleBookmark}
          onShareWork={handleShareWork}
          onShareShelf={handleShareShelf}
          onAddToSection={(shelfId, type) => {
            setEditingWork(null);
            setStudioInitialShelfId(shelfId);
            setStudioInitialWorkType(type);
            setStudioInitialTab('publish');
            setStudioOpen(true);
          }}
        />
      </main>

      {/* Minimal Footer */}
      <footer className="border-t border-[#E3E2DC] bg-white">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-5 flex flex-wrap items-center justify-between gap-4">
          <p className="font-editorial text-lg font-bold text-[#111315]">
            {profile.libraryName}
          </p>

          <div className="flex items-center gap-5 text-xs font-medium text-[#4B525E]">
            <button
              type="button"
              onClick={() => handleCopyLibraryLink()}
              className="hover:text-[#111315] transition-colors whitespace-nowrap"
            >
              نسخ رابط المكتبة
            </button>
            <button
              type="button"
              onClick={() => {
                setEditingWork(null);
                setStudioInitialTab('publish');
                setStudioOpen(true);
              }}
              className="hover:text-[#1B3B6F] transition-colors whitespace-nowrap"
            >
              إضافة ونشر
            </button>
          </div>
        </div>
      </footer>

      {/* Reading Room Modal */}
      <ReaderModal
        work={readingWork}
        shelf={activeShelfForReader}
        canEdit={Boolean(
          readingWork && (readingWork.source === 'local' || (user && readingWork.ownerId === user.uid)),
        )}
        onClose={() => setReadingWork(null)}
        onPlayAudio={(w) => {
          handlePlayAudio(w);
        }}
        onShareWork={handleShareWork}
        onEditWork={(w) => {
          setReadingWork(null);
          setEditingWork(w);
          setStudioOpen(true);
        }}
      />

      {/* Persistent Audio Player */}
      <AudioPlayerBar
        track={activeAudio}
        isPlaying={isAudioPlaying}
        onTogglePlay={() => setIsAudioPlaying((p) => !p)}
        onPause={() => setIsAudioPlaying(false)}
        onOpenNotes={(w) => setReadingWork(w)}
        onClose={() => {
          setActiveAudio(null);
          setIsAudioPlaying(false);
        }}
      />

      {/* Publishing Studio Modal */}
      <PublishStudioModal
        open={studioOpen}
        user={user}
        shelves={allShelves}
        works={allWorks}
        profile={profile}
        editingWork={editingWork}
        initialShelfId={studioInitialShelfId}
        initialWorkType={studioInitialWorkType}
        initialTab={studioInitialTab}
        hasCloudData={hasCloudData}
        busy={busy}
        onClose={() => {
          setStudioOpen(false);
          setEditingWork(null);
          setStudioInitialShelfId(undefined);
          setStudioInitialWorkType(undefined);
          setStudioInitialTab('publish');
        }}
        onSignIn={handleSignIn}
        onSignOut={handleSignOut}
        onSubmitWork={handleSubmitWork}
        onCreateShelf={handleCreateShelf}
        onDeleteWork={handleDeleteWork}
        onSelectEditWork={(w) => setEditingWork(w)}
        onSaveProfile={handleSaveProfile}
        onImportStarterToCloud={handleImportStarterToCloud}
        onCopyShareLink={handleCopyLibraryLink}
      />

      {/* Subtle Toast Feedback */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed left-1/2 -translate-x-1/2 z-50 px-5 py-2.5 bg-[#111315] text-white text-xs sm:text-sm font-medium rounded-lg shadow-lg text-center max-w-[90vw] sm:max-w-lg leading-relaxed ${
            activeAudio ? 'bottom-20' : 'bottom-6'
          }`}
        >
          {toast}
        </div>
      )}

      <OfflineIndicator />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <LibraryApp />
    </ErrorBoundary>
  );
}

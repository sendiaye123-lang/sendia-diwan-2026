import type { User } from 'firebase/auth';
import {
  Check,
  Cloud,
  CloudUpload,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  Share2,
  Trash2,
  X,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type {
  LibraryProfile,
  Shelf,
  ShelfCategory,
  ShelfDraft,
  Visibility,
  Work,
  WorkDraft,
  WorkType,
} from '../types/library';
import { resolveCloudLink } from '../utils/cloudResolver';
import {
  getWorkTypeLabel,
  validateShelfDraft,
  validateWorkDraft,
} from '../utils/libraryUtils';

interface PublishStudioModalProps {
  open: boolean;
  user: User | null;
  shelves: Shelf[];
  works: Work[];
  profile: LibraryProfile;
  editingWork: Work | null;
  initialShelfId?: string;
  initialWorkType?: WorkType;
  initialTab?: 'publish' | 'manage' | 'settings';
  hasCloudData: boolean;
  busy: boolean;
  onClose: () => void;
  onSignIn: () => Promise<void>;
  onSignOut: () => Promise<void>;
  onSubmitWork: (draft: WorkDraft, mode: 'cloud' | 'local', editingId?: string) => Promise<void>;
  onCreateShelf: (draft: ShelfDraft, mode: 'cloud' | 'local') => Promise<void>;
  onDeleteWork: (work: Work) => Promise<void>;
  onSelectEditWork: (work: Work | null) => void;
  onSaveProfile: (next: Omit<LibraryProfile, 'ownerId' | 'updatedAt'>, mode: 'cloud' | 'local') => Promise<void>;
  onImportStarterToCloud: () => Promise<void>;
  onCopyShareLink: (url?: string) => void;
}

const emptyDraft = (
  defaultShelfId: string,
  defaultAuthor: string,
  defaultType: WorkType = 'book',
): WorkDraft => ({
  title: '',
  subtitle: '',
  description: '',
  type: defaultType,
  shelfId: defaultShelfId,
  authorName: defaultAuthor,
  coverUrl: '',
  cloudUrl: '',
  content: '',
  durationMinutes: '',
  pageCount: '',
  tagsInput: '',
  visibility: 'public',
  featured: false,
});

export function PublishStudioModal({
  open,
  user,
  shelves,
  works,
  profile,
  editingWork,
  initialShelfId,
  initialWorkType,
  initialTab = 'publish',
  hasCloudData,
  busy,
  onClose,
  onSignIn,
  onSignOut,
  onSubmitWork,
  onCreateShelf,
  onDeleteWork,
  onSelectEditWork,
  onSaveProfile,
  onImportStarterToCloud,
  onCopyShareLink,
}: PublishStudioModalProps) {
  const [tab, setTab] = useState<'publish' | 'manage' | 'settings'>('publish');
  const [draft, setDraft] = useState<WorkDraft>(() =>
    emptyDraft(
      initialShelfId || shelves[0]?.id || '',
      user?.displayName ?? 'إعداد المكتبة',
      initialWorkType ?? 'book',
    ),
  );
  const [errors, setErrors] = useState<Record<string, string>>({});

  // New shelf form state
  const [shelfDraft, setShelfDraft] = useState<ShelfDraft>({
    title: '',
    description: '',
    category: 'mixed',
    visibility: 'public',
  });
  const [shelfErrors, setShelfErrors] = useState<Record<string, string>>({});

  // Profile form state
  const [profileForm, setProfileForm] = useState({
    libraryName: profile.libraryName,
    curatorName: profile.curatorName,
    curatorBio: profile.curatorBio,
    welcomeNote: profile.welcomeNote,
  });
  const [copiedUrl, setCopiedUrl] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingWork) {
      setTab('publish');
      setDraft({
        title: editingWork.title,
        subtitle: editingWork.subtitle,
        description: editingWork.description,
        type: editingWork.type,
        shelfId: editingWork.shelfId,
        authorName: editingWork.authorName,
        coverUrl: editingWork.coverUrl,
        cloudUrl: editingWork.cloudUrl,
        content: editingWork.content,
        durationMinutes:
          editingWork.durationSec > 0 ? String(Math.round(editingWork.durationSec / 60)) : '',
        pageCount: editingWork.pageCount > 0 ? String(editingWork.pageCount) : '',
        tagsInput: editingWork.tags.join('، '),
        visibility: editingWork.visibility,
        featured: editingWork.featured,
      });
      setErrors({});
    } else {
      setTab(initialTab);
      setDraft(
        emptyDraft(
          initialShelfId && shelves.some((s) => s.id === initialShelfId)
            ? initialShelfId
            : shelves[0]?.id ?? '',
          user?.displayName ?? 'إعداد المكتبة',
          initialWorkType ?? 'book',
        ),
      );
      setErrors({});
    }
  }, [open, editingWork, initialShelfId, initialWorkType, initialTab, shelves, user?.displayName]);

  useEffect(() => {
    setProfileForm({
      libraryName: profile.libraryName,
      curatorName: profile.curatorName,
      curatorBio: profile.curatorBio,
      welcomeNote: profile.welcomeNote,
    });
  }, [profile]);

  if (!open) return null;

  const cloudPreview = resolveCloudLink(draft.cloudUrl, draft.type);

  const handleWorkFormSubmit = async (mode: 'cloud' | 'local') => {
    const validation = validateWorkDraft(draft, shelves);
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    await onSubmitWork(draft, mode, editingWork?.id);
    onSelectEditWork(null);
    setDraft(emptyDraft(shelves[0]?.id ?? '', user?.displayName ?? 'إعداد المكتبة'));
  };

  const handleShelfSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validation = validateShelfDraft(shelfDraft);
    if (!validation.valid) {
      setShelfErrors(validation.errors);
      return;
    }
    setShelfErrors({});
    await onCreateShelf(shelfDraft, user ? 'cloud' : 'local');
    setShelfDraft({ title: '', description: '', category: 'mixed', visibility: 'public' });
  };

  const handleProfileSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!profileForm.libraryName.trim() || !profileForm.curatorName.trim()) return;
    await onSaveProfile(profileForm, user ? 'cloud' : 'local');
  };

  const publicUrl =
    typeof window !== 'undefined' ? `${window.location.origin}${window.location.pathname}` : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="studio-heading"
      className="fixed inset-0 z-50 bg-[#111315]/55 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 lg:p-6"
    >
      <div className="bg-[#F9F9F7] w-full max-w-4xl h-full sm:h-[92vh] sm:rounded-xl border border-[#E3E2DC] flex flex-col overflow-hidden shadow-xl">
        {/* Studio Header */}
        <div className="px-5 sm:px-7 py-4 bg-white border-b border-[#E3E2DC] flex items-center justify-between gap-4 shrink-0">
          <div>
            <h2 id="studio-heading" className="font-editorial text-2xl font-bold text-[#111315]">
              {editingWork ? 'تعديل الإصدار المنشور' : 'استوديو النشر السحابي'}
            </h2>
            <p className="text-xs text-[#666E7A] mt-0.5">
              أضف كتاباتك، كتبك، وروابطك الصوتية من السحاب لمشاركتها مع أصدقائك وزملائك
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="إغلاق استوديو النشر"
            className="p-2 text-[#111315] hover:bg-[#ECEBE5] rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Cloud Auth Status Bar */}
        <div className="px-5 sm:px-7 py-3 bg-[#F2F1EC] border-b border-[#E3E2DC] flex flex-wrap items-center justify-between gap-3 shrink-0">
          {user ? (
            <>
              <div className="flex items-center gap-2 text-xs sm:text-sm text-[#14532D] font-medium">
                <Cloud className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  متصل بالحساب السحابي: {user.displayName || user.email} — كل نشر يُحفظ دائماً لجميع الزوار
                </span>
              </div>
              <button
                type="button"
                onClick={() => void onSignOut()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#4B525E] hover:text-[#111315] bg-white border border-[#D8D6CE] rounded-lg whitespace-nowrap"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تسجيل الخروج</span>
              </button>
            </>
          ) : (
            <>
              <p className="text-xs sm:text-sm text-[#4B525E]">
                سجّل الدخول بحساب Google للنشر السحابي الدائم ومشاركة مكتبتك مع الجميع، أو جرّب النشر محلياً الآن.
              </p>
              <button
                type="button"
                onClick={() => void onSignIn()}
                disabled={busy}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg whitespace-nowrap min-h-[38px]"
              >
                <LogIn className="w-3.5 h-3.5" aria-hidden="true" />
                <span>تسجيل الدخول عبر Google</span>
              </button>
            </>
          )}
        </div>

        {/* Studio Tabs */}
        <div
          role="tablist"
          aria-label="أقسام استوديو النشر"
          className="px-5 sm:px-7 pt-3 bg-white border-b border-[#E3E2DC] flex items-center gap-6 overflow-x-auto shrink-0"
        >
          {[
            { id: 'publish' as const, label: editingWork ? 'تعديل العمل' : 'نشر عمل جديد' },
            { id: 'manage' as const, label: `إدارة الأقسام والمحتوى (${works.length})` },
            { id: 'settings' as const, label: 'إعدادات المكتبة والمشاركة' },
          ].map((item) => (
            <button
              key={item.id}
              type="button"
              role="tab"
              aria-selected={tab === item.id}
              onClick={() => setTab(item.id)}
              className={`pb-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                tab === item.id
                  ? 'border-[#1B3B6F] text-[#111315]'
                  : 'border-transparent text-[#666E7A] hover:text-[#111315]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        {/* Tab Panels */}
        <div className="flex-1 overflow-y-auto px-5 sm:px-7 py-6">
          {tab === 'publish' && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                void handleWorkFormSubmit(user ? 'cloud' : 'local');
              }}
              noValidate
              className="space-y-6 max-w-3xl mx-auto"
            >
              {/* Type Selector */}
              <div>
                <span className="block text-sm font-medium text-[#111315] mb-2">نوع الإصدار</span>
                <div className="inline-flex items-center gap-1 p-1 bg-[#ECEBE5] rounded-lg">
                  {(
                    [
                      { id: 'book', label: 'كتاب / PDF سحابي' },
                      { id: 'article', label: 'كتابة ومقال' },
                      { id: 'audio', label: 'تسجيل صوتي / بودكاست' },
                    ] as { id: WorkType; label: string }[]
                  ).map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setDraft((d) => ({ ...d, type: opt.id }))}
                      className={`px-3.5 py-2 text-xs sm:text-sm font-medium rounded-md transition-colors whitespace-nowrap ${
                        draft.type === opt.id
                          ? 'bg-white text-[#111315] shadow-xs'
                          : 'text-[#4B525E] hover:text-[#111315]'
                      }`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Title + Subtitle */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="work-title" className="block text-sm font-medium text-[#111315] mb-1.5">
                    عنوان الإصدار *
                  </label>
                  <input
                    id="work-title"
                    type="text"
                    value={draft.title}
                    onChange={(e) => {
                      setDraft((d) => ({ ...d, title: e.target.value }));
                      if (errors.title) setErrors((prev) => ({ ...prev, title: '' }));
                    }}
                    placeholder="مثال: مذكرات في القراءة السريعة"
                    className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] focus:outline-none"
                  />
                  {errors.title && (
                    <p role="alert" className="mt-1.5 text-xs text-red-700">
                      {errors.title}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="work-subtitle" className="block text-sm font-medium text-[#111315] mb-1.5">
                    عنوان فرعي أو رقم الحلقة (اختياري)
                  </label>
                  <input
                    id="work-subtitle"
                    type="text"
                    value={draft.subtitle}
                    onChange={(e) => setDraft((d) => ({ ...d, subtitle: e.target.value }))}
                    placeholder="مثال: الجزء الأول — نسخة منقّحة"
                    className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] focus:outline-none"
                  />
                </div>
              </div>

              {/* Author + Shelf */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="work-author" className="block text-sm font-medium text-[#111315] mb-1.5">
                    اسم الكاتب أو المتحدث *
                  </label>
                  <input
                    id="work-author"
                    type="text"
                    value={draft.authorName}
                    onChange={(e) => {
                      setDraft((d) => ({ ...d, authorName: e.target.value }));
                      if (errors.authorName) setErrors((prev) => ({ ...prev, authorName: '' }));
                    }}
                    placeholder="اسمك أو اسم المؤلف"
                    className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] focus:outline-none"
                  />
                  {errors.authorName && (
                    <p role="alert" className="mt-1.5 text-xs text-red-700">
                      {errors.authorName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="work-shelf" className="block text-sm font-medium text-[#111315] mb-1.5">
                    القسم *
                  </label>
                  <select
                    id="work-shelf"
                    value={draft.shelfId}
                    onChange={(e) => {
                      setDraft((d) => ({ ...d, shelfId: e.target.value }));
                      if (errors.shelfId) setErrors((prev) => ({ ...prev, shelfId: '' }));
                    }}
                    className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] focus:outline-none"
                  >
                    {shelves.map((s, idx) => (
                      <option key={s.id} value={s.id}>
                        {idx + 1}. {s.title}
                      </option>
                    ))}
                  </select>
                  {errors.shelfId && (
                    <p role="alert" className="mt-1.5 text-xs text-red-700">
                      {errors.shelfId}
                    </p>
                  )}
                </div>
              </div>

              {/* Smart Cloud URL Resolver Input */}
              <div className="bg-white border border-[#E3E2DC] rounded-xl p-4 space-y-3">
                <label htmlFor="work-cloud-url" className="block text-sm font-medium text-[#111315]">
                  الرابط السحابي للملف الكبير (Google Drive، Dropbox، OneDrive، Archive.org، SoundCloud، MP3/PDF)
                </label>
                <input
                  id="work-cloud-url"
                  type="url"
                  dir="ltr"
                  value={draft.cloudUrl}
                  onChange={(e) => {
                    setDraft((d) => ({ ...d, cloudUrl: e.target.value }));
                    if (errors.cloudUrl || errors.content) {
                      setErrors((prev) => ({ ...prev, cloudUrl: '', content: '' }));
                    }
                  }}
                  placeholder="https://drive.google.com/file/d/.../view"
                  className="w-full bg-[#F9F9F7] border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] text-left focus:outline-none"
                />
                {draft.cloudUrl.trim() && (
                  <div
                    data-testid="cloud-link-status"
                    className={`text-xs leading-relaxed ${
                      cloudPreview.valid ? 'text-[#14532D]' : 'text-red-700'
                    }`}
                  >
                    {cloudPreview.valid ? (
                      <span>
                        المصدر المكتشف: <strong>{cloudPreview.providerLabel}</strong> — {cloudPreview.hintAr}
                      </span>
                    ) : (
                      <span>{cloudPreview.error}</span>
                    )}
                  </div>
                )}
                {errors.cloudUrl && (
                  <p role="alert" className="text-xs text-red-700">
                    {errors.cloudUrl}
                  </p>
                )}
              </div>

              {/* Description */}
              <div>
                <label htmlFor="work-desc" className="block text-sm font-medium text-[#111315] mb-1.5">
                  نبذة تعريفية للأصدقاء والزملاء
                </label>
                <textarea
                  id="work-desc"
                  rows={2}
                  value={draft.description}
                  onChange={(e) => {
                    setDraft((d) => ({ ...d, description: e.target.value }));
                    if (errors.description) setErrors((prev) => ({ ...prev, description: '' }));
                  }}
                  placeholder="ملخص قصير يظهر في البطاقة قبل الفتح..."
                  className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] focus:outline-none"
                />
                {errors.description && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.description}
                  </p>
                )}
              </div>

              {/* Full Text Content / Audio Notes */}
              <div>
                <label htmlFor="work-content" className="block text-sm font-medium text-[#111315] mb-1.5">
                  {draft.type === 'audio'
                    ? 'محاور الحلقة أو التفريغ النصي (اختياري)'
                    : 'نص الكتابة أو مقتطفات الكتاب (يمكنك استخدام ### للعناوين الفرعية)'}
                </label>
                <textarea
                  id="work-content"
                  rows={6}
                  value={draft.content}
                  onChange={(e) => {
                    setDraft((d) => ({ ...d, content: e.target.value }));
                    if (errors.content) setErrors((prev) => ({ ...prev, content: '' }));
                  }}
                  placeholder="اكتب النص الكامل هنا ليُقرأ داخل غرفة القراءة..."
                  className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] leading-relaxed focus:outline-none"
                />
                {errors.content && (
                  <p role="alert" className="mt-1.5 text-xs text-red-700">
                    {errors.content}
                  </p>
                )}
              </div>

              {/* Metadata Row: Duration/Pages + Tags + Visibility */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                {draft.type === 'audio' ? (
                  <div>
                    <label htmlFor="work-duration" className="block text-sm font-medium text-[#111315] mb-1.5">
                      المدة بالدقائق
                    </label>
                    <input
                      id="work-duration"
                      type="number"
                      min={0}
                      max={1440}
                      value={draft.durationMinutes}
                      onChange={(e) => setDraft((d) => ({ ...d, durationMinutes: e.target.value }))}
                      placeholder="30"
                      className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] tabular-nums focus:outline-none"
                    />
                    {errors.durationMinutes && (
                      <p role="alert" className="mt-1 text-xs text-red-700">
                        {errors.durationMinutes}
                      </p>
                    )}
                  </div>
                ) : (
                  <div>
                    <label htmlFor="work-pages" className="block text-sm font-medium text-[#111315] mb-1.5">
                      عدد الصفحات (تقريباً)
                    </label>
                    <input
                      id="work-pages"
                      type="number"
                      min={0}
                      max={5000}
                      value={draft.pageCount}
                      onChange={(e) => setDraft((d) => ({ ...d, pageCount: e.target.value }))}
                      placeholder="120"
                      className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] tabular-nums focus:outline-none"
                    />
                    {errors.pageCount && (
                      <p role="alert" className="mt-1 text-xs text-red-700">
                        {errors.pageCount}
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label htmlFor="work-tags" className="block text-sm font-medium text-[#111315] mb-1.5">
                    كلمات مفتاحية (بفاصلة)
                  </label>
                  <input
                    id="work-tags"
                    type="text"
                    value={draft.tagsInput}
                    onChange={(e) => setDraft((d) => ({ ...d, tagsInput: e.target.value }))}
                    placeholder="أدب، فكر، صوتيات"
                    className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="work-visibility" className="block text-sm font-medium text-[#111315] mb-1.5">
                    حالة الظهور
                  </label>
                  <select
                    id="work-visibility"
                    value={draft.visibility}
                    onChange={(e) =>
                      setDraft((d) => ({ ...d, visibility: e.target.value as Visibility }))
                    }
                    className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-3.5 py-2.5 text-sm text-[#111315] focus:outline-none"
                  >
                    <option value="public">عام — متاح للأصدقاء والزملاء</option>
                    <option value="private">مسودة خاصة (لي فقط)</option>
                  </select>
                </div>
              </div>

              <label className="inline-flex items-center gap-2.5 text-sm text-[#111315] cursor-pointer">
                <input
                  type="checkbox"
                  checked={draft.featured}
                  onChange={(e) => setDraft((d) => ({ ...d, featured: e.target.checked }))}
                  className="w-4 h-4 accent-[#1B3B6F] rounded"
                />
                <span>تثبيت كإصدار مختار في واجهة المكتبة</span>
              </label>

              {/* Submit Buttons */}
              <div className="pt-4 border-t border-[#E3E2DC] flex flex-wrap items-center gap-3">
                {user ? (
                  <button
                    type="submit"
                    disabled={busy}
                    className="inline-flex items-center gap-2 px-6 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] disabled:opacity-60 rounded-lg transition-colors min-h-[44px]"
                  >
                    <CloudUpload className="w-4 h-4" aria-hidden="true" />
                    <span>
                      {busy
                        ? 'جاري الحفظ السحابي...'
                        : editingWork
                          ? 'حفظ التعديلات في السحابة'
                          : 'نشر في المكتبة السحابية'}
                    </span>
                  </button>
                ) : (
                  <>
                    <button
                      type="submit"
                      disabled={busy}
                      className="px-6 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg transition-colors min-h-[44px]"
                    >
                      {editingWork ? 'حفظ التعديل محلياً' : 'نشر ومعاينة فورية في المكتبة'}
                    </button>
                    <button
                      type="button"
                      onClick={() => void onSignIn()}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#111315] bg-white hover:bg-[#F2F1EC] border border-[#D8D6CE] rounded-lg min-h-[44px]"
                    >
                      <LogIn className="w-4 h-4" aria-hidden="true" />
                      <span>تسجيل الدخول للنشر السحابي الدائم</span>
                    </button>
                  </>
                )}

                {editingWork && (
                  <button
                    type="button"
                    onClick={() => onSelectEditWork(null)}
                    className="px-4 py-2.5 text-sm text-[#4B525E] hover:text-[#111315]"
                  >
                    إلغاء التعديل
                  </button>
                )}
              </div>
            </form>
          )}

          {tab === 'manage' && (
            <div className="space-y-8">
              {/* Guarded one-click starter import when signed in & cloud empty */}
              {user && !hasCloudData && (
                <div className="bg-white border border-[#D8D6CE] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <h3 className="font-editorial text-xl font-bold text-[#111315]">
                      حفظ الأقسام السبعة في السحابة
                    </h3>
                    <p className="text-xs sm:text-sm text-[#4B525E]">
                      يمكنك حفظ الأقسام السبعة الآن أو البدء مباشرة بنشر أول كتاب أو تسجيل صوتي وسيُحفظ قسمه تلقائياً.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void onImportStarterToCloud()}
                    className="px-4 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg whitespace-nowrap shrink-0 min-h-[44px]"
                  >
                    حفظ الأقسام السبعة سحابياً
                  </button>
                </div>
              )}

              {/* Create New Section */}
              <form
                onSubmit={handleShelfSubmit}
                noValidate
                className="bg-white border border-[#E3E2DC] rounded-xl p-5 space-y-4"
              >
                <h3 className="font-editorial text-xl font-bold text-[#111315]">
                  إضافة قسم جديد للمكتبة
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div className="sm:col-span-2">
                    <label htmlFor="new-shelf-title" className="block text-xs font-medium text-[#4B525E] mb-1">
                      اسم القسم *
                    </label>
                    <input
                      id="new-shelf-title"
                      type="text"
                      value={shelfDraft.title}
                      onChange={(e) => setShelfDraft((s) => ({ ...s, title: e.target.value }))}
                      placeholder="مثال: بحوث جامعية، قصائد مسموعة..."
                      className="w-full bg-[#F9F9F7] border border-[#D8D6CE] rounded-lg px-3 py-2 text-sm focus:border-[#1B3B6F] focus:outline-none"
                    />
                    {shelfErrors.title && (
                      <p role="alert" className="mt-1 text-xs text-red-700">
                        {shelfErrors.title}
                      </p>
                    )}
                  </div>
                  <div>
                    <label htmlFor="new-shelf-category" className="block text-xs font-medium text-[#4B525E] mb-1">
                      نوع المحتوى في القسم
                    </label>
                    <select
                      id="new-shelf-category"
                      value={shelfDraft.category}
                      onChange={(e) =>
                        setShelfDraft((s) => ({ ...s, category: e.target.value as ShelfCategory }))
                      }
                      className="w-full bg-[#F9F9F7] border border-[#D8D6CE] rounded-lg px-3 py-2 text-sm focus:border-[#1B3B6F] focus:outline-none"
                    >
                      <option value="mixed">كتب وصوتيات جنباً إلى جنب</option>
                      <option value="books">كتب ومخطوطات</option>
                      <option value="articles">كتابات ومقالات</option>
                      <option value="audio">صوتيات ومحاضرات</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label htmlFor="new-shelf-desc" className="block text-xs font-medium text-[#4B525E] mb-1">
                    وصف مختصر للقسم
                  </label>
                  <input
                    id="new-shelf-desc"
                    type="text"
                    value={shelfDraft.description}
                    onChange={(e) => setShelfDraft((s) => ({ ...s, description: e.target.value }))}
                    placeholder="نبذة قصيرة توضّح للزوار ما يجمع هذا القسم..."
                    className="w-full bg-[#F9F9F7] border border-[#D8D6CE] rounded-lg px-3 py-2 text-sm focus:border-[#1B3B6F] focus:outline-none"
                  />
                </div>
                <button
                  type="submit"
                  disabled={busy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg min-h-[40px]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>إضافة القسم</span>
                </button>
              </form>

              {/* Existing Works Management List */}
              <div className="space-y-3">
                <h3 className="font-editorial text-xl font-bold text-[#111315]">
                  الإصدارات الحالية ({works.length})
                </h3>
                {works.length === 0 ? (
                  <p className="text-sm text-[#666E7A] bg-white border border-dashed border-[#D2D0C7] rounded-xl px-4 py-6 text-center">
                    لا توجد إصدارات منشورة بعد. أضف أول كتاب أو مقال أو تسجيل صوتي من تبويب «نشر عمل جديد».
                  </p>
                ) : (
                  <div className="divide-y divide-[#E3E2DC] bg-white border border-[#E3E2DC] rounded-xl overflow-hidden">
                    {works.map((w) => (
                      <div
                        key={w.id}
                        className="px-4 py-3.5 flex items-center justify-between gap-4"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#111315] truncate">{w.title}</p>
                          <p className="text-xs text-[#666E7A] mt-0.5">
                            {getWorkTypeLabel(w.type)} · {w.visibility === 'private' ? 'خاص' : 'عام'}
                            {w.source === 'cloud' ? ' · محفوظ سحابياً' : w.source === 'local' ? ' · معاينة محلية' : ''}
                          </p>
                        </div>
                        <div className="flex items-center gap-1 shrink-0">
                          <button
                            type="button"
                            onClick={() => {
                              onSelectEditWork(w);
                              setTab('publish');
                            }}
                            aria-label={`تعديل ${w.title}`}
                            className="p-2 text-[#4B525E] hover:text-[#1B3B6F] rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
                          >
                            <Pencil className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => void onDeleteWork(w)}
                            aria-label={`حذف ${w.title}`}
                            className="p-2 text-[#4B525E] hover:text-red-700 rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {tab === 'settings' && (
            <div className="space-y-8 max-w-2xl">
              {/* Public Share Card */}
              <div className="bg-white border border-[#E3E2DC] rounded-xl p-5 space-y-3">
                <h3 className="font-editorial text-xl font-bold text-[#111315]">
                  رابط مشاركة المكتبة مع الأصدقاء والزملاء
                </h3>
                <p className="text-sm text-[#4B525E] leading-relaxed">
                  أرسل هذا الرابط عبر واتساب أو تيليجرام أو البريد الإلكتروني ليصل أصدقاؤك مباشرة إلى كل كتبك وكتاباتك وصوتياتك دون حاجة لتسجيل الدخول.
                </p>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    dir="ltr"
                    value={publicUrl}
                    aria-label="الرابط العام للمكتبة"
                    className="flex-1 bg-[#F9F9F7] border border-[#D8D6CE] rounded-lg px-3 py-2 text-xs text-[#4B525E] text-left"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      onCopyShareLink(publicUrl);
                      setCopiedUrl(true);
                      window.setTimeout(() => setCopiedUrl(false), 2000);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg whitespace-nowrap min-h-[40px]"
                  >
                    {copiedUrl ? (
                      <>
                        <Check className="w-4 h-4" />
                        <span>تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4" />
                        <span>نسخ الرابط</span>
                      </>
                    )}
                  </button>
                </div>
              </div>

              {/* Library Identity Form */}
              <form onSubmit={handleProfileSubmit} className="space-y-4">
                <h3 className="font-editorial text-xl font-bold text-[#111315]">
                  هوية المكتبة وكلمة الترحيب
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="profile-lib-name" className="block text-sm font-medium text-[#111315] mb-1">
                      اسم المكتبة
                    </label>
                    <input
                      id="profile-lib-name"
                      type="text"
                      value={profileForm.libraryName}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, libraryName: e.target.value }))
                      }
                      className="w-full bg-white border border-[#D8D6CE] rounded-lg px-3.5 py-2.5 text-sm focus:border-[#1B3B6F] focus:outline-none"
                    />
                  </div>
                  <div>
                    <label htmlFor="profile-curator" className="block text-sm font-medium text-[#111315] mb-1">
                      اسم صاحب المكتبة
                    </label>
                    <input
                      id="profile-curator"
                      type="text"
                      value={profileForm.curatorName}
                      onChange={(e) =>
                        setProfileForm((p) => ({ ...p, curatorName: e.target.value }))
                      }
                      className="w-full bg-white border border-[#D8D6CE] rounded-lg px-3.5 py-2.5 text-sm focus:border-[#1B3B6F] focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="profile-welcome" className="block text-sm font-medium text-[#111315] mb-1">
                    رسالة الترحيب بالزوار والأصدقاء
                  </label>
                  <textarea
                    id="profile-welcome"
                    rows={3}
                    value={profileForm.welcomeNote}
                    onChange={(e) =>
                      setProfileForm((p) => ({ ...p, welcomeNote: e.target.value }))
                    }
                    className="w-full bg-white border border-[#D8D6CE] rounded-lg px-3.5 py-2.5 text-sm focus:border-[#1B3B6F] focus:outline-none"
                  />
                </div>

                <button
                  type="submit"
                  disabled={busy}
                  className="px-5 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg min-h-[44px]"
                >
                  حفظ إعدادات المكتبة
                </button>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

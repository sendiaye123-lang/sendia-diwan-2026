import {
  Bookmark,
  BookOpen,
  Check,
  ExternalLink,
  Headphones,
  Play,
  Plus,
  Search,
  Share2,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { Shelf, Work, WorkType } from '../types/library';
import { getProviderLabel } from '../utils/cloudResolver';
import {
  estimateReadingMinutes,
  formatDuration,
  getWorkTypeLabel,
  splitWorksByReadingAndListening,
  type LibraryFilterState,
  type MediaFilter,
  type SortOption,
} from '../utils/libraryUtils';
import { WorkCover } from './WorkCover';

interface CatalogSectionProps {
  works: Work[];
  shelves: Shelf[];
  filters: LibraryFilterState;
  bookmarkedIds: string[];
  activeAudioId: string | null;
  isAudioPlaying: boolean;
  showSavedOnly: boolean;
  onChangeFilters: (next: Partial<LibraryFilterState>) => void;
  onToggleSavedOnly: () => void;
  onResetFilters: () => void;
  onOpenWork: (work: Work) => void;
  onPlayAudio: (work: Work) => void;
  onToggleBookmark: (workId: string) => void;
  onShareWork: (work: Work) => void;
  onShareShelf: (shelfId: string) => void;
  onAddToSection: (shelfId: string, type: WorkType) => void;
}

export function CatalogSection({
  works,
  shelves,
  filters,
  bookmarkedIds,
  activeAudioId,
  isAudioPlaying,
  showSavedOnly,
  onChangeFilters,
  onToggleSavedOnly,
  onResetFilters,
  onOpenWork,
  onPlayAudio,
  onToggleBookmark,
  onShareWork,
  onShareShelf,
  onAddToSection,
}: CatalogSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const shelfNameMap = new Map(shelves.map((s) => [s.id, s.title]));
  const activeShelf =
    filters.shelfId !== 'all'
      ? shelves.find((s) => s.id === filters.shelfId) ?? null
      : null;

  const visibleWorks = showSavedOnly
    ? works.filter((w) => bookmarkedIds.includes(w.id))
    : works;

  const isSectionSideBySideView =
    Boolean(activeShelf) && filters.type === 'all' && !showSavedOnly;

  const isDefaultOverview =
    filters.type === 'all' &&
    filters.shelfId === 'all' &&
    !filters.query.trim() &&
    !filters.cloudOnly &&
    !showSavedOnly &&
    visibleWorks.length > 1;

  const leadWork = isDefaultOverview ? visibleWorks[0] : null;
  const gridWorks = leadWork ? visibleWorks.slice(1) : visibleWorks;

  const sideBySide = isSectionSideBySideView
    ? splitWorksByReadingAndListening(visibleWorks)
    : null;

  const typeTabs: { id: MediaFilter; label: string }[] = [
    { id: 'all', label: 'الكل' },
    { id: 'book', label: 'كتب' },
    { id: 'article', label: 'كتابات ومقالات' },
    { id: 'audio', label: 'صوتيات' },
  ];

  const handleCopy = (work: Work) => {
    onShareWork(work);
    setCopiedId(work.id);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleCopySection = (shelfId: string) => {
    onShareShelf(shelfId);
    setCopiedId(`shelf-${shelfId}`);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const renderMetadataLine = (work: Work, hideShelfName = false) => {
    const shelfName = shelfNameMap.get(work.shelfId);
    const parts: string[] = [getWorkTypeLabel(work.type)];

    if (work.cloudUrl) {
      parts.push(getProviderLabel(work.cloudProvider));
    }

    if (work.type === 'audio' && work.durationSec > 0) {
      parts.push(formatDuration(work.durationSec));
    } else if (work.pageCount > 0) {
      parts.push(`${work.pageCount} صفحة`);
    } else if (work.content) {
      parts.push(`${estimateReadingMinutes(work.content, work.pageCount)} د قراءة`);
    }

    if (shelfName && !hideShelfName) {
      parts.push(shelfName);
    }

    return (
      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#666E7A] tabular-nums">
        {parts.map((part, idx) => (
          <span key={`${work.id}-meta-${idx}`} className="inline-flex items-center gap-2">
            {idx > 0 && <span aria-hidden="true">·</span>}
            <span>{part}</span>
          </span>
        ))}
        {work.source === 'local' && (
          <span className="inline-flex items-center gap-2 text-[#1B3B6F] font-medium">
            <span aria-hidden="true">·</span>
            <span>معاينة محلية</span>
          </span>
        )}
      </div>
    );
  };

  const renderWorkCard = (work: Work, compactCover = false) => {
    const isBookmarked = bookmarkedIds.includes(work.id);
    const isPlayingThis = activeAudioId === work.id && isAudioPlaying;

    return (
      <article
        key={work.id}
        data-testid="work-card"
        className="group flex flex-col justify-between bg-white border border-[#E3E2DC] rounded-xl p-5 transition-colors hover:border-[#C2C0B6]"
      >
        <div>
          <button
            type="button"
            onClick={() => (work.type === 'audio' ? onPlayAudio(work) : onOpenWork(work))}
            aria-label={
              work.type === 'audio' ? `تشغيل ${work.title}` : `قراءة ${work.title}`
            }
            className="block w-full text-right mb-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] rounded-lg"
          >
            <WorkCover
              work={work}
              aspectClass={compactCover ? 'aspect-[16/9]' : 'aspect-[4/3]'}
            />
          </button>

          {renderMetadataLine(work, Boolean(activeShelf))}

          <h3 className="mt-2 font-editorial text-2xl font-bold text-[#111315] leading-snug">
            <button
              type="button"
              onClick={() => onOpenWork(work)}
              className="text-right hover:text-[#1B3B6F] transition-colors"
            >
              {work.title}
            </button>
          </h3>

          <p className="mt-2 text-sm text-[#4B525E] leading-relaxed line-clamp-2">
            {work.description}
          </p>

          {work.tags.length > 0 && (
            <p className="mt-3 text-xs text-[#666E7A] truncate">
              {work.tags.join(' · ')}
            </p>
          )}
        </div>

        {/* Clean Action Bar */}
        <div className="mt-5 pt-4 border-t border-[#ECEBE5] flex items-center justify-between gap-2">
          {work.type === 'audio' ? (
            <button
              type="button"
              onClick={() => onPlayAudio(work)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B3B6F] hover:text-[#142D57] whitespace-nowrap min-h-[40px]"
            >
              <Headphones className="w-4 h-4" aria-hidden="true" />
              <span>{isPlayingThis ? 'جاري الاستماع' : 'استماع الآن'}</span>
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onOpenWork(work)}
              className="inline-flex items-center gap-1.5 text-sm font-medium text-[#1B3B6F] hover:text-[#142D57] whitespace-nowrap min-h-[40px]"
            >
              <BookOpen className="w-4 h-4" aria-hidden="true" />
              <span>قراءة الآن</span>
            </button>
          )}

          <div className="flex items-center gap-1">
            {work.cloudUrl && (
              <a
                href={work.cloudUrl}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`فتح الرابط السحابي لـ ${work.title}`}
                className="p-2 text-[#525866] hover:text-[#111315] rounded-lg transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <ExternalLink className="w-4 h-4" aria-hidden="true" />
              </a>
            )}

            <button
              type="button"
              onClick={() => onToggleBookmark(work.id)}
              aria-label={
                isBookmarked
                  ? `إزالة ${work.title} من المحفوظات`
                  : `حفظ ${work.title} للقراءة لاحقاً`
              }
              aria-pressed={isBookmarked}
              className={`p-2 rounded-lg transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center ${
                isBookmarked ? 'text-[#1B3B6F]' : 'text-[#525866] hover:text-[#111315]'
              }`}
            >
              <Bookmark
                className={`w-4 h-4 ${isBookmarked ? 'fill-current' : ''}`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => handleCopy(work)}
              aria-label={`نسخ رابط مشاركة ${work.title}`}
              className="p-2 text-[#525866] hover:text-[#111315] rounded-lg transition-colors min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              {copiedId === work.id ? (
                <Check className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
              ) : (
                <Share2 className="w-4 h-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section
      id="catalog"
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-8 pb-16"
      aria-label="محتوى القسم والمكتبة"
    >
      {/* Active Section Banner (or All-Sections Heading) */}
      {activeShelf && !showSavedOnly ? (
        <div
          data-testid="active-section-banner"
          className="mb-6 pb-5 border-b border-[#E3E2DC] flex flex-col lg:flex-row lg:items-end justify-between gap-4"
        >
          <div className="space-y-1.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-[#666E7A] tabular-nums">
              <span className="font-medium text-[#1B3B6F]">القسم المختار</span>
              <span aria-hidden="true">·</span>
              <span>
                {visibleWorks.filter((w) => w.type !== 'audio').length} للقراءة
              </span>
              <span aria-hidden="true">·</span>
              <span>
                {visibleWorks.filter((w) => w.type === 'audio').length} للاستماع
              </span>
            </div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#111315]">
              {activeShelf.title}
            </h2>
            {activeShelf.description && (
              <p className="text-sm text-[#4B525E] leading-relaxed">
                {activeShelf.description}
              </p>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onAddToSection(activeShelf.id, 'book')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg whitespace-nowrap min-h-[40px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>إضافة كتاب أو مقال</span>
            </button>
            <button
              type="button"
              onClick={() => onAddToSection(activeShelf.id, 'audio')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#111315] bg-white hover:bg-[#F2F1EC] border border-[#D8D6CE] rounded-lg whitespace-nowrap min-h-[40px]"
            >
              <Plus className="w-4 h-4 text-[#1B3B6F]" aria-hidden="true" />
              <span>إضافة تسجيل صوتي</span>
            </button>
            <button
              type="button"
              onClick={() => handleCopySection(activeShelf.id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium text-[#4B525E] hover:text-[#111315] whitespace-nowrap min-h-[40px]"
            >
              {copiedId === `shelf-${activeShelf.id}` ? (
                <>
                  <Check className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
                  <span className="text-[#14532D]">تم النسخ</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span>مشاركة القسم</span>
                </>
              )}
            </button>
          </div>
        </div>
      ) : (
        <div className="mb-6 pb-5 border-b border-[#E3E2DC] flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#111315]">
              {showSavedOnly ? 'المواد المحفوظة' : 'جميع المواد في المكتبة'}
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => onAddToSection(shelves[0]?.id ?? '', 'book')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg whitespace-nowrap min-h-[40px]"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>إضافة كتاب أو مقال</span>
            </button>
            <button
              type="button"
              onClick={() => onAddToSection(shelves[0]?.id ?? '', 'audio')}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-medium text-[#111315] bg-white hover:bg-[#F2F1EC] border border-[#D8D6CE] rounded-lg whitespace-nowrap min-h-[40px]"
            >
              <Plus className="w-4 h-4 text-[#1B3B6F]" aria-hidden="true" />
              <span>إضافة تسجيل صوتي</span>
            </button>
          </div>
        </div>
      )}

      {/* Compact Search & Filter Bar */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center mb-8">
        <div className="md:col-span-5 relative">
          <label htmlFor="library-search" className="sr-only">
            ابحث في الكتب والكتابات والصوتيات
          </label>
          <Search
            className="w-4 h-4 text-[#666E7A] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            id="library-search"
            type="search"
            value={filters.query}
            onChange={(e) => onChangeFilters({ query: e.target.value })}
            placeholder="ابحث بالعنوان أو المؤلف..."
            className="w-full bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg pr-10 pl-10 py-2 text-sm text-[#111315] placeholder:text-[#7A818E] min-h-[42px] focus:outline-none transition-colors"
          />
          {filters.query && (
            <button
              type="button"
              aria-label="مسح نص البحث"
              onClick={() => onChangeFilters({ query: '' })}
              className="absolute left-2.5 top-1/2 -translate-y-1/2 p-1.5 text-[#666E7A] hover:text-[#111315] rounded"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="md:col-span-4">
          <div
            role="tablist"
            aria-label="تصفية حسب نوع المحتوى"
            className="inline-flex items-center gap-1 p-1 bg-[#ECEBE5] rounded-lg w-full overflow-x-auto"
          >
            {typeTabs.map((tab) => {
              const active = filters.type === tab.id && !showSavedOnly;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => {
                    if (showSavedOnly) onToggleSavedOnly();
                    onChangeFilters({ type: tab.id });
                  }}
                  className={`flex-1 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap min-h-[34px] ${
                    active
                      ? 'bg-white text-[#111315] shadow-xs'
                      : 'text-[#4B525E] hover:text-[#111315]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="md:col-span-3 flex items-center gap-2">
          <label htmlFor="sort-select" className="sr-only">
            ترتيب النتائج
          </label>
          <select
            id="sort-select"
            value={filters.sort}
            onChange={(e) => onChangeFilters({ sort: e.target.value as SortOption })}
            className="flex-1 bg-white border border-[#D8D6CE] focus:border-[#1B3B6F] rounded-lg px-2.5 py-2 text-xs sm:text-sm text-[#111315] min-h-[42px] focus:outline-none"
          >
            <option value="newest">الأحدث</option>
            <option value="featured">المميزة</option>
            <option value="title">أبجدي</option>
          </select>

          <button
            type="button"
            onClick={onToggleSavedOnly}
            aria-pressed={showSavedOnly}
            aria-label="عرض المحفوظات"
            className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap min-h-[42px] ${
              showSavedOnly
                ? 'bg-[#1B3B6F] text-white border-[#1B3B6F]'
                : 'bg-white text-[#4B525E] border-[#D8D6CE] hover:text-[#111315]'
            }`}
          >
            <Bookmark className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span className="tabular-nums">{bookmarkedIds.length}</span>
          </button>
        </div>
      </div>

      {/* Main Content Area: Side-by-Side inside Selected Section, or Grid/Empty State */}
      {sideBySide && activeShelf && !filters.query.trim() ? (
        /* Side-by-Side Books (Reading) & Audio (Listening) View for Selected Section */
        <div
          data-testid="side-by-side-section"
          className="grid grid-cols-1 lg:grid-cols-2 gap-8 lg:gap-10 items-start"
        >
          {/* Reading Column */}
          <div data-testid="section-written-column" className="space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E2DC]">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#1B3B6F]" aria-hidden="true" />
                <h3 className="font-editorial text-2xl font-bold text-[#111315]">
                  الكتب والكتابات — للقراءة
                </h3>
              </div>
              <span className="text-xs text-[#666E7A] tabular-nums">
                {sideBySide.written.length} إصدار
              </span>
            </div>

            {sideBySide.written.length === 0 ? (
              <div className="bg-white border border-dashed border-[#D2D0C7] rounded-xl p-8 text-center space-y-3">
                <p className="text-sm text-[#4B525E]">
                  لا توجد كتب أو مقالات في «{activeShelf.title}» بعد.
                </p>
                <button
                  type="button"
                  onClick={() => onAddToSection(activeShelf.id, 'book')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg min-h-[40px]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>إضافة كتاب أو مقال</span>
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {sideBySide.written.map((work) => renderWorkCard(work, true))}
              </div>
            )}
          </div>

          {/* Listening Column */}
          <div data-testid="section-audio-column" className="space-y-5">
            <div className="flex items-center justify-between pb-3 border-b border-[#E3E2DC]">
              <div className="flex items-center gap-2">
                <Headphones className="w-4 h-4 text-[#1B3B6F]" aria-hidden="true" />
                <h3 className="font-editorial text-2xl font-bold text-[#111315]">
                  الصوتيات — للاستماع
                </h3>
              </div>
              <span className="text-xs text-[#666E7A] tabular-nums">
                {sideBySide.audio.length} تسجيل
              </span>
            </div>

            {sideBySide.audio.length === 0 ? (
              <div className="bg-white border border-dashed border-[#D2D0C7] rounded-xl p-8 text-center space-y-3">
                <p className="text-sm text-[#4B525E]">
                  لا توجد صوتيات في «{activeShelf.title}» بعد.
                </p>
                <button
                  type="button"
                  onClick={() => onAddToSection(activeShelf.id, 'audio')}
                  className="inline-flex items-center gap-1.5 px-4 py-2 text-xs sm:text-sm font-medium text-[#111315] bg-[#F9F9F7] hover:bg-[#ECEBE5] border border-[#D8D6CE] rounded-lg min-h-[40px]"
                >
                  <Plus className="w-4 h-4 text-[#1B3B6F]" aria-hidden="true" />
                  <span>إضافة تسجيل صوتي</span>
                </button>
              </div>
            ) : (
              <div className="space-y-6">
                {sideBySide.audio.map((work) => renderWorkCard(work, true))}
              </div>
            )}
          </div>
        </div>
      ) : visibleWorks.length === 0 ? (
        <div
          data-testid="empty-catalog-state"
          className="bg-white border border-dashed border-[#D2D0C7] rounded-xl py-14 px-6 text-center space-y-4"
        >
          {filters.query.trim() || showSavedOnly ? (
            <>
              <p className="font-editorial text-2xl font-bold text-[#111315]">
                لا توجد نتائج مطابقة
              </p>
              <p className="text-sm text-[#4B525E] max-w-md mx-auto leading-relaxed">
                جرّب كلمات بحث أخرى أو أعد ضبط التصفية للعودة.
              </p>
              <button
                type="button"
                onClick={onResetFilters}
                className="px-5 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg transition-colors min-h-[44px]"
              >
                إعادة ضبط التصفية
              </button>
            </>
          ) : (
            <>
              <p className="font-editorial text-2xl font-bold text-[#111315]">
                المكتبة جاهزة لإضافاتك
              </p>
              <p className="text-sm text-[#4B525E] max-w-md mx-auto leading-relaxed">
                اختر أي قسم من الأعلى أو أضف أول كتاب أو مقال أو تسجيل صوتي مباشرة.
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => onAddToSection(activeShelf?.id ?? shelves[0]?.id ?? '', 'book')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg min-h-[44px]"
                >
                  <Plus className="w-4 h-4" aria-hidden="true" />
                  <span>إضافة كتاب أو مقال</span>
                </button>
                <button
                  type="button"
                  onClick={() => onAddToSection(activeShelf?.id ?? shelves[0]?.id ?? '', 'audio')}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 text-sm font-medium text-[#111315] bg-white hover:bg-[#F2F1EC] border border-[#D8D6CE] rounded-lg min-h-[44px]"
                >
                  <Plus className="w-4 h-4 text-[#1B3B6F]" aria-hidden="true" />
                  <span>إضافة تسجيل صوتي</span>
                </button>
              </div>
            </>
          )}
        </div>
      ) : (
        <>
          {/* Tier 1: Lead Editorial Feature Spread */}
          {leadWork && (
            <article
              data-testid="lead-work-card"
              className="group grid grid-cols-1 lg:grid-cols-12 gap-8 items-center pb-12 mb-12 border-b border-[#E3E2DC]"
            >
              <div className="lg:col-span-5">
                <button
                  type="button"
                  onClick={() => onOpenWork(leadWork)}
                  aria-label={`فتح ${leadWork.title}`}
                  className="block w-full text-right focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1B3B6F] rounded-lg"
                >
                  <WorkCover work={leadWork} aspectClass="aspect-[4/3]" />
                </button>
              </div>

              <div className="lg:col-span-7 space-y-4">
                <p className="text-xs font-medium text-[#1B3B6F]">إصدار مختار</p>
                {renderMetadataLine(leadWork)}

                <h3 className="font-editorial text-3xl sm:text-4xl font-bold text-[#111315] leading-snug">
                  <button
                    type="button"
                    onClick={() => onOpenWork(leadWork)}
                    className="text-right hover:text-[#1B3B6F] transition-colors"
                  >
                    {leadWork.title}
                  </button>
                </h3>

                {leadWork.subtitle && (
                  <p className="text-sm font-medium text-[#4B525E]">{leadWork.subtitle}</p>
                )}

                <p className="text-base text-[#4B525E] leading-relaxed max-w-2xl">
                  {leadWork.description}
                </p>

                <div className="pt-3 flex flex-wrap items-center gap-4">
                  {leadWork.type === 'audio' ? (
                    <button
                      type="button"
                      onClick={() => onPlayAudio(leadWork)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
                    >
                      <Play className="w-4 h-4 fill-current" aria-hidden="true" />
                      <span>
                        {activeAudioId === leadWork.id && isAudioPlaying
                          ? 'جاري التشغيل'
                          : 'استماع الآن'}
                      </span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => onOpenWork(leadWork)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
                    >
                      <BookOpen className="w-4 h-4" aria-hidden="true" />
                      <span>قراءة الإصدار</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() => onOpenWork(leadWork)}
                    className="px-4 py-2.5 text-sm font-medium text-[#111315] bg-white hover:bg-[#F2F1EC] border border-[#D8D6CE] rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
                  >
                    التفاصيل والملاحظات
                  </button>

                  <button
                    type="button"
                    onClick={() => handleCopy(leadWork)}
                    aria-label={`مشاركة ${leadWork.title}`}
                    className="inline-flex items-center gap-1.5 px-3 py-2.5 text-sm text-[#4B525E] hover:text-[#111315] transition-colors whitespace-nowrap min-h-[44px]"
                  >
                    {copiedId === leadWork.id ? (
                      <>
                        <Check className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
                        <span className="text-[#14532D]">تم النسخ</span>
                      </>
                    ) : (
                      <>
                        <Share2 className="w-4 h-4" aria-hidden="true" />
                        <span>مشاركة</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            </article>
          )}

          {/* Tier 2: Structured 3-Column Catalog Grid */}
          <div
            data-testid="works-grid"
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-10"
          >
            {gridWorks.map((work) => renderWorkCard(work, false))}
          </div>
        </>
      )}
    </section>
  );
}

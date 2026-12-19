import {
  Check,
  Download,
  ExternalLink,
  Headphones,
  Minus,
  Pencil,
  Plus,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Shelf, Work } from '../types/library';
import { getProviderLabel, resolveCloudLink } from '../utils/cloudResolver';
import {
  estimateReadingMinutes,
  formatDuration,
  getWorkTypeLabel,
} from '../utils/libraryUtils';

interface ReaderModalProps {
  work: Work | null;
  shelf?: Shelf;
  canEdit: boolean;
  onClose: () => void;
  onPlayAudio: (work: Work) => void;
  onShareWork: (work: Work) => void;
  onEditWork: (work: Work) => void;
}

export function ReaderModal({
  work,
  shelf,
  canEdit,
  onClose,
  onPlayAudio,
  onShareWork,
  onEditWork,
}: ReaderModalProps) {
  const [fontSize, setFontSize] = useState(19);
  const [readProgress, setReadProgress] = useState(0);
  const [copied, setCopied] = useState(false);
  const [showCloudEmbed, setShowCloudEmbed] = useState(true);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!work) return;
    setReadProgress(0);
    setShowCloudEmbed(true);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [work, onClose]);

  if (!work) return null;

  const resolved = resolveCloudLink(work.cloudUrl, work.type);

  const handleScroll = () => {
    const el = scrollContainerRef.current;
    if (!el) return;
    const maxScroll = el.scrollHeight - el.clientHeight;
    if (maxScroll <= 0) {
      setReadProgress(100);
      return;
    }
    setReadProgress(Math.min(100, Math.round((el.scrollTop / maxScroll) * 100)));
  };

  const handleShare = () => {
    onShareWork(work);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2000);
  };

  const paragraphs = work.content
    .split(/\n{2,}/)
    .map((p) => p.trim())
    .filter(Boolean);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reader-title"
      className="fixed inset-0 z-50 bg-[#111315]/55 backdrop-blur-xs flex items-center justify-center p-0 sm:p-4 lg:p-6"
    >
      <div className="bg-[#F9F9F7] w-full max-w-4xl h-full sm:h-[92vh] sm:rounded-xl border border-[#E3E2DC] flex flex-col overflow-hidden shadow-xl">
        {/* Reading Progress Rail */}
        <div className="h-1 w-full bg-[#ECEBE5] shrink-0">
          <div
            className="h-full bg-[#1B3B6F] transition-[width] duration-150"
            style={{ width: `${readProgress}%` }}
          />
        </div>

        {/* Sticky Reader Toolbar */}
        <div className="px-4 sm:px-6 py-3 bg-white border-b border-[#E3E2DC] flex items-center justify-between gap-4 shrink-0">
          <div className="flex items-center gap-2 text-xs text-[#666E7A] min-w-0 truncate">
            <span>{getWorkTypeLabel(work.type)}</span>
            {shelf && (
              <>
                <span aria-hidden="true">·</span>
                <span className="truncate">{shelf.title}</span>
              </>
            )}
            {work.cloudUrl && (
              <>
                <span aria-hidden="true">·</span>
                <span>{getProviderLabel(work.cloudProvider)}</span>
              </>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.max(15, s - 2))}
              aria-label="تصغير حجم الخط"
              className="p-2 text-[#4B525E] hover:text-[#111315] hover:bg-[#F2F1EC] rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              <Minus className="w-4 h-4" />
            </button>
            <button
              type="button"
              onClick={() => setFontSize((s) => Math.min(27, s + 2))}
              aria-label="تكبير حجم الخط"
              className="p-2 text-[#4B525E] hover:text-[#111315] hover:bg-[#F2F1EC] rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              <Plus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={handleShare}
              className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#111315] hover:bg-[#F2F1EC] rounded-lg whitespace-nowrap min-h-[40px]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-[#14532D]" aria-hidden="true" />
                  <span className="text-[#14532D]">تم النسخ</span>
                </>
              ) : (
                <>
                  <Share2 className="w-4 h-4" aria-hidden="true" />
                  <span className="hidden sm:inline">نسخ رابط المشاركة</span>
                </>
              )}
            </button>

            {canEdit && (
              <button
                type="button"
                onClick={() => onEditWork(work)}
                aria-label="تعديل هذا الإصدار"
                className="p-2 text-[#4B525E] hover:text-[#1B3B6F] hover:bg-[#F2F1EC] rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
              >
                <Pencil className="w-4 h-4" />
              </button>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label="إغلاق غرفة القراءة"
              className="p-2 text-[#111315] hover:bg-[#ECEBE5] rounded-lg min-h-[40px] min-w-[40px] flex items-center justify-center"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Scrollable Editorial Manuscript Body */}
        <div
          ref={scrollContainerRef}
          onScroll={handleScroll}
          className="flex-1 overflow-y-auto px-5 sm:px-10 py-8 sm:py-12"
        >
          <article className="max-w-2xl mx-auto">
            <header className="pb-8 mb-8 border-b border-[#E3E2DC] space-y-4">
              <div className="flex flex-wrap items-center gap-2 text-xs text-[#666E7A] tabular-nums">
                <span>بقلم / {work.authorName}</span>
                <span aria-hidden="true">·</span>
                {work.type === 'audio' ? (
                  <span>المدة: {formatDuration(work.durationSec)}</span>
                ) : (
                  <span>
                    {work.pageCount > 0
                      ? `${work.pageCount} صفحة`
                      : `قراءة ${estimateReadingMinutes(work.content, work.pageCount)} دقائق`}
                  </span>
                )}
              </div>

              <h1
                id="reader-title"
                className="font-editorial text-3xl sm:text-4xl font-bold text-[#111315] leading-[1.3]"
              >
                {work.title}
              </h1>

              {work.subtitle && (
                <p className="text-base text-[#4B525E] leading-relaxed">{work.subtitle}</p>
              )}

              {/* Primary Media / Cloud Actions */}
              <div className="pt-2 flex flex-wrap items-center gap-3">
                {work.type === 'audio' && (
                  <button
                    type="button"
                    onClick={() => onPlayAudio(work)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-medium text-white bg-[#1B3B6F] hover:bg-[#142D57] rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
                  >
                    <Headphones className="w-4 h-4" aria-hidden="true" />
                    <span>تشغيل في المشغل الصوتي</span>
                  </button>
                )}

                {work.cloudUrl && (
                  <>
                    <a
                      href={work.cloudUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#111315] bg-white hover:bg-[#F2F1EC] border border-[#D8D6CE] rounded-lg transition-colors whitespace-nowrap min-h-[44px]"
                    >
                      <ExternalLink className="w-4 h-4" aria-hidden="true" />
                      <span>فتح الملف في {resolved.providerLabel}</span>
                    </a>
                    {resolved.downloadUrl && (
                      <a
                        href={resolved.downloadUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-[#4B525E] hover:text-[#111315] whitespace-nowrap min-h-[44px]"
                      >
                        <Download className="w-4 h-4" aria-hidden="true" />
                        <span>تحميل مباشر</span>
                      </a>
                    )}
                  </>
                )}
              </div>
            </header>

            {/* Cloud Embedded Preview (Google Drive PDF / Archive.org / SoundCloud) */}
            {resolved.isEmbeddable && resolved.embedUrl && (
              <div className="mb-10 bg-white border border-[#E3E2DC] rounded-xl overflow-hidden">
                <div className="px-4 py-3 border-b border-[#ECEBE5] flex items-center justify-between">
                  <span className="text-xs font-medium text-[#4B525E]">
                    معاينة مباشرة من {resolved.providerLabel}
                  </span>
                  <button
                    type="button"
                    onClick={() => setShowCloudEmbed((prev) => !prev)}
                    className="text-xs font-medium text-[#1B3B6F] hover:underline"
                  >
                    {showCloudEmbed ? 'إخفاء العارض' : 'إظهار العارض'}
                  </button>
                </div>
                {showCloudEmbed && (
                  <iframe
                    src={resolved.embedUrl}
                    title={`عارض ${work.title}`}
                    className={`w-full border-0 ${work.type === 'audio' ? 'h-44' : 'h-[480px]'}`}
                    allow="autoplay; fullscreen"
                    loading="lazy"
                  />
                )}
              </div>
            )}

            {/* Editorial Long-Form Prose */}
            {paragraphs.length > 0 ? (
              <div
                className="editorial-prose text-[#1B1E23]"
                style={{ fontSize: `${fontSize}px` }}
              >
                {paragraphs.map((block, index) => {
                  if (block.startsWith('### ')) {
                    return <h3 key={index}>{block.replace(/^###\s+/, '')}</h3>;
                  }
                  return <p key={index}>{block}</p>;
                })}
              </div>
            ) : (
              <div className="py-6 text-base text-[#4B525E] leading-relaxed">
                <p>{work.description}</p>
              </div>
            )}

            {work.tags.length > 0 && (
              <footer className="mt-12 pt-6 border-t border-[#E3E2DC] text-xs text-[#666E7A]">
                الكلمات المفتاحية: {work.tags.join(' · ')}
              </footer>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}

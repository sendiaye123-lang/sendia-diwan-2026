import { Check, Plus, Share2 } from 'lucide-react';
import { useState } from 'react';
import type { Shelf, Work } from '../types/library';
import { getSectionStats } from '../utils/libraryUtils';
import { PWAInstallButton } from './PWAInstallButton';

interface ShelvesSectionProps {
  shelves: Shelf[];
  works: Work[];
  selectedShelfId: string;
  onSelectShelf: (shelfId: string) => void;
  onShareShelf: (shelfId: string) => void;
  onShareLibrary: () => void;
  onOpenNewSection: () => void;
}

export function ShelvesSection({
  shelves,
  works,
  selectedShelfId,
  onSelectShelf,
  onShareShelf,
  onShareLibrary,
  onOpenNewSection,
}: ShelvesSectionProps) {
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleShareShelf = (shelfId: string) => {
    onShareShelf(shelfId);
    setCopiedId(shelfId);
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  const handleShareAll = () => {
    onShareLibrary();
    setCopiedId('__library__');
    window.setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <section
      id="shelves"
      aria-label="أقسام المكتبة"
      className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 pb-8 border-b border-[#E3E2DC]"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
        <div className="flex items-baseline gap-3">
          <h1 className="font-editorial text-2xl sm:text-3xl font-bold text-[#111315]">
            أقسام المكتبة
          </h1>
          <span className="text-xs text-[#666E7A] tabular-nums">
            {shelves.length} أقسام · {works.length} إصدار
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onSelectShelf('all')}
            aria-pressed={selectedShelfId === 'all'}
            className={`px-3 py-1.5 text-xs sm:text-sm font-medium rounded-lg border transition-colors whitespace-nowrap min-h-[38px] ${
              selectedShelfId === 'all'
                ? 'bg-[#1B3B6F] text-white border-[#1B3B6F]'
                : 'bg-white text-[#4B525E] border-[#D8D6CE] hover:border-[#1B3B6F] hover:text-[#111315]'
            }`}
          >
            عرض الكل
          </button>

          <button
            type="button"
            onClick={onOpenNewSection}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#111315] bg-white hover:bg-[#F2F1EC] border border-[#D8D6CE] rounded-lg transition-colors whitespace-nowrap min-h-[38px]"
          >
            <Plus className="w-3.5 h-3.5 text-[#1B3B6F]" aria-hidden="true" />
            <span>قسم جديد</span>
          </button>

          <PWAInstallButton />

          <button
            type="button"
            onClick={handleShareAll}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs sm:text-sm font-medium text-[#4B525E] hover:text-[#111315] transition-colors whitespace-nowrap min-h-[38px]"
          >
            {copiedId === '__library__' ? (
              <>
                <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                <span className="text-[#14532D]">تم النسخ</span>
              </>
            ) : (
              <>
                <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                <span>مشاركة المكتبة</span>
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {shelves.map((shelf, index) => {
          const stats = getSectionStats(shelf.id, works);
          const isSelected = selectedShelfId === shelf.id;
          const num = String(index + 1).padStart(2, '0');

          return (
            <div
              key={shelf.id}
              data-testid="section-directory-card"
              className={`rounded-xl border p-4 flex flex-col justify-between transition-colors ${
                isSelected
                  ? 'bg-[#F2F5FA] border-[#1B3B6F] ring-1 ring-[#1B3B6F]'
                  : 'bg-white border-[#E3E2DC] hover:border-[#B9B7AD]'
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-2">
                <div className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#666E7A] tabular-nums">
                  <span className="font-semibold text-[#1B3B6F]">{num}.</span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.writtenCount} للقراءة</span>
                  <span aria-hidden="true">·</span>
                  <span>{stats.audioCount} للاستماع</span>
                </div>

                <button
                  type="button"
                  onClick={() => handleShareShelf(shelf.id)}
                  aria-label={`نسخ رابط قسم ${shelf.title}`}
                  className="p-1.5 -m-1 text-[#666E7A] hover:text-[#111315] rounded-md transition-colors shrink-0 min-h-[32px] min-w-[32px] flex items-center justify-center"
                >
                  {copiedId === shelf.id ? (
                    <Check className="w-3.5 h-3.5 text-[#14532D]" aria-hidden="true" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" aria-hidden="true" />
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => onSelectShelf(shelf.id)}
                aria-pressed={isSelected}
                className="text-right w-full focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1B3B6F] rounded"
              >
                <h2
                  className={`font-editorial text-xl font-bold leading-snug transition-colors ${
                    isSelected ? 'text-[#1B3B6F]' : 'text-[#111315] hover:text-[#1B3B6F]'
                  }`}
                >
                  {shelf.title}
                </h2>
                {shelf.description && (
                  <p className="mt-1 text-xs text-[#525866] leading-relaxed line-clamp-2">
                    {shelf.description}
                  </p>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

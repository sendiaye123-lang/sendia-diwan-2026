import { BookOpen, FileText, Headphones } from 'lucide-react';
import { useState } from 'react';
import type { Work } from '../types/library';
import { getWorkTypeLabel } from '../utils/libraryUtils';

interface WorkCoverProps {
  work: Work;
  aspectClass?: string;
}

/**
 * Displays either the work's cover photograph (with resilient error fallback)
 * or an intentional museum-monograph typographic cover edition.
 */
export function WorkCover({ work, aspectClass = 'aspect-[4/3]' }: WorkCoverProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const hasValidCover = Boolean(work.coverUrl && !imgFailed);

  if (hasValidCover) {
    return (
      <div className={`relative w-full ${aspectClass} overflow-hidden rounded-lg bg-[#EAE8E1]`}>
        <img
          src={work.coverUrl}
          alt={`غلاف ${work.title}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  // Editorial monograph typographic cover for works without custom photography
  const paletteByType = {
    book: {
      bg: 'bg-[#172D52]',
      text: 'text-[#F5F4EF]',
      muted: 'text-[#C2CFE3]',
      rule: 'border-[#33507E]',
      Icon: BookOpen,
    },
    article: {
      bg: 'bg-[#F0EFE9]',
      text: 'text-[#111315]',
      muted: 'text-[#525866]',
      rule: 'border-[#D5D3C9]',
      Icon: FileText,
    },
    audio: {
      bg: 'bg-[#1B2228]',
      text: 'text-[#F6F6F2]',
      muted: 'text-[#B4BEC9]',
      rule: 'border-[#333F4A]',
      Icon: Headphones,
    },
  }[work.type];

  const Icon = paletteByType.Icon;

  return (
    <div
      className={`relative w-full ${aspectClass} overflow-hidden rounded-lg ${paletteByType.bg} p-6 flex flex-col justify-between border border-[#E3E2DC]/60`}
    >
      <div className={`flex items-center justify-between pb-3 border-b ${paletteByType.rule}`}>
        <span className={`text-xs font-medium ${paletteByType.muted}`}>
          {getWorkTypeLabel(work.type)}
        </span>
        <Icon className={`w-4 h-4 ${paletteByType.muted}`} aria-hidden="true" />
      </div>

      <div className="my-auto py-3">
        <p className={`font-editorial text-xl sm:text-2xl font-bold leading-snug line-clamp-2 ${paletteByType.text}`}>
          {work.title}
        </p>
      </div>

      <div className={`pt-3 border-t ${paletteByType.rule} flex items-center justify-between text-xs ${paletteByType.muted}`}>
        <span className="truncate">{work.authorName}</span>
        {work.type === 'audio' ? (
          <svg
            width="44"
            height="14"
            viewBox="0 0 44 14"
            fill="none"
            aria-hidden="true"
            className="shrink-0 opacity-75"
          >
            <rect x="2" y="5" width="2" height="4" rx="1" fill="currentColor" />
            <rect x="8" y="2" width="2" height="10" rx="1" fill="currentColor" />
            <rect x="14" y="4" width="2" height="6" rx="1" fill="currentColor" />
            <rect x="20" y="1" width="2" height="12" rx="1" fill="currentColor" />
            <rect x="26" y="3" width="2" height="8" rx="1" fill="currentColor" />
            <rect x="32" y="5" width="2" height="4" rx="1" fill="currentColor" />
            <rect x="38" y="2" width="2" height="10" rx="1" fill="currentColor" />
          </svg>
        ) : (
          <span className="tabular-nums shrink-0">
            {work.pageCount > 0 ? `${work.pageCount} ص` : 'إصدار رقمي'}
          </span>
        )}
      </div>
    </div>
  );
}
